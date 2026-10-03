import test from "node:test";
import assert from "node:assert/strict";
import {
  ReconciledFeedbackSchema,
  ReconcileRequestSchema,
  RequirementItemSchema,
  ConflictItemSchema,
} from "../lib/schemas/reconciliation";

test("ReconcileRequestSchema: accepts valid payload", () => {
  const valid = {
    rawFeedback: "Make the button red and larger please.",
    projectContext: "Landing Page",
  };
  const res = ReconcileRequestSchema.safeParse(valid);
  assert.equal(res.success, true);
});

test("ReconcileRequestSchema: rejects empty or short feedback", () => {
  const short = { rawFeedback: "Too short" };
  const res = ReconcileRequestSchema.safeParse(short);
  assert.equal(res.success, false);
});

test("ReconcileRequestSchema: rejects whitespace-only feedback", () => {
  const whitespace = { rawFeedback: "     \n\t   " };
  const res = ReconcileRequestSchema.safeParse(whitespace);
  assert.equal(res.success, false);
});

test("RequirementItemSchema: validates correct requirement with evidence", () => {
  const req = {
    id: "req-1",
    title: "Enlarge Hero Section",
    description: "Increase hero height and font scale for primary heading.",
    category: "Layout & Structure",
    priority: "high",
    complexity: "moderate",
    evidence: [
      {
        messageIndex: 1,
        quote: "Make the hero section bigger",
        contextNote: "Direct client directive",
      },
    ],
  };
  const res = RequirementItemSchema.safeParse(req);
  assert.equal(res.success, true);
});

test("ConflictItemSchema: enforces unresolved_requires_client_decision status", () => {
  const validConflict = {
    id: "cnf-1",
    topic: "Color Scheme",
    earlierInstruction: {
      statement: "Use old navy blue",
      messageIndex: 4,
      quote: "Can we use the old navy blue?",
    },
    laterInstruction: {
      statement: "Use electric blue",
      messageIndex: 5,
      quote: "Actually wait, new electric blue looks much better",
    },
    conflictType: "temporal_change",
    resolutionStatus: "unresolved_requires_client_decision",
    recommendedQuestion: "Would you prefer old navy blue or new electric blue for the primary CTA?",
  };
  const res = ConflictItemSchema.safeParse(validConflict);
  assert.equal(res.success, true);

  // Negative test: AI attempting to mark conflict as resolved autonomously
  const invalidConflict = {
    ...validConflict,
    resolutionStatus: "resolved_by_ai",
  };
  const badRes = ConflictItemSchema.safeParse(invalidConflict);
  assert.equal(badRes.success, false, "Schema must strictly reject autonomous AI resolution");
});

test("ReconciledFeedbackSchema: validates complete reconciliation object", () => {
  const fullPayload = {
    summary: {
      overallTone: "Constructive",
      keyTakeaway: "Client requested hero and color adjustments with one conflict.",
      totalMessagesAnalyzed: 5,
      conflictCount: 1,
      ambiguityCount: 1,
      requirementCount: 2,
    },
    requirements: [
      {
        id: "req-1",
        title: "Update CTA button placement",
        description: "Move CTA closer to main heading for improved hierarchy.",
        category: "Visual Design & Styling",
        priority: "high",
        complexity: "quick_fix",
        evidence: [
          {
            messageIndex: 2,
            quote: "Move CTA closer to heading.",
          },
        ],
      },
    ],
    conflicts: [
      {
        id: "cnf-1",
        topic: "Pricing Table Visibility",
        earlierInstruction: {
          statement: "Remove pricing table",
          messageIndex: 3,
          quote: "Remove the pricing table entirely.",
        },
        laterInstruction: {
          statement: "Keep pricing table smaller",
          messageIndex: 4,
          quote: "Wait keep pricing but make it smaller.",
        },
        conflictType: "direct_contradiction",
        resolutionStatus: "unresolved_requires_client_decision",
        recommendedQuestion: "Should we remove the pricing table entirely or keep a compact 2-tier version?",
      },
    ],
    duplicates: [],
    ambiguities: [
      {
        id: "amb-1",
        vaguePhrase: "make it pop",
        messageIndex: 1,
        quote: "Make it pop more",
        riskExplanation: "Subjective term that could lead to multiple rework rounds.",
        suggestedOptions: ["Increase contrast ratio", "Add subtle drop shadow"],
        clarificationQuestion: "Would you prefer increased color contrast or animated hover states?",
      },
    ],
    clientRevisionBriefMarkdown: "# Revision Brief\n\n- Task 1...",
  };

  const res = ReconciledFeedbackSchema.safeParse(fullPayload);
  assert.equal(res.success, true);
});
