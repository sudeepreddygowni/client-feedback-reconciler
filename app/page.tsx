"use client";

import React, { useState, useEffect } from "react";
import { Header } from "@/components/Header";
import { FeedbackInput } from "@/components/FeedbackInput";
import { AnalysisProgress } from "@/components/AnalysisProgress";
import { ErrorBanner } from "@/components/ErrorBanner";
import { ResultsContainer } from "@/components/results/ResultsContainer";
import { ReconciledFeedback } from "@/lib/schemas/reconciliation";
import { storage } from "@/lib/storage/localStorageAdapter";

export default function Home() {
  const [rawFeedback, setRawFeedback] = useState("");
  const [projectContext, setProjectContext] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reconciliation, setReconciliation] = useState<ReconciledFeedback | null>(null);

  // Load draft or existing session from storage adapter on initial mount
  useEffect(() => {
    async function loadInitial() {
      try {
        const draft = await storage.getDraft();
        if (draft && draft.rawFeedback) {
          setRawFeedback(draft.rawFeedback);
          if (draft.projectContext) setProjectContext(draft.projectContext);
        }
      } catch (err) {
        console.warn("Storage draft load skipped:", err);
      }
    }
    loadInitial();
  }, []);

  // Save draft whenever user types
  const handleFeedbackChange = (val: string) => {
    setRawFeedback(val);
    setError(null);
    storage.saveDraft(val, projectContext).catch(() => {});
  };

  const handleContextChange = (val: string) => {
    setProjectContext(val);
    storage.saveDraft(rawFeedback, val).catch(() => {});
  };

  const handleClear = async () => {
    setRawFeedback("");
    setProjectContext("");
    setError(null);
    await storage.clearDraft();
  };

  const handleReset = async () => {
    setReconciliation(null);
    setError(null);
  };

  const handleSubmit = async () => {
    if (!rawFeedback || rawFeedback.trim().length < 10) {
      setError("Please provide at least 10 characters of feedback to reconcile.");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/reconcile", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          rawFeedback: rawFeedback.trim(),
          projectContext: projectContext.trim() || undefined,
        }),
      });

      let data;
      const text = await response.text();
      try {
        data = JSON.parse(text);
      } catch {
        throw new Error(
          response.status === 413
            ? "Feedback payload exceeds the server size limit."
            : `Server returned unexpected response format (Status ${response.status}).`
        );
      }

      if (!response.ok) {
        throw new Error(data.error || `Server returned status ${response.status}`);
      }

      setReconciliation(data);

      // Persist session through storage adapter
      await storage.saveSession({
        id: `session_${Date.now()}`,
        createdAt: new Date().toISOString(),
        title: projectContext || "Client Feedback Batch",
        rawFeedback,
        projectContext,
        result: data,
      });
    } catch (err: unknown) {
      console.error("Reconciliation execution error:", err);
      const msg =
        err instanceof Error
          ? err.message
          : "An unexpected error occurred while analyzing the feedback. Please try again.";
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#090a0c] text-zinc-100 selection:bg-emerald-500/20 selection:text-emerald-300">
      <Header hasResults={Boolean(reconciliation)} onReset={handleReset} />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-6 sm:space-y-8">
        {/* Core Value Proposition Banner (Only shown before analysis) */}
        {!reconciliation && !isLoading && (
          <div className="text-center max-w-2xl mx-auto py-3 sm:py-5 space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#101214] border border-white/[0.08] text-[11px] font-mono text-zinc-400 shadow-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span>Deterministic Reconciliation Engine</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-zinc-100">
              Transform Messy Feedback Into Actionable Revision Briefs
            </h1>
            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed max-w-xl mx-auto">
              Detect contradictory directives, consolidate repeated requests, flag subjective traps, and generate an evidence-backed revision plan in seconds.
            </p>
          </div>
        )}

        {/* Input Form (Collapsible when results exist) */}
        {!reconciliation && (
          <FeedbackInput
            rawFeedback={rawFeedback}
            projectContext={projectContext}
            isLoading={isLoading}
            onFeedbackChange={handleFeedbackChange}
            onContextChange={handleContextChange}
            onSubmit={handleSubmit}
            onClear={handleClear}
          />
        )}

        {/* Multi-step Loading Animation */}
        {isLoading && <AnalysisProgress />}

        {/* Error Display */}
        {error && <ErrorBanner message={error} onRetry={handleSubmit} />}

        {/* Reconciled Results Workspace */}
        {reconciliation && !isLoading && (
          <ResultsContainer reconciliation={reconciliation} />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-white/[0.06] bg-[#090a0c] py-6 sm:py-8 mt-16 text-center text-xs text-zinc-500">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span>Client Feedback Reconciler</span>
            <span className="text-zinc-600">&bull;</span>
            <span className="text-zinc-400">YIIC 8.0 Scaler Track MVP</span>
          </div>
          <div className="flex items-center gap-3 font-mono text-[11px] text-zinc-400">
            <span>Human-in-the-Loop Architecture</span>
            <span className="text-zinc-700">&bull;</span>
            <span>Google Gemini Flash</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
