"use client";

import React, { useState, useEffect } from "react";
import { Header } from "@/components/Header";
import { FeedbackInput } from "@/components/FeedbackInput";
import { AnalysisProgress } from "@/components/AnalysisProgress";
import { ErrorBanner } from "@/components/ErrorBanner";
import { ResultsContainer } from "@/components/results/ResultsContainer";
import { HowItWorksModal } from "@/components/HowItWorksModal";
import { Preloader } from "@/components/Preloader";
import { ScrollReveal } from "@/components/reactbits/ScrollReveal";
import { StaggeredMenu } from "@/components/reactbits/StaggeredMenu";
import { PRODUCT_CONFIG } from "@/lib/config/product";
import { ReconciledFeedback } from "@/lib/schemas/reconciliation";
import { storage } from "@/lib/storage/localStorageAdapter";
import { ShieldCheck, GitCompare, FileText, CheckCircle2 } from "lucide-react";

export default function Home() {
  const [rawFeedback, setRawFeedback] = useState("");
  const [projectContext, setProjectContext] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reconciliation, setReconciliation] = useState<ReconciledFeedback | null>(null);
  const [showHowItWorks, setShowHowItWorks] = useState(false);
  const [modalTab, setModalTab] = useState<"architecture" | "evidence">("architecture");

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

  const scrollToInput = () => {
    const el = document.getElementById("input-section");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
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
    <div className="min-h-screen flex flex-col bg-[#090a0c] text-zinc-100 selection:bg-emerald-500/20 selection:text-emerald-300 relative">
      {/* Native Branded Preloader (Restrained, short duration, doesn't block app) */}
      <Preloader />

      {/* Top Header */}
      <Header
        hasResults={Boolean(reconciliation)}
        onReset={handleReset}
        onOpenHowItWorks={() => {
          setModalTab("architecture");
          setShowHowItWorks(true);
        }}
      />

      {/* Staggered Navigation Drawer (Fixed Overlay, strictly closed by default) */}
      <StaggeredMenu
        position="right"
        isFixed={true}
        displaySocials={true}
        displayItemNumbering={true}
        accentColor="#10b981"
        items={[
          {
            label: "Workspace",
            link: "#workspace",
            onClick: (e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: "smooth" });
            },
          },
          {
            label: "Evaluation",
            link: "#evaluation",
            onClick: (e) => {
              e.preventDefault();
              scrollToInput();
            },
          },
          {
            label: "Evidence",
            link: "#evidence",
            onClick: (e) => {
              e.preventDefault();
              setModalTab("evidence");
              setShowHowItWorks(true);
            },
          },
          {
            label: "About Product",
            link: "#about",
            onClick: (e) => {
              e.preventDefault();
              setModalTab("architecture");
              setShowHowItWorks(true);
            },
          },
          {
            label: "Reset Session",
            link: "#reset",
            onClick: (e) => {
              e.preventDefault();
              handleReset();
            },
          },
        ]}
        socialItems={[
          { label: "YIIC 8.0 Scaler Track", link: "https://scaler.com" },
          { label: "Google Gemini 2.5 Flash", link: "https://ai.google.dev" },
          { label: "Deterministic Relational Core", link: "https://github.com" },
        ]}
      />

      {/* Main Content Area */}
      <main id="workspace" className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-3 sm:py-5 space-y-6 relative z-10">
        {/* Compact, Product-First Hero (Section 13 & 46: Workspace appears immediately!) */}
        {!reconciliation && !isLoading && (
          <div className="pt-2 pb-2 max-w-3xl space-y-2">
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-white/[0.04] border border-white/[0.08] text-[10px] font-mono uppercase tracking-widest text-zinc-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span>{PRODUCT_CONFIG.humanInTheLoopLabel}</span>
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-tight text-zinc-100 leading-tight">
              Turn messy client feedback into a decision-ready revision brief.
            </h1>

            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed max-w-2xl font-normal">
              Reconcile repeated, conflicting, changing, and ambiguous instructions — without taking the final decision away from you.
            </p>
          </div>
        )}

        {/* Input Workspace (Primary element — right above the fold!) */}
        {!reconciliation && (
          <div id="input-section">
            <FeedbackInput
              rawFeedback={rawFeedback}
              projectContext={projectContext}
              isLoading={isLoading}
              onFeedbackChange={handleFeedbackChange}
              onContextChange={handleContextChange}
              onSubmit={handleSubmit}
              onClear={handleClear}
            />
          </div>
        )}

        {/* Multi-step Loading Telemetry (Calm, authentic, no fake AI thinking) */}
        {isLoading && <AnalysisProgress />}

        {/* Error Display */}
        {error && <ErrorBanner message={error} onRetry={handleSubmit} />}

        {/* Reconciled Results Workspace (Un-buried editorial document layout) */}
        {reconciliation && !isLoading && (
          <ResultsContainer reconciliation={reconciliation} />
        )}

        {/* Below the Fold: Editorial Transition & Methodology (Only shown before analysis) */}
        {!reconciliation && !isLoading && (
          <div className="pt-6 space-y-12">
            {/* ScrollReveal Statement (Section 28) */}
            <ScrollReveal
              baseOpacity={0.12}
              enableBlur={true}
              baseRotation={1.5}
              blurStrength={5}
              containerClassName="my-6 max-w-2xl"
              textClassName="text-base sm:text-xl font-medium text-zinc-300 leading-relaxed font-sans"
            >
              Client feedback rarely arrives as one clean decision. Reconcile what changed, what conflicts, and what still needs your decision.
            </ScrollReveal>

            {/* Editorial 3-Column Product Core & Methodology */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-white/[0.06]">
              {/* Column 1: The Core Thesis */}
              <div className="bg-[#101215] border border-white/[0.06] rounded-xl p-4 sm:p-5 space-y-2">
                <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-emerald-400 font-semibold">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>The North-Star Principle</span>
                </div>
                <h4 className="text-sm font-semibold text-zinc-100">
                  Uncertainty Made Visible
                </h4>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  The system does not decide what the client meant. Standard AI tools silently hallucinate a choice between conflicting requests. RESOLV isolates opposing statements so the freelancer can confirm client intent before rework begins.
                </p>
              </div>

              {/* Column 2: The Workflow */}
              <div className="bg-[#101215] border border-white/[0.06] rounded-xl p-4 sm:p-5 space-y-2">
                <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-zinc-400 font-semibold">
                  <GitCompare className="w-4 h-4 text-zinc-400" />
                  <span>5-Stage Architecture</span>
                </div>
                <h4 className="text-sm font-semibold text-zinc-100">
                  Collect &rarr; Reconcile &rarr; Act
                </h4>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Numbered directives from emails, WhatsApp, or Slack are normalized, cross-checked for temporal supersession, and mapped to verbatim quotation citations. Grounded clarification questions are drafted automatically.
                </p>
              </div>

              {/* Column 3: Regression Verified Baseline */}
              <div className="bg-[#101215] border border-white/[0.06] rounded-xl p-4 sm:p-5 space-y-2">
                <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-zinc-400 font-semibold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Verified Test Suite</span>
                </div>
                <h4 className="text-sm font-semibold text-zinc-100">
                  39 Adversarial Benchmarks
                </h4>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Regression verified across TEST 003 (Exact contradiction), TEST 005 (Duplicate detection), TEST 007 (Soft tensions), TEST 008 (Zero invented language), TEST 012 (12-message stress), and TEST 015 (Realistic client thread).
                </p>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Engine Architecture & Evidence Modal */}
      <HowItWorksModal
        isOpen={showHowItWorks}
        onClose={() => setShowHowItWorks(false)}
        initialTab={modalTab}
      />

      {/* Footer */}
      <footer className="border-t border-white/[0.06] bg-[#090a0c] py-6 sm:py-8 mt-12 text-center text-xs text-zinc-500 relative z-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-zinc-300">{PRODUCT_CONFIG.appName}</span>
            <span className="text-zinc-600">&bull;</span>
            <span className="text-zinc-400">{PRODUCT_CONFIG.formalName}</span>
            <span className="text-zinc-600">&bull;</span>
            <span className="text-zinc-500">{PRODUCT_CONFIG.competitionTrack}</span>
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
