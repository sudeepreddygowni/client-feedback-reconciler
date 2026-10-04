import React, { useState } from "react";
import { ArrowRight, FolderKanban, Trash2, HelpCircle } from "lucide-react";
import { DEMO_PRESETS, DemoPreset } from "@/lib/presets";
import { ReconciliationThoughtLine } from "@/components/ReconciliationThoughtLine";
import { ReconciliationWorkspaceBar } from "@/components/ReconciliationWorkspaceBar";
import { ReconciliationLifecycleStatus } from "@/lib/reconciliationTrace";

import { AttachmentItem } from "@/lib/media/types";

interface FeedbackInputProps {
  rawFeedback: string;
  projectContext: string;
  isLoading: boolean;
  lifecycleStatus?: ReconciliationLifecycleStatus;
  lastAnalysisDuration?: number | null;
  selectedModelId?: string;
  onModelChange?: (modelId: string) => void;
  attachments?: AttachmentItem[];
  onAttachmentsChange?: (attachments: AttachmentItem[]) => void;
  lastMeta?: any;
  sessionUsage?: {
    requestCount: number;
    totalCharsProcessed: number;
    totalAttachments: number;
  };
  onFeedbackChange: (val: string) => void;
  onContextChange: (val: string) => void;
  onSubmit: () => void;
  onClear: () => void;
}

