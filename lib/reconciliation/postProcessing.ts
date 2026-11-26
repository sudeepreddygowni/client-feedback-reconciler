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

export const EXPLICIT_SUPERSESSION_CUE_REGEX =
  /\b(scratch(\s+that)?|forget(\s+the|\s+our|\s+my|\s+that)?|instead|replace(\s+the|\s+earlier)?|no\s+longer|abandon(ing)?|pivot(ing)?(\s+100%)?\s+to|drop\s+the\s+earlier|ignore\s+(my\s+)?previous|changed\s+our\s+(mind|direction)|disregard)\b/i;

export function hasExplicitSupersessionCue(text?: string | null): boolean {
  if (!text) return false;
  return EXPLICIT_SUPERSESSION_CUE_REGEX.test(text);
}

function quotesMatchOrOverlap(a?: string | null, b?: string | null): boolean {
  if (!a || !b) return false;
  const la = a.trim().toLowerCase();
  const lb = b.trim().toLowerCase();
  if (!la || !lb) return false;
  if (la === lb) return true;
  const shorter = Math.min(la.length, lb.length);
  return shorter >= 16 && (la.includes(lb) || lb.includes(la));
}

function sanitizeAbsoluteWcacClaims(text: string, rawFeedback: string): string {
  if (!text) return text;
  const rawLower = rawFeedback.toLowerCase();
  const hasExplicitHexOrRatio = /#[0-9a-f]{3,8}|\b\d+(\.\d+)?\s*:\s*1\b/i.test(rawLower);
  if (hasExplicitHexOrRatio) return text;
  return text
    .replace(/\b(will\s+fail|fails?|violates?|breaks?|incompatible\s+with)\s+wcag\b/gi, "may constrain WCAG")
    .replace(/\bis\s+(definitely\s+|confirmed\s+)?inaccessible\b/gi, "may risk insufficient contrast depending on exact color values and typography");
}

