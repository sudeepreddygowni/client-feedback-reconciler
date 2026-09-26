"use client";

import React, { useState } from "react";
import { Sliders, Copy, Check, Sparkles, Scale } from "lucide-react";
import { TensionItem } from "@/lib/schemas/reconciliation";

interface TensionCardProps {
  tension: TensionItem;
}

export const TensionCard: React.FC<TensionCardProps> = ({ tension }) => {
  const [copied, setCopied] = useState(false);

  const handleCopyQuestion = () => {
    navigator.clipboard.writeText(tension.clientQuestion);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-[#101215] border border-purple-500/30 hover:border-purple-500/45 rounded-2xl p-5 sm:p-6 shadow-xl space-y-5 transition-all">
      {/* Top Bar: Topic & Calibration Badge */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.06] pb-3.5">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] font-mono tracking-wider uppercase px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-300 border border-purple-500/35 font-semibold">
              Stylistic Calibration
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-purple-950/40 text-purple-300/80 border border-purple-500/20">
              Compatible Design Goals
            </span>
          </div>
          <h4 className="text-base sm:text-lg font-semibold text-zinc-100 tracking-tight">
            {tension.topic}
          </h4>
        </div>

        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#15181c] border border-white/[0.08] text-[11px] text-purple-300/90 self-start sm:self-center font-mono">
          <Scale className="w-3.5 h-3.5 text-purple-400" />
          <span>Reconcilable via Visual Hierarchy</span>
        </div>
      </div>

      {/* Competing Preferences Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {tension.competingPreferences.map((pref, idx) => (
          <div
            key={idx}
            className="bg-[#14161a] border border-white/[0.06] rounded-xl p-4 space-y-2.5"
          >
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span className="text-[10px] font-mono uppercase tracking-wider text-purple-300 font-semibold flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-purple-400" />
                <span>Preference {idx + 1}: {pref.aspect}</span>
              </span>
              <span className="font-mono text-[10px] bg-[#0c0d10] px-2 py-0.5 rounded border border-white/[0.08] text-zinc-300">
                Message #{pref.messageIndex}
              </span>
            </div>
            <div className="text-xs text-zinc-400 italic bg-[#0a0b0d] p-3 rounded-lg border border-white/[0.04] leading-relaxed">
              &ldquo;{pref.quote}&rdquo;
            </div>
          </div>
        ))}
      </div>

      {/* Editorial Balancing Guidance */}
      <div className="bg-purple-500/[0.04] border border-purple-500/25 rounded-xl p-4 text-xs text-zinc-300 flex items-start gap-2.5">
        <Sparkles className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <strong className="text-purple-300 font-medium">Design Reconciliation Strategy: </strong>
          <span className="text-zinc-300">{tension.editorialGuidance}</span>
        </div>
      </div>

      {/* Calibration Question for Client */}
      <div className="bg-purple-500/[0.03] border border-purple-500/20 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="space-y-1 pr-2">
          <span className="text-[10px] font-mono uppercase tracking-wider text-purple-400 font-semibold block">
            Suggested Client Calibration Question
          </span>
          <p className="text-zinc-100 italic leading-relaxed text-xs sm:text-sm">
            &ldquo;{tension.clientQuestion}&rdquo;
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopyQuestion}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#14161a] hover:bg-[#1a1d22] text-zinc-200 border border-white/[0.1] hover:border-white/[0.2] text-xs font-medium shrink-0 transition cursor-pointer active:scale-[0.98]"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-emerald-400 font-medium">Copied!</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5 text-zinc-400" />
              <span>Copy Question</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default TensionCard;
