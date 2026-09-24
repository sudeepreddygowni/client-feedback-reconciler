import {
  ReconciledFeedback,
  ConflictItem,
  TensionItem,
  DuplicateItem,
  AmbiguityItem,
  ClarificationItem,
} from "@/lib/schemas/reconciliation";

/**
 * Checks whether an option string has grounding in the raw client feedback.
 * An option is grounded if significant tokens or phrases appear in the raw text.
 */
function isOptionGrounded(option: string, rawFeedback: string): boolean {
  if (!option || !rawFeedback) return false;
  const rawLower = rawFeedback.toLowerCase();
  const optionLower = option.toLowerCase().trim();

  // Direct substring match
  if (rawLower.includes(optionLower)) return true;

  // Extract significant words (length >= 4, excluding stop words)
  const stopWords = new Set([
    "with", "that", "this", "from", "have", "more", "less", "some", "what",
    "your", "want", "like", "make", "need", "should", "could", "would", "option",
    "either", "both", "clean", "look", "using", "style"
  ]);

  const words = optionLower
    .split(/[^a-z0-9_-]+/)
    .filter((w) => w.length >= 4 && !stopWords.has(w));

  if (words.length === 0) return false;

  // Check how many significant words appear in raw feedback
  const matchingWords = words.filter((w) => rawLower.includes(w));
  return matchingWords.length / words.length >= 0.5;
}

/**
 * Sanitizes biased recommendation language into neutral client-facing inquiry.
 */
function neutralizeQuestion(question: string, contextPhrase?: string): string {
  if (!question) return question;

  let cleaned = question
    .replace(/^we\s+recommend\s+(that\s+)?/i, "")
    .replace(/^our\s+recommendation\s+is\s+(to\s+)?/i, "")
    .replace(/^recommended\s+(approach|solution|question):\s*/i, "")
    .trim();

  // Capitalize first letter
  if (cleaned.length > 0) {
    cleaned = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  }

  return cleaned;
}

/**
 * Deterministic post-processing layer to enforce architectural invariants:
 * 1. Mutual exclusivity between DUPLICATE and CONTRADICTS.
 * 2. Migrating stylistic tensions from conflicts into tensions.
 * 3. Enforcing duplicate occurrences >= 2.
 * 4. Grounding check on ambiguity options (forbids manufactured binary choices).
 * 5. Neutral language enforcement.
 * 6. Accurate summary count synchronization.
 */