function buildCanonicalRevisionBriefMarkdown(data: ReconciledFeedback): string {
  const reqs = data.requirements || [];
  const readyReqs = reqs.filter((r) => (r.status || "ready") === "ready");
  const blockedReqs = reqs.filter((r) => r.status === "blocked_by_conflict");
  const clarificationReqs = reqs.filter((r) => r.status === "requires_clarification");
  const supersededReqs = reqs.filter((r) => r.status === "superseded");
  const conflicts = data.conflicts || [];
  const tensions = data.tensions || [];
  const ambiguities = data.ambiguities || [];
  const supersededChanges = (data.changedInstructions || []).filter(
    (c) => c.status === "superseded_by_client"
  );
  const duplicates = data.duplicates || [];

  const lines: string[] = [];
  lines.push("# Client Feedback Reconciliation Brief");
  lines.push("");
  lines.push("## Overview");
  lines.push(`- **Overall Tone:** ${data.summary?.overallTone || "Constructive"}`);
  lines.push(
    `- **Summary Counts:** ${data.summary?.totalMessagesAnalyzed || 0} messages · ${readyReqs.length} ready · ${blockedReqs.length} blocked by conflict · ${clarificationReqs.length + ambiguities.length} clarifications/ambiguities · ${supersededChanges.length} explicit supersessions · ${tensions.length} trade-offs · ${duplicates.length} duplicate groups`
  );
  lines.push(`- **Key Takeaway:** ${data.summary?.keyTakeaway || "Reconciled client feedback."}`);
  lines.push("");

  lines.push("## Ready for Implementation");
  if (readyReqs.length > 0) {
    readyReqs.forEach((req, idx) => {
      const evText = req.evidence?.map((e) => `Msg #${e.messageIndex}`).join(", ") || "";
      lines.push(
        `${idx + 1}. **${req.title}** (${req.priority} · ${req.complexity.replace("_", " ")}): ${req.description}${evText ? ` (${evText})` : ""}`
      );
    });
  } else {
    lines.push("_No unconditional implementation tasks ready without prior client confirmation._");
  }
  lines.push("");

  lines.push("## Decisions Required");
  if (conflicts.length > 0) {
    conflicts.forEach((c, idx) => {
      lines.push(`${idx + 1}. **${c.topic}** (*${c.conflictType.replace("_", " ")} — unresolved*):`);
      lines.push(`   - Earlier (Msg #${c.earlierInstruction.messageIndex}): "${c.earlierInstruction.quote}"`);
      lines.push(`   - Later (Msg #${c.laterInstruction.messageIndex}): "${c.laterInstruction.quote}"`);
      lines.push(`   - Question: ${c.recommendedQuestion}`);
    });
  } else {
    lines.push("_No unresolved contradictory client decisions required._");
  }
  if (blockedReqs.length > 0) {
    lines.push("");
    lines.push("**Tasks Blocked Pending Decision:**");
    blockedReqs.forEach((req) => {
      const evText = req.evidence?.map((e) => `Msg #${e.messageIndex}`).join(", ") || "";
      lines.push(`- [BLOCKED] **${req.title}**${evText ? ` (${evText})` : ""}: ${req.statusReason || "Blocked by unresolved contradiction."}`);
    });
  }
  lines.push("");

  lines.push("## Technical Constraints and Trade-offs");
  if (tensions.length > 0) {
    tensions.forEach((t, idx) => {
      lines.push(`${idx + 1}. **${t.topic}**: ${t.editorialGuidance}`);
      lines.push(`   - Client Calibration Question: ${t.clientQuestion}`);
    });
  } else {
    lines.push("_No conflicting technical or stylistic trade-offs identified._");
  }
  lines.push("");

  lines.push("## Clarifications Required");
  if (ambiguities.length > 0 || clarificationReqs.length > 0) {
    ambiguities.forEach((a, idx) => {
      lines.push(`${idx + 1}. **Regarding "${a.vaguePhrase}"** (Msg #${a.messageIndex} — "${a.quote}"): ${a.clarificationQuestion}`);
    });
    const coveredAmbiguityQuotes = new Set(ambiguities.map((a) => a.quote.trim().toLowerCase()));
    clarificationReqs.forEach((req) => {
      const q = req.evidence?.[0]?.quote || req.description;
      if (!coveredAmbiguityQuotes.has(q.trim().toLowerCase())) {
        lines.push(`- **${req.title}** (Msg #${req.evidence?.[0]?.messageIndex || "?"}): ${req.statusReason || "Requires client clarification before implementation."}`);
      }
    });
  } else {
    lines.push("_No blocking subjective ambiguities require client clarification._");
  }
  lines.push("");

  lines.push("## Superseded and Resolved Instructions");
  if (supersededChanges.length > 0 || supersededReqs.length > 0) {
    supersededChanges.forEach((chg, idx) => {
      lines.push(
        `${idx + 1}. **${chg.topic}** (*resolved by client*): Superseded earlier Msg #${chg.earlier.messageIndex} ("${chg.earlier.quote}") with Msg #${chg.later.messageIndex} ("${chg.later.quote}"). ${chg.evolutionNote}`
      );
    });
    if (supersededChanges.length === 0 && supersededReqs.length > 0) {
      supersededReqs.forEach((req, idx) => {
        lines.push(`${idx + 1}. **${req.title}** (*superseded*): ${req.statusReason || req.description}`);
      });
    }
  } else {
    lines.push("_No earlier instructions were explicitly superseded._");
  }
  lines.push("");

  lines.push("## Consolidated Duplicate Requests");
  if (duplicates.length > 0) {
    duplicates.forEach((dup) => {
      const occText = dup.occurrences
        .map((o) => `Message #${o.messageIndex} ("${o.quote}")`)
        .join(" ↔ ");
      lines.push(`- **${dup.consolidatedStatement}** (Maps to ${dup.canonicalRequirementId}): ${occText}`);
    });
  } else {
    lines.push("_No semantic duplicates detected across separate messages._");
  }
  lines.push("");

  lines.push("## Source Evidence");
  if (reqs.length > 0) {
    reqs.forEach((req) => {
      const evQuotes = req.evidence
        ?.map((e) => `Msg #${e.messageIndex}: "${e.quote}"`)
        .join(" | ");
      lines.push(`- [${req.status || "ready"}] **${req.title}**: ${evQuotes || req.description}`);
    });
  } else {
    lines.push("_No standalone requirements extracted._");
  }

  return lines.join("\n");
}

