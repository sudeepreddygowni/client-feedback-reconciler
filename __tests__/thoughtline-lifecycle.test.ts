import { test, describe } from "node:test";
import assert from "node:assert";
import { getDynamicTraceSteps } from "../lib/reconciliationTrace";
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
});
