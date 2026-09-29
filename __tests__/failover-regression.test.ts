import test from "node:test";
import assert from "node:assert/strict";
import { callGeminiReconciliation, GeminiError } from "../lib/gemini";

// Helper to create mock responses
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
  };
}

test("Regression Suite: Multi-Model Failover & Timeout Control Flow", async (t) => {
  const originalFetch = globalThis.fetch;
  const originalEnv = { ...process.env };

  t.afterEach(() => {
    globalThis.fetch = originalFetch;
    process.env = { ...originalEnv };
  });

  await t.test("Case A: Primary model success on attempt 1", async () => {
    process.env.GEMINI_API_KEY = "test-key-mock";
    process.env.GEMINI_MODEL = "mock-primary-model";

    const calls: { url: string; attempt: number }[] = [];

    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      calls.push({ url, attempt: calls.length + 1 });
      return createMockResponse(200, {
        candidates: [{ content: { parts: [{ text: '{"result":"primary_ok"}' }] } }],
      });
    }) as any;

    const result = await callGeminiReconciliation("User test prompt");
    assert.equal(result, '{"result":"primary_ok"}');
    assert.equal(calls.length, 1);
    assert.ok(calls[0].url.includes("mock-primary-model"));
  });

  await t.test("Case B: Primary model timeout directly without failover when budget exhausted", async () => {
    process.env.GEMINI_API_KEY = "test-key-mock";
    process.env.GEMINI_MODEL = "mock-primary-model";
    // Budget configuration where timeout leaves insufficient budget for failover
    process.env.GEMINI_TOTAL_BUDGET_MS = "200";
    process.env.GEMINI_PRIMARY_TIMEOUT_MS = "100";
    process.env.GEMINI_MIN_FAILOVER_BUDGET_MS = "150"; // 200 - 100 = 100 < 150

    const calls: string[] = [];

    globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
      calls.push(String(input));
      return new Promise((_, reject) => {
        const signal = init?.signal;
        if (signal?.aborted) {
          const err = new Error("The operation was aborted");
          err.name = "AbortError";
          reject(err);
          return;
        }
        signal?.addEventListener("abort", () => {
          const err = new Error("The operation was aborted");
          err.name = "AbortError";
          reject(err);
        });
      });
    }) as any;

    await assert.rejects(
      async () => {
        await callGeminiReconciliation("User test prompt");
      },
      (err: any) => {
        assert.ok(err instanceof GeminiError);
        assert.equal(err.code, "UPSTREAM_TIMEOUT");
        assert.equal(err.status, 504);
        assert.equal(err.category, "timeout");
        return true;
      }
    );

    assert.equal(calls.length, 1, "Should not attempt fallback when remaining budget is below threshold");
  });

  await t.test("Case C: Primary retryable server failure (503) -> Failover success", async () => {
    process.env.GEMINI_API_KEY = "test-key-mock";
    process.env.GEMINI_MODEL = "mock-primary-503";
    process.env.GEMINI_TOTAL_BUDGET_MS = "5000";
    process.env.GEMINI_PRIMARY_TIMEOUT_MS = "2000";
    process.env.GEMINI_MIN_FAILOVER_BUDGET_MS = "1000";

    const calls: string[] = [];

    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      calls.push(url);
      if (calls.length === 1) {
        return createMockResponse(503, {
          error: { message: "High demand spike on primary" },
        });
      }
      return createMockResponse(200, {
        candidates: [{ content: { parts: [{ text: '{"result":"fallback_503_recovered"}' }] } }],
      });
    }) as any;

    const result = await callGeminiReconciliation("User test prompt");
    assert.equal(result, '{"result":"fallback_503_recovered"}');
    assert.equal(calls.length, 2, "Must fail over to candidate #2 on 503");
    assert.ok(calls[0].includes("mock-primary-503"));
    assert.ok(!calls[1].includes("mock-primary-503"), "Second call must target fallback candidate");
  });

  await t.test("Case D: Primary rate-limit failure (429) -> Failover success", async () => {
    process.env.GEMINI_API_KEY = "test-key-mock";
    process.env.GEMINI_MODEL = "mock-primary-429";
    process.env.GEMINI_TOTAL_BUDGET_MS = "8000";
    process.env.GEMINI_PRIMARY_TIMEOUT_MS = "2000";
    process.env.GEMINI_MIN_FAILOVER_BUDGET_MS = "1000";

    const calls: string[] = [];

    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      calls.push(url);
      if (calls.length === 1) {
        return createMockResponse(429, {
          error: { message: "Resource exhausted, retry in 1s" },
        });
      }
      return createMockResponse(200, {
        candidates: [{ content: { parts: [{ text: '{"result":"fallback_429_recovered"}' }] } }],
      });
    }) as any;

    const result = await callGeminiReconciliation("User test prompt");
    assert.equal(result, '{"result":"fallback_429_recovered"}');
    assert.equal(calls.length, 2, "Must fail over to candidate #2 on 429");
  });

  await t.test("Case E: CRITICAL REGRESSION — Primary TIMEOUT -> Fallback model -> SUCCESS", async () => {
    process.env.GEMINI_API_KEY = "test-key-mock";
    process.env.GEMINI_MODEL = "mock-stalling-primary";
    // Realistic micro-budget simulating 14s primary / 12s fallback
    process.env.GEMINI_TOTAL_BUDGET_MS = "600";
    process.env.GEMINI_PRIMARY_TIMEOUT_MS = "120";
    process.env.GEMINI_MIN_FAILOVER_BUDGET_MS = "100";

    const calls: { url: string; attempt: number }[] = [];

    globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      calls.push({ url, attempt: calls.length + 1 });

      if (calls.length === 1) {
        // Attempt 1: Simulate hanging network call that times out via AbortController
        return new Promise((_, reject) => {
          const signal = init?.signal;
          if (signal?.aborted) {
            const err = new Error("The operation was aborted");
            err.name = "AbortError";
            reject(err);
            return;
          }
          signal?.addEventListener("abort", () => {
            const err = new Error("The operation was aborted");
            err.name = "AbortError";
            reject(err);
          });
        });
      }

      // Attempt 2: Fallback model succeeds immediately
      return Promise.resolve(
        createMockResponse(200, {
          candidates: [{ content: { parts: [{ text: '{"result":"failover_after_timeout_success"}' }] } }],
        })
      );
    }) as any;

    const startTime = performance.now();
    const result = await callGeminiReconciliation("User test prompt");
    const duration = performance.now() - startTime;

    assert.equal(result, '{"result":"failover_after_timeout_success"}');
    assert.equal(calls.length, 2, "CRITICAL: Attempt 2 must be invoked when attempt 1 times out!");
    assert.ok(calls[0].url.includes("mock-stalling-primary"), "Attempt 1 must be primary model");
    assert.ok(!calls[1].url.includes("mock-stalling-primary"), "Attempt 2 must be fallback model");
    assert.ok(duration >= 110, "Duration must reflect primary timeout before fallback execution");
  });

  await t.test("Case F: All candidate models unavailable -> Throws appropriate terminal error", async () => {
    process.env.GEMINI_API_KEY = "test-key-mock";
    process.env.GEMINI_MODEL = "mock-all-fail";
    process.env.GEMINI_TOTAL_BUDGET_MS = "10000";
    process.env.GEMINI_PRIMARY_TIMEOUT_MS = "1000";
    process.env.GEMINI_MIN_FAILOVER_BUDGET_MS = "500";

    const calls: string[] = [];

    globalThis.fetch = (async (input: RequestInfo | URL) => {
      calls.push(String(input));
      return createMockResponse(503, {
        error: { message: "Service unavailable across all clusters" },
      });
    }) as any;

    await assert.rejects(
      async () => {
        await callGeminiReconciliation("User test prompt");
      },
      (err: any) => {
        assert.ok(err instanceof GeminiError);
        assert.equal(err.status, 503);
        assert.equal(err.retryable, true);
        assert.equal(err.category, "server_error");
        return true;
      }
    );

    assert.ok(calls.length >= 2, "Must attempt multiple candidate models before failing");
  });

  await t.test("Case G: Total budget exhaustion across multiple attempts", async () => {
    process.env.GEMINI_API_KEY = "test-key-mock";
    process.env.GEMINI_MODEL = "mock-exhaust-1";
    // Total budget 250ms, primary timeout 150ms, min failover 150ms -> remaining 100ms < 150ms threshold
    process.env.GEMINI_TOTAL_BUDGET_MS = "250";
    process.env.GEMINI_PRIMARY_TIMEOUT_MS = "150";
    process.env.GEMINI_MIN_FAILOVER_BUDGET_MS = "150";

    const calls: string[] = [];

    globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
      calls.push(String(input));
      return new Promise((_, reject) => {
        const signal = init?.signal;
        signal?.addEventListener("abort", () => {
          const err = new Error("The operation was aborted");
          err.name = "AbortError";
          reject(err);
        });
      });
    }) as any;

    await assert.rejects(
      async () => {
        await callGeminiReconciliation("User test prompt");
      },
      (err: any) => {
        assert.ok(err instanceof GeminiError);
        assert.equal(err.code, "UPSTREAM_TIMEOUT");
        assert.equal(err.status, 504);
        assert.equal(err.category, "timeout");
        return true;
      }
    );

    assert.equal(calls.length, 1, "Budget exhaustion must prevent futile attempts");
  });
});
