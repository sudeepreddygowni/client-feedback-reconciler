import { z } from "zod";

/**
 * Verbatim evidence from raw client feedback
 */
export const EvidenceRefSchema = z.object({
  messageIndex: z.coerce.number().int().positive().describe("1-based index of the message where this excerpt originates"),
  quote: z.string().min(1).describe("Exact verbatim quote from the original feedback"),
  contextNote: z.string().optional().describe("Brief note explaining how this quote supports the finding"),
});

export const RequirementCategorySchema = z.preprocess((val) => {
  if (typeof val !== "string") return "General / Other";
  const v = val.toLowerCase().trim();
  if (v.includes("layout") || v.includes("structure")) return "Layout & Structure";
  if (v.includes("visual") || v.includes("style") || v.includes("styling") || v.includes("design")) return "Visual Design & Styling";
  if (v.includes("typo") || v.includes("font")) return "Typography";
  if (v.includes("color") || v.includes("brand")) return "Color & Branding";
  if (v.includes("copy") || v.includes("content") || v.includes("text")) return "Copy & Content";
  if (v.includes("function") || v.includes("interact") || v.includes("feature")) return "Functionality & Interaction";
  if (v.includes("asset") || v.includes("media") || v.includes("image") || v.includes("icon")) return "Assets & Media";
  return "General / Other";
}, z.enum([
  "Layout & Structure",
  "Visual Design & Styling",
  "Typography",
  "Color & Branding",
  "Copy & Content",
  "Functionality & Interaction",
  "Assets & Media",
  "General / Other",
]));

/**
 * Explicit atomic instruction extracted from raw feedback
 */
export const InstructionSchema = z.object({
  id: z.string().describe("Unique identifier, e.g. ins-1"),
  messageIndex: z.coerce.number().int().positive().describe("1-based source message index"),
  quote: z.string().min(1).describe("Verbatim excerpt from client feedback"),
  normalizedIntent: z.string().min(1).describe("Actionable normalized meaning"),
  category: RequirementCategorySchema,
  type: z.preprocess((val) => {
    if (typeof val !== "string") return "requirement";
    const v = val.toLowerCase().trim();
    if (v === "constraint" || v === "preference" || v === "context") return v;
    return "requirement";
  }, z.enum(["requirement", "constraint", "preference", "context"])),
  status: z.preprocess((val) => {
    if (typeof val !== "string") return "active";
    const v = val.toLowerCase().trim();
    if (v === "superseded" || v === "ambiguous" || v === "unresolved") return v;
    return "active";
  }, z.enum(["active", "superseded", "ambiguous", "unresolved"]).default("active")),
  priority: z.preprocess((val) => {
    if (typeof val !== "string") return undefined;
    const v = val.toLowerCase().trim();
    if (v === "high" || v === "medium" || v === "low") return v;
    return undefined;
  }, z.enum(["high", "medium", "low"]).optional()),
  temporalOrder: z.coerce.number().int().positive().default(1).describe("Sequential ordering of the instruction"),
});

/**
 * Principled relationship types between instructions
 */
export const RelationshipTypeSchema = z.preprocess((val) => {
  if (typeof val !== "string") return "COMPATIBLE";
  const v = val.toUpperCase().trim();
  const valid = ["DUPLICATE", "CONTRADICTS", "SUPERSEDES", "REFINES", "QUALIFIES", "TENSION", "SUPPORTS", "COMPATIBLE"];
  if (valid.includes(v)) return v;
  return "COMPATIBLE";
}, z.enum([
  "DUPLICATE",   // Substantially identical actionable intent across >= 2 messages
  "CONTRADICTS",  // Mutually exclusive instructions that cannot both be satisfied
  "SUPERSEDES",   // Subsequent instruction explicitly updates or replaces an earlier one
  "REFINES",      // Subsequent instruction adds specificity or narrows acceptable range
  "QUALIFIES",    // Instruction attaches a constraint to another instruction
  "TENSION",      // Competing but compatible stylistic preferences
  "SUPPORTS",     // Instructions that reinforce the same direction
  "COMPATIBLE",   // Compatible constraints without conflict
]));

export const RelationshipSchema = z.object({
  id: z.string().describe("Unique identifier, e.g. rel-1"),
  type: RelationshipTypeSchema,
  fromInstructionId: z.string(),
  toInstructionId: z.string(),
  reason: z.string().describe("Explanation of why this relationship exists"),
  evidenceQuotes: z.array(z.string()).default([]),
  confidence: z.number().min(0).max(1).default(1),
});

