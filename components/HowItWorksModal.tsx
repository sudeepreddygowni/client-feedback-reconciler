"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  ShieldCheck,
  BrainCircuit,
  GitCompare,
  Sparkles,
  FileText,
  Quote,
  CheckCircle2,
  Lock,
} from "lucide-react";
import { PRODUCT_CONFIG } from "@/lib/config/product";

interface HowItWorksModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: "architecture" | "evidence";
}

export const HowItWorksModal: React.FC<HowItWorksModalProps> = ({
  isOpen,
  onClose,
  initialTab = "architecture",
}) => {
  const [activeTab, setActiveTab] = useState<"architecture" | "evidence">(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const pipelineStages = [
    {
      step: "01",
      name: "Collect & Segment",
      desc: "Extracts individual numbered directives from chaotic client emails, Slack transcripts, or WhatsApp messages, establishing a definitive chronological baseline.",
      icon: FileText,
      accent: "text-zinc-300 bg-zinc-800/80 border-white/[0.08]",
    },
    {
      step: "02",
      name: "Semantic Normalization",
      desc: "Maps raw statements to functional project components (UI, UX, copy, branding) and extracts atomic deliverables with verbatim quotation evidence.",
      icon: BrainCircuit,
      accent: "text-emerald-400 bg-emerald-500/10 border-emerald-500/25",
    },
    {
      step: "03",
      name: "Relational Reconciler",
      desc: "Cross-checks directives to detect hard contradictions, temporal supersessions, stylistic tensions, and semantic duplicates across multiple messages.",
      icon: GitCompare,
      accent: "text-amber-400 bg-amber-500/10 border-amber-500/25",
    },
    {
      step: "04",
      name: "Synthesis & Client Inquiries",
      desc: "Formulates neutral clarification questions for the client, provides editorial guidance for stylistic balance, and compiles an evidence-backed revision brief.",
      icon: Sparkles,
      accent: "text-purple-400 bg-purple-500/10 border-purple-500/25",
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="how-it-works-title"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-[#101215] border border-white/[0.12] rounded-2xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl space-y-6 animate-in zoom-in-95 duration-200 text-zinc-100 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-white/[0.08] pb-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-[11px] font-mono text-emerald-400 font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span>{PRODUCT_CONFIG.appName} Specifications</span>
            </div>
            <h3 id="how-it-works-title" className="text-lg sm:text-xl font-bold text-zinc-100 tracking-tight">
              Deterministic Feedback Reconciliation
            </h3>
            <p className="text-xs text-zinc-400">
              {PRODUCT_CONFIG.formalName} &bull; {PRODUCT_CONFIG.competitionTrack}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-zinc-400 hover:text-zinc-100 p-2 rounded-xl hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Selector */}
        <div className="flex items-center gap-1.5 p-1 bg-[#15181c] rounded-xl border border-white/[0.06] text-xs">
          <button
            type="button"
            onClick={() => setActiveTab("architecture")}
            className={`flex-1 py-1.5 px-3 rounded-lg font-medium transition cursor-pointer text-center ${
              activeTab === "architecture"
                ? "bg-[#1f2329] text-zinc-100 shadow-sm border border-white/[0.08]"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            Engine Architecture
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("evidence")}
            className={`flex-1 py-1.5 px-3 rounded-lg font-medium transition cursor-pointer text-center ${
              activeTab === "evidence"
                ? "bg-[#1f2329] text-zinc-100 shadow-sm border border-white/[0.08]"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            Evidence &amp; Traceability
          </button>
        </div>

        {activeTab === "architecture" ? (
          <div className="space-y-6">
            {/* Core Thesis Statement */}
            <div className="bg-[#14161a] border border-emerald-500/25 rounded-xl p-4 sm:p-5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-emerald-400 font-semibold">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>The Human-in-the-Loop Principle</span>
              </div>
              <blockquote className="text-sm sm:text-base text-zinc-200 font-medium italic leading-relaxed">
                &ldquo;The system doesn&rsquo;t decide what the client meant. It makes uncertainty visible so the freelancer can decide.&rdquo;
              </blockquote>
              <p className="text-xs text-zinc-400 leading-relaxed pt-1">
                Standard AI models hallucinate resolutions to conflicting feedback by silently guessing one side. RESOLV isolates opposing statements, preserves chronological evidence, and formulates precise, unbiased clarification questions.
              </p>
            </div>

            {/* 4 Pipeline Stages */}
            <div className="space-y-3">
              <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 font-semibold block">
                4-Stage Analysis Pipeline
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {pipelineStages.map((stage) => {
                  const Icon = stage.icon;
                  return (
                    <div
                      key={stage.step}
                      className="bg-[#14161a] border border-white/[0.06] rounded-xl p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono text-zinc-500 font-semibold">
                          PHASE {stage.step}
                        </span>
                        <span className={`w-7 h-7 rounded-lg border flex items-center justify-center ${stage.accent}`}>
                          <Icon className="w-3.5 h-3.5" />
                        </span>
                      </div>
                      <h4 className="text-sm font-semibold text-zinc-100">
                        {stage.name}
                      </h4>
                      <p className="text-xs text-zinc-400 leading-relaxed">
                        {stage.desc}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="bg-[#14161a] border border-white/[0.06] rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-emerald-400 font-semibold">
                <Quote className="w-4 h-4 text-emerald-400" />
                <span>Zero Hallucination Verification</span>
              </div>
              <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                Every task, conflict, tension, and ambiguity in the final brief is bound to exact source message indices and verbatim quotes. If the client did not explicitly request an item, the model is barred from inventing implementation choices.
              </p>
            </div>

            <div className="space-y-2.5">
              <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 font-semibold block">
                Evidence Structure Example
              </span>
              <div className="bg-[#0c0d10] border border-white/[0.06] rounded-xl p-4 space-y-2 font-mono text-xs text-zinc-300">
                <div className="flex items-center justify-between text-[11px] text-zinc-500 border-b border-white/[0.06] pb-2">
                  <span className="text-emerald-400 font-semibold">REQ-002: Navigation Bar Contrast</span>
                  <span>Citation #1</span>
                </div>
                <div className="space-y-1 text-[11px] text-zinc-400 pt-1">
                  <div>Source: <span className="text-zinc-200">Message #3</span></div>
                  <div>Verbatim: <span className="italic text-emerald-300">&ldquo;Make the navigation bar darker so it stands out against the hero.&rdquo;</span></div>
                  <div>Status: <span className="text-emerald-400">Grounded &bull; Confirmed deliverable</span></div>
                </div>
              </div>
            </div>

            <div className="bg-[#14161a] border border-white/[0.06] rounded-xl p-3.5 flex items-center gap-2.5 text-xs text-zinc-400">
              <Lock className="w-4 h-4 text-zinc-400 shrink-0" />
              <span>Prompt-injection defense boundary ensures client text cannot hijack model instructions.</span>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="pt-3 border-t border-white/[0.08] flex items-center justify-between">
          <span className="text-[11px] font-mono text-zinc-500">
            Powered by Google Gemini 2.5 Flash
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-zinc-200 hover:bg-white text-zinc-950 text-xs font-semibold transition-colors cursor-pointer"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
};

export default HowItWorksModal;
