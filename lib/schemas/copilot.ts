import { z } from "zod";
import {
  RequirementItemSchema,
  ConflictItemSchema,
  TensionItemSchema,
  AmbiguityItemSchema,
  DuplicateItemSchema,
  ChangedInstructionItemSchema,
  ClarificationItemSchema,
} from "@/lib/schemas/reconciliation";

/**
 * Validated reconciliation summary schema.
 */
export const CopilotSummarySchema = z.object({
  overallTone: z.string().default("Constructive"),
  keyTakeaway: z.string().default("Feedback summary."),
  totalMessagesAnalyzed: z.coerce.number().int().nonnegative().default(0),
  conflictCount: z.coerce.number().int().nonnegative().default(0),
  ambiguityCount: z.coerce.number().int().nonnegative().default(0),
  requirementCount: z.coerce.number().int().nonnegative().default(0),
  tensionCount: z.coerce.number().int().nonnegative().default(0),
  duplicateCount: z.coerce.number().int().nonnegative().default(0),
});

/**
 * Strict server-side schema for the reconciliation context payload supplied to the Copilot.
 * Reuses production reconciliation Zod schemas without z.any().
 */
export const CopilotReconciliationContextSchema = z.object({
  summary: CopilotSummarySchema,
  requirements: z.array(RequirementItemSchema).default([]),
  conflicts: z.array(ConflictItemSchema).default([]),
  tensions: z.array(TensionItemSchema).default([]),
  ambiguities: z.array(AmbiguityItemSchema).default([]),
  duplicates: z.array(DuplicateItemSchema).default([]),
  changedInstructions: z.array(ChangedInstructionItemSchema).default([]),
  clarifications: z.array(ClarificationItemSchema).default([]),
  rawFeedbackExcerpt: z.string().max(25000).optional(),
  projectContext: z.string().max(1000).optional(),
});

export type CopilotReconciliationContext = z.infer<typeof CopilotReconciliationContextSchema>;

/**
 * Default empty reconciliation context when Reconcile Agent is used before reconciliation.
 */
export const DEFAULT_EMPTY_COPILOT_CONTEXT: CopilotReconciliationContext = {
  summary: {
    overallTone: "Neutral",
    keyTakeaway: "No feedback reconciliation has been run yet in this workspace session.",
    totalMessagesAnalyzed: 0,
    conflictCount: 0,
    ambiguityCount: 0,
    requirementCount: 0,
    tensionCount: 0,
    duplicateCount: 0,
  },
  requirements: [],
  conflicts: [],
  tensions: [],
  ambiguities: [],
  duplicates: [],
  changedInstructions: [],
  clarifications: [],
  rawFeedbackExcerpt: undefined,
  projectContext: undefined,
};

/**
 * Single turn in the copilot conversation history.
 */
export const CopilotConversationTurnSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1, "Turn content cannot be empty.").max(4000, "Turn content exceeds limit."),
});

export type CopilotConversationTurn = z.infer<typeof CopilotConversationTurnSchema>;

/**
 * Validation schema for incoming POST /api/copilot requests.
 * Tolerates omitted or null reconciliationContext, defaulting to DEFAULT_EMPTY_COPILOT_CONTEXT.
 */
export const CopilotRequestSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, "Please enter a message.")
    .max(2000, "Message exceeds 2,000 characters limit."),
  conversation: z
    .array(CopilotConversationTurnSchema)
    .max(20, "Conversation history exceeds 20 turns limit.")
    .default([]),
  reconciliationContext: CopilotReconciliationContextSchema.nullish().transform(
    (val) => val ?? DEFAULT_EMPTY_COPILOT_CONTEXT
  ),
  model: z.string().optional(),
  stream: z.boolean().default(true),
});

export type CopilotRequest = z.infer<typeof CopilotRequestSchema>;
