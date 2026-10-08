import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  CopilotRequestSchema,
  CopilotReconciliationContextSchema,
} from "../lib/schemas/copilot";

describe("Copilot Schema Validation", () => {
  const sampleValidContext = {
    summary: {
      overallTone: "Constructive",
      keyTakeaway: "Client requested hero update and new button styling with 1 conflict.",
      totalMessagesAnalyzed: 4,
      conflictCount: 1,
      ambiguityCount: 1,
      requirementCount: 2,
      tensionCount: 0,
      duplicateCount: 0,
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
    tensions: [],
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
    duplicates: [],
    changedInstructions: [],
    clarifications: [
      {
        id: "clr-1",
        topic: "Button Color",
        strategy: "CONFLICT_CONFIRMATION",
        question: "Would you prefer blue or black for the primary button?",
        sourceInstructionIds: [],
        clientDecisionRequired: true,
      },
    ],
    projectContext: "SaaS Redesign",
    rawFeedbackExcerpt: "1. Make the button blue.\n2. Can we make the card section pop?\n3. Actually keep the button black.",
  };

  test("validates a complete, correctly-formed Copilot request", () => {
    const payload = {
      message: "What exactly is conflicting here?",
      conversation: [],
      reconciliationContext: sampleValidContext,
      stream: true,
    };

    const res = CopilotRequestSchema.safeParse(payload);
    assert.equal(res.success, true);
  });

  test("validates request with existing multi-turn conversation", () => {
    const payload = {
      message: "Can you draft a question for that conflict?",
      conversation: [
        { role: "user", content: "What is conflicting?" },
        { role: "assistant", content: "There is a conflict regarding the button color between blue and black." },
      ],
      reconciliationContext: sampleValidContext,
    };

    const res = CopilotRequestSchema.safeParse(payload);
    assert.equal(res.success, true);
  });

  test("rejects empty message", () => {
    const payload = {
      message: "   ",
      reconciliationContext: sampleValidContext,
    };

    const res = CopilotRequestSchema.safeParse(payload);
    assert.equal(res.success, false);
    assert.ok(res.error?.errors.some((e) => e.message.includes("Please enter a message")));
  });

  test("rejects message exceeding 2,000 characters", () => {
    const payload = {
      message: "a".repeat(2001),
      reconciliationContext: sampleValidContext,
    };

    const res = CopilotRequestSchema.safeParse(payload);
    assert.equal(res.success, false);
  });

  test("rejects conversation history exceeding 20 turns limit", () => {
    const turns = Array.from({ length: 21 }, (_, i) => ({
      role: (i % 2 === 0 ? "user" : "assistant") as "user" | "assistant",
      content: `Message ${i}`,
    }));

    const payload = {
      message: "Follow-up question",
      conversation: turns,
      reconciliationContext: sampleValidContext,
    };

    const res = CopilotRequestSchema.safeParse(payload);
    assert.equal(res.success, false);
    assert.ok(res.error?.errors.some((e) => e.message.includes("20 turns limit")));
  });

  test("rejects malformed reconciliationContext with missing required summary", () => {
    const payload = {
      message: "Hello",
      reconciliationContext: {
        requirements: [],
      },
    };

    const res = CopilotRequestSchema.safeParse(payload);
    assert.equal(res.success, false);
  });

  test("validates strict requirement schema inside reconciliationContext", () => {
    const contextWithInvalidReq = {
      ...sampleValidContext,
      requirements: [
        {
          id: "req-1",
          // missing title and evidence
        },
      ],
    };

    const res = CopilotReconciliationContextSchema.safeParse(contextWithInvalidReq);
    assert.equal(res.success, false);
  });
});
