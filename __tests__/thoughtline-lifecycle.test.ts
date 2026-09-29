import { test, describe } from "node:test";
import assert from "node:assert";
import { getDynamicTraceSteps, getProcessingLifecycle } from "../lib/reconciliationTrace";
import { ReconciledFeedback } from "../lib/schemas/reconciliation";

describe("ThoughtLine Dynamic Lifecycle & Grounded Steps", () => {
  test("generates truthful trace steps for fixture with all positive counts", () => {
    const summary: ReconciledFeedback["summary"] = {
      keyTakeaway: "Clear revisions",
      overallTone: "Constructive",
      requirementCount: 9,
      conflictCount: 2,
      tensionCount: 1,
      duplicateCount: 1,
      ambiguityCount: 1,
      totalMessagesAnalyzed: 10,
    };

    const steps = getDynamicTraceSteps(summary);

    assert.deepStrictEqual(steps, [
      "9 requirements identified",
      "2 conflicts surfaced",
      "1 stylistic tension identified",
      "1 duplicate grouped",
      "1 ambiguity flagged",
    ]);
  });

  test("naturally omits categories that have zero counts rather than inventing content", () => {
    const summary: ReconciledFeedback["summary"] = {
      keyTakeaway: "Only direct requirements",
      overallTone: "Direct",
      requirementCount: 5,
      conflictCount: 0,
      tensionCount: 0,
      duplicateCount: 0,
      ambiguityCount: 0,
      totalMessagesAnalyzed: 5,
    };

    const steps = getDynamicTraceSteps(summary);

    // Only requirements should be present
    assert.deepStrictEqual(steps, [
      "5 requirements identified",
    ]);
  });

  test("handles singular pluralization accurately for single items", () => {
    const summary: ReconciledFeedback["summary"] = {
      keyTakeaway: "Single items",
      overallTone: "Neutral",
      requirementCount: 1,
      conflictCount: 1,
      tensionCount: 1,
      duplicateCount: 1,
      ambiguityCount: 1,
      totalMessagesAnalyzed: 2,
    };

    const steps = getDynamicTraceSteps(summary);

    assert.deepStrictEqual(steps, [
      "1 requirement identified",
      "1 conflict surfaced",
      "1 stylistic tension identified",
      "1 duplicate grouped",
      "1 ambiguity flagged",
    ]);
  });

  test("handles plural pluralization accurately for multiple items", () => {
    const summary: ReconciledFeedback["summary"] = {
      keyTakeaway: "Multiple items",
      overallTone: "Complex",
      requirementCount: 12,
      conflictCount: 3,
      tensionCount: 2,
      duplicateCount: 4,
      ambiguityCount: 2,
      totalMessagesAnalyzed: 15,
    };

    const steps = getDynamicTraceSteps(summary);

    assert.deepStrictEqual(steps, [
      "12 requirements identified",
      "3 conflicts surfaced",
      "2 stylistic tensions identified",
      "4 duplicates grouped",
      "2 ambiguities flagged",
    ]);
  });

  test("RECONCILIATION_WORKFLOW_STAGES: contains the 5 verified architectural stages in exact order", () => {
    const { RECONCILIATION_WORKFLOW_STAGES } = require("../lib/reconciliationTrace");
    assert.strictEqual(RECONCILIATION_WORKFLOW_STAGES.length, 5);
    assert.strictEqual(RECONCILIATION_WORKFLOW_STAGES[0].name, "Feedback received");
    assert.strictEqual(RECONCILIATION_WORKFLOW_STAGES[1].name, "Sending request / waiting for analysis");
    assert.strictEqual(RECONCILIATION_WORKFLOW_STAGES[2].name, "AI response received");
    assert.strictEqual(RECONCILIATION_WORKFLOW_STAGES[3].name, "Preparing revision brief");
    assert.strictEqual(RECONCILIATION_WORKFLOW_STAGES[4].name, "Results ready");
  });

  test("getProcessingLifecycle: returns distinct label and honest steps during Stage 1 (request_started)", () => {
    const info = getProcessingLifecycle("request_started");
    assert.strictEqual(info.stageNumber, 1);
    assert.strictEqual(info.stageName, "Feedback received");
    assert.strictEqual(info.label, "Receiving feedback batch…");
    assert.strictEqual(info.steps.length, 1);
    assert.notStrictEqual(info.label, info.steps[0]);

    // Workflow steps have 1 active and 4 pending
    assert.strictEqual(info.workflowSteps[0].status, "active");
    assert.strictEqual(info.workflowSteps[1].status, "pending");
    assert.strictEqual(info.workflowSteps[4].status, "pending");
  });

  test("getProcessingLifecycle: returns distinct label and honest steps during Stage 2 (analyzing / request_in_flight)", () => {
    const info = getProcessingLifecycle("request_in_flight");
    assert.strictEqual(info.stageNumber, 2);
    assert.strictEqual(info.stageName, "Sending request / waiting for analysis");
    assert.strictEqual(info.label, "Awaiting upstream model analysis…");
    assert.strictEqual(info.steps.length, 2);
    
    // No repeated header in steps
    for (const step of info.steps) {
      assert.notStrictEqual(info.label, step);
    }

    // Workflow steps: stage 1 is done, stage 2 is active, stages 3-5 are pending
    assert.strictEqual(info.workflowSteps[0].status, "done");
    assert.strictEqual(info.workflowSteps[1].status, "active");
    assert.strictEqual(info.workflowSteps[2].status, "pending");
    assert.strictEqual(info.workflowSteps[3].status, "pending");
    assert.strictEqual(info.workflowSteps[4].status, "pending");

    // Analyzing alias returns same truthful stage 2 info
    const analyzingInfo = getProcessingLifecycle("analyzing");
    assert.strictEqual(analyzingInfo.stageNumber, 2);
    assert.strictEqual(analyzingInfo.label, "Awaiting upstream model analysis…");
  });

  test("getProcessingLifecycle: transitions to Stage 3 when AI response is received (response_received / processing)", () => {
    const info = getProcessingLifecycle("response_received");
    assert.strictEqual(info.stageNumber, 3);
    assert.strictEqual(info.stageName, "AI response received");
    assert.strictEqual(info.label, "AI response received from server…");
    assert.strictEqual(info.steps.length, 3);

    // No repeated header in steps
    for (const step of info.steps) {
      assert.notStrictEqual(info.label, step);
    }

    // Workflow steps: stages 1 & 2 are done, stage 3 is active, stages 4 & 5 are pending
    assert.strictEqual(info.workflowSteps[0].status, "done");
    assert.strictEqual(info.workflowSteps[1].status, "done");
    assert.strictEqual(info.workflowSteps[2].status, "active");
    assert.strictEqual(info.workflowSteps[3].status, "pending");
    assert.strictEqual(info.workflowSteps[4].status, "pending");
  });

  test("getProcessingLifecycle: transitions to Stage 4 during post-processing (preparing_results / preparing)", () => {
    const info = getProcessingLifecycle("preparing_results");
    assert.strictEqual(info.stageNumber, 4);
    assert.strictEqual(info.stageName, "Preparing revision brief");
    assert.strictEqual(info.label, "Preparing revision brief…");
    assert.strictEqual(info.steps.length, 4);

    // No repeated header in steps
    for (const step of info.steps) {
      assert.notStrictEqual(info.label, step);
    }

    // Workflow steps: stages 1, 2, 3 are done, stage 4 is active, stage 5 is pending
    assert.strictEqual(info.workflowSteps[0].status, "done");
    assert.strictEqual(info.workflowSteps[1].status, "done");
    assert.strictEqual(info.workflowSteps[2].status, "done");
    assert.strictEqual(info.workflowSteps[3].status, "active");
    assert.strictEqual(info.workflowSteps[4].status, "pending");
  });

  test("Product truth: in-flight stages NEVER fabricate detected category counts before results ready", () => {
    const statuses = ["request_started", "request_in_flight", "analyzing", "response_received", "processing", "preparing", "preparing_results"] as const;
    for (const status of statuses) {
      const info = getProcessingLifecycle(status);
      const allText = [info.label, ...info.steps, ...info.workflowSteps.map(s => s.text)].join(" ").toLowerCase();
      // Must not claim specific counts before completion
      assert.ok(!/\b\d+\s+conflicts?\b/i.test(allText), `Status ${status} should not claim detected conflict counts`);
      assert.ok(!/\b\d+\s+requirements?\b/i.test(allText), `Status ${status} should not claim detected requirement counts`);
      assert.ok(!/\b\d+\s+ambiguit/i.test(allText), `Status ${status} should not claim detected ambiguity counts`);
    }
  });

  test("getActiveStageNumber: maps all lifecycle states correctly and safely defaults", () => {
    const { getActiveStageNumber } = require("../lib/reconciliationTrace");
    assert.strictEqual(getActiveStageNumber("request_started"), 1);
    assert.strictEqual(getActiveStageNumber("request_in_flight"), 2);
    assert.strictEqual(getActiveStageNumber("analyzing"), 2);
    assert.strictEqual(getActiveStageNumber("response_received"), 3);
    assert.strictEqual(getActiveStageNumber("processing"), 3);
    assert.strictEqual(getActiveStageNumber("preparing_results"), 4);
    assert.strictEqual(getActiveStageNumber("preparing"), 4);
    assert.strictEqual(getActiveStageNumber("success"), 5);
    assert.strictEqual(getActiveStageNumber("cancelling"), 1);
    assert.strictEqual(getActiveStageNumber("cancelled"), 1);
    assert.strictEqual(getActiveStageNumber("idle"), 1);
    assert.strictEqual(getActiveStageNumber("error"), 1);
  });

  test("getContextualLifecycle: tailors headline and steps to request context without fabricating data", () => {
    const { getContextualLifecycle } = require("../lib/reconciliationTrace");
    const { createRequestContext } = require("../lib/requestContext");

    // Context with short single-line feedback
    const shortCtx = createRequestContext({
      rawFeedback: "Make the button indigo.",
      selectedModelId: "gemini-flash-lite-latest",
    });

    const shortInfo = getContextualLifecycle({
      status: "request_in_flight",
      context: shortCtx,
    });

    assert.strictEqual(shortInfo.headline, "Reconciling short feedback (23 chars)");
    assert.ok(shortInfo.stageSubtitle.includes("Gemini Flash-Lite (Default)"));
    assert.strictEqual(shortInfo.badgeText, "STAGE 2/5 • AWAITING MODEL");
    assert.ok(shortInfo.workflowSteps[0].text.includes("23 chars"));
    assert.ok(shortInfo.workflowSteps[1].text.includes("Gemini Flash-Lite (Default)"));

    // Context with multi-message feedback
    const multiCtx = createRequestContext({
      rawFeedback: "Header: Update logo.\n\nFooter: Add privacy link.\n\nSidebar: Hide on mobile.",
    });

    const multiInfo = getContextualLifecycle({
      status: "request_started",
      context: multiCtx,
    });

    assert.strictEqual(multiInfo.headline, "Reconciling feedback across 3 messages");
    assert.strictEqual(multiInfo.badgeText, "STAGE 1/5 • RECEIVED");
    assert.ok(multiInfo.workflowSteps[0].text.includes("3 messages"));

    // Cancellation states
    const cancellingInfo = getContextualLifecycle({
      status: "cancelling",
      context: shortCtx,
    });
    assert.strictEqual(cancellingInfo.headline, "Cancelling reconciliation…");
    assert.strictEqual(cancellingInfo.badgeText, "CANCELLING");

    const cancelledInfo = getContextualLifecycle({
      status: "cancelled",
      context: shortCtx,
    });
    assert.strictEqual(cancelledInfo.headline, "Reconciliation cancelled");
    assert.strictEqual(cancelledInfo.badgeText, "CANCELLED");

    // Failover handling in Stage 3
    const failoverInfo = getContextualLifecycle({
      status: "response_received",
      context: shortCtx,
      modelUsed: "gemini-flash-lite-latest",
      fallbackUsed: true,
    });
    assert.ok(failoverInfo.stageSubtitle.includes("failover to gemini-flash-lite-latest"));
    assert.ok(failoverInfo.workflowSteps[2].text.includes("failover: gemini-flash-lite-latest"));
  });
});
