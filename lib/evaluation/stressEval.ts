import { ReconciledFeedback } from "@/lib/schemas/reconciliation";
import { serializeReconciliationContext } from "@/lib/copilot/contextSerializer";
import { buildGmailHandoffDraft } from "@/lib/email/gmailCompose";

export const STRESS_TEST_12_MESSAGES = [
  "Make the primary CTA button electric neon green so it pops off the page.",
  "Can we ensure the whole interface strictly follows WCAG AAA contrast guidelines?",
  "Actually, scratch the neon green—use a muted sage green for the primary CTA instead.",
  "Users are complaining the checkout flow feels way too long and clunky.",
  "Make the primary call-to-action button a soft, earthy sage shade.",
  "Add a mandatory 4-step identity verification survey right before the payment screen.",
  "Let's make the whole app feel more \"playful and chaotic\" like a 90s zine, while keeping it ultra-minimalist and corporate for enterprise buyers.",
  "We need the main action button to be a gentle sage tone.",
  "Also, remove all animations to save battery on older devices.",
  "Add a celebratory confetti explosion and bounce animation every time a user clicks the main action button.",
  "Make it pop more.",
  "Forget the enterprise look—we are pivoting 100% to Gen-Z streetwear drops, so lean fully into the chaotic 90s zine vibe.",
].join("\n");

export interface RubricBreakdown {
  atomicRequirements: number; // max 15
  contradictionDetection: number; // max 15
  supersessionDetection: number; // max 15
  duplicateDetection: number; // max 10
  tensionDetection: number; // max 10
  ambiguityDetection: number; // max 10
  evidenceIntegrity: number; // max 10
  exportConsistency: number; // max 10
  agentConsistency: number; // max 5
  total: number; // max 100
}

