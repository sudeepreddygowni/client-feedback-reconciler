import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import {
  GeminiCredentialPool,
  setCredentialPoolForTesting,
  logPoolEvent,
  sanitizeLogMessage,
} from "../lib/gemini/credentialPool";
import {
  callGeminiReconciliationDetailed,
  callGeminiReconciliationStream,
  GeminiError,
} from "../lib/gemini";
import { getServerEnv } from "../lib/env";

function createMockResponse(status: number, data: any) {
  const isJson = typeof data === "object";
  const textBody = isJson ? JSON.stringify(data) : String(data);
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: status === 200 ? "OK" : "Error",
    headers: new Headers({ "content-type": "application/json" }),
    text: async () => textBody,
    json: async () => (isJson ? data : JSON.parse(textBody)),
    body: {
      getReader: () => {
        let readCount = 0;
        return {
          read: async () => {
            if (readCount === 0) {
              readCount++;
              const chunk = `data: ${JSON.stringify({
                candidates: [{ content: { parts: [{ text: '{"mock":"ok"}' }] } }],
              })}\n\n`;
              return { done: false, value: new TextEncoder().encode(chunk) };
            }
            return { done: true, value: undefined };
          },
          cancel: async () => {},
        };
      },
    },
  };
}

describe("Multi-Key Gemini Credential Pool Unit Tests", () => {
  const originalFetch = globalThis.fetch;
  const originalEnv = { ...process.env };

  beforeEach(() => {
    setCredentialPoolForTesting(null);
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    process.env = { ...originalEnv };
    setCredentialPoolForTesting(null);
  });

  // 1. Single credential
  test("1. Single credential: initializes with 1 entry and index 1", () => {
    const pool = new GeminiCredentialPool({ keys: ["key-alpha"] });
    assert.equal(pool.size(), 1);
    const creds = pool.getAllCredentials();
    assert.equal(creds[0].id, "cred-1");
    assert.equal(creds[0].index, 1);
    assert.equal(creds[0].apiKey, "key-alpha");
    assert.equal(creds[0].state, "healthy");
  });

  // 2. Multiple credentials
  test("2. Multiple credentials: creates deterministic indexed sequence", () => {
    const pool = new GeminiCredentialPool({ keys: ["key-1", "key-2", "key-3"] });
    assert.equal(pool.size(), 3);
    const creds = pool.getAllCredentials();
    assert.deepEqual(
      creds.map((c) => ({ id: c.id, index: c.index })),
      [
        { id: "cred-1", index: 1 },
        { id: "cred-2", index: 2 },
        { id: "cred-3", index: 3 },
      ]
    );
  });

  // 3. Primary succeeds
  test("3. Primary succeeds: healthy state maintained on success", () => {
    const pool = new GeminiCredentialPool({ keys: ["key-1", "key-2"] });
    pool.recordSuccess("cred-1");
    const eligible = pool.getEligibleCredentials();
    assert.equal(eligible[0].id, "cred-1");
    assert.equal(eligible[0].state, "healthy");
  });

  // 4. Primary returns 429 -> second succeeds
  test("4. Primary returns 429 -> second credential succeeds on same model", async () => {
    process.env.GEMINI_API_KEY_1 = "mock-key-1";
    process.env.GEMINI_API_KEY_2 = "mock-key-2";
    delete process.env.GEMINI_API_KEY;

    const usedKeys: string[] = [];

    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const headers = init?.headers as Record<string, string>;
      const key = headers?.["x-goog-api-key"] || "";
      usedKeys.push(key);

      if (key === "mock-key-1") {
        return createMockResponse(429, { error: { message: "Quota exceeded" } });
      }
      return createMockResponse(200, {
        candidates: [{ content: { parts: [{ text: '{"reconciled":true}' }] } }],
      });
    }) as any;

    const result = await callGeminiReconciliationDetailed("Test prompt", "gemini-flash-lite-latest");
    assert.equal(result.rawText, '{"reconciled":true}');
    assert.equal(result.attempt, 2);
    assert.equal(result.modelUsed, "gemini-flash-lite-latest"); // Model did not change!
    assert.deepEqual(usedKeys, ["mock-key-1", "mock-key-2"]);
  });

  // 5. Primary returns 503 -> second succeeds
  test("5. Primary returns 503 -> second credential succeeds", async () => {
    process.env.GEMINI_API_KEY_1 = "mock-key-1";
    process.env.GEMINI_API_KEY_2 = "mock-key-2";
    delete process.env.GEMINI_API_KEY;

    const usedKeys: string[] = [];

    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const headers = init?.headers as Record<string, string>;
      const key = headers?.["x-goog-api-key"] || "";
      usedKeys.push(key);

      if (key === "mock-key-1") {
        return createMockResponse(503, { error: { message: "The service is temporarily overloaded." } });
      }
      return createMockResponse(200, {
        candidates: [{ content: { parts: [{ text: '{"reconciled":true}' }] } }],
      });
    }) as any;

    const result = await callGeminiReconciliationDetailed("Test prompt");
    assert.equal(result.rawText, '{"reconciled":true}');
    assert.equal(result.attempt, 2);
    assert.deepEqual(usedKeys, ["mock-key-1", "mock-key-2"]);
  });

  // 6. Primary times out -> second succeeds
  test("6. Primary times out -> second credential succeeds", async () => {
    process.env.GEMINI_API_KEY_1 = "mock-key-1";
    process.env.GEMINI_API_KEY_2 = "mock-key-2";
    process.env.GEMINI_TOTAL_BUDGET_MS = "8000";
    process.env.GEMINI_PRIMARY_TIMEOUT_MS = "100";
    process.env.GEMINI_MIN_FAILOVER_BUDGET_MS = "500";
    delete process.env.GEMINI_API_KEY;

    const usedKeys: string[] = [];

    globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
      const headers = init?.headers as Record<string, string>;
      const key = headers?.["x-goog-api-key"] || "";
      usedKeys.push(key);

      if (key === "mock-key-1") {
        return new Promise((_, reject) => {
          init?.signal?.addEventListener("abort", () => {
            const err = new Error("The operation was aborted");
            err.name = "AbortError";
            reject(err);
          });
        });
      }

      return Promise.resolve(
        createMockResponse(200, {
          candidates: [{ content: { parts: [{ text: '{"success":true}' }] } }],
        })
      );
    }) as any;

    const result = await callGeminiReconciliationDetailed("Test prompt");
    assert.equal(result.rawText, '{"success":true}');
    assert.equal(result.attempt, 2);
    assert.deepEqual(usedKeys, ["mock-key-1", "mock-key-2"]);
  });

  // 7. Primary invalid credential -> appropriate handling
  test("7. Primary invalid credential (401): marks unhealthy and attempts next credential", async () => {
    process.env.GEMINI_API_KEY_1 = "mock-invalid-key";
    process.env.GEMINI_API_KEY_2 = "mock-valid-key";
    delete process.env.GEMINI_API_KEY;

    const usedKeys: string[] = [];

    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const headers = init?.headers as Record<string, string>;
      const key = headers?.["x-goog-api-key"] || "";
      usedKeys.push(key);

      if (key === "mock-invalid-key") {
        return createMockResponse(401, { error: { message: "API key not valid" } });
      }
      return createMockResponse(200, {
        candidates: [{ content: { parts: [{ text: '{"success":true}' }] } }],
      });
    }) as any;

    const result = await callGeminiReconciliationDetailed("Test prompt");
    assert.equal(result.rawText, '{"success":true}');
    assert.equal(result.attempt, 2);
    assert.deepEqual(usedKeys, ["mock-invalid-key", "mock-valid-key"]);
  });

  // 8. All credentials fail
  test("8. All credentials fail: throws structured error", async () => {
    process.env.GEMINI_API_KEY_1 = "mock-key-1";
    process.env.GEMINI_API_KEY_2 = "mock-key-2";
    process.env.GEMINI_TOTAL_BUDGET_MS = "10000";
    process.env.GEMINI_MIN_FAILOVER_BUDGET_MS = "1000";
    delete process.env.GEMINI_API_KEY;

    globalThis.fetch = (async () => {
      return createMockResponse(429, { error: { message: "Resource has been exhausted" } });
    }) as any;

    await assert.rejects(
      async () => {
        await callGeminiReconciliationDetailed("Test prompt", "gemini-flash-lite-latest");
      },
      (err: any) => {
        assert.ok(err instanceof GeminiError);
        assert.equal(err.code, "UPSTREAM_RATE_LIMIT");
        assert.equal(err.status, 429);
        return true;
      }
    );
  });

  // 9. Cooldown behavior
  test("9. Cooldown behavior: credential enters cooldown and recovers after expiry", () => {
    const pool = new GeminiCredentialPool({
      keys: ["key-1", "key-2"],
      cooldownMs429: 50, // 50ms for test
    });

    pool.recordFailure("cred-1", "rate_limit");
    let eligible = pool.getEligibleCredentials();
    assert.equal(eligible.length, 1);
    assert.equal(eligible[0].id, "cred-2");

    // Wait for cooldown to expire
    return new Promise<void>((resolve) => {
      setTimeout(() => {
        eligible = pool.getEligibleCredentials();
        assert.equal(eligible.length, 2);
        assert.equal(eligible[0].id, "cred-1"); // Recovered to healthy
        resolve();
      }, 70);
    });
  });

  // 10. Healthy credential selection
  test("10. Healthy credential selection: always prioritizes healthy credentials over cooldown", () => {
    const pool = new GeminiCredentialPool({
      keys: ["key-1", "key-2", "key-3"],
      cooldownMsServerErr: 5000,
    });

    pool.recordFailure("cred-1", "transient_server");
    const eligible = pool.getEligibleCredentials();
    assert.equal(eligible[0].id, "cred-2");
    assert.equal(eligible[1].id, "cred-3");
  });

  // 11. No infinite retry loop
  test("11. No infinite retry loop: attempts are strictly bounded by configured keys", async () => {
    process.env.GEMINI_API_KEY_1 = "mock-key-1";
    process.env.GEMINI_API_KEY_2 = "mock-key-2";
    process.env.GEMINI_TOTAL_BUDGET_MS = "15000";
    process.env.GEMINI_MIN_FAILOVER_BUDGET_MS = "2000";
    delete process.env.GEMINI_API_KEY;

    let totalCalls = 0;
    globalThis.fetch = (async () => {
      totalCalls++;
      return createMockResponse(500, { error: { message: "Internal Server Error" } });
    }) as any;

    await assert.rejects(async () => {
      await callGeminiReconciliationDetailed("Test prompt", "gemini-flash-lite-latest");
    });

    // 2 credentials * 4 candidate models = max 8 calls
    assert.ok(totalCalls <= 8);
    assert.ok(totalCalls >= 2);
  });

  // 12. Total request budget
  test("12. Total request budget: halts failover when remaining budget is below threshold", async () => {
    process.env.GEMINI_API_KEY_1 = "mock-key-1";
    process.env.GEMINI_API_KEY_2 = "mock-key-2";
    process.env.GEMINI_API_KEY_3 = "mock-key-3";
    process.env.GEMINI_TOTAL_BUDGET_MS = "300";
    process.env.GEMINI_PRIMARY_TIMEOUT_MS = "250";
    process.env.GEMINI_MIN_FAILOVER_BUDGET_MS = "200"; // 300 - 250 = 50 < 200
    delete process.env.GEMINI_API_KEY;

    let callCount = 0;
    globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
      callCount++;
      return new Promise((_, reject) => {
        init?.signal?.addEventListener("abort", () => {
          const err = new Error("The operation was aborted");
          err.name = "AbortError";
          reject(err);
        });
      });
    }) as any;

    await assert.rejects(async () => {
      await callGeminiReconciliationDetailed("Test prompt");
    });

    assert.equal(callCount, 1, "Must not attempt next credential when budget is exhausted");
  });

  // 13. Model fallback interaction
  test("13. Model fallback interaction: exhausts credentials on primary model before model fallback", async () => {
    process.env.GEMINI_API_KEY_1 = "mock-key-1";
    process.env.GEMINI_API_KEY_2 = "mock-key-2";
    delete process.env.GEMINI_API_KEY;

    const callTrace: { model: string; key: string }[] = [];

    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const headers = init?.headers as Record<string, string>;
      const key = headers?.["x-goog-api-key"] || "";
      const model = url.split("/models/")[1]?.split(":")[0] || "";

      callTrace.push({ model, key });

      // Both keys fail on primary model gemini-flash-lite-latest
      if (model === "gemini-flash-lite-latest") {
        return createMockResponse(503, { error: { message: "High demand spike" } });
      }

      // Success on fallback model
      return createMockResponse(200, {
        candidates: [{ content: { parts: [{ text: '{"fallback":true}' }] } }],
      });
    }) as any;

    const result = await callGeminiReconciliationDetailed("Test prompt", "gemini-flash-lite-latest");
    assert.equal(result.rawText, '{"fallback":true}');
    assert.equal(result.fallbackUsed, true);

    // Verify call sequence: cred1 (model 1) -> cred2 (model 1) -> fallback model!
    assert.equal(callTrace[0].model, "gemini-flash-lite-latest");
    assert.equal(callTrace[0].key, "mock-key-1");
    assert.equal(callTrace[1].model, "gemini-flash-lite-latest");
    assert.equal(callTrace[1].key, "mock-key-2");
    assert.notEqual(callTrace[2].model, "gemini-flash-lite-latest");
  });

  // 14. Streaming failure followed by successful failover
  test("14. Streaming failure before output followed by successful failover", async () => {
    process.env.GEMINI_API_KEY_1 = "mock-key-1";
    process.env.GEMINI_API_KEY_2 = "mock-key-2";
    delete process.env.GEMINI_API_KEY;

    const usedKeys: string[] = [];
    const receivedChunks: string[] = [];

    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const headers = init?.headers as Record<string, string>;
      const key = headers?.["x-goog-api-key"] || "";
      usedKeys.push(key);

      if (key === "mock-key-1") {
        return createMockResponse(429, { error: { message: "Rate limit reached" } });
      }

      // Key 2 succeeds with streaming chunks
      return createMockResponse(200, {});
    }) as any;

    const result = await callGeminiReconciliationStream({
      userPrompt: "Test prompt",
      onChunk: (chunk) => {
        receivedChunks.push(chunk.text);
      },
    });

    assert.equal(result.rawText, '{"mock":"ok"}');
    assert.equal(result.attempt, 2);
    assert.deepEqual(usedKeys, ["mock-key-1", "mock-key-2"]);
    assert.equal(receivedChunks.length, 1);
  });

  // 15. Partial stream is discarded before retry (no corrupted text leakage)
  test("15. Partial stream interruption throws without failover to prevent corruption", async () => {
    process.env.GEMINI_API_KEY_1 = "mock-key-1";
    process.env.GEMINI_API_KEY_2 = "mock-key-2";
    delete process.env.GEMINI_API_KEY;

    globalThis.fetch = (async () => {
      return {
        ok: true,
        status: 200,
        headers: new Headers(),
        body: {
          getReader: () => {
            let count = 0;
            return {
              read: async () => {
                if (count === 0) {
                  count++;
                  // Emit 1 chunk then simulate socket break
                  const chunk = `data: ${JSON.stringify({
                    candidates: [{ content: { parts: [{ text: '{"partial":' }] } }],
                  })}\n\n`;
                  return { done: false, value: new TextEncoder().encode(chunk) };
                }
                throw new Error("Socket connection abruptly terminated by peer");
              },
              cancel: async () => {},
            };
          },
        },
      };
    }) as any;

    await assert.rejects(
      async () => {
        await callGeminiReconciliationStream({
          userPrompt: "Test prompt",
          onChunk: () => {},
        });
      },
      (err: any) => {
        assert.ok(err instanceof GeminiError);
        assert.equal(err.code, "UPSTREAM_STREAM_INTERRUPTED");
        return true;
      }
    );
  });

  // 16. API keys never appear in logs
  test("16. API keys never appear in logs during failover", async () => {
    const SECRET_KEY_1 = "AIzaSySecretKeyOneForTesting1234567";
    const SECRET_KEY_2 = "AIzaSySecretKeyTwoForTesting1234567";

    process.env.GEMINI_API_KEY_1 = SECRET_KEY_1;
    process.env.GEMINI_API_KEY_2 = SECRET_KEY_2;
    delete process.env.GEMINI_API_KEY;

    const loggedLines: string[] = [];
    const originalLog = console.log;
    console.log = (...args: any[]) => {
      loggedLines.push(args.map(String).join(" "));
    };

    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const headers = init?.headers as Record<string, string>;
      const key = headers?.["x-goog-api-key"] || "";
      if (key === SECRET_KEY_1) {
        return createMockResponse(429, { error: { message: `Quota exhausted for ${SECRET_KEY_1}` } });
      }
      return createMockResponse(200, {
        candidates: [{ content: { parts: [{ text: '{"ok":true}' }] } }],
      });
    }) as any;

    try {
      await callGeminiReconciliationDetailed("Test prompt");
    } finally {
      console.log = originalLog;
    }

    const allLogs = loggedLines.join("\n");
    assert.ok(!allLogs.includes(SECRET_KEY_1), "Secret key 1 leaked in logs!");
    assert.ok(!allLogs.includes(SECRET_KEY_2), "Secret key 2 leaked in logs!");
    assert.equal(
      sanitizeLogMessage(`Upstream token: ${SECRET_KEY_1}`),
      "Upstream token: [REDACTED_API_KEY]"
    );
  });

  // 17. Existing GEMINI_API_KEY compatibility
  test("17. Existing GEMINI_API_KEY compatibility: loads as credential 1 when numbered keys absent", () => {
    delete process.env.GEMINI_API_KEY_1;
    delete process.env.GEMINI_API_KEY_2;
    delete process.env.GEMINI_API_KEY_3;
    process.env.GEMINI_API_KEY = "legacy-single-key";

    const env = getServerEnv();
    assert.equal(env.GEMINI_API_KEY, "legacy-single-key");
    assert.deepEqual(env.GEMINI_API_KEYS, ["legacy-single-key"]);

    const pool = new GeminiCredentialPool({ keys: env.GEMINI_API_KEYS });
    assert.equal(pool.size(), 1);
    assert.equal(pool.getAllCredentials()[0].apiKey, "legacy-single-key");
  });

  // 18. Missing credential configuration
  test("18. Missing credential configuration: throws descriptive error", () => {
    delete process.env.GEMINI_API_KEY_1;
    delete process.env.GEMINI_API_KEY_2;
    delete process.env.GEMINI_API_KEY_3;
    delete process.env.GEMINI_API_KEY;

    assert.throws(
      () => getServerEnv(),
      /Missing or invalid GEMINI_API_KEY/
    );
  });

  // 19. Duplicate credential configuration
  test("19. Duplicate credential configuration: deduplicates identical keys", () => {
    process.env.GEMINI_API_KEY_1 = "duplicate-key";
    process.env.GEMINI_API_KEY_2 = "duplicate-key";
    process.env.GEMINI_API_KEY_3 = "unique-key";
    delete process.env.GEMINI_API_KEY;

    const env = getServerEnv();
    assert.deepEqual(env.GEMINI_API_KEYS, ["duplicate-key", "unique-key"]);

    const pool = new GeminiCredentialPool({ keys: env.GEMINI_API_KEYS });
    assert.equal(pool.size(), 2);
  });

  // 20. Existing reconciliation tests remain unchanged
  test("20. Existing reconciliation contract: returns structured result with usage metadata", async () => {
    process.env.GEMINI_API_KEY_1 = "mock-key";
    delete process.env.GEMINI_API_KEY;

    globalThis.fetch = (async () => {
      return createMockResponse(200, {
        candidates: [{ content: { parts: [{ text: '{"summary":{"overallTone":"Direct"}}' }] } }],
        usageMetadata: {
          promptTokenCount: 150,
          candidatesTokenCount: 300,
          totalTokenCount: 450,
        },
      });
    }) as any;

    const result = await callGeminiReconciliationDetailed("Test prompt");
    assert.equal(result.usageMetadata?.totalTokenCount, 450);
    assert.equal(result.attempt, 1);
    assert.equal(result.fallbackUsed, false);
  });

  // 21. Empty and whitespace-only env variables are safely ignored
  test("21. Empty and whitespace-only env variables are safely ignored", () => {
    process.env.GEMINI_API_KEY_1 = "key-alpha";
    process.env.GEMINI_API_KEY_2 = "";
    process.env.GEMINI_API_KEY_3 = "   ";
    process.env.GEMINI_API_KEY_4 = "key-delta";
    delete process.env.GEMINI_API_KEY_5;
    delete process.env.GEMINI_API_KEY;

    const env = getServerEnv();
    assert.deepEqual(env.GEMINI_API_KEYS, ["key-alpha", "key-delta"]);
    assert.equal(env.GEMINI_API_KEY, "key-alpha");
  });

  // 22. Numbered credentials take precedence over legacy GEMINI_API_KEY
  test("22. Numbered credentials take precedence over legacy GEMINI_API_KEY", () => {
    process.env.GEMINI_API_KEY_1 = "numbered-primary";
    process.env.GEMINI_API_KEY_2 = "numbered-secondary";
    process.env.GEMINI_API_KEY = "legacy-to-ignore";

    const env = getServerEnv();
    assert.deepEqual(env.GEMINI_API_KEYS, ["numbered-primary", "numbered-secondary"]);
    assert.equal(env.GEMINI_API_KEY, "numbered-primary");
  });
});
