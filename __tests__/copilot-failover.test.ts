import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { callGeminiCopilotStream } from "../lib/copilot/stream";
import { GeminiError } from "../lib/gemini";
import { setCredentialPoolForTesting } from "../lib/gemini/credentialPool";
import { NextRequest } from "next/server";
import { POST } from "../app/api/copilot/route";

describe("Copilot Gemini Streaming & Failover Invariants", () => {
  test("immediately rejects aborted signal without initiating network call", async () => {
    const controller = new AbortController();
    controller.abort();

    await assert.rejects(
      async () => {
        await callGeminiCopilotStream({
          systemInstruction: "test",
          contents: [{ role: "user", parts: [{ text: "hello" }] }],
          signal: controller.signal,
          onChunk: () => {},
        });
      },
      (err: any) => {
        return err.name === "AbortError";
      }
    );
  });

  test("route boundary rejects disallowed model ID with 400 INVALID_MODEL_ID", async () => {
    const req = new NextRequest("http://localhost:3000/api/copilot", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message: "What is conflicting?",
        conversation: [],
        reconciliationContext: {
          summary: {
            overallTone: "Clear",
            keyTakeaway: "Summary",
            totalMessagesAnalyzed: 1,
            conflictCount: 0,
            ambiguityCount: 0,
            requirementCount: 1,
            tensionCount: 0,
            duplicateCount: 0,
          },
          requirements: [],
          conflicts: [],
          tensions: [],
          ambiguities: [],
          duplicates: [],
          changedInstructions: [],
          clarifications: [],
        },
        model: "unsupported-model-v99",
      }),
    });

    const res = await POST(req);
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.equal(body.code, "INVALID_MODEL_ID");
    assert.ok(body.error.includes("not in the allowed models list"));
  });

  test("model fallback: advances from unavailable model (404) to next fallback candidate", async () => {
    const originalFetch = globalThis.fetch;
    const prevKey = process.env.GEMINI_API_KEY_1;
    process.env.GEMINI_API_KEY_1 = "test-mock-key";
    setCredentialPoolForTesting(null);

    const attemptedModels: string[] = [];

    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      const match = url.match(/models\/([^:]+):streamGenerateContent/);
      const model = match ? match[1] : "unknown";
      attemptedModels.push(model);

      if (attemptedModels.length === 1) {
        // First model returns 404 model not found
        return {
          ok: false,
          status: 404,
          statusText: "Not Found",
          headers: new Headers({ "content-type": "application/json" }),
          text: async () =>
            JSON.stringify({ error: { message: "models/gemini-3.6-flash is not found" } }),
        };
      }

      // Fallback model returns successful SSE stream
      const sseText = `data: ${JSON.stringify({
        candidates: [{ content: { parts: [{ text: "Fallback response received." }] } }],
      })}\n\n`;

      return {
        ok: true,
        status: 200,
        statusText: "OK",
        headers: new Headers({ "content-type": "text/event-stream" }),
        body: {
          getReader: () => {
            let done = false;
            return {
              read: async () => {
                if (!done) {
                  done = true;
                  return { done: false, value: new TextEncoder().encode(sseText) };
                }
                return { done: true, value: undefined };
              },
              cancel: async () => {},
            };
          },
        },
      };
    }) as any;

    try {
      const result = await callGeminiCopilotStream({
        systemInstruction: "test instruction",
        contents: [{ role: "user", parts: [{ text: "hello" }] }],
        requestedModel: "gemini-3.6-flash",
        onChunk: () => {},
      });

      assert.equal(result.fallbackUsed, true);
      assert.ok(attemptedModels.length >= 2, "Should attempt at least 2 models during failover");
      assert.equal(result.rawText, "Fallback response received.");
    } finally {
      globalThis.fetch = originalFetch;
      if (prevKey) {
        process.env.GEMINI_API_KEY_1 = prevKey;
      } else {
        delete process.env.GEMINI_API_KEY_1;
      }
      setCredentialPoolForTesting(null);
    }
  });
});
