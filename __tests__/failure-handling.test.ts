import test from "node:test";
import assert from "node:assert/strict";
import {
  ClarificationItemSchema,
  ReconciledFeedbackSchema,
  RequirementItemSchema,
  ConflictItemSchema,
} from "../lib/schemas/reconciliation";
import { GeminiError } from "../lib/gemini";
import { normalizeReconciliation } from "../lib/reconciliation/postProcessing";

test("ClarificationItemSchema: coerces clientDecisionRequired: false to true", () => {
  const item = {
    id: "clr-1",
    strategy: "OPEN_ENDED",
    topic: "Brand Vibe",
    question: "What brand vibe are you aiming for?",
    sourceInstructionIds: ["ins-1"],
    clientDecisionRequired: false, // Model erroneously outputted false
  };

  const res = ClarificationItemSchema.safeParse(item);
  assert.equal(res.success, true);
  if (res.success) {
    assert.equal(res.data.clientDecisionRequired, true);
  }
});

test("ClarificationItemSchema: defaults clientDecisionRequired to true when omitted", () => {
  const item = {
    id: "clr-2",
    strategy: "REFERENCE_REQUEST",
    topic: "Pop effect",
    question: "Could you share visual references?",
  };

  const res = ClarificationItemSchema.safeParse(item);
  assert.equal(res.success, true);
  if (res.success) {
    assert.equal(res.data.clientDecisionRequired, true);
  }
});

test("ClarificationItemSchema: handles null or invalid groundedOptions gracefully", () => {
  const item = {
    id: "clr-3",
    strategy: "OPEN_ENDED",
    topic: "Layout",
    question: "How should the layout be arranged?",
    groundedOptions: null, // Model output null instead of array
    clientDecisionRequired: true,
  };

  const res = ClarificationItemSchema.safeParse(item);
  assert.equal(res.success, true);
  if (res.success) {
    assert.equal(res.data.groundedOptions, undefined);
  }
});

test("ReconciledFeedbackSchema: coerces string summary counts into valid numbers", () => {
  const rawPayload = {
    summary: {
      overallTone: "Constructive",
      keyTakeaway: "Client requested hero and color adjustments.",
      totalMessagesAnalyzed: "5",
      conflictCount: "1",
      ambiguityCount: "0",
      requirementCount: "2",
      tensionCount: "1",
      duplicateCount: "0",
    },
    requirements: [
      {
        id: "req-1",
        title: "Update Hero",
        description: "Increase hero size.",
        category: "Layout & Structure",
        priority: "high",
        complexity: "moderate",
        evidence: [{ messageIndex: "1", quote: "Make hero bigger" }],
      },
    ],
    conflicts: [],
    clarifications: [],
    clientRevisionBriefMarkdown: "# Brief",
  };

  const res = ReconciledFeedbackSchema.safeParse(rawPayload);
  assert.equal(res.success, true);
  if (res.success) {
    assert.equal(res.data.summary.totalMessagesAnalyzed, 5);
    assert.equal(res.data.summary.conflictCount, 1);
    assert.equal(res.data.summary.requirementCount, 2);
    assert.equal(res.data.summary.tensionCount, 1);
  }
});

test("GeminiError: exposes structured machine-readable error properties", () => {
  const timeoutErr = new GeminiError("Request timed out", {
    code: "UPSTREAM_TIMEOUT",
    status: 504,
    retryable: true,
    category: "timeout",
  });

  assert.equal(timeoutErr.name, "GeminiError");
  assert.equal(timeoutErr.code, "UPSTREAM_TIMEOUT");
  assert.equal(timeoutErr.status, 504);
  assert.equal(timeoutErr.retryable, true);
  assert.equal(timeoutErr.category, "timeout");

  const authErr = new GeminiError("Invalid API key", {
    code: "UPSTREAM_AUTH_ERROR",
    status: 401,
    retryable: false,
    category: "auth",
  });

  assert.equal(authErr.status, 401);
  assert.equal(authErr.retryable, false);
  assert.equal(authErr.category, "auth");
});

test("normalizeReconciliation: guarantees clientDecisionRequired: true on all post-processed clarifications", () => {
  const payload = {
    summary: {
      overallTone: "Direct",
      keyTakeaway: "Mixed instructions.",
      totalMessagesAnalyzed: 3,
      conflictCount: 1,
      ambiguityCount: 1,
      requirementCount: 1,
      tensionCount: 1,
      duplicateCount: 0,
    },
    requirements: [
      {
        id: "req-1",
        title: "Adjust Navigation",
        description: "Navigation bar spacing.",
        category: "Layout & Structure" as const,
        priority: "medium" as const,
        complexity: "quick_fix" as const,
        evidence: [{ messageIndex: 1, quote: "Fix nav spacing" }],
      },
    ],
    conflicts: [
      {
        id: "cnf-1",
        topic: "CTA Color",
        earlierInstruction: { statement: "Blue CTA", messageIndex: 1, quote: "Use blue CTA" },
        laterInstruction: { statement: "Green CTA", messageIndex: 2, quote: "Use green CTA" },
        conflictType: "direct_contradiction" as const,
        resolutionStatus: "unresolved_requires_client_decision" as const,
        recommendedQuestion: "Would you prefer blue or green for the CTA?",
      },
    ],
    tensions: [
      {
        id: "ten-1",
        topic: "Density vs Space",
        competingPreferences: [
          { messageIndex: 1, quote: "Keep it compact", aspect: "Compact layout" },
          { messageIndex: 2, quote: "Give it breathing room", aspect: "Spacious layout" },
        ],
        editorialGuidance: "Balance compact structure with sufficient breathing room.",
        clientQuestion: "Could you share an example of the desired balance?",
      },
    ],
    ambiguities: [
      {
        id: "amb-1",
        vaguePhrase: "make it pop",
        messageIndex: 3,
        quote: "Make the hero pop",
        riskExplanation: "Subjective buzzword",
        strategy: "OPEN_ENDED" as const,
        suggestedOptions: [],
        clarificationQuestion: "What specific visual adjustments would help the hero stand out?",
      },
    ],
    duplicates: [],
    changedInstructions: [],
    clarifications: [],
    clientRevisionBriefMarkdown: "# Brief",
  };

  const rawFeedback = "Msg 1: Fix nav spacing and use blue CTA. Keep it compact.\nMsg 2: Use green CTA. Give it breathing room.\nMsg 3: Make the hero pop.";
  const normalized = normalizeReconciliation(payload as any, rawFeedback);

  assert.ok(normalized.clarifications.length >= 3);
  for (const clr of normalized.clarifications) {
    assert.equal(
      clr.clientDecisionRequired,
      true,
      `Clarification ${clr.id} (${clr.topic}) must require client decision`
    );
  }
});

test("checkRateLimit: allows requests within quota and enforces limit when exceeded", async () => {
  const { checkRateLimit } = await import("../lib/rateLimit");
  const testIp = `test-ip-${Date.now()}`;

  // First 15 requests should be allowed
  for (let i = 0; i < 15; i++) {
    const res = checkRateLimit(testIp);
    assert.equal(res.allowed, true, `Request ${i + 1} should be allowed`);
    assert.equal(res.remaining, 14 - i);
  }

  // 16th request must be blocked
  const blockedRes = checkRateLimit(testIp);
  assert.equal(blockedRes.allowed, false, "16th request must be blocked");
  assert.equal(blockedRes.remaining, 0);
  assert.ok(blockedRes.retryAfter > 0, "retryAfter must be positive");
});

