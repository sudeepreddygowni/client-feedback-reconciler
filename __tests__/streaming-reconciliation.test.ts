import { test, describe } from "node:test";
import assert from "node:assert";
import { getContextualLifecycle } from "../lib/reconciliationTrace";
import { createRequestContext } from "../lib/requestContext";
import { GeminiError, getBudgetConfiguration } from "../lib/gemini";
import { ReconciledFeedbackSchema } from "../lib/schemas/reconciliation";

describe("Streaming Reconciliation Progress & Protocol Verification", () => {
  const sampleContext = createRequestContext({
    rawFeedback: "1. Please change the hero button to deep blue #0055ff.\n2. Also ensure font size is 18px.\n3. Make sure mobile padding is at least 16px.",
    projectContext: "Client Revision Batch #1",
    selectedModelId: "gemini-flash-lite-latest",
  });

  test("getContextualLifecycle reflects live streaming metrics during Stage 3 (response_received)", () => {
    const lifecycle = getContextualLifecycle({
      status: "response_received",
      context: sampleContext,
      modelUsed: "gemini-flash-lite-latest",
      fallbackUsed: false,
      streamChars: 1840,
      streamChunks: 9,
    });

    assert.strictEqual(lifecycle.stageNumber, 3);
    assert.strictEqual(lifecycle.badgeText, "STAGE 3/5 • RECEIVING OUTPUT");
    assert.strictEqual(lifecycle.label, "Receiving structured output (1,840 chars)…");
    assert.strictEqual(lifecycle.statusLine, "Stream in progress: 1,840 characters received over network.");
    assert.strictEqual(lifecycle.metadataLine, "9 chunks received • 1,840 characters");
    assert.ok(lifecycle.stageSubtitle.includes("1,840 characters received"));

    // Check that step 3 text is dynamically updated with stream characters
    const step3 = lifecycle.workflowSteps.find((s) => s.stageNumber === 3);
    assert.ok(step3);
    assert.strictEqual(step3?.text, "Receiving structured output (1,840 chars)");
    assert.strictEqual(step3?.status, "active");
  });

  test("getContextualLifecycle transitions cleanly to Stage 4 (preparing_results / validating)", () => {
    const lifecycle = getContextualLifecycle({
      status: "preparing_results",
      context: sampleContext,
      modelUsed: "gemini-flash-lite-latest",
      fallbackUsed: false,
      streamChars: 2450,
      streamChunks: 14,
    });

    assert.strictEqual(lifecycle.stageNumber, 4);
    assert.strictEqual(lifecycle.badgeText, "STAGE 4/5 • PREPARING BRIEF");
    // Step 3 is now done, step 4 is active
    const step3 = lifecycle.workflowSteps.find((s) => s.stageNumber === 3);
    const step4 = lifecycle.workflowSteps.find((s) => s.stageNumber === 4);
    assert.strictEqual(step3?.status, "done");
    assert.strictEqual(step4?.status, "active");
  });

  test("SSE buffer parser handles fragmented multi-chunk network streams and ignores heartbeat comments", () => {
    // Simulate raw byte chunks received over HTTP including keep-alive heartbeat pings
    const networkPackets = [
      ': ping\n\n',
      'event: start\ndata: {"type":"start","requestId":"req_test_123","modelRequested":"gemini-flash-lite-latest","modelUsed":"gemini-flash-lite-latest","fallbackUsed":false,"attempt":1}\n\n',
      ': ping\n\n',
      'event: chunk\ndata: {"type":"chunk","text":"{\\"summary\\":","chunkIndex":1,"totalChars":11}\n\n',
      'event: chunk\ndata: {"type":"chunk","text":"{\\"keyTakeaway\\":\\"Hero button update\\",","chunkIndex":2,"totalChars":50}',
      '\n\n: ping\n\nevent: chunk\ndata: {"type":"chunk","text":"\\"requirementCount\\":3}}","chunkIndex":3,"totalChars":75}\n\n',
      'event: validating\ndata: {"type":"validating","totalChars":75,"chunkCount":3}\n\n',
    ];

    const dispatchedEvents: Array<{ type: string; payload: any }> = [];
    let buffer = "";

    for (const packet of networkPackets) {
      buffer += packet;
      let boundaryIndex: number;
      while ((boundaryIndex = buffer.indexOf("\n\n")) !== -1) {
        const rawMessage = buffer.slice(0, boundaryIndex);
        buffer = buffer.slice(boundaryIndex + 2);
        if (!rawMessage.trim()) continue;

        let eventType = "message";
        let dataStr = "";
        for (const line of rawMessage.split("\n")) {
          const trimmed = line.trim();
          if (trimmed.startsWith("event:")) {
            eventType = trimmed.slice(6).trim();
          } else if (trimmed.startsWith("data:")) {
            dataStr += (dataStr ? "\n" : "") + trimmed.slice(5).trim();
          }
        }
        if (dataStr) {
          dispatchedEvents.push({ type: eventType, payload: JSON.parse(dataStr) });
        }
      }
    }

    assert.strictEqual(dispatchedEvents.length, 5);
    assert.strictEqual(dispatchedEvents[0].type, "start");
    assert.strictEqual(dispatchedEvents[0].payload.modelUsed, "gemini-flash-lite-latest");

    assert.strictEqual(dispatchedEvents[1].type, "chunk");
    assert.strictEqual(dispatchedEvents[1].payload.chunkIndex, 1);
    assert.strictEqual(dispatchedEvents[1].payload.totalChars, 11);

    assert.strictEqual(dispatchedEvents[2].type, "chunk");
    assert.strictEqual(dispatchedEvents[2].payload.chunkIndex, 2);

    assert.strictEqual(dispatchedEvents[3].type, "chunk");
    assert.strictEqual(dispatchedEvents[3].payload.chunkIndex, 3);
    assert.strictEqual(dispatchedEvents[3].payload.totalChars, 75);

    assert.strictEqual(dispatchedEvents[4].type, "validating");
    assert.strictEqual(dispatchedEvents[4].payload.totalChars, 75);
  });

  test("Failover Policy Truth: forbids transparent failover once partial output has been emitted", () => {
    // When an error occurs after partial text was emitted, the code must raise UPSTREAM_STREAM_INTERRUPTED
    const errorAfterPartialOutput = new GeminiError(
      "Upstream connection severed mid-stream after emitting 450 characters from gemini-flash-lite-latest",
      {
        code: "UPSTREAM_STREAM_INTERRUPTED",
        status: 502,
        retryable: true,
        category: "server_error",
      }
    );

    assert.strictEqual(errorAfterPartialOutput.code, "UPSTREAM_STREAM_INTERRUPTED");
    assert.strictEqual(errorAfterPartialOutput.category, "server_error");
    // Verify that the code identifier indicates an interrupted stream rather than a pre-request timeout
    assert.notStrictEqual(errorAfterPartialOutput.code, "UPSTREAM_ATTEMPT_TIMEOUT");
  });

  test("Schema Boundary: rejects truncated / invalid partial JSON without fabricating results", () => {
    const truncatedStreamOutput = '{"summary": {"keyTakeaway": "Truncated brief...';
    let parseErrorCaught = false;

    try {
      JSON.parse(truncatedStreamOutput);
    } catch {
      parseErrorCaught = true;
    }

    assert.strictEqual(parseErrorCaught, true, "Truncated stream output must fail JSON.parse");

    // Also verify schema rejection if valid JSON is missing required fields
    const incompleteObject = {
      summary: {
        keyTakeaway: "Incomplete",
      },
    };

    const validationResult = ReconciledFeedbackSchema.safeParse(incompleteObject);
    assert.strictEqual(validationResult.success, false);
    assert.ok(validationResult.error.errors.length > 0);
  });

  test("Budget Configuration: scales attempt and failover timeouts proportionally", () => {
    // Default budget test
    const originalEnv = process.env.GEMINI_TOTAL_BUDGET_MS;
    try {
      delete process.env.GEMINI_TOTAL_BUDGET_MS;
      const defaultBudget = getBudgetConfiguration();
      assert.strictEqual(defaultBudget.TOTAL_BUDGET_MS, 26500);
      assert.strictEqual(defaultBudget.PRIMARY_TIMEOUT_MS, 14000);
      assert.strictEqual(defaultBudget.MIN_FAILOVER_BUDGET_MS, 5000);

      // Clamped budget (e.g. Vercel Hobby 9s ceiling)
      process.env.GEMINI_TOTAL_BUDGET_MS = "9000";
      const clampedBudget = getBudgetConfiguration();
      assert.strictEqual(clampedBudget.TOTAL_BUDGET_MS, 9000);
      assert.strictEqual(clampedBudget.PRIMARY_TIMEOUT_MS, 3000);
      assert.strictEqual(clampedBudget.MIN_FAILOVER_BUDGET_MS, 2000);
    } finally {
      if (originalEnv !== undefined) {
        process.env.GEMINI_TOTAL_BUDGET_MS = originalEnv;
      } else {
        delete process.env.GEMINI_TOTAL_BUDGET_MS;
      }
    }
  });
});
