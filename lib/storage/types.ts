import { ReconciledFeedback } from "../schemas/reconciliation";

export interface StoredReconciliationSession {
  id: string;
  createdAt: string;
  title: string;
  rawFeedback: string;
  projectContext?: string;
  result: ReconciledFeedback;
}

export interface StorageAdapter {
  saveSession(session: StoredReconciliationSession): Promise<void>;
  getSession(id: string): Promise<StoredReconciliationSession | null>;
  listSessions(): Promise<StoredReconciliationSession[]>;
  deleteSession(id: string): Promise<void>;
  saveDraft(rawFeedback: string, projectContext?: string): Promise<void>;
  getDraft(): Promise<{ rawFeedback: string; projectContext?: string } | null>;
  clearDraft(): Promise<void>;
}