export const RequirementItemSchema = z.object({
  id: z.string().describe("Unique identifier, e.g. req-1"),
  title: z.string().min(1).describe("Concise actionable task title starting with an imperative verb"),
  description: z.string().min(1).describe("Specific implementation details"),
  category: RequirementCategorySchema,
  priority: z.preprocess((val) => {
    if (typeof val !== "string") return "medium";
    const v = val.toLowerCase().trim();
    if (v === "high" || v === "urgent") return "high";
    if (v === "low") return "low";
    return "medium";
  }, z.enum(["high", "medium", "low"]).describe("Task priority based on client emphasis")),
  complexity: z.preprocess((val) => {
    if (typeof val !== "string") return "moderate";
    const v = val.toLowerCase().trim();
    if (v.includes("quick") || v.includes("easy") || v.includes("simple") || v.includes("low")) return "quick_fix";
    if (v.includes("major") || v.includes("complex") || v.includes("hard") || v.includes("high")) return "major_rework";
    return "moderate";
  }, z.enum(["quick_fix", "moderate", "major_rework"]).describe("Estimated development or design complexity")),
  evidence: z.preprocess((val) => {
    if (!Array.isArray(val) || val.length === 0) {
      return [{ messageIndex: 1, quote: "Extracted from client feedback" }];
    }
    return val;
  }, z.array(EvidenceRefSchema).min(1).describe("Direct verbatim quotes proving this requirement exists")),
  sourceInstructionId: z.string().optional(),
  status: z.preprocess((val) => {
    if (typeof val !== "string") return undefined;
    const v = val.toLowerCase().trim();
    if (v === "blocked_by_conflict" || v === "blocked" || v === "conflicted") return "blocked_by_conflict";
    if (v === "requires_clarification" || v === "clarification" || v === "ambiguous") return "requires_clarification";
    if (v === "superseded") return "superseded";
    if (v === "ready" || v === "actionable" || v === "confirmed") return "ready";
    return undefined;
  }, z.enum(["ready", "requires_clarification", "blocked_by_conflict", "superseded"]).optional()),
  statusReason: z.string().optional(),
});

/**
 * Hard contradictions requiring client determination
 */
export const ConflictItemSchema = z.object({
  id: z.string().describe("Unique identifier, e.g. cnf-1"),
  topic: z.string().min(1).describe("Subject of the conflict, e.g. 'Hero Section Size' or 'Color Palette'"),
  earlierInstruction: z.object({
    statement: z.string().describe("What the client requested first"),
    messageIndex: z.coerce.number().int().positive().describe("Message index of earlier request"),
    quote: z.string().describe("Verbatim quote of earlier instruction"),
    instructionId: z.string().optional(),
  }),
  laterInstruction: z.object({
    statement: z.string().describe("What the client requested subsequently"),
    messageIndex: z.coerce.number().int().positive().describe("Message index of subsequent request"),
    quote: z.string().describe("Verbatim quote of subsequent instruction"),
    instructionId: z.string().optional(),
  }),
  conflictType: z.preprocess((val) => {
    if (typeof val !== "string") return "direct_contradiction";
    const v = val.toLowerCase().trim();
    if (v.includes("tension") || v.includes("style") || v.includes("stylistic")) return "stylistic_tension";
    if (v.includes("temporal") || v.includes("change") || v.includes("supersede")) return "temporal_change";
    if (v.includes("scope")) return "scope_discrepancy";
    return "direct_contradiction";
  }, z.enum([
    "direct_contradiction", // Direct A vs Not A (e.g. remove pricing vs keep pricing)
    "stylistic_tension",   // Competing aesthetic preferences (treated as tension)
    "temporal_change",     // Later update altered earlier request
    "scope_discrepancy",    // Discrepancy in project boundaries
  ])),
  resolutionStatus: z.preprocess((val) => {
    if (typeof val === "string" && (val.includes("unresolved") || val.includes("unresoved"))) {
      return "unresolved_requires_client_decision";
    }
    return val;
  }, z.literal("unresolved_requires_client_decision").describe(
    "AI must never choose for the client. Human-in-the-loop requirement."
  )),
  recommendedQuestion: z.string().describe("Neutral, diplomatic clarification question to send the client"),
});

/**
 * Competing stylistic goals that can coexist through thoughtful design balance
 */
