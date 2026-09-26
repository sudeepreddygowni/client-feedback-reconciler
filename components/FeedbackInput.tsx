"use client";

import React, { useState } from "react";
import { ArrowRight, Trash2, FolderKanban, HelpCircle, Sparkles, Check } from "lucide-react";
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
  const [activePresetId, setActivePresetId] = useState<string | null>(null);

  const charCount = rawFeedback.length;
  const isMinMet = charCount >= 10;
  const isMaxExceeded = charCount > 25000;
  const canSubmit = isMinMet && !isMaxExceeded && !isLoading;

  const handleSelectPreset = (preset: DemoPreset) => {
    setActivePresetId(preset.id);
    onFeedbackChange(preset.rawFeedback);
    onContextChange(preset.projectContext);
    setShowContext(true);
  };

  const handleTextChange = (val: string) => {
    setActivePresetId(null);
    onFeedbackChange(val);
  };

  return (
    <div className="w-full bg-[#101215] border border-white/[0.08] hover:border-white/[0.12] rounded-2xl p-5 sm:p-7 shadow-2xl transition-all space-y-5">
      {/* Editor Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.06] pb-4">
        <div>
          <h2 className="text-base sm:text-lg font-semibold text-zinc-100 tracking-tight">
            Client Feedback Input
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400 mt-0.5">
            Paste raw client emails, Slack messages, WhatsApp threads, or revision comments.
          </p>
        </div>

        {/* Counter & Clear Actions */}
        <div className="flex items-center gap-3 self-start sm:self-center">
          {charCount > 0 && (
            <button
              type="button"
              onClick={onClear}
              disabled={isLoading}
              className="text-xs text-zinc-500 hover:text-zinc-300 flex items-center gap-1 transition cursor-pointer"
              title="Clear input"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          )}

          <div
            className={`font-mono-meta text-xs px-2 py-0.5 rounded bg-[#15181c] border border-white/[0.06] ${
              isMaxExceeded
                ? "text-rose-400 font-semibold"
                : charCount > 0
                ? "text-zinc-300"
                : "text-zinc-500"
            }`}
          >
            {charCount.toLocaleString()} / 25,000
          </div>
        </div>
      </div>

      {/* Main Textarea */}
      <div className="relative">
        <textarea
          id="feedback-textarea"
          value={rawFeedback}
          onChange={(e) => handleTextChange(e.target.value)}
          disabled={isLoading}
          rows={8}
          placeholder={`Paste client feedback here...

Example:
"Make the hero section bigger and minimal."
"Use the old blue for the CTA."
"Actually wait, the new green CTA looks much better."
"Remove the pricing table, wait scratch that, keep it compact with 2 tiers."`}
          className="w-full bg-[#0a0b0d] border border-white/[0.08] focus:border-white/[0.22] focus:ring-1 focus:ring-white/[0.12] rounded-xl p-4 sm:p-5 text-sm sm:text-base text-zinc-100 placeholder-zinc-600 outline-none leading-relaxed transition resize-y min-h-[190px]"
        />
      </div>

      {/* Optional Project Context Field */}
      <div>
        {!showContext ? (
          <button
            type="button"
            onClick={() => setShowContext(true)}
            className="text-xs text-zinc-400 hover:text-zinc-200 flex items-center gap-1.5 transition cursor-pointer py-1"
          >
            <FolderKanban className="w-3.5 h-3.5 text-zinc-500" />
            <span>+ Add project context (optional)</span>
          </button>
        ) : (
          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="context-input" className="text-zinc-300 font-medium flex items-center gap-1">
                <span>Project Context</span>
                <span title="Optional context helps disambiguate domain-specific terms">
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
              id="context-input"
              type="text"
              value={projectContext}
              onChange={(e) => onContextChange(e.target.value)}
              disabled={isLoading}
              placeholder="e.g. B2B Analytics SaaS Marketing Homepage Redesign"
              className="w-full bg-[#0a0b0d] border border-white/[0.08] focus:border-white/[0.2] focus:ring-1 focus:ring-white/[0.1] rounded-lg px-3.5 py-2 text-xs sm:text-sm text-zinc-200 placeholder-zinc-600 outline-none transition"
            />
          </div>
        )}
      </div>

      {/* Bottom Bar: Example Presets + Primary Submit Action */}
      <div className="pt-2 border-t border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Compact "Try an example" chips */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-zinc-500 font-medium text-xs flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-zinc-400" />
            <span>Try an example:</span>
          </span>

          <div className="flex flex-wrap items-center gap-1.5">
            {DEMO_PRESETS.map((preset) => {
              const isActive = activePresetId === preset.id;
              // Clean short labels
              const shortLabel =
                preset.id === "preset-saas-redesign"
                  ? "Landing Page"
                  : preset.id === "preset-mobile-app"
                  ? "Mobile App"
                  : "Brand Refresh";

              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset)}
                  disabled={isLoading}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer border flex items-center gap-1.5 ${
                    isActive
                      ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                      : "bg-[#15181c] border-white/[0.06] text-zinc-400 hover:text-zinc-200 hover:border-white/[0.14]"
                  }`}
                  title={preset.description}
                >
                  {isActive && <Check className="w-3 h-3 text-emerald-400" />}
                  <span>{shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Primary Action Button */}
        <button
          type="button"
          onClick={onSubmit}
          disabled={!canSubmit}
          className={`inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-xs sm:text-sm font-semibold tracking-wide transition-all shadow-md active:scale-[0.98] ${
            canSubmit
              ? "bg-emerald-500 hover:bg-emerald-400 text-zinc-950 cursor-pointer shadow-emerald-500/10"
              : "bg-zinc-800 text-zinc-500 border border-white/[0.04] cursor-not-allowed"
          }`}
        >
          {isLoading ? (
            <>
              <div className="w-4 h-4 border-2 border-zinc-950 border-t-transparent rounded-full animate-spin" />
              <span>Reconciling Feedback...</span>
            </>
          ) : (
            <>
              <span>Reconcile Feedback</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default FeedbackInput;
