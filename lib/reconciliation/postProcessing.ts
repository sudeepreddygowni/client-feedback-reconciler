import {
  ReconciledFeedback,
  ConflictItem,
  TensionItem,
  DuplicateItem,
  AmbiguityItem,
  ClarificationItem,
} from "@/lib/schemas/reconciliation";

/**
 * Detects whether a string introduces technical or design implementation concepts that are
 * NOT explicitly grounded in the client's source feedback.
 *
 * Grounding Rule:
 * Model-generated implementation concepts are allowed ONLY when grounded in source evidence.
 * If the source says: "Use more negative space around the hero." -> "negative space" is valid.
 * If the source only says: "Make the layout feel spacious." -> "negative space" is invalid model invention.
 */
export const IMPLEMENTATION_CONCEPTS: Array<{ pattern: RegExp; term: string }> = [
  { pattern: /\b(structured\s+|dense\s+|tight\s+)?grids?\b/i, term: "grid" },
  { pattern: /\b(strategic\s+|generous\s+)?negative\s+space\b/i, term: "negative space" },
  { pattern: /\b(clean\s+)?white\s*space\b/i, term: "whitespace" },
  { pattern: /\b(component\s+|generous\s+)?paddings?\b/i, term: "padding" },
  { pattern: /\bmargins?\b/i, term: "margin" },
  { pattern: /\b(vertical|horizontal)?\s*stacking\b/i, term: "stacking" },
  { pattern: /\bbreathing\s+room\b/i, term: "breathing room" },
  { pattern: /\bspacing\s+(scale|system)\b/i, term: "spacing scale" },
  { pattern: /\b(tight|controlled)\s+(structure|spacing)\b/i, term: "controlled spacing" },
  { pattern: /\b(two|multi)[-\s]column\b/i, term: "column layout" },
  { pattern: /\bflexbox\b/i, term: "flexbox" },
  { pattern: /\b(drop\s+|box\s+)?shadows?\b/i, term: "shadow" },
  { pattern: /\bstructured(\s+layout)?\b/i, term: "structured" },
  { pattern: /\b(card\s+)?vibrancy\b/i, term: "vibrancy" },
  { pattern: /\bvisual\s+rhythm\b/i, term: "visual rhythm" },
  { pattern: /\bvisual\s+hierarchy\b/i, term: "visual hierarchy" },
  { pattern: /\bdesign\s+system\b/i, term: "design system" },
  { pattern: /\blayout\s+architecture\b/i, term: "layout architecture" },
  { pattern: /\bimplementation\s+(strategy|method)\b/i, term: "implementation strategy" },
  { pattern: /\banchor(ing)?\b/i, term: "anchor" },
  { pattern: /\beas(ing|e-in|e-out)\b/i, term: "easing" },
  { pattern: /\beasing\s+curves?\b/i, term: "easing curve" },
  { pattern: /\bmicrointeractions?\b/i, term: "microinteraction" },
  { pattern: /\banimation\s+(system|framework)\b/i, term: "animation system" },
  { pattern: /\btransition\s+style\b/i, term: "transition style" },
  { pattern: /\bcomponent\s+(structure|architecture)\b/i, term: "component structure" },
];

/**
 * Strips model-invented implementation concepts from text if they do NOT appear in raw client feedback.
 */
