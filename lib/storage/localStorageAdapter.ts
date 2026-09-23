import { StorageAdapter, StoredReconciliationSession } from "./types";

const SESSIONS_KEY = "cfr_sessions_v1";
const DRAFT_KEY = "cfr_draft_v1";

export class LocalStorageAdapter implements StorageAdapter {
  private isBrowser(): boolean {
    return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
  }

  async saveSession(session: StoredReconciliationSession): Promise<void> {
    if (!this.isBrowser()) return;
    try {
      const existing = await this.listSessions();
      const updated = [session, ...existing.filter((s) => s.id !== session.id)].slice(0, 20); // Keep latest 20
      window.localStorage.setItem(SESSIONS_KEY, JSON.stringify(updated));
    } catch (err) {
      console.error("Failed to save session to localStorage:", err);
    }
  }

  async getSession(id: string): Promise<StoredReconciliationSession | null> {
    if (!this.isBrowser()) return null;
    const sessions = await this.listSessions();
    return sessions.find((s) => s.id === id) || null;
  }

  async listSessions(): Promise<StoredReconciliationSession[]> {
    if (!this.isBrowser()) return [];
    try {
      const data = window.localStorage.getItem(SESSIONS_KEY);
      return data ? JSON.parse(data) : [];
    } catch (err) {
      console.error("Failed to parse sessions from localStorage:", err);
      return [];
    }
  }

  async deleteSession(id: string): Promise<void> {
    if (!this.isBrowser()) return;
    try {
      const existing = await this.listSessions();
      const filtered = existing.filter((s) => s.id !== id);
      window.localStorage.setItem(SESSIONS_KEY, JSON.stringify(filtered));
    } catch (err) {
      console.error("Failed to delete session from localStorage:", err);
    }
  }

  async saveDraft(rawFeedback: string, projectContext?: string): Promise<void> {
    if (!this.isBrowser()) return;
    try {
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify({ rawFeedback, projectContext }));
    } catch (err) {
      console.error("Failed to save draft to localStorage:", err);
    }
  }

  async getDraft(): Promise<{ rawFeedback: string; projectContext?: string } | null> {
    if (!this.isBrowser()) return null;
    try {
      const data = window.localStorage.getItem(DRAFT_KEY);
      return data ? JSON.parse(data) : null;
    } catch (err) {
      console.error("Failed to read draft from localStorage:", err);
      return null;
    }
  }

  async clearDraft(): Promise<void> {
    if (!this.isBrowser()) return;
    try {
      window.localStorage.removeItem(DRAFT_KEY);
    } catch (err) {
      console.error("Failed to clear draft from localStorage:", err);
    }
  }
}

// Global factory allowing seamless future switch to Supabase/Postgres adapter
export const storage: StorageAdapter = new LocalStorageAdapter();
