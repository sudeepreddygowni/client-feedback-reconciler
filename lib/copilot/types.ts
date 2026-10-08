/**
 * Core type definitions for the Client Communication Copilot.
 */

import { ReconciledFeedback } from "@/lib/schemas/reconciliation";

export type CopilotRole = "user" | "assistant";

export type CopilotMessageStatus = "complete" | "streaming" | "error" | "aborted";

export interface CopilotMessage {
  id: string;
  role: CopilotRole;
  content: string;
  timestamp: number;
  status: CopilotMessageStatus;
  errorInfo?: {
    code: string;
    message: string;
    retryable: boolean;
  };
}

export interface CopilotConversationState {
  messages: CopilotMessage[];
  reconciliationContextId: string;
  createdAt: number;
}

export interface CopilotStreamEvent {
  type: "start" | "chunk" | "complete" | "error";
  requestId?: string;
  modelRequested?: string;
  modelUsed?: string;
  fallbackUsed?: boolean;
  attempt?: number;
  text?: string;
  chunkIndex?: number;
  totalChars?: number;
  content?: string;
  error?: string;
  code?: string;
  category?: string;
  retryable?: boolean;
  tokens?: {
    promptTokens?: number;
    candidateTokens?: number;
    totalTokens?: number;
  };
}

export interface CopilotError {
  code: string;
  message: string;
  retryable: boolean;
  retryAfter?: number;
}

export interface SerializedReconciliationContext {
  summary: ReconciledFeedback["summary"];
  requirements: ReconciledFeedback["requirements"];
  conflicts: ReconciledFeedback["conflicts"];
  tensions: ReconciledFeedback["tensions"];
  ambiguities: ReconciledFeedback["ambiguities"];
  duplicates: ReconciledFeedback["duplicates"];
  changedInstructions: ReconciledFeedback["changedInstructions"];
  clarifications: ReconciledFeedback["clarifications"];
  rawFeedbackExcerpt?: string;
  projectContext?: string;
}
