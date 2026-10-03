import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { setCredentialPoolForTesting } from "../lib/gemini/credentialPool";
import { callGeminiReconciliationDetailed, callGeminiReconciliationStream } from "../lib/gemini";
import { NextRequest } from "next/server";
import { POST } from "../app/api/reconcile/route";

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
                candidates: [
                  {
                    content: {
                      parts: [
                        {
                          text: JSON.stringify({
                            summary: {
                              overallTone: "Constructive",
                              keyTakeaway: "Integrations test summary",
                              totalMessagesAnalyzed: 1,
                              conflictCount: 0,
                              ambiguityCount: 0,
                              requirementCount: 1,
                            },
                            requirements: [
                              {
                                id: "req-1",
                                title: "Update hero banner",
                                description: "Make hero banner darker",
                                category: "Design",
                                priority: "medium",
                                complexity: "quick_fix",
                                evidence: [{ messageIndex: 1, quote: "Make hero banner darker" }],
                              },
                            ],
                            conflicts: [],
                            duplicates: [],
                            ambiguities: [],
                            clientRevisionBriefMarkdown: "# Revision Brief",
                          }),
                        },
                      ],
                    },
                  },
                ],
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

describe("Credential Failover Controlled Integration Tests", () => {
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

  test("Integration Test 1: credential 1 (429) -> credential 2 (success)", async () => {
    process.env.GEMINI_API_KEY_1 = "mock-cred-1";
    process.env.GEMINI_API_KEY_2 = "mock-cred-2";
    delete process.env.GEMINI_API_KEY;

    const usedKeys: string[] = [];

    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const headers = init?.headers as Record<string, string>;
      const key = headers?.["x-goog-api-key"] || "";
      usedKeys.push(key);

      if (key === "mock-cred-1") {
        return createMockResponse(429, { error: { message: "Quota exceeded on project 1" } });
      }

      return createMockResponse(200, {
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    summary: {
                      overallTone: "Constructive",
                      keyTakeaway: "Successful failover",
                      totalMessagesAnalyzed: 1,
                      conflictCount: 0,
                      ambiguityCount: 0,
                      requirementCount: 1,
                    },
                    requirements: [
                      {
                        id: "req-1",
                        title: "Header design",
                        description: "Update header font size",
                        category: "Design",
                        priority: "medium",
                        complexity: "quick_fix",
                        evidence: [{ messageIndex: 1, quote: "Update header font size" }],
                      },
                    ],
                    conflicts: [],
                    duplicates: [],
                    ambiguities: [],
                    clientRevisionBriefMarkdown: "# Revision Brief",
                  }),
                },
              ],
            },
          },
        ],
      });
    }) as any;

    const req = new NextRequest("http://localhost:3000/api/reconcile", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-for": "192.168.10.1",
      },
      body: JSON.stringify({
        rawFeedback: "Please update the header font size to 24px across the board.",
      }),
    });

    const res = await POST(req);
    assert.equal(res.status, 200);

    const body = await res.json();
    assert.equal(body.meta.fallbackUsed, false); // Same primary model was used!
    assert.deepEqual(usedKeys, ["mock-cred-1", "mock-cred-2"]);
    assert.equal(body.requirements.length, 1);
  });

  test("Integration Test 2: credential 1 (timeout) -> credential 2 (503) -> credential 3 (success within total budget)", async () => {
    process.env.GEMINI_API_KEY_1 = "mock-cred-1";
    process.env.GEMINI_API_KEY_2 = "mock-cred-2";
    process.env.GEMINI_API_KEY_3 = "mock-cred-3";
    process.env.GEMINI_TOTAL_BUDGET_MS = "10000";
    process.env.GEMINI_PRIMARY_TIMEOUT_MS = "150";
    process.env.GEMINI_MIN_FAILOVER_BUDGET_MS = "500";
    delete process.env.GEMINI_API_KEY;

    const usedKeys: string[] = [];

    globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
      const headers = init?.headers as Record<string, string>;
      const key = headers?.["x-goog-api-key"] || "";
      usedKeys.push(key);

      if (key === "mock-cred-1") {
        return new Promise((_, reject) => {
          init?.signal?.addEventListener("abort", () => {
            const err = new Error("The operation was aborted");
            err.name = "AbortError";
            reject(err);
          });
        });
      }

      if (key === "mock-cred-2") {
        return Promise.resolve(
          createMockResponse(503, { error: { message: "High demand spike on project 2" } })
        );
      }

      // Credential 3 succeeds
      return Promise.resolve(
        createMockResponse(200, {
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      summary: {
                        overallTone: "Constructive",
                        keyTakeaway: "3-credential cascade success",
                        totalMessagesAnalyzed: 1,
                        conflictCount: 0,
                        ambiguityCount: 0,
                        requirementCount: 1,
                      },
                      requirements: [
                        {
                          id: "req-1",
                          title: "Color alignment",
                          description: "Use slate 900",
                          category: "Styling",
                          priority: "low",
                          complexity: "quick_fix",
                          evidence: [{ messageIndex: 1, quote: "Use slate 900" }],
                        },
                      ],
                      conflicts: [],
                      duplicates: [],
                      ambiguities: [],
                      clientRevisionBriefMarkdown: "# Revision Brief",
                    }),
                  },
                ],
              },
            },
          ],
        })
      );
    }) as any;

    const req = new NextRequest("http://localhost:3000/api/reconcile", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-for": "192.168.10.2",
      },
      body: JSON.stringify({
        rawFeedback: "Please make the card background use slate 900 instead of pure black.",
      }),
    });

    const res = await POST(req);
    assert.equal(res.status, 200);

    const body = await res.json();
    assert.deepEqual(usedKeys, ["mock-cred-1", "mock-cred-2", "mock-cred-3"]);
    assert.equal(body.requirements[0].title, "Color alignment");
  });
});
