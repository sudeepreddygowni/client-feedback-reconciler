import test from "node:test";
import assert from "node:assert/strict";
import { normalizeReconciliation } from "../lib/reconciliation/postProcessing";
import { ReconciledFeedback } from "../lib/schemas/reconciliation";

const sampleBaseReconciliation: ReconciledFeedback = {
  summary: {
    overallTone: "Constructive",
    keyTakeaway: "Design review feedback",
    totalMessagesAnalyzed: 4,
    conflictCount: 2,
    ambiguityCount: 2,
    requirementCount: 1,
    tensionCount: 0,
    duplicateCount: 2,
  },
  instructions: [
    {
      id: "ins-1",
      messageIndex: 1,
      quote: "Make the hero visually punchy and vibrant",
      normalizedIntent: "Add visual punch and vibrancy to hero",
      category: "Visual Design & Styling",
      type: "preference",
      status: "active",
      temporalOrder: 1,
    },
    {
      id: "ins-2",
      messageIndex: 2,
      quote: "Don't make it look flashy or gaudy, keep it professional",
      normalizedIntent: "Maintain understated professional restraint",
      category: "Visual Design & Styling",
      type: "constraint",
      status: "active",
      temporalOrder: 2,
    },
    {
      id: "ins-3",
      messageIndex: 3,
      quote: "Use clean white background",
      normalizedIntent: "Set background to white",
      category: "Color & Branding",
      type: "requirement",
      status: "active",
      temporalOrder: 3,
    },
    {
      id: "ins-4",
      messageIndex: 4,
      quote: "Actually switch to dark charcoal background",
      normalizedIntent: "Set background to dark charcoal",
      category: "Color & Branding",
      type: "requirement",
      status: "active",
      temporalOrder: 4,
    },
  ],
  relationships: [
    {
      id: "rel-1",
      type: "TENSION",
      fromInstructionId: "ins-1",
      toInstructionId: "ins-2",
      reason: "Visual punch vs professional restraint is an aesthetic balancing tension",
      evidenceQuotes: ["Make the hero visually punchy", "Don't make it look flashy"],
      confidence: 1,
    },
    {
      id: "rel-2",
      type: "CONTRADICTS",
      fromInstructionId: "ins-3",
      toInstructionId: "ins-4",
      reason: "White background vs dark charcoal is mutually exclusive",
      evidenceQuotes: ["Use clean white background", "Actually switch to dark charcoal background"],
      confidence: 1,
    },
  ],
  requirements: [
    {
      id: "req-1",
      title: "Update Hero Visuals",
      description: "Implement hero styling balancing vibrancy and restraint",
      category: "Visual Design & Styling",
      priority: "high",
      complexity: "moderate",
      evidence: [
        {
          messageIndex: 1,
          quote: "Make the hero visually punchy and vibrant",
        },
      ],
    },
  ],
  conflicts: [
    {
      id: "cnf-1",
      topic: "Hero Aesthetics",
      earlierInstruction: {
        statement: "Visual punch and vibrancy",
        messageIndex: 1,
        quote: "Make the hero visually punchy and vibrant",
      },
      laterInstruction: {
        statement: "Professional restraint without flashiness",
        messageIndex: 2,
        quote: "Don't make it look flashy or gaudy, keep it professional",
      },
      conflictType: "stylistic_tension",
      resolutionStatus: "unresolved_requires_client_decision",
      recommendedQuestion: "We recommend using bold typography with restrained muted colors. Is that acceptable?",
    },
    {
      id: "cnf-2",
      topic: "Background Theme",
      earlierInstruction: {
        statement: "Clean white background",
        messageIndex: 3,
        quote: "Use clean white background",
      },
      laterInstruction: {
        statement: "Dark charcoal background",
        messageIndex: 4,
        quote: "Actually switch to dark charcoal background",
      },
      conflictType: "direct_contradiction",
      resolutionStatus: "unresolved_requires_client_decision",
      recommendedQuestion: "Recommended question: Which background mode should be implemented for the final release?",
    },
  ],
  tensions: [],
  duplicates: [
    {
      id: "dup-1",
      consolidatedStatement: "Make hero section larger",
      canonicalRequirementId: "req-1",
      occurrences: [
        { messageIndex: 1, quote: "Make hero section bigger" },
        { messageIndex: 3, quote: "Increase size of hero section" },
      ],
    },
    {
      id: "dup-invalid-singleton",
      consolidatedStatement: "Singleton item without repeats",
      canonicalRequirementId: "req-1",
      occurrences: [
        { messageIndex: 2, quote: "Unique instruction" },
      ],
    },
  ],
  changedInstructions: [],
  ambiguities: [
    {
      id: "amb-1",
      vaguePhrase: "make it pop",
      messageIndex: 1,
      quote: "The hero needs to pop more",
      riskExplanation: "Subjective buzzword risking arbitrary rework rounds",
      strategy: "GROUNDED_BINARY",
      // Synthetically hallucinated options not present in feedback:
      suggestedOptions: ["Option 1: 32px neon drop shadow", "Option 2: 3D animated gradient mesh"],
      clarificationQuestion: "Should we use Option 1 with neon shadows or Option 2 with 3D mesh?",
    },
    {
      id: "amb-2",
      vaguePhrase: "brand color choice",
      messageIndex: 3,
      quote: "We could do dark navy or clean white",
      riskExplanation: "Client offered alternative color preferences",
      strategy: "GROUNDED_BINARY",
      // Grounded options that genuinely exist in raw text:
      suggestedOptions: ["dark navy", "clean white"],
      clarificationQuestion: "Would you prefer dark navy or clean white for the primary backdrop?",
    },
  ],
  clarifications: [],
  clientRevisionBriefMarkdown: "# Revision Brief",
};