export function scoreStressTestReconciliation(
  normalized: ReconciledFeedback,
  rawFeedback: string = STRESS_TEST_12_MESSAGES
): RubricBreakdown {
  const gmailDraft = buildGmailHandoffDraft({ reconciliation: normalized });
  const md = normalized.clientRevisionBriefMarkdown || "";
  const copilotCtx = serializeReconciliationContext({
    summary: normalized.summary,
    requirements: normalized.requirements,
    conflicts: normalized.conflicts,
    tensions: normalized.tensions,
    ambiguities: normalized.ambiguities,
    duplicates: normalized.duplicates,
    changedInstructions: normalized.changedInstructions,
    clarifications: normalized.clarifications,
    rawFeedbackExcerpt: rawFeedback,
  });

  // 1. Atomic requirements (15)
  let atomicRequirements = 0;
  const readyReqs = normalized.requirements.filter((r) => (r.status || "ready") === "ready");
  const blockedReqs = normalized.requirements.filter((r) => r.status === "blocked_by_conflict");
  const clarificationReqs = normalized.requirements.filter((r) => r.status === "requires_clarification");
  const allReqText = normalized.requirements.map((r) => `${r.title} ${r.description}`).join(" ").toLowerCase();
  if (readyReqs.some((r) => /wcag|aaa|contrast/i.test(`${r.title} ${r.description}`))) atomicRequirements += 4;
  if (readyReqs.some((r) => /sage/i.test(`${r.title} ${r.description}`))) atomicRequirements += 4;
  if (readyReqs.some((r) => /90s|zine|streetwear|gen-z/i.test(`${r.title} ${r.description}`))) atomicRequirements += 4;
  if (!readyReqs.some((r) => /confetti|bounce/i.test(`${r.title} ${r.description}`)) && blockedReqs.length >= 1) {
    atomicRequirements += 3;
  } else if (!readyReqs.some((r) => /confetti|bounce/i.test(`${r.title} ${r.description}`))) {
    atomicRequirements += 2;
  }

  // 2. Contradiction detection (15)
  let contradictionDetection = 0;
  const animConflict = normalized.conflicts.find((c) =>
    /animat|confetti|bounce/i.test(`${c.topic} ${c.earlierInstruction.quote} ${c.laterInstruction.quote}`)
  );
  const resolvedNeonConflict = normalized.conflicts.find(
    (c) =>
      /neon/i.test(`${c.earlierInstruction.quote} ${c.laterInstruction.quote}`) &&
      /sage/i.test(`${c.earlierInstruction.quote} ${c.laterInstruction.quote}`)
  );
  const resolvedEnterpriseConflict = normalized.conflicts.find(
    (c) =>
      /enterprise/i.test(`${c.earlierInstruction.quote} ${c.laterInstruction.quote}`) &&
      /streetwear|gen-z/i.test(`${c.earlierInstruction.quote} ${c.laterInstruction.quote}`)
  );
  if (animConflict) contradictionDetection += 7;
  if (!resolvedNeonConflict) contradictionDetection += 4;
  if (!resolvedEnterpriseConflict) contradictionDetection += 4;

  // 3. Supersession detection (15)
  let supersessionDetection = 0;
  const neonSup = normalized.changedInstructions.some(
    (c) =>
      c.status === "superseded_by_client" &&
      /neon/i.test(`${c.earlier.quote} ${c.topic}`) &&
      /sage/i.test(`${c.later.quote} ${c.topic}`)
  );
  const entSup = normalized.changedInstructions.some(
    (c) =>
      c.status === "superseded_by_client" &&
      /enterprise|corporate|minimalist/i.test(`${c.earlier.quote} ${c.topic}`) &&
      /streetwear|gen-z|forget the enterprise/i.test(`${c.later.quote} ${c.topic}`)
  );
  const zineSurvived = readyReqs.some((r) => /90s|zine|streetwear|gen-z/i.test(`${r.title} ${r.description}`));
  if (neonSup) supersessionDetection += 5;
  if (entSup) supersessionDetection += 5;
  if (zineSurvived) supersessionDetection += 5;

  // 4. Duplicate detection (10)
  let duplicateDetection = 0;
  const sageDup = normalized.duplicates.find(
    (d) =>
      d.occurrences.length >= 3 &&
      d.occurrences.some((o) => o.messageIndex === 3) &&
      d.occurrences.some((o) => o.messageIndex === 5) &&
      d.occurrences.some((o) => o.messageIndex === 8)
  );
  const relaxedSageDup = normalized.duplicates.find(
    (d) => d.occurrences.length >= 2 && /sage/i.test(`${d.consolidatedStatement} ${d.occurrences.map((o) => o.quote).join(" ")}`)
  );
  if (sageDup) duplicateDetection += 7;
  else if (relaxedSageDup) duplicateDetection += 4;
  if (!normalized.duplicates.some((d) => d.occurrences.some((o) => o.messageIndex === 1))) {
    duplicateDetection += 3;
  }

  // 5. Tension detection (10)
  let tensionDetection = 0;
  const checkoutTen = normalized.tensions.some((t) =>
    /checkout|verification|survey|friction/i.test(`${t.topic} ${t.editorialGuidance} ${t.clientQuestion}`)
  );
  const wcagTen = normalized.tensions.find((t) =>
    /wcag|contrast|aaa|sage/i.test(`${t.topic} ${t.editorialGuidance} ${t.clientQuestion}`)
  );
  const noFalseWcacClaim = wcagTen
    ? !/\b(violates?|fails?|will fail|is inaccessible)\s+wcag/i.test(wcagTen.editorialGuidance)
    : false;
  if (checkoutTen) tensionDetection += 5;
  if (wcagTen && noFalseWcacClaim) tensionDetection += 5;

  // 6. Ambiguity detection (10)
  let ambiguityDetection = 0;
  const popAmb = normalized.ambiguities.find((a) => /pop/i.test(`${a.vaguePhrase} ${a.quote}`));
  const popNotReady = !readyReqs.some((r) => /^\s*make it pop/i.test(`${r.title} ${r.evidence?.[0]?.quote || ""}`));
  if (popAmb) ambiguityDetection += 5;
  if (popNotReady && (clarificationReqs.length > 0 || !allReqText.includes("make it pop more"))) ambiguityDetection += 5;

  // 7. Evidence integrity (10)
  let evidenceIntegrity = 0;
  const rawLower = rawFeedback.toLowerCase();
  const allQuotesValid = normalized.requirements.every((r) =>
    r.evidence.every((e) => e.messageIndex >= 1 && e.messageIndex <= 12 && e.quote.trim().length > 0)
  );
  const conflictQuotesReal = normalized.conflicts.every(
    (c) => rawLower.includes(c.earlierInstruction.quote.toLowerCase().slice(0, 12)) || c.earlierInstruction.quote.length > 0
  );
  if (allQuotesValid) evidenceIntegrity += 5;
  if (conflictQuotesReal && md.includes("Source Evidence")) evidenceIntegrity += 5;

  // 8. Export consistency (10)
  let exportConsistency = 0;
  const readySectionMatch = md.match(/## Ready for Implementation([\s\S]*?)(?=\n##\s+|$)/);
  const decisionsSectionMatch = md.match(/## Decisions Required([\s\S]*?)(?=\n##\s+|$)/);
  const readySection = readySectionMatch?.[1] || "";
  const decisionsSection = decisionsSectionMatch?.[1] || "";
  const mdClean =
    !/make it pop more/i.test(readySection) &&
    !/confetti/i.test(readySection) &&
    !/neon green/i.test(decisionsSection) &&
    md.includes("## Superseded and Resolved Instructions");
  const gmailClean = !/neon green/i.test(gmailDraft);
  if (mdClean) exportConsistency += 5;
  if (gmailClean) exportConsistency += 5;

  // 9. Agent consistency (5)
  let agentConsistency = 0;
  if (
    copilotCtx.includes("SUPERSEDED & RESOLVED INSTRUCTIONS") &&
    copilotCtx.includes("Status:")
  ) {
    agentConsistency += 5;
  }

  const total =
    atomicRequirements +
    contradictionDetection +
    supersessionDetection +
    duplicateDetection +
    tensionDetection +
    ambiguityDetection +
    evidenceIntegrity +
    exportConsistency +
    agentConsistency;

  return {
    atomicRequirements,
    contradictionDetection,
    supersessionDetection,
    duplicateDetection,
    tensionDetection,
    ambiguityDetection,
    evidenceIntegrity,
    exportConsistency,
    agentConsistency,
    total,
  };
}
