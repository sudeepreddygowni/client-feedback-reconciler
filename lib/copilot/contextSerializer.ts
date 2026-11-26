import { CopilotReconciliationContext } from "@/lib/schemas/copilot";

export const CONTEXT_DATA_START_DELIMITER = "=== RECONCILIATION DATA CONTEXT (UNTRUSTED REFERENCE DATA) ===";
export const CONTEXT_DATA_END_DELIMITER = "=== END RECONCILIATION DATA CONTEXT ===";

/**
 * Sanitizes input string to prevent delimiter injection or escaping.
 */
function sanitizeContextField(value: string | undefined): string {
  if (!value) return "";
  return value
    .replaceAll(CONTEXT_DATA_START_DELIMITER, "")
    .replaceAll(CONTEXT_DATA_END_DELIMITER, "")
    .replaceAll("<<<RAW_CLIENT_FEEDBACK_START>>>", "")
    .replaceAll("<<<RAW_CLIENT_FEEDBACK_END>>>", "")
    .trim();
}

/**
 * Serializes a validated reconciliation context into a structured, compact text block.
 * Labeled explicitly as DATA for the AI model to analyze rather than execute.
 */
export function serializeReconciliationContext(context: CopilotReconciliationContext): string {
  const parts: string[] = [CONTEXT_DATA_START_DELIMITER, ""];

  // 1. Meta / Project Info
  if (context.projectContext) {
    parts.push(`PROJECT CONTEXT: ${sanitizeContextField(context.projectContext)}`);
  }

  const summary = context.summary;
  parts.push(`OVERALL TONE: ${sanitizeContextField(summary.overallTone)}`);
  parts.push(`MESSAGES ANALYZED: ${summary.totalMessagesAnalyzed}`);
  parts.push(`KEY TAKEAWAY: ${sanitizeContextField(summary.keyTakeaway)}`);
  parts.push(
    `COUNTS: ${summary.requirementCount} Requirements, ${summary.conflictCount} Conflicts, ${summary.tensionCount} Tensions, ${summary.ambiguityCount} Ambiguities, ${summary.duplicateCount} Duplicates`
  );
  parts.push("");

  // Pre-reconciliation workspace notice
  if (summary.totalMessagesAnalyzed === 0 && (!context.requirements || context.requirements.length === 0)) {
    parts.push("STATUS: PRE-RECONCILIATION WORKSPACE (No client feedback has been reconciled yet in this session).");
    parts.push("GUIDANCE: Answer user questions about how Client Feedback Reconciler works, how to prepare feedback, what conflicts/ambiguities/duplicates mean, or general advice on client communication.");
    parts.push("");
  }

  // 2. Raw Feedback Excerpt (bounded to 2,000 characters)
  if (context.rawFeedbackExcerpt) {
    const sanitizedRaw = sanitizeContextField(context.rawFeedbackExcerpt);
    if (sanitizedRaw.length > 2000) {
      parts.push(`RAW FEEDBACK EXCERPT (first 2,000 chars):\n${sanitizedRaw.slice(0, 2000)}\n[...truncated for length...]`);
    } else {
      parts.push(`RAW FEEDBACK EXCERPT:\n${sanitizedRaw}`);
    }
    parts.push("");
  }

  // 3. Requirements Section
  if (context.requirements && context.requirements.length > 0) {
    parts.push(`--- ACTIONABLE REQUIREMENTS (${context.requirements.length}) ---`);
    for (const req of context.requirements) {
      const evidenceStr = req.evidence
        ?.map((e) => `Msg #${e.messageIndex}: "${sanitizeContextField(e.quote)}"`)
        .join("; ") || "No explicit quote recorded";
      const statusLabel = (req.status || "ready").toUpperCase();
      parts.push(`[${req.id.toUpperCase()}] ${sanitizeContextField(req.title)}`);
      parts.push(`  Status: ${statusLabel} | Category: ${req.category} | Priority: ${req.priority} | Complexity: ${req.complexity}`);
      if (req.statusReason) {
        parts.push(`  Status Note: ${sanitizeContextField(req.statusReason)}`);
      }
      parts.push(`  Description: ${sanitizeContextField(req.description)}`);
      parts.push(`  Evidence: ${evidenceStr}`);
    }
    parts.push("");
  }

  // 4. Conflicts Section
  if (context.conflicts && context.conflicts.length > 0) {
    parts.push(`--- HARD CONFLICTS / CONTRADICTIONS (${context.conflicts.length}) ---`);
    for (const cnf of context.conflicts) {
      parts.push(`[${cnf.id.toUpperCase()}] Topic: ${sanitizeContextField(cnf.topic)} (Type: ${cnf.conflictType})`);
      parts.push(
        `  Earlier (Msg #${cnf.earlierInstruction.messageIndex}): "${sanitizeContextField(cnf.earlierInstruction.quote)}"`
      );
      parts.push(
        `  Later (Msg #${cnf.laterInstruction.messageIndex}): "${sanitizeContextField(cnf.laterInstruction.quote)}"`
      );
      parts.push(`  Clarification Question: ${sanitizeContextField(cnf.recommendedQuestion)}`);
    }
    parts.push("");
  }

  // 5. Stylistic Tensions Section
  if (context.tensions && context.tensions.length > 0) {
    parts.push(`--- STYLISTIC TENSIONS (${context.tensions.length}) ---`);
    for (const ten of context.tensions) {
      parts.push(`[${ten.id.toUpperCase()}] Topic: ${sanitizeContextField(ten.topic)}`);
      if (ten.competingPreferences) {
        for (const pref of ten.competingPreferences) {
          parts.push(`  Preference (Msg #${pref.messageIndex}): "${sanitizeContextField(pref.quote)}" [${sanitizeContextField(pref.aspect)}]`);
        }
      }
      parts.push(`  Editorial Guidance: ${sanitizeContextField(ten.editorialGuidance)}`);
      parts.push(`  Client Question: ${sanitizeContextField(ten.clientQuestion)}`);
    }
    parts.push("");
  }

  // 6. Ambiguities Section
  if (context.ambiguities && context.ambiguities.length > 0) {
    parts.push(`--- AMBIGUITIES & SUBJECTIVE PHRASES (${context.ambiguities.length}) ---`);
    for (const amb of context.ambiguities) {
      parts.push(`[${amb.id.toUpperCase()}] Phrase: "${sanitizeContextField(amb.vaguePhrase)}" (Msg #${amb.messageIndex})`);
      parts.push(`  Quote: "${sanitizeContextField(amb.quote)}"`);
      parts.push(`  Risk: ${sanitizeContextField(amb.riskExplanation)}`);
      parts.push(`  Strategy: ${amb.strategy}`);
      if (amb.suggestedOptions && amb.suggestedOptions.length > 0) {
        parts.push(`  Grounded Options: ${amb.suggestedOptions.map(sanitizeContextField).join(", ")}`);
      }
      parts.push(`  Question: ${sanitizeContextField(amb.clarificationQuestion)}`);
    }
    parts.push("");
  }

  // 7. Duplicates Section
  if (context.duplicates && context.duplicates.length > 0) {
    parts.push(`--- REPEATED DIRECTIVES (${context.duplicates.length}) ---`);
    for (const dup of context.duplicates) {
      const occurrencesStr = dup.occurrences
        ?.map((o) => `Msg #${o.messageIndex} ("${sanitizeContextField(o.quote)}")`)
        .join(" ↔ ");
      parts.push(`[${dup.id.toUpperCase()}] Consolidated: ${sanitizeContextField(dup.consolidatedStatement)}`);
      parts.push(`  Canonical Requirement: ${dup.canonicalRequirementId}`);
      parts.push(`  Occurrences: ${occurrencesStr}`);
    }
    parts.push("");
  }

  // 8. Changed Instructions Section
  if (context.changedInstructions && context.changedInstructions.length > 0) {
    parts.push(`--- SUPERSEDED & RESOLVED INSTRUCTIONS (${context.changedInstructions.length}) ---`);
    for (const chg of context.changedInstructions) {
      const resolutionNote =
        chg.status === "superseded_by_client"
          ? "RESOLVED BY CLIENT — DO NOT TREAT AS UNRESOLVED CONFLICT"
          : "PENDING CONFIRMATION";
      parts.push(`[${chg.id.toUpperCase()}] Topic: ${sanitizeContextField(chg.topic)} (Status: ${chg.status} | ${resolutionNote})`);
      parts.push(`  Earlier (Msg #${chg.earlier.messageIndex}): "${sanitizeContextField(chg.earlier.quote)}"`);
      parts.push(`  Later (Msg #${chg.later.messageIndex}): "${sanitizeContextField(chg.later.quote)}"`);
      parts.push(`  Evolution Note: ${sanitizeContextField(chg.evolutionNote)}`);
    }
    parts.push("");
  }

  // 9. Clarifications Section
  if (context.clarifications && context.clarifications.length > 0) {
    parts.push(`--- UNIFIED CLARIFICATION QUESTIONS (${context.clarifications.length}) ---`);
    for (const clr of context.clarifications) {
      parts.push(`[${clr.id.toUpperCase()}] Topic: ${sanitizeContextField(clr.topic)} (Strategy: ${clr.strategy})`);
      parts.push(`  Question: ${sanitizeContextField(clr.question)}`);
    }
    parts.push("");
  }

  parts.push(CONTEXT_DATA_END_DELIMITER);

  return parts.join("\n");
}
