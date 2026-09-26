"use client";

import React, { useState } from "react";
import { Check, Copy, HelpCircle, ShieldAlert, GitCompare, ArrowRight } from "lucide-react";
import { ConflictItem } from "@/lib/schemas/reconciliation";

interface ConflictCardProps {
  conflict: ConflictItem;
}

export const ConflictCard: React.FC<ConflictCardProps> = ({ conflict }) => {
  const [copied, setCopied] = useState(false);

  const handleCopyQuestion = () => {
    navigator.clipboard.writeText(conflict.recommendedQuestion);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getConflictTypeBadge = (type: ConflictItem["conflictType"]) => {
    switch (type) {
      case "direct_contradiction":
        return {
          label: "Direct Contradiction",
          detail: "Opposing statements on the same element",
          pill: "bg-rose-500/10 text-rose-300 border-rose-500/30",
        };
      case "temporal_change":
        return {
          label: "Instruction Superseded",
          detail: "Later feedback altered earlier request",
          pill: "bg-amber-500/10 text-amber-300 border-amber-500/30",
        };
      case "stylistic_tension":
        return {
          label: "Stylistic Tension",
          detail: "Competing aesthetic directions",
          pill: "bg-purple-500/10 text-purple-300 border-purple-500/30",
        };
      case "scope_discrepancy":
        return {
          label: "Scope Discrepancy",
          detail: "Discrepancy in project boundaries",
          pill: "bg-orange-500/10 text-orange-300 border-orange-500/30",
        };
      default:
        return {
          label: "Unresolved Directive",
          detail: "Competing instructions requiring confirmation",
          pill: "bg-amber-500/10 text-amber-300 border-amber-500/30",
        };
    }
  };

  const badge = getConflictTypeBadge(conflict.conflictType);

  return (
    <div className="bg-[#101215] border border-amber-500/30 hover:border-amber-500/45 rounded-2xl p-5 sm:p-6 shadow-xl space-y-5 transition-all">
      {/* Top Bar: Topic, Decision Status & Human-in-the-loop reminder */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.06] pb-3.5">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] font-mono tracking-wider uppercase px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/35 font-semibold">
              Client Decision Required
            </span>
            <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${badge.pill}`}>
              {badge.label}
            </span>
          </div>
          <h4 className="text-base sm:text-lg font-semibold text-zinc-100 tracking-tight">
            {conflict.topic}
          </h4>
        </div>

        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#15181c] border border-white/[0.08] text-[11px] text-zinc-300 self-start sm:self-center font-mono">
          <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
          <span>Preserved for Human Confirmation</span>
        </div>
      </div>

      {/* Opposing Directives Comparison Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {/* Earlier Directive */}
        <div className="bg-[#14161a] border border-white/[0.06] rounded-xl p-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 font-semibold flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-zinc-500" />
              <span>Earlier Directive</span>
            </span>
            <span className="font-mono text-[10px] bg-[#0c0d10] px-2 py-0.5 rounded border border-white/[0.08] text-zinc-300">
              Message #{conflict.earlierInstruction.messageIndex}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-zinc-200 font-medium leading-snug">
            {conflict.earlierInstruction.statement}
          </p>
          <div className="text-xs text-zinc-400 italic bg-[#0a0b0d] p-3 rounded-lg border border-white/[0.04] leading-relaxed">
            &ldquo;{conflict.earlierInstruction.quote}&rdquo;
          </div>
        </div>

        {/* Subsequent Directive */}
        <div className="bg-[#14161a] border border-amber-500/20 rounded-xl p-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span className="text-[10px] font-mono uppercase tracking-wider text-amber-300 font-semibold flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
              <span>Subsequent Directive</span>
            </span>
            <span className="font-mono text-[10px] bg-[#0c0d10] px-2 py-0.5 rounded border border-amber-500/25 text-amber-300 font-medium">
              Message #{conflict.laterInstruction.messageIndex}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-zinc-200 font-medium leading-snug">
            {conflict.laterInstruction.statement}
          </p>
          <div className="text-xs text-zinc-400 italic bg-[#0a0b0d] p-3 rounded-lg border border-white/[0.04] leading-relaxed">
            &ldquo;{conflict.laterInstruction.quote}&rdquo;
          </div>
        </div>
      </div>

      {/* Why This Is Flagged Rationale */}
      <div className="bg-[#14161a] border border-white/[0.06] rounded-xl p-3.5 text-xs text-zinc-300 flex items-start gap-2.5">
        <GitCompare className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <strong className="text-zinc-200 font-medium">Why this requires human confirmation: </strong>
          <span className="text-zinc-400">
            {badge.detail}. Because client directives evolved mid-thread, the engine intentionally isolates both instructions rather than silently guessing which should take precedence.
          </span>
        </div>
      </div>

      {/* Recommended Clarification Question Box */}
      <div className="bg-amber-500/[0.04] border border-amber-500/25 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="space-y-1 pr-2">
          <span className="text-[10px] font-mono uppercase tracking-wider text-amber-400 font-semibold block">
            Suggested Client Question
          </span>
          <p className="text-zinc-100 italic leading-relaxed text-xs sm:text-sm">
            &ldquo;{conflict.recommendedQuestion}&rdquo;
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

export default ConflictCard;
