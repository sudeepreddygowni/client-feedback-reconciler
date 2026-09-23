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
    <div className="min-h-screen flex flex-col bg-zinc-950 text-zinc-100">
      <Header hasResults={Boolean(reconciliation)} onReset={handleReset} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Core Value Proposition Banner (Only shown before analysis) */}
        {!reconciliation && !isLoading && (
          <div className="text-center max-w-2xl mx-auto py-4 space-y-2">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-100">
              Transform Messy Client Feedback Into Actionable Revision Briefs
            </h1>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Detect contradictions, deduplicate repeated requests, flag subjective buzzwords, and generate a verified, evidence-backed brief in seconds.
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
      <footer className="border-t border-zinc-900 bg-zinc-950 py-6 mt-12 text-center text-xs text-zinc-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <span>Client Feedback Reconciler &bull; YIIC 8.0 Scaler Competition MVP</span>
          <span className="font-mono text-[11px] text-zinc-400">
            Powered by Google Gemini Flash &bull; Human-in-the-Loop Architecture
          </span>
        </div>
      </footer>
    </div>
  );
}
