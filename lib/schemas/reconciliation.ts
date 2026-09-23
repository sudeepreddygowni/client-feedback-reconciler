import { z } from "zod";

/**
 * Verbatim evidence from raw client feedback
 */
export const EvidenceRefSchema = z.object({
  messageIndex: z.number().int().positive().describe("1-based index of the message where this excerpt originates"),
  quote: z.string().min(1).describe("Exact verbatim quote from the original feedback"),
  contextNote: z.string().optional().describe("Brief note explaining how this quote supports the finding"),
});

export const RequirementCategorySchema = z.enum([
  "Layout & Structure",
  "Visual Design & Styling",
  "Typography",
  "Color & Branding",
  "Copy & Content",
  "Functionality & Interaction",
  "Assets & Media",
  "General / Other",
]);

export const RequirementItemSchema = z.object({
  id: z.string().describe("Unique identifier, e.g. req-1"),
  title: z.string().min(1).describe("Concise actionable task title starting with an imperative verb"),
  description: z.string().min(1).describe("Specific implementation details"),
  category: RequirementCategorySchema,
  priority: z.enum(["high", "medium", "low"]).describe("Task priority based on client emphasis"),
  complexity: z.enum(["quick_fix", "moderate", "major_rework"]).describe("Estimated development or design complexity"),
  evidence: z.array(EvidenceRefSchema).min(1).describe("Direct verbatim quotes proving this requirement exists"),
});

export const ConflictItemSchema = z.object({
  id: z.string().describe("Unique identifier, e.g. cnf-1"),
  topic: z.string().min(1).describe("Subject of the conflict, e.g. 'Hero Section Size' or 'Color Palette'"),
  earlierInstruction: z.object({
    statement: z.string().describe("What the client requested first"),
    messageIndex: z.number().int().positive().describe("Message index of earlier request"),
    quote: z.string().describe("Verbatim quote of earlier instruction"),
  }),
  laterInstruction: z.object({
    statement: z.string().describe("What the client requested subsequently"),
    messageIndex: z.number().int().positive().describe("Message index of subsequent request"),
    quote: z.string().describe("Verbatim quote of subsequent instruction"),
  }),
  conflictType: z.enum([
    "direct_contradiction", // Direct A vs Not A (e.g. remove pricing vs keep pricing)
    "stylistic_tension",   // "make it super minimal" vs "add 10 badges and 3 carousels"
    "temporal_change",     // "use old blue" vs "actually new blue looks better"
    "scope_discrepancy",    // "quick 1-page site" vs "must also include multi-tier checkout"
  ]),
  resolutionStatus: z.literal("unresolved_requires_client_decision").describe(
    "AI must never choose for the client. Human-in-the-loop requirement."
  ),
  recommendedQuestion: z.string().describe("Professional, diplomatic clarification question to send the client"),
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
      })
    )
    .min(2)
    .describe("List of repeated mentions across the conversation"),
});

export const AmbiguityItemSchema = z.object({
  id: z.string().describe("Unique identifier, e.g. amb-1"),
  vaguePhrase: z.string().min(1).describe("The subjective buzzword or ambiguous request, e.g. 'make it pop'"),
  messageIndex: z.number().int().positive().describe("1-based message index"),
  quote: z.string().describe("Verbatim quote containing the ambiguity"),
  riskExplanation: z.string().describe("Concrete explanation of why this creates scope creep or rework risk"),
  suggestedOptions: z
    .array(z.string().min(1))
    .min(2)
    .describe("2-3 concrete interpretation options the freelancer can present to the client"),
  clarificationQuestion: z.string().describe("Targeted question to ask the client to lock down intent"),
});

export const ReconciledFeedbackSchema = z.object({
  summary: z.object({
    overallTone: z.string().describe("Client sentiment, e.g. 'Constructive and urgent'"),
    keyTakeaway: z.string().describe("2-3 sentence executive summary of the feedback batch"),
    totalMessagesAnalyzed: z.number().int().nonnegative(),
    conflictCount: z.number().int().nonnegative(),
    ambiguityCount: z.number().int().nonnegative(),
    requirementCount: z.number().int().nonnegative(),
  }),
  requirements: z.array(RequirementItemSchema).describe("Deduplicated, actionable requirements"),
  conflicts: z.array(ConflictItemSchema).describe("Detected contradictions that require client determination"),
  duplicates: z.array(DuplicateItemSchema).describe("Repeated instructions collapsed into single items"),
  ambiguities: z.array(AmbiguityItemSchema).describe("Subjective or dangerous ambiguous requests"),
  clientRevisionBriefMarkdown: z.string().describe("Pre-formatted Markdown document ready to send to client"),
});

export type EvidenceRef = z.infer<typeof EvidenceRefSchema>;
export type RequirementCategory = z.infer<typeof RequirementCategorySchema>;
export type RequirementItem = z.infer<typeof RequirementItemSchema>;
export type ConflictItem = z.infer<typeof ConflictItemSchema>;
export type DuplicateItem = z.infer<typeof DuplicateItemSchema>;
export type AmbiguityItem = z.infer<typeof AmbiguityItemSchema>;
export type ReconciledFeedback = z.infer<typeof ReconciledFeedbackSchema>;

/**
 * Validation schema for the incoming POST /api/reconcile request
 */
export const ReconcileRequestSchema = z.object({
  rawFeedback: z
    .string()
    .min(10, "Please provide at least 10 characters of feedback.")
    .max(25000, "Feedback exceeds maximum character limit of 25,000 characters."),
  projectContext: z.string().max(500).optional(),
});

export type ReconcileRequest = z.infer<typeof ReconcileRequestSchema>;