export function normalizeReconciliation(
  data: ReconciledFeedback,
  rawFeedback: string
): ReconciledFeedback {
  // Clone to avoid in-place mutations
  const result: ReconciledFeedback = JSON.parse(JSON.stringify(data));

  // 1. Separate Stylistic Tensions from Hard Conflicts
  const normalizedConflicts: ConflictItem[] = [];
  const normalizedTensions: TensionItem[] = [...(result.tensions || [])];

  for (const conflict of result.conflicts || []) {
    // If the conflict was categorized as stylistic_tension, migrate it to tensions
    if (conflict.conflictType === "stylistic_tension") {
      const tensionId = `ten-${normalizedTensions.length + 1}`;
      normalizedTensions.push({
        id: tensionId,
        topic: conflict.topic,
        competingPreferences: [
          {
            messageIndex: conflict.earlierInstruction.messageIndex,
            quote: conflict.earlierInstruction.quote,
            aspect: conflict.earlierInstruction.statement,
          },
          {
            messageIndex: conflict.laterInstruction.messageIndex,
            quote: conflict.laterInstruction.quote,
            aspect: conflict.laterInstruction.statement,
          },
        ],
        editorialGuidance: `Balance both preferences through deliberate visual hierarchy: satisfy "${conflict.earlierInstruction.statement}" while harmonizing with "${conflict.laterInstruction.statement}".`,
        clientQuestion: neutralizeQuestion(conflict.recommendedQuestion, conflict.topic),
      });
    } else {
      // Retain as hard contradiction with neutral question
      normalizedConflicts.push({
        ...conflict,
        recommendedQuestion: neutralizeQuestion(conflict.recommendedQuestion, conflict.topic),
      });
    }
  }

  // 1b. Ensure temporal changes (superseded instructions) are surfaced in conflicts as temporal_change
  // This guarantees zero silent resolution when client changes direction mid-stream.
  for (const chg of result.changedInstructions || []) {
    const isAlreadyRepresented = normalizedConflicts.some(
      (c) =>
        c.earlierInstruction.quote.trim().toLowerCase() === chg.earlier.quote.trim().toLowerCase() ||
        c.laterInstruction.quote.trim().toLowerCase() === chg.later.quote.trim().toLowerCase()
    );

    if (!isAlreadyRepresented) {
      normalizedConflicts.push({
        id: `cnf-chg-${normalizedConflicts.length + 1}`,
        topic: chg.topic,
        earlierInstruction: {
          statement: chg.earlier.quote,
          messageIndex: chg.earlier.messageIndex,
          quote: chg.earlier.quote,
          instructionId: chg.earlier.instructionId,
        },
        laterInstruction: {
          statement: chg.later.quote,
          messageIndex: chg.later.messageIndex,
          quote: chg.later.quote,
          instructionId: chg.later.instructionId,
        },
        conflictType: "temporal_change",
        resolutionStatus: "unresolved_requires_client_decision",
        recommendedQuestion: `Could you confirm if you would like to proceed with the updated direction ("${chg.later.quote}") over the earlier direction ("${chg.earlier.quote}")?`,
      });
    }
  }

  // 2. Normalize Duplicates: Must have >= 2 occurrences
  const normalizedDuplicates: DuplicateItem[] = [];
  for (const dup of result.duplicates || []) {
    // Deduplicate occurrences by quote
    const uniqueOccurrences = dup.occurrences.filter(
      (occ, idx, self) =>
        idx === self.findIndex((o) => o.quote.trim().toLowerCase() === occ.quote.trim().toLowerCase())
    );

    // Only keep if >= 2 genuine occurrences
    if (uniqueOccurrences.length >= 2) {
      normalizedDuplicates.push({
        ...dup,
        occurrences: uniqueOccurrences,
      });
    }
  }

  // 3. Prevent Duplicate vs Conflict Collision
  // If an instruction is flagged in a hard contradiction, it should not also be collapsed as a duplicate of the opposing instruction
  const conflictQuotes = new Set<string>();
  for (const c of normalizedConflicts) {
    conflictQuotes.add(c.earlierInstruction.quote.trim().toLowerCase());
    conflictQuotes.add(c.laterInstruction.quote.trim().toLowerCase());
  }

  const deconflictedDuplicates = normalizedDuplicates.filter((dup) => {
    // Check if occurrences cross between earlier and later conflict quotes
    const matchedQuotes = dup.occurrences.filter((o) => conflictQuotes.has(o.quote.trim().toLowerCase()));
    return matchedQuotes.length < 2;
  });

  // 4. Grounding Check for Ambiguities (FAIL 006 fix)
  // If the suggestedOptions are manufactured without textual grounding in rawFeedback,
  // do NOT present synthetic binaries. Switch to OPEN_ENDED or REFERENCE_REQUEST.
  const normalizedAmbiguities: AmbiguityItem[] = (result.ambiguities || []).map((amb) => {
    const options = amb.suggestedOptions || [];
    const areOptionsGrounded =
      options.length > 0 &&
      options.every((opt) => isOptionGrounded(opt, rawFeedback));

    let strategy = amb.strategy || "OPEN_ENDED";
    let finalOptions = options;
    let finalQuestion = neutralizeQuestion(amb.clarificationQuestion, amb.vaguePhrase);

    if (!areOptionsGrounded && (strategy === "GROUNDED_BINARY" || strategy === "GROUNDED_CHOICE" || options.length > 0)) {
      // Ungrounded subjective phrase: switch to OPEN_ENDED or REFERENCE_REQUEST
      strategy = "REFERENCE_REQUEST";
      finalOptions = []; // Clear synthetic ungrounded options
      finalQuestion = `Could you share 1-2 visual examples or reference links showing the intended direction for "${amb.vaguePhrase}"?`;
    }

    return {
      ...amb,
      strategy,
      suggestedOptions: finalOptions,
      clarificationQuestion: finalQuestion,
    };
  });

  // 5. Build Unified Clarifications Array
  const clarifications: ClarificationItem[] = [];
  let clrIndex = 1;

  for (const c of normalizedConflicts) {
    clarifications.push({
      id: `clr-${clrIndex++}`,
      strategy: "CONFLICT_CONFIRMATION",
      topic: c.topic,
      question: c.recommendedQuestion,
      sourceInstructionIds: [],
      clientDecisionRequired: true,
    });
  }

  // 1c. Retain only valid tensions with >= 2 competing preferences
  const validTensions = normalizedTensions.filter(
    (t) => t.competingPreferences && t.competingPreferences.length >= 2
  );

  for (const t of validTensions) {
    clarifications.push({
      id: `clr-${clrIndex++}`,
      strategy: "OPEN_ENDED",
      topic: t.topic,
      question: t.clientQuestion,
      sourceInstructionIds: [],
      clientDecisionRequired: true,
    });
  }

  for (const a of normalizedAmbiguities) {
    clarifications.push({
      id: `clr-${clrIndex++}`,
      strategy: a.strategy,
      topic: a.vaguePhrase,
      question: a.clarificationQuestion,
      sourceInstructionIds: a.sourceInstructionId ? [a.sourceInstructionId] : [],
      groundedOptions: a.suggestedOptions.length > 0 ? a.suggestedOptions : undefined,
      clientDecisionRequired: true,
    });
  }

  // 6. Recalculate Summary Counts
  result.conflicts = normalizedConflicts;
  result.tensions = validTensions;
  result.duplicates = deconflictedDuplicates;
  result.ambiguities = normalizedAmbiguities;
  result.clarifications = clarifications;

  result.summary.conflictCount = normalizedConflicts.length;
  result.summary.tensionCount = validTensions.length;
  result.summary.duplicateCount = deconflictedDuplicates.length;
  result.summary.ambiguityCount = normalizedAmbiguities.length;
  result.summary.requirementCount = (result.requirements || []).length;

  return result;
}