export const FeedbackInput: React.FC<FeedbackInputProps> = ({
  rawFeedback,
  projectContext,
  isLoading,
  lifecycleStatus = "idle",
  lastAnalysisDuration = null,
  selectedModelId,
  onModelChange,
  attachments,
  onAttachmentsChange,
  lastMeta,
  sessionUsage,
  onFeedbackChange,
  onContextChange,
  onSubmit,
  onClear,
}) => {
  const [showContext, setShowContext] = useState(Boolean(projectContext));
  const [selectedPresetId, setSelectedPresetId] = useState<string | null>(null);

  const charCount = rawFeedback.length;
  const isMinMet = charCount >= 10;
  const isMaxExceeded = charCount > 25000;
  const canSubmit = isMinMet && !isMaxExceeded && !isLoading;

  const handleSelectPreset = (preset: DemoPreset) => {
    setSelectedPresetId(preset.id);
    onFeedbackChange(preset.rawFeedback);
    onContextChange(preset.projectContext);
    setShowContext(true);
  };

  const handleManualEdit = (val: string) => {
    setSelectedPresetId(null);
    onFeedbackChange(val);
  };


  const getPresetFixtureMeta = (id: string) => {
    switch (id) {
      case "preset-saas-redesign":
        return {
          fixtureNumber: "FIXTURE 01",
          stats: "9 Directives • 1 Contradiction • 1 Duplicate",
          tag: "Web App",
        };
      case "preset-mobile-app":
        return {
          fixtureNumber: "FIXTURE 02",
          stats: "8 Directives • 1 Contradiction • 1 Ambiguity",
          tag: "Mobile App",
        };
      case "preset-brand-refresh":
        return {
          fixtureNumber: "FIXTURE 03",
          stats: "7 Directives • 1 Contradiction • 2 Ambiguities",
          tag: "Brand Identity",
        };
      default:
        return {
          fixtureNumber: "FIXTURE",
          stats: "Standard Benchmark",
          tag: "General",
        };
    }
  };

  return (
    <div className="bg-[#0f1115] border border-white/[0.08] rounded-xl shadow-lg overflow-hidden transition-all">
      {/* 1. Evaluation Benchmark Fixtures Bar */}
      <div className="border-b border-white/[0.06] bg-[#0c0d10] p-4 sm:p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono tracking-wider uppercase text-zinc-300 font-semibold">
              Evaluation Test Fixtures
            </span>
          </div>
          <span className="text-[11px] text-zinc-400 hidden sm:inline font-mono">
            Loads authentic feedback batches into the live reconciliation pipeline
          </span>
        </div>

        <div className="flex sm:grid sm:grid-cols-3 gap-3 overflow-x-auto pb-2 sm:pb-0 scrollbar-none" role="group" aria-label="Evaluation Test Fixtures">
          {DEMO_PRESETS.map((preset) => {
            const isSelected = selectedPresetId === preset.id;
            const meta = getPresetFixtureMeta(preset.id);
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={isSelected}
                aria-label={`Load ${preset.name} evaluation fixture (${meta.stats})`}
                onClick={() => handleSelectPreset(preset)}
                className={`text-left p-3.5 rounded-lg border text-xs transition-all duration-150 flex flex-col justify-between cursor-pointer group focus-ring shrink-0 w-[240px] sm:w-auto ${
                  isSelected
                    ? "bg-[#151a1e] border-emerald-500/40 text-zinc-100 shadow-sm"
                    : "bg-[#121418] border-white/[0.06] text-zinc-400 hover:border-white/[0.14] hover:bg-[#16181d] hover:text-zinc-200"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1 mb-1.5">
                    <span className="text-[10px] font-mono tracking-wider font-semibold text-zinc-400 group-hover:text-zinc-300">
                      {meta.fixtureNumber}
                    </span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#16181d] border border-white/[0.06] text-zinc-400 uppercase">
                      {meta.tag}
                    </span>
                  </div>
                  <h4 className="font-medium text-zinc-100 group-hover:text-zinc-50 leading-snug">
                    {preset.name}
                  </h4>
                  <p className="text-[11px] text-zinc-400 mt-1 line-clamp-2 leading-relaxed">
                    {preset.description}
                  </p>
                </div>

                <div className="mt-3 pt-2.5 border-t border-white/[0.05] flex items-center justify-between text-[10px] font-mono">
                  <span className="text-zinc-400 truncate max-w-[170px]">
                    {meta.stats}
                  </span>
                  <span className={`font-semibold transition-colors ${isSelected ? "text-emerald-400" : "text-zinc-400 group-hover:text-zinc-200"}`}>
                    {isSelected ? "Active Fixture" : "Load →"}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Main Workspace Editor */}
      <div className="p-5 sm:p-6 space-y-4">
        {/* Workspace Toolbar Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <label htmlFor="rawFeedbackInput" className="font-semibold text-zinc-200 text-xs tracking-tight">
              Raw Client Feedback
            </label>
            <span className="text-zinc-600 hidden sm:inline" aria-hidden="true">&bull;</span>
            <span className="text-[11px] text-zinc-400 font-mono hidden md:inline">Unstructured Text Editor</span>
            <span className="text-zinc-600 hidden sm:inline" aria-hidden="true">&bull;</span>
            <ReconciliationThoughtLine status="idle" className="hidden sm:inline-flex" />
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {charCount > 0 && (
              <button
                type="button"
                onClick={onClear}
                disabled={isLoading}
                aria-label="Clear raw feedback text"
                className="min-h-[36px] sm:min-h-0 text-zinc-400 hover:text-zinc-200 text-[11px] flex items-center gap-1 transition cursor-pointer focus-ring px-2 py-1 rounded bg-[#14161c] sm:bg-transparent border border-white/[0.06] sm:border-transparent"
              >
                <Trash2 className="w-3 h-3" aria-hidden="true" />
                <span>Clear</span>
              </button>
            )}
            <span
              id="feedback-char-counter"
              aria-live="polite"
              className={`font-mono text-[11px] tracking-tight ${
                isMaxExceeded
                  ? "text-rose-400 font-semibold"
                  : charCount > 0
                  ? "text-zinc-300"
                  : "text-zinc-500"
              }`}
            >
              {charCount.toLocaleString()} / 25,000
            </span>
          </div>
        </div>

        {/* Focused AI Reconciliation Workspace Bar */}
        <div className="relative">
          <ReconciliationWorkspaceBar
            id="rawFeedbackInput"
            rawFeedback={rawFeedback}
            onFeedbackChange={handleManualEdit}
            onSubmit={() => {
              if (canSubmit) onSubmit();
            }}
            onClear={onClear}
            isLoading={isLoading}
            lifecycleStatus={lifecycleStatus}
            lastAnalysisDuration={lastAnalysisDuration}
            selectedModelId={selectedModelId}
            onModelChange={onModelChange}
            attachments={attachments}
            onAttachmentsChange={onAttachmentsChange}
            lastMeta={lastMeta}
            sessionUsage={sessionUsage}
            minChars={10}
            maxChars={25000}
            placeholder="Paste client conversation or upload supporting material…"
          />
        </div>

        {/* 3. Optional Project Context Drawer */}
        <div className="border-t border-white/[0.06] pt-3.5">
          {!showContext ? (
            <button
              type="button"
              onClick={() => setShowContext(true)}
              aria-expanded={false}
              className="text-xs text-zinc-400 hover:text-zinc-200 flex items-center gap-1.5 transition cursor-pointer focus-ring rounded px-1.5 py-1"
            >
              <FolderKanban className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
              <span>+ Add Project Context (optional)</span>
            </button>
          ) : (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="contextInput" className="font-medium text-zinc-300 text-xs flex items-center gap-1">
                  <span>Project Context</span>
                  <span title="Providing context helps disambiguate domain-specific terminology">
                    <HelpCircle className="w-3 h-3 text-zinc-400" aria-hidden="true" />
                  </span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setShowContext(false);
                    onContextChange("");
                  }}
                  className="text-[11px] text-zinc-400 hover:text-zinc-200 cursor-pointer focus-ring rounded px-1 py-0.5"
                >
                  Dismiss
                </button>
              </div>
              <input
                id="contextInput"
                type="text"
                value={projectContext}
                onChange={(e) => onContextChange(e.target.value)}
                disabled={isLoading}
                placeholder="e.g. B2B Analytics SaaS Marketing Homepage Redesign"
                className="w-full bg-[#090a0d] border border-white/[0.08] rounded-md px-3.5 py-2 text-xs text-zinc-200 placeholder-zinc-500 focus-ring transition"
              />
            </div>
          )}
        </div>

        {/* 4. Action Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-white/[0.04]">
          <div className="flex items-center gap-2 text-[11px] font-mono text-zinc-400">
            {charCount >= 10 ? (
              <span>
                {rawFeedback.split(/\n+/).filter((l) => l.trim().length > 0).length}{" "}
                {rawFeedback.split(/\n+/).filter((l) => l.trim().length > 0).length === 1
                  ? "message block"
                  : "discrete messages"}{" "}
                detected
              </span>
            ) : (
              <span className="text-zinc-500">Minimum 10 characters required</span>
            )}
          </div>

          <button
            type="button"
            onClick={onSubmit}
            disabled={!canSubmit}
            aria-disabled={!canSubmit}
            className={`w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-xs sm:text-sm font-semibold tracking-wide transition-all shadow-sm focus-ring ${
              canSubmit
                ? "bg-emerald-500 hover:bg-emerald-400 text-zinc-950 cursor-pointer shadow-md shadow-emerald-500/10 active:scale-[0.99]"
                : "bg-zinc-800/80 text-zinc-500 border border-white/[0.05] cursor-not-allowed"
            }`}
          >
            {isLoading ? (
              <>
                <div className="w-4 h-4 border-2 border-zinc-950 border-t-transparent rounded-full animate-spin" aria-hidden="true" />
                <span>Reconciling Feedback...</span>
              </>
            ) : (
              <>
                <span>Reconcile Feedback</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