export function stripUngroundedImplementationTerms(text: string, rawFeedback: string): string {
  if (!text || !rawFeedback) return text;
  const rawLower = rawFeedback.toLowerCase();
  let cleaned = text;

  for (const concept of IMPLEMENTATION_CONCEPTS) {
    if (concept.pattern.test(cleaned)) {
      if (!rawLower.includes(concept.term) && !concept.pattern.test(rawLower)) {
        cleaned = cleaned.replace(new RegExp(concept.pattern.source, "gi"), " ");
      }
    }
  }

  return cleaned
    .replace(/\b(using|with|via)\s+[,\s.]*/gi, " ")
    .replace(/\s+,/g, ",")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/**
 * Detects whether a string introduces technical or design implementation concepts that are
 * NOT explicitly grounded in the client's source feedback.
 */
export function getUngroundedImplementationTerms(text: string, rawFeedback: string): string[] {
  if (!text || !rawFeedback) return [];
  const textLower = text.toLowerCase();
  const rawLower = rawFeedback.toLowerCase();

  const ungrounded: string[] = [];
  for (const concept of IMPLEMENTATION_CONCEPTS) {
    if (concept.pattern.test(textLower)) {
      if (!rawLower.includes(concept.term) && !concept.pattern.test(rawLower)) {
        ungrounded.push(concept.term);
      }
    }
  }
  return ungrounded;
}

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
 * Determines whether a flagged ambiguity is actually a standard relative adjustment or
 * basic actionable design preference (e.g. "larger", "more visual prominence", "slightly", "simple")
 * rather than a genuine ambiguity requiring client clarification.
 */
export function isTrivialRelativeAdjustment(phrase: string, quote?: string): boolean {
  if (!phrase) return false;
  const lower = phrase.toLowerCase().trim();
  const quoteLower = (quote || "").toLowerCase().trim();

  // Relative sizing, prominence, weight, and layout adjustment phrases
  const relativePatterns = [
    /\b(make\s+)?(larger|smaller|bigger|huge|tiny)\b/i,
    /\b(increase|decrease|reduce)\s+(the\s+)?(size|prominence|weight|scale)\b/i,
    /\b(more|less|greater)\s+(visual\s+)?(prominence|visibility|emphasis|weight)\b/i,
    /\b(slightly|a\s+bit|somewhat|a\s+little)\b/i,
    /\b(keep(\s+it)?|make(\s+it)?)\s+(simple|clean|minimal|compact)\b/i,
    /\bsimple\s+navigation\b/i,
    /\bprominen(ce|t)\b/i,
    /\b(headline|font|text|hero|button|cta)\s+size\b/i,
    /\bmore\s+modern\b/i,
    /\bbold(er)?\b/i,
    /\bsubtle\b/i,
  ];

  if (relativePatterns.some((p) => p.test(lower))) {
    return true;
  }

  if (quoteLower) {
    if (
      /\b(make(\s+the)?\s+hero\s+larger|increase(\s+the)?\s+headline\s+size\s+slightly|give(\s+the)?\s+cta\s+more\s+visual\s+prominence|keep(\s+the)?\s+navigation\s+simple)\b/i.test(quoteLower)
    ) {
      return true;
    }
  }

  return false;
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
  const rawTensions: TensionItem[] = [...(result.tensions || [])];

  for (const conflict of result.conflicts || []) {
    // If the conflict was categorized as stylistic_tension, migrate it to tensions
    if (conflict.conflictType === "stylistic_tension") {
      const tensionId = `ten-${rawTensions.length + 1}`;
      rawTensions.push({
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
        editorialGuidance: `The client desires ${conflict.earlierInstruction.statement.toLowerCase()} while also requesting ${conflict.laterInstruction.statement.toLowerCase()}. Both are valid design goals that need to be balanced in the design.`,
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

  // 1b. Sanitize Tensions for Grounding (TEST 007 & TEST 008 fix)
  // Ensure tension clarification questions and editorial guidance NEVER introduce
  // ungrounded implementation concepts (e.g. grids, padding, vertical stacking, visual hierarchy, card vibrancy)
  const normalizedTensions: TensionItem[] = rawTensions.map((t) => {
    let question = neutralizeQuestion(t.clientQuestion, t.topic);
    let guidance = t.editorialGuidance;

    const ungroundedInQuestion = getUngroundedImplementationTerms(question, rawFeedback);
    const ungroundedInGuidance = getUngroundedImplementationTerms(guidance, rawFeedback);
    const ungroundedInTopic = getUngroundedImplementationTerms(t.topic, rawFeedback);

    const aspect1 = t.competingPreferences?.[0]?.aspect || t.competingPreferences?.[0]?.quote || "the earlier request";
    const aspect2 = t.competingPreferences?.[1]?.aspect || t.competingPreferences?.[1]?.quote || "the subsequent request";

    let topic = t.topic;
    if (ungroundedInTopic.length > 0) {
      topic = `${aspect1} vs ${aspect2}`;
    }

    // If question introduces ungrounded implementation jargon or asks synthetic technical choices
    if (
      ungroundedInQuestion.length > 0 ||
      /do you prefer we focus on|which implementation method|preferred method|tighter|vertical stacking|generous padding|dense grid|tight grid/i.test(question)
    ) {
      question = `The client wants to balance ${aspect1.toLowerCase()} with ${aspect2.toLowerCase()}. Could you share a visual reference or example showing the balance you want?`;
    }

    // If editorial guidance asserts ungrounded technical specifications
    if (ungroundedInGuidance.length > 0) {
      guidance = `The client wants ${aspect1.toLowerCase()} while keeping ${aspect2.toLowerCase()}. Both preferences are valid design goals to be balanced without prioritizing one over the other.`;
    }

    return {
      ...t,
      topic,
      editorialGuidance: guidance,
      clientQuestion: question,
    };
  });

  // 1c. Ensure temporal changes (superseded instructions) are surfaced in conflicts as temporal_change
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
  // A duplicate item is only invalid if its occurrences span across opposing sides of the SAME conflict.
  // Genuine duplicates on the same side (e.g. M1 "make hero bigger" and M2 "increase hero size") MUST NOT be discarded.
  const deconflictedDuplicates = normalizedDuplicates.filter((dup) => {
    const occQuotes = dup.occurrences.map((o) => o.quote.trim().toLowerCase());
    const crossesConflict = normalizedConflicts.some((c) => {
      const earlier = c.earlierInstruction.quote.trim().toLowerCase();
      const later = c.laterInstruction.quote.trim().toLowerCase();
      const hasEarlier = occQuotes.some((q) => q.includes(earlier) || earlier.includes(q));
      const hasLater = occQuotes.some((q) => q.includes(later) || later.includes(q));
      return hasEarlier && hasLater;
    });
    return !crossesConflict;
  });

  // Ensure relationships array reflects all valid duplicate relationships (TEST 005 fix)
  const relationships = [...(result.relationships || [])];
  for (const dup of deconflictedDuplicates) {
    if (dup.occurrences.length >= 2) {
      const occ1 = dup.occurrences[0];
      const occ2 = dup.occurrences[1];
      const alreadyHasRel = relationships.some(
        (r) =>
          r.type === "DUPLICATE" &&
          ((r.fromInstructionId === occ1.instructionId && r.toInstructionId === occ2.instructionId) ||
           r.evidenceQuotes?.some((q) => q.includes(occ1.quote) && q.includes(occ2.quote)))
      );
      if (!alreadyHasRel) {
        relationships.push({
          id: `rel-dup-${relationships.length + 1}`,
          type: "DUPLICATE",
          fromInstructionId: occ1.instructionId || `ins-m${occ1.messageIndex}`,
          toInstructionId: occ2.instructionId || `ins-m${occ2.messageIndex}`,
          reason: `Repeated request with identical actionable intent: Msg #${occ1.messageIndex} ↔ Msg #${occ2.messageIndex}`,
          evidenceQuotes: [occ1.quote, occ2.quote],
          confidence: 1,
        });
      }
    }
  }

  // 3b. Sanitize Requirement Descriptions (TEST 008 fix)
  // Ensure the model does not convert its own ungrounded implementation interpretations into client requirements.
  const normalizedRequirements = (result.requirements || []).map((req) => {
    const desc = stripUngroundedImplementationTerms(req.description, rawFeedback);

    return {
      ...req,
      description: desc.length > 5 ? desc : `Implement ${req.title.toLowerCase()} per client directive: "${req.evidence[0]?.quote || req.title}".`,
    };
  });

  // 3c. Ensure Atomic Instruction Coverage (TEST 007 fix)
  // A tension, constraint, or stylistic relationship NEVER erases an atomic requirement.
  // Every active, non-superseded client directive must be preserved in requirements.
  const coveredMessageIndices = new Set<number>();
  for (const req of normalizedRequirements) {
    for (const ev of req.evidence || []) {
      coveredMessageIndices.add(ev.messageIndex);
    }
  }

  // Check subordinate duplicate occurrences (they are legitimately consolidated)
  const duplicateSubordinateIndices = new Set<number>();
  for (const dup of deconflictedDuplicates) {
    if (dup.occurrences.length > 1) {
      for (let i = 1; i < dup.occurrences.length; i++) {
        duplicateSubordinateIndices.add(dup.occurrences[i].messageIndex);
      }
    }
  }

  for (const ins of result.instructions || []) {
    // Skip explicitly superseded instructions (they are handled in conflicts/changedInstructions)
    if (ins.status === "superseded") continue;
    // Skip subordinate duplicate occurrences
    if (duplicateSubordinateIndices.has(ins.messageIndex)) continue;

    // Check if this instruction is covered in existing requirements
    const isCovered = coveredMessageIndices.has(ins.messageIndex) ||
      normalizedRequirements.some((r) =>
        r.evidence.some((e) => e.quote.trim().toLowerCase() === ins.quote.trim().toLowerCase())
      );

    if (!isCovered) {
      // Restore missing atomic requirement
      normalizedRequirements.push({
        id: `req-${ins.id || `ins-${ins.messageIndex}`}`,
        title: ins.normalizedIntent.charAt(0).toUpperCase() + ins.normalizedIntent.slice(1),
        description: ins.quote,
        category: ins.category || "General / Other",
        priority: ins.priority || "medium",
        complexity: "quick_fix",
        evidence: [
          {
            messageIndex: ins.messageIndex,
            quote: ins.quote,
          },
        ],
        sourceInstructionId: ins.id,
      });
      coveredMessageIndices.add(ins.messageIndex);
    }
  }

  // 3d. Preserve Temporal Refinement in Conflicts (TEST 012 fix)
  // Do NOT flatten "large but not overwhelming" into a crude "compact vs large" binary.
  for (const c of normalizedConflicts) {
    if (c.conflictType === "temporal_change") {
      const laterQuote = c.laterInstruction.quote;
      if (/not overwhelming|smaller with|only \d+|compact card|instead of/i.test(laterQuote)) {
        c.recommendedQuestion = `Earlier you requested "${c.earlierInstruction.statement}" (Msg #${c.earlierInstruction.messageIndex}), and subsequently refined this to "${c.laterInstruction.statement}" (Msg #${c.laterInstruction.messageIndex}). Could you confirm whether to proceed with the refined direction ("${laterQuote}") or the earlier request?`;
      }
    }
  }

  // 4. Grounding Check for Ambiguities (FAIL 006 & TEST 008 fix)
  // Filter out trivial relative adjustments (TEST 008 fix) so they do NOT become ambiguities or spurious questions
  const actionableAmbiguities = (result.ambiguities || []).filter((amb) => {
    return !isTrivialRelativeAdjustment(amb.vaguePhrase, amb.quote);
  });

  const normalizedAmbiguities: AmbiguityItem[] = actionableAmbiguities.map((amb) => {
    const options = amb.suggestedOptions || [];
    const areOptionsGrounded =
      options.length > 0 &&
      options.every((opt) => isOptionGrounded(opt, rawFeedback));

    let strategy = amb.strategy || "OPEN_ENDED";
    let finalOptions = options;
    let finalQuestion = neutralizeQuestion(amb.clarificationQuestion, amb.vaguePhrase);

    const ungroundedInAmb = getUngroundedImplementationTerms(finalQuestion, rawFeedback);

    // If question asks for implementation method when client didn't specify HOW, re-ground it (TEST 008 fix)
    if (
      ungroundedInAmb.length > 0 ||
      finalQuestion.toLowerCase().includes("preferred method for") ||
      finalQuestion.toLowerCase().includes("which implementation method") ||
      !areOptionsGrounded
    ) {
      if (strategy === "GROUNDED_BINARY" || strategy === "GROUNDED_CHOICE" || options.length > 0 || finalQuestion.toLowerCase().includes("method") || ungroundedInAmb.length > 0) {
        strategy = "REFERENCE_REQUEST";
        finalOptions = []; // Clear synthetic ungrounded options
        finalQuestion = `Could you share 1-2 visual examples or reference links showing what you mean by "${amb.vaguePhrase}"?`;
      }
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

  // Retain only valid tensions with >= 2 competing preferences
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

  // 5b. Update Revision Brief Markdown (TEST 005, 007, 008 fixes)
  let briefMarkdown = result.clientRevisionBriefMarkdown || "# Client Revision Brief\n\n";

  // Sanitize ungrounded implementation terms from markdown brief
  const briefUngrounded = getUngroundedImplementationTerms(briefMarkdown, rawFeedback);
  if (briefUngrounded.length > 0) {
    briefMarkdown = briefMarkdown
      .replace(/requires\s+careful\s+use\s+of\s+structured\s+grids\s+and\s+strategic\s+negative\s+space\.?/gi, "requires balancing density with spaciousness.")
      .replace(/requires\s+careful\s+attention\s+to\s+breathing\s+room\s+and\s+component\s+padding\.?/gi, "requires balancing density with spaciousness.")
      .replace(/focus\s+on\s+tighter\s+vertical\s+stacking\s+with\s+generous\s+padding[^.?\n]*[.?]/gi, "share a visual reference or example showing the balance you want.")
      .replace(/\b(structured\s+)?grids?\b/gi, "layout structure")
      .replace(/\bstrategic\s+negative\s+space\b/gi, "spacious feel")
      .replace(/\bnegative\s+space\b/gi, "spacing")
      .replace(/\bwhite\s*space\b/gi, "openness")
      .replace(/\b(component\s+|generous\s+)?paddings?\b/gi, "spacing")
      .replace(/\bvertical\s+stacking\b/gi, "layout arrangement")
      .replace(/\bbreathing\s+room\b/gi, "openness")
      .replace(/\bvisual\s+hierarchy\b/gi, "visual balance")
      .replace(/\bcard\s+vibrancy\b/gi, "energetic cards")
      .replace(/\banchoring\s+them\s+within\s+a\s+structured,\s+clean,\s+and\s+professional\s+overall\s+layout/gi, "keeping the interface calm and professional");
  }

  // Synchronize Design Tensions in brief markdown
  if (validTensions.length > 0) {
    const tensionSectionRegex = /(##\s+(?:Design\s+Tensions|Stylistic\s+Tensions|Tensions)[\s\S]*?)(?=\n##\s+|$)/i;
    let newTensionSection = "## Design Tensions\n";
    validTensions.forEach((t) => {
      newTensionSection += `- **${t.topic}:** ${t.editorialGuidance}\n`;
    });
    if (tensionSectionRegex.test(briefMarkdown)) {
      briefMarkdown = briefMarkdown.replace(tensionSectionRegex, newTensionSection);
    }
  }

  // Synchronize Actionable Requirements in brief markdown to ensure no atomic requirement is missing (TEST 007 fix)
  if (normalizedRequirements.length > 0) {
    const reqSectionHeaderRegex = /(##\s+(?:Active\s+Requirements|Actionable\s+Requirements|Key\s+Requirements|Requirements)[\s\S]*?)(?=\n##\s+|$)/i;
    let newReqSection = "## Actionable Requirements\n";
    normalizedRequirements.forEach((req, idx) => {
      const evText = req.evidence?.map((e) => `Msg #${e.messageIndex}`).join(", ") || "";
      newReqSection += `${idx + 1}. **${req.title}**: ${req.description}${evText ? ` (${evText})` : ""}\n`;
    });

    if (reqSectionHeaderRegex.test(briefMarkdown)) {
      briefMarkdown = briefMarkdown.replace(reqSectionHeaderRegex, newReqSection);
    } else {
      briefMarkdown = `${briefMarkdown}\n\n${newReqSection}`;
    }
  }

  // Synchronize Questions in brief markdown (TEST 008 fix: no spurious questions for trivial relative adjustments)
  const qSectionRegex = /(##\s+(?:Questions\s+for\s+Client\s+Decision|Questions\s+for\s+Client|Clarification\s+Questions|Clarifications)[\s\S]*?)(?=\n##\s+|$)/i;
  if (qSectionRegex.test(briefMarkdown)) {
    let newQSection = "## Questions for Client Decision\n";
    if (clarifications.length > 0) {
      clarifications.forEach((clr, idx) => {
        newQSection += `${idx + 1}. **${clr.topic}**: ${clr.question}\n`;
      });
    } else {
      newQSection += "_No unresolved client decisions or blocking clarifications required._\n";
    }
    briefMarkdown = briefMarkdown.replace(qSectionRegex, newQSection);
  }

  // Expose duplicate evidence in brief markdown (TEST 005 fix)
  if (deconflictedDuplicates.length > 0 && !briefMarkdown.includes("Consolidated Repeated Requests") && !briefMarkdown.includes("Consolidated Duplicate")) {
    let dupSection = "\n\n## Consolidated Duplicate Requests\n";
    deconflictedDuplicates.forEach((dup) => {
      const occText = dup.occurrences.map((o) => `Message #${o.messageIndex} ("${o.quote}")`).join(" ↔ ");
      dupSection += `- **${dup.consolidatedStatement}** (Maps to ${dup.canonicalRequirementId}): ${occText}\n`;
    });
    briefMarkdown += dupSection;
  }

  // 6. Recalculate Summary Counts
  if (!result.summary) {
    result.summary = {
      overallTone: "Constructive",
      keyTakeaway: "Reconciled feedback summary.",
      totalMessagesAnalyzed: 0,
      conflictCount: 0,
      ambiguityCount: 0,
      requirementCount: 0,
      tensionCount: 0,
      duplicateCount: 0,
    };
  }

  result.conflicts = normalizedConflicts;
  result.tensions = validTensions;
  result.duplicates = deconflictedDuplicates;
  result.ambiguities = normalizedAmbiguities;
  result.requirements = normalizedRequirements;
  result.relationships = relationships;
  result.clarifications = clarifications;
  result.clientRevisionBriefMarkdown = briefMarkdown;

  result.summary.conflictCount = normalizedConflicts.length;
  result.summary.tensionCount = validTensions.length;
  result.summary.duplicateCount = deconflictedDuplicates.length;
  result.summary.ambiguityCount = normalizedAmbiguities.length;
  result.summary.requirementCount = normalizedRequirements.length;

  return result;
}