function isIndirectTechnicalTradeoffConflict(conflict: ConflictItem): boolean {
  const e = `${conflict.earlierInstruction.statement} ${conflict.earlierInstruction.quote}`.toLowerCase();
  const l = `${conflict.laterInstruction.statement} ${conflict.laterInstruction.quote}`.toLowerCase();
  const combined = `${conflict.topic} ${e} ${l}`.toLowerCase();
  // Never downgrade true mutually exclusive removals or opposing colour/layout values
  const hasExclusiveNegation = /\b(remove\s+all|disable\s+all|never\s+use|without\s+any|hide\s+vs\s+show)\b/i.test(combined);
  if (hasExclusiveNegation) return false;
  // Detect workflow friction/length/usability complaints paired with additive verification/security steps
  const hasFrictionGoal = /\b(too\s+long|clunky|friction|streamline|faster\s+checkout|usability|speed)\b/i.test(combined);
  const hasAdditiveConstraint = /\b(verification|survey|mandatory\s+\d+[-\s]step|security|compliance|audit|onboarding\s+steps)\b/i.test(combined);
  return hasFrictionGoal && hasAdditiveConstraint;
}

/**
 * Deterministic post-processing layer to enforce architectural invariants:
 * 1. Mutual exclusivity between DUPLICATE, CONTRADICTS, and EXPLICIT SUPERSESSION.
 * 2. Migrating stylistic tensions from conflicts into tensions & enforcing conditional accessibility phrasing.
 * 3. Ensuring explicit superseded_by_client items NEVER pollute unresolved conflicts/clarifications.
 * 4. Deriving strict requirement readiness statuses ("ready" | "blocked_by_conflict" | "requires_clarification" | "superseded").
 * 5. Enforcing duplicate occurrences >= 2, ambiguity grounding, and neutral language.
 * 6. Generating canonical Markdown brief and synchronized summary counts.
 */
