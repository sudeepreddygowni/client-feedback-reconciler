import React, { useState } from "react";
import { ArrowRight, CornerDownLeft, Sparkles, FolderKanban, Trash2, HelpCircle } from "lucide-react";
import { DEMO_PRESETS, DemoPreset } from "@/lib/presets";

interface FeedbackInputProps {
  rawFeedback: string;
  projectContext: string;
  isLoading: boolean;
  onFeedbackChange: (val: string) => void;
  onContextChange: (val: string) => void;
  onSubmit: () => void;
  onClear: () => void;
}

export const FeedbackInput: React.FC<FeedbackInputProps> = ({
  rawFeedback,
  projectContext,
  isLoading,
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

  return (
    <div className="bg-[#111315] border border-white/[0.08] rounded-xl shadow-2xl overflow-hidden transition-all">
      {/* 1. Curated Benchmark Presets Bar */}
      <div className="border-b border-white/[0.06] bg-[#0d0e10] p-4 sm:p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono tracking-wider uppercase text-zinc-400 font-medium">
              Load Example Scenario
            </span>
          </div>
          <span className="text-[11px] text-zinc-500 hidden sm:inline">
            Populates authentic client revisions into the real pipeline
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {DEMO_PRESETS.map((preset) => {
            const isSelected = selectedPresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset)}
                className={`text-left p-3 rounded-lg border text-xs transition-all duration-150 flex flex-col justify-between cursor-pointer group ${
                  isSelected
                    ? "bg-zinc-800/80 border-white/[0.22] text-zinc-100 shadow-sm"
                    : "bg-[#141619] border-white/[0.05] text-zinc-400 hover:border-white/[0.12] hover:bg-zinc-800/40 hover:text-zinc-200"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-medium text-zinc-200 group-hover:text-zinc-100">
                      {preset.name}
                    </span>
                    <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-tight">
                      {preset.category}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-500 mt-1 line-clamp-2 leading-relaxed">
                    {preset.description}
                  </p>
                </div>
                <div className="mt-2.5 text-[10px] font-mono text-zinc-400 group-hover:text-zinc-300 flex items-center justify-between pt-1 border-t border-white/[0.04]">
                  <span>{isSelected ? "Active Example" : "Load Feedback"}</span>
                  <span className="text-zinc-500 group-hover:translate-x-0.5 transition-transform">→</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Main Workspace Editor */}
      <div className="p-5 sm:p-6 space-y-4">
        {/* Workspace Toolbar Header */}
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <label htmlFor="rawFeedbackInput" className="font-medium text-zinc-200 text-xs tracking-tight">
              Raw Client Feedback
            </label>
            <span className="text-zinc-600">•</span>
            <span className="text-[11px] text-zinc-500">Unstructured text input</span>
          </div>

          <div className="flex items-center gap-3">
            {charCount > 0 && (
              <button
                type="button"
                onClick={onClear}
                disabled={isLoading}
                className="text-zinc-500 hover:text-zinc-300 text-[11px] flex items-center gap-1 transition cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                <span>Clear</span>
              </button>
            )}
            <span
              className={`font-mono text-[11px] tracking-tight ${
                isMaxExceeded
                  ? "text-rose-400 font-semibold"
                  : charCount > 0
                  ? "text-zinc-400"
                  : "text-zinc-600"
              }`}
            >
              {charCount.toLocaleString()} / 25,000
            </span>
          </div>
        </div>

        {/* Textarea */}
        <div className="relative">
          <textarea
            id="rawFeedbackInput"
            value={rawFeedback}
            onChange={(e) => handleManualEdit(e.target.value)}
            disabled={isLoading}
            placeholder={`Paste client feedback from emails, WhatsApp threads, Slack channels, or review notes...\n\nExample:\n"Make the hero section bigger and minimal."\n"Use old blue for the CTA."\n"Actually the new blue looks much better."\n"Remove the pricing table, wait keep it smaller."`}
            rows={9}
            className="w-full bg-[#0a0b0d] border border-white/[0.08] rounded-lg p-4 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-white/[0.22] focus:ring-1 focus:ring-white/[0.1] font-sans leading-relaxed resize-y transition shadow-inner"
          />
        </div>

        {/* Helper Note */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between text-[11px] text-zinc-500 gap-1">
          <span>Separate distinct messages with newlines or numbering to aid chronological reconciliation.</span>
          {!isMinMet && charCount > 0 && (
            <span className="text-amber-400/90 font-medium">Minimum 10 characters required</span>
          )}
        </div>

        {/* 3. Optional Project Context Drawer */}
        <div className="border-t border-white/[0.06] pt-3.5">
          {!showContext ? (
            <button
              type="button"
              onClick={() => setShowContext(true)}
              className="text-xs text-zinc-400 hover:text-zinc-200 flex items-center gap-1.5 transition cursor-pointer"
            >
              <FolderKanban className="w-3.5 h-3.5 text-zinc-500" />
              <span>+ Add Project Context (optional)</span>
            </button>
          ) : (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="contextInput" className="font-medium text-zinc-300 text-xs flex items-center gap-1">
                  <span>Project Context</span>
                  <span title="Providing context helps disambiguate domain-specific terminology">
                    <HelpCircle className="w-3 h-3 text-zinc-500" />
                  </span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setShowContext(false);
                    onContextChange("");
                  }}
                  className="text-[11px] text-zinc-500 hover:text-zinc-300 cursor-pointer"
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
                className="w-full bg-[#0a0b0d] border border-white/[0.08] rounded-md px-3.5 py-2 text-xs text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-white/[0.22] focus:ring-1 focus:ring-white/[0.1] transition"
              />
            </div>
          )}
        </div>

        {/* 4. Action Bar */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onSubmit}
            disabled={!canSubmit}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition-all shadow-sm ${
              canSubmit
                ? "bg-zinc-100 hover:bg-white text-zinc-950 cursor-pointer hover:shadow active:scale-[0.99]"
                : "bg-zinc-800/60 text-zinc-500 border border-white/[0.04] cursor-not-allowed"
            }`}
          >
            {isLoading ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-zinc-950 border-t-transparent rounded-full animate-spin" />
                <span>Reconciling Feedback...</span>
              </>
            ) : (
              <>
                <span>Reconcile Feedback</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
