import React, { useState } from "react";
import { ArrowRight, Sparkles, FolderKanban, Trash2, HelpCircle } from "lucide-react";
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
    <div className="bg-zinc-900/90 border border-zinc-800 rounded-xl p-5 sm:p-6 shadow-xl space-y-5">
      {/* Preset Selector Banner */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            <span>Load Demo Presets (Real-Pipeline Examples)</span>
          </label>
          <span className="text-[11px] text-zinc-400 hidden sm:inline">
            Loads authentic feedback directly into the analyzer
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
                className={`text-left p-3 rounded-lg border text-xs transition duration-150 flex flex-col justify-between ${
                  isSelected
                    ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-200"
                    : "bg-zinc-950/60 border-zinc-800/80 text-zinc-300 hover:border-zinc-700 hover:bg-zinc-800/50"
                }`}
              >
                <div>
                  <div className="font-medium text-zinc-100 flex items-center justify-between">
                    <span>{preset.name}</span>
                    <span className="text-[10px] text-zinc-400 font-mono">{preset.category}</span>
                  </div>
                  <p className="text-[11px] text-zinc-400 mt-1 line-clamp-2 leading-relaxed">
                    {preset.description}
                  </p>
                </div>
                <div className="mt-2 text-[10px] text-emerald-400/90 font-medium flex items-center gap-1">
                  <span>Load Preset</span>
                  <span>→</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Feedback Textarea */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <label htmlFor="rawFeedbackInput" className="font-semibold text-zinc-200">
            Raw Client Feedback <span className="text-emerald-400">*</span>
          </label>
          <div className="flex items-center gap-3">
            {charCount > 0 && (
              <button
                type="button"
                onClick={onClear}
                disabled={isLoading}
                className="text-zinc-400 hover:text-rose-400 text-xs flex items-center gap-1 transition"
              >
                <Trash2 className="w-3 h-3" />
                <span>Clear</span>
              </button>
            )}
            <span
              className={`font-mono text-[11px] ${
                isMaxExceeded
                  ? "text-rose-400 font-semibold"
                  : charCount > 0
                  ? "text-zinc-400"
                  : "text-zinc-400"
              }`}
            >
              {charCount.toLocaleString()} / 25,000 chars
            </span>
          </div>
        </div>

        <div className="relative">
          <textarea
            id="rawFeedbackInput"
            value={rawFeedback}
            onChange={(e) => handleManualEdit(e.target.value)}
            disabled={isLoading}
            placeholder={`Paste client feedback from emails, WhatsApp, Slack, or meeting notes...\n\nExample:\n"Make the hero section bigger and minimal."\n"Use old blue for the CTA."\n"Actually the new blue looks much better."\n"Remove the pricing table, wait keep it smaller."`}
            rows={8}
            className="w-full bg-zinc-950/80 border border-zinc-800 rounded-lg p-3.5 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 font-sans leading-relaxed resize-y transition"
          />
        </div>

        <div className="flex items-center justify-between text-[11px] text-zinc-400">
          <span>Separate multiple messages with newlines or numbers for optimal parsing.</span>
          {!isMinMet && charCount > 0 && (
            <span className="text-amber-400">Min 10 characters required</span>
          )}
        </div>
      </div>

      {/* Optional Project Context Toggle */}
      <div className="border-t border-zinc-800/80 pt-3">
        {!showContext ? (
          <button
            type="button"
            onClick={() => setShowContext(true)}
            className="text-xs text-zinc-400 hover:text-zinc-200 flex items-center gap-1.5 transition"
          >
            <FolderKanban className="w-3.5 h-3.5" />
            <span>+ Add Optional Project Context (e.g. "Fintech Landing Page")</span>
          </button>
        ) : (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="contextInput" className="font-medium text-zinc-300 flex items-center gap-1">
                <span>Project Context (Optional)</span>
                <span title="Providing context helps the AI understand domain-specific terminology">
                  <HelpCircle className="w-3 h-3 text-zinc-400" />
                </span>
              </label>
              <button
                type="button"
                onClick={() => {
                  setShowContext(false);
                  onContextChange("");
                }}
                className="text-[11px] text-zinc-400 hover:text-zinc-300"
              >
                Hide
              </button>
            </div>
            <input
              id="contextInput"
              type="text"
              value={projectContext}
              onChange={(e) => onContextChange(e.target.value)}
              disabled={isLoading}
              placeholder="e.g. B2B SaaS Homepage Redesign or Mobile Fitness App"
              className="w-full bg-zinc-950/80 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 transition"
            />
          </div>
        )}
      </div>

      {/* Action Submit Bar */}
      <div className="flex items-center justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onSubmit}
          disabled={!canSubmit}
          className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium tracking-wide transition shadow-lg ${
            canSubmit
              ? "bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold cursor-pointer shadow-emerald-500/20 active:scale-[0.99]"
              : "bg-zinc-800 text-zinc-500 border border-zinc-700/50 cursor-not-allowed"
          }`}
        >
          {isLoading ? (
            <>
              <div className="w-4 h-4 border-2 border-zinc-950 border-t-transparent rounded-full animate-spin" />
              <span>Reconciling Feedback...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>Reconcile Feedback</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </div>
    </div>
  );
};