export const TensionItemSchema = z.object({
  id: z.string().describe("Unique identifier, e.g. ten-1"),
  topic: z.string().min(1).describe("Aesthetic or stylistic area, e.g. 'Visual Impact vs. Professional Restraint'"),
  competingPreferences: z.array(
    z.object({
      instructionId: z.string().optional(),
      messageIndex: z.number().int().positive(),
      quote: z.string(),
      aspect: z.string().describe("The design aspect, e.g. 'High visual punch' or 'Understated calm'"),
    })
  ).default([]),
  editorialGuidance: z.string().describe("Explanation for freelancer on how both preferences can be reconciled"),
  clientQuestion: z.string().describe("Clarification question for client if calibration is needed"),
});

/**
 * Explicit temporal evolution / supersession of instructions
 */
export const ChangedInstructionItemSchema = z.object({
  id: z.string().describe("Unique identifier, e.g. chg-1"),
  topic: z.string().min(1),
  earlier: z.object({
    instructionId: z.string().optional(),
    messageIndex: z.number().int().positive(),
    quote: z.string(),
  }),
  later: z.object({
    instructionId: z.string().optional(),
    messageIndex: z.number().int().positive(),
    quote: z.string(),
  }),
  evolutionNote: z.string().describe("How the client direction evolved over time"),
  status: z.enum(["superseded_by_client", "pending_confirmation"]).default("superseded_by_client"),
});

export const DuplicateItemSchema = z.object({
  id: z.string().describe("Unique identifier, e.g. dup-1"),
  consolidatedStatement: z.string().min(1).describe("The single consolidated requirement statement"),
  canonicalRequirementId: z.string().describe("Reference ID to the primary requirement (e.g. req-1)"),
  occurrences: z
    .array(
      z.object({
        messageIndex: z.number().int().positive().describe("1-based message index"),
        quote: z.string().describe("Verbatim quote of the repeated request"),
        instructionId: z.string().optional(),
      })
    )
    .default([])
    .describe("List of repeated mentions across the conversation"),
});

export const ClarificationStrategySchema = z.enum([
  "OPEN_ENDED",            // Default for subjective terms without explicit alternatives
  "GROUNDED_BINARY",      // When both alternatives are directly supported in source evidence
  "GROUNDED_CHOICE",      // When multiple options are grounded in source text
  "REFERENCE_REQUEST",    // Asking for a visual example or reference link
  "CONFLICT_CONFIRMATION" // Asking client which contradictory instruction to proceed with
]);

export const AmbiguityItemSchema = z.object({
  id: z.string().describe("Unique identifier, e.g. amb-1"),
  vaguePhrase: z.string().min(1).describe("The subjective buzzword or ambiguous request, e.g. 'make it pop'"),
  messageIndex: z.number().int().positive().describe("1-based message index"),
  quote: z.string().describe("Verbatim quote containing the ambiguity"),
  riskExplanation: z.string().describe("Concrete explanation of why this creates scope creep or rework risk"),
  strategy: ClarificationStrategySchema.default("OPEN_ENDED"),
  suggestedOptions: z
    .array(z.string().min(1))
    .default([])
    .describe("Grounded interpretation options if present in feedback; empty if open-ended"),
  clarificationQuestion: z.string().describe("Targeted question to ask the client to lock down intent"),
  sourceInstructionId: z.string().optional(),
});

export const ClarificationItemSchema = z.object({
  id: z.string().describe("Unique identifier, e.g. clr-1"),
  strategy: ClarificationStrategySchema,
  topic: z.string(),
  question: z.string(),
  sourceInstructionIds: z.array(z.string()).default([]),
  groundedOptions: z.preprocess((val) => (Array.isArray(val) ? val : undefined), z.array(z.string()).optional()),
  clientDecisionRequired: z.preprocess(
    () => true,
    z.literal(true)
  ).default(true),
});

