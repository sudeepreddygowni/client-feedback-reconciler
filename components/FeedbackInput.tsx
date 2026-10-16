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
    <div className="bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] rounded-2xl shadow-sm overflow-hidden transition-all">
      {/* 1. Evaluation Benchmark Fixtures Bar */}
      <div className="border-b border-[#E5E3DC] dark:border-white/[0.08] bg-[#FAF9F5] dark:bg-[#111110]/60 p-4 sm:p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono tracking-wider uppercase text-[#101C3B] dark:text-[#F2F0EA] font-bold">
              Evaluation Test Fixtures
            </span>
          </div>
          <span className="text-[11px] text-[#5A6578] dark:text-[#A7A49C] hidden sm:inline font-mono">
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
                className={`text-left p-3.5 rounded-xl border text-xs transition-all duration-150 flex flex-col justify-between cursor-pointer group focus-ring shrink-0 w-[260px] sm:w-auto ${
                  isSelected
                    ? "bg-[#F0EEF9] dark:bg-[#2C2C28] border-[#2146E8] dark:border-[#3B62FF] text-[#101C3B] dark:text-[#F2F0EA] shadow-sm ring-1 ring-[#2146E8]/30 dark:ring-[#3B62FF]/40"
                    : "bg-white dark:bg-[#252522]/50 border-[#E5E3DC] dark:border-white/[0.08] text-[#475467] dark:text-[#A7A49C] hover:border-[#2146E8]/40 dark:hover:border-[#3B62FF]/40 hover:bg-[#FAF9F5] dark:hover:bg-[#252522]"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1 mb-1.5">
                    <span className="text-[10px] font-mono tracking-wider font-semibold text-[#5A6578] dark:text-zinc-400">
                      {meta.fixtureNumber}
                    </span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#F7F6F2] dark:bg-[#111110] border border-[#E5E3DC] dark:border-white/[0.08] text-[#5A6578] dark:text-zinc-400 uppercase">
                      {meta.tag}
                    </span>
                  </div>
                  <h4 className="font-display font-semibold text-[#101C3B] dark:text-[#F2F0EA] leading-snug">
                    {preset.name}
                  </h4>
                  <p className="text-[11px] text-[#5A6578] dark:text-[#A7A49C] mt-1 line-clamp-2 leading-relaxed">
                    {preset.description}
                  </p>
                </div>

                <div className="mt-3 pt-2.5 border-t border-[#E5E3DC] dark:border-white/[0.08] flex items-center justify-between text-[10px] font-mono">
                  <span className="text-[#5A6578] dark:text-[#A7A49C]">
                    {meta.stats}
                  </span>
                  <span className={`font-semibold shrink-0 ml-2 transition-colors ${isSelected ? "text-[#2146E8] dark:text-[#3B62FF]" : "text-[#5A6578] dark:text-zinc-400 group-hover:text-[#2146E8] dark:group-hover:text-[#3B62FF]"}`}>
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
            <label htmlFor="rawFeedbackInput" className="font-display font-semibold text-[#101C3B] dark:text-[#F2F0EA] text-xs tracking-tight">
              Raw Client Feedback
            </label>
            <span className="text-[#94A3B8] dark:text-zinc-600 hidden sm:inline" aria-hidden="true">&bull;</span>
            <span className="text-[11px] text-[#5A6578] dark:text-[#A7A49C] font-mono hidden md:inline">Unstructured Text Editor</span>
            <span className="text-[#94A3B8] dark:text-zinc-600 hidden sm:inline" aria-hidden="true">&bull;</span>
            <ReconciliationThoughtLine status="idle" className="hidden sm:inline-flex" />
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {charCount > 0 && (
              <button
                type="button"
                onClick={onClear}
                disabled={isLoading}
                aria-label="Clear raw feedback text"
                className="min-h-[36px] sm:min-h-0 text-[#5A6578] dark:text-zinc-300 hover:text-[#101C3B] dark:hover:text-white text-[11px] flex items-center gap-1 transition cursor-pointer focus-ring px-2.5 py-1 rounded bg-[#F7F6F2] dark:bg-white/5 hover:bg-[#EBE8DF] dark:hover:bg-white/10 border border-[#E5E3DC] dark:border-white/[0.08]"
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
                  ? "text-[#DC2626] font-semibold"
                  : charCount > 0
                  ? "text-[#101C3B] dark:text-[#F2F0EA]"
                  : "text-[#94A3B8] dark:text-zinc-500"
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
        <div className="border-t border-[#E5E3DC] dark:border-white/[0.08] pt-3.5">
          {!showContext ? (
            <button
              type="button"
              onClick={() => setShowContext(true)}
              aria-expanded={false}
              className="text-xs text-[#5A6578] dark:text-zinc-300 hover:text-[#2146E8] dark:hover:text-[#3B62FF] flex items-center gap-1.5 transition cursor-pointer focus-ring rounded px-1.5 py-1"
            >
              <FolderKanban className="w-3.5 h-3.5 text-[#5A6578] dark:text-zinc-400" aria-hidden="true" />
              <span>+ Add Project Context (optional)</span>
            </button>
          ) : (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="contextInput" className="font-semibold text-[#101C3B] dark:text-[#F2F0EA] text-xs flex items-center gap-1">
                  <span>Project Context</span>
                  <span title="Providing context helps disambiguate domain-specific terminology">
                    <HelpCircle className="w-3 h-3 text-[#5A6578] dark:text-zinc-400" aria-hidden="true" />
                  </span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setShowContext(false);
                    onContextChange("");
                  }}
                  className="text-[11px] text-[#5A6578] dark:text-zinc-400 hover:text-[#101C3B] dark:hover:text-white cursor-pointer focus-ring rounded px-1 py-0.5"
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
                className="w-full bg-[#FAF9F5] dark:bg-[#111110] border border-[#E5E3DC] dark:border-white/[0.08] rounded-xl px-3.5 py-2 text-xs text-[#101C3B] dark:text-[#F2F0EA] placeholder-[#94A3B8] dark:placeholder-zinc-600 focus-ring transition"
              />
            </div>
          )}
        </div>

        {/* 4. Action Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[#E5E3DC] dark:border-white/[0.08]">
          <div className="flex items-center gap-2 text-[11px] font-mono text-[#5A6578] dark:text-[#A7A49C]">
            {charCount >= 10 ? (
              <span>
                {rawFeedback.split(/\n+/).filter((l) => l.trim().length > 0).length}{" "}
                {rawFeedback.split(/\n+/).filter((l) => l.trim().length > 0).length === 1
                  ? "message block"
                  : "discrete messages"}{" "}
                detected
              </span>
            ) : (
              <span className="text-[#94A3B8] dark:text-zinc-500">Minimum 10 characters required</span>
            )}
          </div>

          <button
            data-testid="reconcile-submit-btn"
            type="button"
            onClick={onSubmit}
            disabled={!canSubmit}
            aria-disabled={!canSubmit}
            className={`w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full text-xs sm:text-sm font-semibold tracking-wide transition-all shadow-sm focus-ring ${
              canSubmit
                ? "bg-[#2146E8] hover:bg-[#1A38BF] dark:bg-[#3B62FF] dark:hover:bg-[#2A4FE8] text-white cursor-pointer shadow-md shadow-[#2146E8]/20 active:scale-[0.99]"
                : "bg-[#E5E3DC] dark:bg-white/10 text-[#94A3B8] dark:text-zinc-500 cursor-not-allowed"
            }`}
          >
            {isLoading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" aria-hidden="true" />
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