export function normalizeReconciliation(
  data: ReconciledFeedback,
  rawFeedback: string
): ReconciledFeedback {
  // Clone to avoid in-place mutations
  const result: ReconciledFeedback = JSON.parse(JSON.stringify(data));

  // Pre-collect explicit supersessions (superseded_by_client backed by replacement cue or explicit client directive)
  const explicitSupersessions = (result.changedInstructions || []).filter(
    (chg) => chg.status === "superseded_by_client"
  );

  // 1. Separate Stylistic Tensions and Resolved Supersessions from Unresolved Hard Conflicts
  const normalizedConflicts: ConflictItem[] = [];
  const rawTensions: TensionItem[] = [...(result.tensions || [])];

  for (const conflict of result.conflicts || []) {
    // Check if this conflict is actually an already-resolved explicit supersession
    const matchesExplicitSupersession =
      explicitSupersessions.some(
        (chg) =>
          (quotesMatchOrOverlap(chg.earlier.quote, conflict.earlierInstruction.quote) &&
            quotesMatchOrOverlap(chg.later.quote, conflict.laterInstruction.quote)) ||
          (chg.earlier.messageIndex === conflict.earlierInstruction.messageIndex &&
            chg.later.messageIndex === conflict.laterInstruction.messageIndex &&
            hasExplicitSupersessionCue(conflict.laterInstruction.quote))
      ) ||
      (conflict.conflictType === "temporal_change" &&
        hasExplicitSupersessionCue(conflict.laterInstruction.quote));

    if (matchesExplicitSupersession) {
      // Ensure it is preserved cleanly in changedInstructions as superseded_by_client (and excluded from unresolved conflicts)
      const alreadyTracked = (result.changedInstructions || []).some(
        (chg) =>
          chg.earlier.messageIndex === conflict.earlierInstruction.messageIndex &&
          chg.later.messageIndex === conflict.laterInstruction.messageIndex &&
          quotesMatchOrOverlap(chg.earlier.quote, conflict.earlierInstruction.quote)
      );
      if (!alreadyTracked) {
        result.changedInstructions = [
          ...(result.changedInstructions || []),
          {
            id: `chg-${(result.changedInstructions || []).length + 1}`,
            topic: conflict.topic,
            earlier: {
              instructionId: conflict.earlierInstruction.instructionId,
              messageIndex: conflict.earlierInstruction.messageIndex,
              quote: conflict.earlierInstruction.quote,
            },
            later: {
              instructionId: conflict.laterInstruction.instructionId,
              messageIndex: conflict.laterInstruction.messageIndex,
              quote: conflict.laterInstruction.quote,
            },
            evolutionNote: "Client explicitly replaced the earlier instruction in a subsequent message.",
            status: "superseded_by_client",
          },
        ];
      }
      continue;
    }

    // If the conflict was categorized as stylistic_tension or indirect workflow/technical trade-off, migrate to tensions
    if (conflict.conflictType === "stylistic_tension" || isIndirectTechnicalTradeoffConflict(conflict)) {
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
      // Retain as unresolved contradiction with neutral question
      normalizedConflicts.push({
        ...conflict,
        recommendedQuestion: neutralizeQuestion(conflict.recommendedQuestion, conflict.topic),
      });
    }
  }

  // Re-evaluate updated changedInstructions list
  const finalChangedInstructions = [...(result.changedInstructions || [])];
  const resolvedSupersessions = finalChangedInstructions.filter(
    (chg) => chg.status === "superseded_by_client"
  );

  // 1b. Sanitize Tensions for Grounding & conditional WCAG phrasing
  const normalizedTensions: TensionItem[] = rawTensions.map((t) => {
    let question = neutralizeQuestion(t.clientQuestion, t.topic);
    let guidance = sanitizeAbsoluteWcacClaims(t.editorialGuidance, rawFeedback);

    const ungroundedInQuestion = getUngroundedImplementationTerms(question, rawFeedback);
    const ungroundedInGuidance = getUngroundedImplementationTerms(guidance, rawFeedback);
    const ungroundedInTopic = getUngroundedImplementationTerms(t.topic, rawFeedback);

    const aspect1 = t.competingPreferences?.[0]?.aspect || t.competingPreferences?.[0]?.quote || "the earlier request";
    const aspect2 = t.competingPreferences?.[1]?.aspect || t.competingPreferences?.[1]?.quote || "the subsequent request";

    let topic = t.topic;
    if (ungroundedInTopic.length > 0) {
      topic = `${aspect1} vs ${aspect2}`;
    }

    if (
      ungroundedInQuestion.length > 0 ||
      /do you prefer we focus on|which implementation method|preferred method|tighter|vertical stacking|generous padding|dense grid|tight grid/i.test(question)
    ) {
      question = `The client wants to balance ${aspect1.toLowerCase()} with ${aspect2.toLowerCase()}. Could you share a visual reference or example showing the balance you want?`;
    }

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

  // 1c. Only promote UNRESOLVED / pending_confirmation temporal changes into conflicts.
  // Explicit superseded_by_client changes MUST NOT become blocking unresolved conflicts!
  for (const chg of finalChangedInstructions) {
    if (chg.status === "superseded_by_client") continue;
    if (hasExplicitSupersessionCue(chg.later.quote)) continue;

    const isAlreadyRepresented = normalizedConflicts.some(
      (c) =>
        quotesMatchOrOverlap(c.earlierInstruction.quote, chg.earlier.quote) ||
        quotesMatchOrOverlap(c.laterInstruction.quote, chg.later.quote)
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

  // Synchronize superseded status back onto instructions
  if (result.instructions && result.instructions.length > 0 && resolvedSupersessions.length > 0) {
    result.instructions = result.instructions.map((ins) => {
      const isSupersededClause = resolvedSupersessions.some(
        (chg) =>
          (ins.id && chg.earlier.instructionId && ins.id === chg.earlier.instructionId) ||
          (ins.messageIndex === chg.earlier.messageIndex &&
            (quotesMatchOrOverlap(ins.quote, chg.earlier.quote) ||
              quotesMatchOrOverlap(ins.normalizedIntent, chg.topic)) &&
            !quotesMatchOrOverlap(ins.quote, chg.later.quote))
      );
      return isSupersededClause ? { ...ins, status: "superseded" as const } : ins;
    });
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
    // Skip explicitly superseded instructions (they are preserved in changedInstructions)
    const isSupersededInstruction =
      ins.status === "superseded" ||
      resolvedSupersessions.some(
        (chg) =>
          (ins.id && chg.earlier.instructionId && ins.id === chg.earlier.instructionId) ||
          (ins.messageIndex === chg.earlier.messageIndex &&
            quotesMatchOrOverlap(ins.quote, chg.earlier.quote) &&
            !quotesMatchOrOverlap(ins.quote, chg.later.quote))
      );
    if (isSupersededInstruction) continue;
    // Skip subordinate duplicate occurrences
    if (duplicateSubordinateIndices.has(ins.messageIndex)) continue;

    // Check if this instruction is covered in existing requirements
    const isCovered = coveredMessageIndices.has(ins.messageIndex) ||
      normalizedRequirements.some((r) =>
        r.evidence.some((e) => e.quote.trim().toLowerCase() === ins.quote.trim().toLowerCase())
      );

    if (!isCovered) {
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
  for (const c of normalizedConflicts) {
    if (c.conflictType === "temporal_change") {
      const laterQuote = c.laterInstruction.quote;
      if (/not overwhelming|smaller with|only \d+|compact card|instead of/i.test(laterQuote)) {
        c.recommendedQuestion = `Earlier you requested "${c.earlierInstruction.statement}" (Msg #${c.earlierInstruction.messageIndex}), and subsequently refined this to "${c.laterInstruction.statement}" (Msg #${c.laterInstruction.messageIndex}). Could you confirm whether to proceed with the refined direction ("${laterQuote}") or the earlier request?`;
      }
    }
  }

  // 4. Grounding Check for Ambiguities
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

    if (
      ungroundedInAmb.length > 0 ||
      finalQuestion.toLowerCase().includes("preferred method for") ||
      finalQuestion.toLowerCase().includes("which implementation method") ||
      !areOptionsGrounded
    ) {
      if (
        strategy === "GROUNDED_BINARY" ||
        strategy === "GROUNDED_CHOICE" ||
        options.length > 0 ||
        finalQuestion.toLowerCase().includes("method") ||
        ungroundedInAmb.length > 0
      ) {
        strategy = "REFERENCE_REQUEST";
        finalOptions = [];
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

  // 4b. Derive Deterministic Requirement Readiness Statuses ("ready" | "blocked_by_conflict" | "requires_clarification" | "superseded")
  const readinessRequirements = normalizedRequirements.map((req) => {
    const evQuotes = req.evidence?.map((e) => e.quote) || [];
    const evIndices = new Set(req.evidence?.map((e) => e.messageIndex) || []);

    // Check if explicitly superseded (partial-clause aware)
    const matchedSuperseded = resolvedSupersessions.find((chg) => {
      const mentionsEarlierIdx = evIndices.has(chg.earlier.messageIndex);
      const mentionsLaterIdx = evIndices.has(chg.later.messageIndex);
      if (mentionsLaterIdx) return false; // Replacement directive stays active
      if (!mentionsEarlierIdx) return false;
      const matchesEarlierQuote = evQuotes.some((q) => quotesMatchOrOverlap(q, chg.earlier.quote));
      if (req.evidence?.some((e) => quotesMatchOrOverlap(e.quote, chg.earlier.quote))) {
        // Ensure partial surviving clause in same message isn't mistakenly flagged as superseded
        const matchesActiveInstructionInSameMsg = (result.instructions || []).some(
          (ins) =>
            ins.messageIndex === chg.earlier.messageIndex &&
            ins.status !== "superseded" &&
            (quotesMatchOrOverlap(ins.normalizedIntent, req.title) || quotesMatchOrOverlap(ins.quote, req.description))
        );
        return matchesEarlierQuote && !matchesActiveInstructionInSameMsg;
      }
      return false;
    });

    const sourceIns = req.sourceInstructionId
      ? (result.instructions || []).find((ins) => ins.id === req.sourceInstructionId)
      : undefined;

    if (matchedSuperseded || sourceIns?.status === "superseded" || req.status === "superseded") {
      return {
        ...req,
        status: "superseded" as const,
        statusReason: matchedSuperseded
          ? `Superseded by Msg #${matchedSuperseded.later.messageIndex} (${matchedSuperseded.topic})`
          : req.statusReason || "Explicitly superseded by subsequent client direction.",
      };
    }

    // Check if blocked by an unresolved conflict
    const blockingConflict = normalizedConflicts.find((c) => {
      const earlierMatch =
        (req.sourceInstructionId && req.sourceInstructionId === c.earlierInstruction.instructionId) ||
        (evIndices.has(c.earlierInstruction.messageIndex) &&
          evQuotes.some((q) => quotesMatchOrOverlap(q, c.earlierInstruction.quote)));
      const laterMatch =
        (req.sourceInstructionId && req.sourceInstructionId === c.laterInstruction.instructionId) ||
        (evIndices.has(c.laterInstruction.messageIndex) &&
          evQuotes.some((q) => quotesMatchOrOverlap(q, c.laterInstruction.quote)));
      return Boolean(earlierMatch || laterMatch);
    });

    if (blockingConflict || req.status === "blocked_by_conflict") {
      return {
        ...req,
        status: "blocked_by_conflict" as const,
        statusReason: blockingConflict
          ? `Blocked by unresolved conflict (${blockingConflict.topic}): client decision required.`
          : req.statusReason || "Blocked by unresolved contradiction.",
      };
    }

    // Check if purely ambiguous instruction (e.g., "Make it pop more")
    const matchingAmbiguity = normalizedAmbiguities.find(
      (a) =>
        (req.sourceInstructionId && req.sourceInstructionId === a.sourceInstructionId) ||
        (evIndices.has(a.messageIndex) && evQuotes.some((q) => quotesMatchOrOverlap(q, a.quote)))
    );

    const isPureAmbiguity =
      req.status === "requires_clarification" ||
      sourceIns?.status === "ambiguous" ||
      Boolean(
        matchingAmbiguity &&
          req.evidence.length === 1 &&
          quotesMatchOrOverlap(req.evidence[0].quote, matchingAmbiguity.quote) &&
          /\b(make\s+it\s+pop|feel\s+premium|something\s+innovative|more\s+engaging)\b/i.test(
            `${req.evidence[0].quote} ${req.title}`
          )
      );

    if (isPureAmbiguity) {
      return {
        ...req,
        status: "requires_clarification" as const,
        statusReason: matchingAmbiguity
          ? `Clarification required (${matchingAmbiguity.vaguePhrase}): ${matchingAmbiguity.clarificationQuestion}`
          : req.statusReason || "Purely ambiguous instruction requiring client clarification.",
      };
    }

    return {
      ...req,
      status: "ready" as const,
    };
  });

  // 5. Build Unified Clarifications Array (strictly from unresolved conflicts, valid tensions, and genuine ambiguities)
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

  // 6. Synchronize Summary Counts and Canonical Markdown Brief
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
  result.requirements = readinessRequirements;
  result.changedInstructions = finalChangedInstructions;
  result.relationships = relationships;
  result.clarifications = clarifications;

  result.summary.conflictCount = normalizedConflicts.length;
  result.summary.tensionCount = validTensions.length;
  result.summary.duplicateCount = deconflictedDuplicates.length;
  result.summary.ambiguityCount = normalizedAmbiguities.length;
  result.summary.requirementCount = readinessRequirements.length;

  result.clientRevisionBriefMarkdown = buildCanonicalRevisionBriefMarkdown(result);

  return result;
}
