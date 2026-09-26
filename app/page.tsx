"use client";

import React, { useState, useEffect } from "react";
import { Header } from "@/components/Header";
import { FeedbackInput } from "@/components/FeedbackInput";
import { AnalysisProgress } from "@/components/AnalysisProgress";
import { ErrorBanner } from "@/components/ErrorBanner";
import { ResultsContainer } from "@/components/results/ResultsContainer";
import { HowItWorksModal } from "@/components/HowItWorksModal";
import { TechText } from "@/components/reactbits/TechText";
import { DitherVeil } from "@/components/reactbits/DitherVeil";
import { StaggeredMenu } from "@/components/reactbits/StaggeredMenu";
import { PRODUCT_CONFIG } from "@/lib/config/product";
import { ReconciledFeedback } from "@/lib/schemas/reconciliation";
import { storage } from "@/lib/storage/localStorageAdapter";
import { ShieldCheck, CheckCircle2, Sparkles } from "lucide-react";

// Self-contained ambient SVG texture for DitherVeil background (0 network dependencies, 100% offline)
const AMBIENT_DITHER_TEXTURE = `data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='800' height='450' viewBox='0 0 800 450'><rect width='800' height='450' fill='%23090a0c'/><circle cx='400' cy='225' r='180' fill='%2313171e'/><ellipse cx='320' cy='180' rx='160' ry='100' fill='%23181e28'/><path d='M0 450 Q 400 300 800 450 Z' fill='%23111419'/></svg>`;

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
      el.scrollIntoView({ behavior: "smooth" });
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
      {/* Top Header */}
      <Header
        hasResults={Boolean(reconciliation)}
        onReset={handleReset}
        onOpenHowItWorks={() => {
          setModalTab("architecture");
          setShowHowItWorks(true);
        }}
      />

      {/* Staggered Navigation Drawer (Fixed Overlay with Header Trigger) */}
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
          { label: "YIIC 8.0 Scaler", link: "https://scaler.com" },
          { label: "Gemini 2.5 Flash", link: "https://ai.google.dev" },
          { label: "Deterministic Relational Engine", link: "https://github.com" },
        ]}
      />

      {/* Main Workspace */}
      <main id="workspace" className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-6 sm:space-y-8 relative z-10">
        {/* Editorial Hero (Only shown when not reviewing results and not loading) */}
        {!reconciliation && !isLoading && (
          <div className="relative rounded-3xl overflow-hidden py-8 sm:py-12 px-4 sm:px-8 text-center max-w-3xl mx-auto space-y-5">
            {/* Ambient Background Dither Veil */}
            <div className="absolute inset-0 pointer-events-none -z-10 opacity-35 overflow-hidden">
              <DitherVeil
                src={AMBIENT_DITHER_TEXTURE}
                pattern="noise"
                pixelSize={3}
                inkColor="#090a0c"
                paperColor="#1f2530"
                contrast={1.1}
                revealRadius={140}
                softness={0.7}
                className="w-full h-full"
              />
            </div>

            {/* Subtle Pill */}
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#121417]/80 backdrop-blur-sm border border-white/[0.08] text-[11px] font-mono text-zinc-300 shadow-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span>{PRODUCT_CONFIG.humanInTheLoopLabel}</span>
            </div>

            {/* TechText Brand Wordmark */}
            <div className="flex justify-center my-1 select-none">
              <TechText
                text={PRODUCT_CONFIG.appName}
                fontSize={48}
                fontWeight={800}
                letterSpacing={0.06}
                color="#f4f4f6"
                accentColor="#10b981"
                reach={140}
                dashLength={3}
                dashGap={3}
                reveal="letter"
                labels={false}
                specks={6}
                sweep={false}
                speed={0.6}
                className="h-14 w-60 mx-auto"
              />
            </div>

            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-zinc-100 leading-tight">
              Transform Messy Feedback Into Actionable Revision Briefs
            </h1>

            {/* Primary Workflow Stepper (Collect → Understand → Reconcile → Review → Act) */}
            <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 text-[11px] font-mono text-zinc-400 py-1">
              <span className="px-2 py-0.5 rounded bg-[#14161a] border border-white/[0.06] text-zinc-300">
                01 Collect
              </span>
              <span className="text-zinc-600">&rarr;</span>
              <span className="px-2 py-0.5 rounded bg-[#14161a] border border-white/[0.06] text-zinc-300">
                02 Understand
              </span>
              <span className="text-zinc-600">&rarr;</span>
              <span className="px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 font-semibold">
                03 Reconcile
              </span>
              <span className="text-zinc-600">&rarr;</span>
              <span className="px-2 py-0.5 rounded bg-[#14161a] border border-white/[0.06] text-zinc-300">
                04 Review
              </span>
              <span className="text-zinc-600">&rarr;</span>
              <span className="px-2 py-0.5 rounded bg-[#14161a] border border-white/[0.06] text-zinc-300">
                05 Act
              </span>
            </div>

            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed max-w-xl mx-auto">
              Detect contradictory directives, consolidate repeated requests, flag subjective traps, and generate an evidence-backed revision plan in seconds.
            </p>

            {/* Trust Micro-Pills */}
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1 text-xs font-mono text-zinc-400">
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#14161a] border border-white/[0.06]">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Zero Ungrounded Guesswork</span>
              </div>
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#14161a] border border-white/[0.06]">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Verbatim Quote Citations</span>
              </div>
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#14161a] border border-white/[0.06]">
                <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                <span>Design Balance Strategy</span>
              </div>
            </div>
          </div>
        )}

        {/* Input Form (Collapsible when results exist) */}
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

        {/* Multi-step Loading Telemetry Animation */}
        {isLoading && <AnalysisProgress />}

        {/* Error Display */}
        {error && <ErrorBanner message={error} onRetry={handleSubmit} />}

        {/* Reconciled Results Workspace */}
        {reconciliation && !isLoading && (
          <ResultsContainer reconciliation={reconciliation} />
        )}
      </main>

      {/* Engine Architecture & Evidence Modal */}
      <HowItWorksModal
        isOpen={showHowItWorks}
        onClose={() => setShowHowItWorks(false)}
        initialTab={modalTab}
      />

      {/* Footer */}
      <footer className="border-t border-white/[0.06] bg-[#090a0c] py-6 sm:py-8 mt-16 text-center text-xs text-zinc-500 relative z-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-zinc-400">{PRODUCT_CONFIG.appName}</span>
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
