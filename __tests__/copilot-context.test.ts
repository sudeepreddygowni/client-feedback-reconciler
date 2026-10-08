import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  serializeReconciliationContext,
  CONTEXT_DATA_START_DELIMITER,
  CONTEXT_DATA_END_DELIMITER,
} from "../lib/copilot/contextSerializer";
import { CopilotReconciliationContext } from "../lib/schemas/copilot";

describe("Copilot Context Serialization", () => {
  const sampleContext: CopilotReconciliationContext = {
    summary: {
      overallTone: "Constructive & Urgent",
      keyTakeaway: "Client requested hero update and new button styling with 1 conflict.",
      totalMessagesAnalyzed: 4,
      conflictCount: 1,
      ambiguityCount: 1,
      requirementCount: 1,
      tensionCount: 1,
      duplicateCount: 1,
    },
    requirements: [
      {
        id: "req-1",
        title: "Update Hero Headline",
        description: "Increase hero heading size and weight.",
        category: "Visual Design & Styling",
        priority: "high",
        complexity: "quick_fix",
        evidence: [
          {
            messageIndex: 1,
            quote: "Make the hero headline bolder and bigger",
          },
        ],
      },
    ],
    conflicts: [
      {
        id: "cnf-1",
        topic: "Button Color",
        earlierInstruction: {
          statement: "Use blue button",
          messageIndex: 1,
          quote: "Make the button blue",
        },
        laterInstruction: {
          statement: "Use black button",
          messageIndex: 3,
          quote: "Actually keep the button black",
        },
        conflictType: "direct_contradiction",
        resolutionStatus: "unresolved_requires_client_decision",
        recommendedQuestion: "Would you prefer blue or black for the primary button?",
      },
    ],
    tensions: [
      {
        id: "ten-1",
        topic: "Impact vs Calm",
        competingPreferences: [
          { messageIndex: 1, quote: "Make cards energetic", aspect: "Energy" },
          { messageIndex: 2, quote: "Keep overall interface calm", aspect: "Restraint" },
        ],
        editorialGuidance: "Balance energetic cards within a calm overall background.",
        clientQuestion: "Could you share visual references showing the desired balance?",
      },
    ],
    ambiguities: [
      {
        id: "amb-1",
        vaguePhrase: "make it pop",
        messageIndex: 2,
        quote: "Can we make the card section pop?",
        riskExplanation: "Subjective buzzword risking scope creep",
        strategy: "REFERENCE_REQUEST",
        suggestedOptions: [],
        clarificationQuestion: "Could you share visual examples of the treatment you want for the card section?",
      },
    ],
    duplicates: [
      {
        id: "dup-1",
        consolidatedStatement: "Enlarge the hero headline",
        canonicalRequirementId: "req-1",
        occurrences: [
          { messageIndex: 1, quote: "Make the hero headline bolder and bigger" },
          { messageIndex: 4, quote: "Please increase the hero text size" },
        ],
      },
    ],
    changedInstructions: [],
    clarifications: [],
    projectContext: "SaaS Marketing Redesign",
    rawFeedbackExcerpt: "1. Make the button blue.\n2. Can we make the card section pop?\n3. Actually keep the button black.\n4. Please increase the hero text size.",
  };

  test("serializes reconciliation context with strict start and end delimiters", () => {
    const serialized = serializeReconciliationContext(sampleContext);
    assert.ok(serialized.startsWith(CONTEXT_DATA_START_DELIMITER));
    assert.ok(serialized.endsWith(CONTEXT_DATA_END_DELIMITER));
  });

  test("includes requirements with IDs and verbatim evidence quotes", () => {
    const serialized = serializeReconciliationContext(sampleContext);
    assert.ok(serialized.includes("[REQ-1] Update Hero Headline"));
    assert.ok(serialized.includes('Msg #1: "Make the hero headline bolder and bigger"'));
  });

  test("includes conflicts with both earlier and later quotes", () => {
    const serialized = serializeReconciliationContext(sampleContext);
    assert.ok(serialized.includes("[CNF-1] Topic: Button Color (Type: direct_contradiction)"));
    assert.ok(serialized.includes('Earlier (Msg #1): "Make the button blue"'));
    assert.ok(serialized.includes('Later (Msg #3): "Actually keep the button black"'));
    assert.ok(serialized.includes("Would you prefer blue or black for the primary button?"));
  });

  test("includes tensions and ambiguities accurately", () => {
    const serialized = serializeReconciliationContext(sampleContext);
    assert.ok(serialized.includes("[TEN-1] Topic: Impact vs Calm"));
    assert.ok(serialized.includes('[AMB-1] Phrase: "make it pop" (Msg #2)'));
  });

  test("truncates raw feedback exceeding 2,000 characters with notice", () => {
    const hugeContext: CopilotReconciliationContext = {
      ...sampleContext,
      rawFeedbackExcerpt: "X".repeat(3000),
    };

    const serialized = serializeReconciliationContext(hugeContext);
    assert.ok(serialized.includes("[...truncated for length...]"));
    assert.ok(!serialized.includes("X".repeat(2500)));
  });

  test("omits empty sections cleanly", () => {
    const minimalContext: CopilotReconciliationContext = {
      summary: {
        overallTone: "Clear",
        keyTakeaway: "Single directive.",
        totalMessagesAnalyzed: 1,
        conflictCount: 0,
        ambiguityCount: 0,
        requirementCount: 1,
        tensionCount: 0,
        duplicateCount: 0,
      },
      requirements: [
        {
          id: "req-1",
          title: "Update Footer Link",
          description: "Change link to /contact",
          category: "General / Other",
          priority: "low",
          complexity: "quick_fix",
          evidence: [{ messageIndex: 1, quote: "Update footer link" }],
        },
      ],
      conflicts: [],
      tensions: [],
      ambiguities: [],
      duplicates: [],
      changedInstructions: [],
      clarifications: [],
    };

    const serialized = serializeReconciliationContext(minimalContext);
    assert.ok(!serialized.includes("HARD CONFLICTS"));
    assert.ok(!serialized.includes("STYLISTIC TENSIONS"));
    assert.ok(!serialized.includes("AMBIGUITIES"));
    assert.ok(!serialized.includes("REPEATED DIRECTIVES"));
  });
});