const rawFeedbackText = `Msg 1: Make the hero visually punchy and vibrant. The hero needs to pop more. Make hero section bigger.
Msg 2: Don't make it look flashy or gaudy, keep it professional.
Msg 3: Use clean white background. Increase size of hero section. We could do dark navy or clean white.
Msg 4: Actually switch to dark charcoal background.`;

test("normalizeReconciliation: migrates stylistic tensions from conflicts to tensions", () => {
  const result = normalizeReconciliation(sampleBaseReconciliation, rawFeedbackText);

  // The stylistic_tension conflict cnf-1 must be moved out of conflicts into tensions
  assert.equal(result.conflicts.length, 1);
  assert.equal(result.conflicts[0].id, "cnf-2");
  assert.equal(result.conflicts[0].conflictType, "direct_contradiction");

  assert.equal(result.tensions.length, 1);
  assert.equal(result.tensions[0].topic, "Hero Aesthetics");
  assert.equal(result.tensions[0].competingPreferences.length, 2);
  assert.match(result.tensions[0].editorialGuidance, /visual punch and vibrancy.*professional restraint/i);
});

test("normalizeReconciliation: filters out singleton duplicates (< 2 occurrences)", () => {
  const result = normalizeReconciliation(sampleBaseReconciliation, rawFeedbackText);

  assert.equal(result.duplicates.length, 1);
  assert.equal(result.duplicates[0].id, "dup-1");
  assert.equal(result.duplicates[0].occurrences.length, 2);
});

test("normalizeReconciliation: grounds ambiguities and strips ungrounded synthetic options", () => {
  const result = normalizeReconciliation(sampleBaseReconciliation, rawFeedbackText);

  // amb-1: "make it pop" had synthetic options (neon drop shadow, 3D animated gradient mesh)
  // None of those appear in raw feedback -> must convert to REFERENCE_REQUEST with empty suggestedOptions
  const amb1 = result.ambiguities.find((a) => a.id === "amb-1");
  assert.ok(amb1);
  assert.equal(amb1.strategy, "REFERENCE_REQUEST");
  assert.deepEqual(amb1.suggestedOptions, []);
  assert.match(amb1.clarificationQuestion, /visual examples or reference links/i);

  // amb-2: "brand color choice" had grounded options ("dark navy", "clean white")
  // Both appeared in raw feedback text -> grounded options preserved
  const amb2 = result.ambiguities.find((a) => a.id === "amb-2");
  assert.ok(amb2);
  assert.equal(amb2.strategy, "GROUNDED_BINARY");
  assert.equal(amb2.suggestedOptions.length, 2);
});

test("normalizeReconciliation: neutralizes biased recommendation phrasing", () => {
  const result = normalizeReconciliation(sampleBaseReconciliation, rawFeedbackText);

  // cnf-2 originally started with "Recommended question: Which background mode..."
  assert.equal(
    result.conflicts[0].recommendedQuestion,
    "Which background mode should be implemented for the final release?"
  );

  // ten-1 originally started with "We recommend using bold typography..."
  assert.equal(
    result.tensions[0].clientQuestion,
    "Using bold typography with restrained muted colors. Is that acceptable?"
  );
});

test("normalizeReconciliation: synchronizes all summary counts accurately", () => {
  const result = normalizeReconciliation(sampleBaseReconciliation, rawFeedbackText);

  assert.equal(result.summary.conflictCount, result.conflicts.length);
  assert.equal(result.summary.tensionCount, result.tensions.length);
  assert.equal(result.summary.duplicateCount, result.duplicates.length);
  assert.equal(result.summary.ambiguityCount, result.ambiguities.length);
  assert.equal(result.summary.requirementCount, result.requirements.length);
});

test("normalizeReconciliation: builds unified clarifications array with proper strategies", () => {
  const result = normalizeReconciliation(sampleBaseReconciliation, rawFeedbackText);

  assert.equal(result.clarifications.length, result.conflicts.length + result.tensions.length + result.ambiguities.length);

  const conflictClarification = result.clarifications.find((c) => c.strategy === "CONFLICT_CONFIRMATION");
  assert.ok(conflictClarification);

  const referenceClarification = result.clarifications.find((c) => c.strategy === "REFERENCE_REQUEST");
  assert.ok(referenceClarification);
});