export const ReconciledFeedbackSchema = z.object({
  summary: z.object({
    overallTone: z.string().default("Constructive").describe("Client sentiment, e.g. 'Constructive and urgent'"),
    keyTakeaway: z.string().default("Feedback summary.").describe("2-3 sentence executive summary of the feedback batch"),
    totalMessagesAnalyzed: z.coerce.number().int().nonnegative().default(0),
    conflictCount: z.coerce.number().int().nonnegative().default(0),
    ambiguityCount: z.coerce.number().int().nonnegative().default(0),
    requirementCount: z.coerce.number().int().nonnegative().default(0),
    tensionCount: z.coerce.number().int().nonnegative().default(0),
    duplicateCount: z.coerce.number().int().nonnegative().default(0),
  }),
  instructions: z.array(InstructionSchema).default([]),
  relationships: z.array(RelationshipSchema).default([]),
  requirements: z.array(RequirementItemSchema).default([]).describe("Deduplicated, actionable requirements"),
  conflicts: z.array(ConflictItemSchema).default([]).describe("Detected hard contradictions that require client determination"),
  tensions: z.array(TensionItemSchema).default([]).describe("Stylistic tensions between compatible goals"),
  duplicates: z.array(DuplicateItemSchema).default([]).describe("Repeated instructions collapsed into single items"),
  changedInstructions: z.array(ChangedInstructionItemSchema).default([]).describe("Instructions explicitly updated over time"),
  ambiguities: z.array(AmbiguityItemSchema).default([]).describe("Subjective or dangerous ambiguous requests"),
  clarifications: z.array(ClarificationItemSchema).default([]).describe("Grounded questions requiring client input"),
  clientRevisionBriefMarkdown: z.string().describe("Pre-formatted Markdown document ready to send to client"),
});

export type EvidenceRef = z.infer<typeof EvidenceRefSchema>;
export type RequirementCategory = z.infer<typeof RequirementCategorySchema>;
export type Instruction = z.infer<typeof InstructionSchema>;
export type RelationshipType = z.infer<typeof RelationshipTypeSchema>;
export type Relationship = z.infer<typeof RelationshipSchema>;
export type RequirementItem = z.infer<typeof RequirementItemSchema>;
export type ConflictItem = z.infer<typeof ConflictItemSchema>;
export type TensionItem = z.infer<typeof TensionItemSchema>;
export type ChangedInstructionItem = z.infer<typeof ChangedInstructionItemSchema>;
export type DuplicateItem = z.infer<typeof DuplicateItemSchema>;
export type ClarificationStrategy = z.infer<typeof ClarificationStrategySchema>;
export type AmbiguityItem = z.infer<typeof AmbiguityItemSchema>;
export type ClarificationItem = z.infer<typeof ClarificationItemSchema>;
export type ReconciledFeedback = z.infer<typeof ReconciledFeedbackSchema>;

export const MAX_ATTACHMENT_COUNT = 10;
export const MAX_INDIVIDUAL_ATTACHMENT_BYTES = 25 * 1024 * 1024; // 25 MB
export const MAX_AGGREGATE_ATTACHMENT_BYTES = 25 * 1024 * 1024; // 25 MB

/**
 * Validation schema for client attachments
 */
export const AttachmentItemSchema = z.object({
  id: z.string(),
  name: z.string().max(255),
  size: z
    .number()
    .int()
    .nonnegative()
    .max(MAX_INDIVIDUAL_ATTACHMENT_BYTES, "Individual attachment size must not exceed 25 MB."),
  type: z.string().max(100),
  status: z.enum(["processed", "context_only", "unsupported"]),
  kind: z.enum(["text", "image", "audio", "video", "document", "other"]),
  statusMessage: z.string().optional(),
  extractedContent: z.string().max(25000).optional(),
  mediaMetadata: z
    .object({
      durationSeconds: z.number().optional(),
      format: z.string().optional(),
      codec: z.string().optional(),
      channels: z.number().optional(),
      sampleRate: z.number().optional(),
      bitrate: z.number().optional(),
      width: z.number().optional(),
      height: z.number().optional(),
      ffmpegAvailable: z.boolean().optional(),
    })
    .optional(),
});

/**
 * Validation schema for the incoming POST /api/reconcile request
 */
export const ReconcileRequestSchema = z
  .object({
    rawFeedback: z
      .string()
      .trim()
      .min(10, "Please provide at least 10 characters of feedback.")
      .max(25000, "Feedback exceeds maximum character limit of 25,000 characters."),
    projectContext: z.string().max(500).optional(),
    model: z.string().optional(),
    attachments: z
      .array(AttachmentItemSchema)
      .max(MAX_ATTACHMENT_COUNT, `Maximum of ${MAX_ATTACHMENT_COUNT} attachments allowed.`)
      .optional(),
  })
  .refine(
    (data) => {
      if (!data.attachments || data.attachments.length === 0) return true;
      const totalBytes = data.attachments.reduce((sum, item) => sum + (item.size || 0), 0);
      return totalBytes <= MAX_AGGREGATE_ATTACHMENT_BYTES;
    },
    {
      message: "Total aggregate attachment size must not exceed 25 MB.",
      path: ["attachments"],
    }
  );

export type ReconcileRequest = z.infer<typeof ReconcileRequestSchema>;

