import React, { useState } from "react";
import { AlertTriangle, Clock, ArrowRight, Copy, Check, ShieldAlert } from "lucide-react";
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
        return { label: "Direct Contradiction", style: "bg-rose-500/10 text-rose-400 border-rose-500/20" };
      case "temporal_change":
        return { label: "Instruction Changed", style: "bg-amber-500/10 text-amber-400 border-amber-500/20" };
      case "stylistic_tension":
        return { label: "Stylistic Tension", style: "bg-purple-500/10 text-purple-400 border-purple-500/20" };
      case "scope_discrepancy":
        return { label: "Scope Discrepancy", style: "bg-orange-500/10 text-orange-400 border-orange-500/20" };
      default:
        return { label: "Conflict", style: "bg-zinc-800 text-zinc-300 border-zinc-700" };
    }
  };

  const badge = getConflictTypeBadge(conflict.conflictType);

  return (
    <div className="bg-zinc-950/70 border border-amber-500/30 rounded-xl p-5 shadow-lg space-y-4 relative overflow-hidden">
      {/* Decorative side accent */}
      <div className="absolute top-0 left-0 bottom-0 w-1 bg-amber-500" />

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-zinc-100 text-sm">
            {conflict.topic}
          </span>
          <span className={`px-2 py-0.5 rounded text-[10px] font-medium border ${badge.style}`}>
            {badge.label}
          </span>
        </div>

        <div className="flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-medium bg-amber-500/15 text-amber-300 border border-amber-500/30">
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>Requires Client Decision</span>
        </div>
      </div>

      {/* Comparison Grid (Earlier vs Later) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
        {/* Earlier Instruction */}
        <div className="bg-zinc-900/90 border border-zinc-800 rounded-lg p-3.5 space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span className="font-semibold flex items-center gap-1 text-zinc-300">
              <Clock className="w-3.5 h-3.5 text-zinc-400" />
              <span>Earlier Instruction</span>
            </span>
            <span className="font-mono text-[10px] bg-zinc-800 px-1.5 py-0.5 rounded text-zinc-400">
              Msg #{conflict.earlierInstruction.messageIndex}
            </span>
          </div>
          <p className="text-xs text-zinc-200 font-medium">
            {conflict.earlierInstruction.statement}
          </p>
          <div className="text-[11px] text-zinc-400 italic bg-zinc-950/80 p-2 rounded border border-zinc-800/80">
            "{conflict.earlierInstruction.quote}"
          </div>
        </div>

        {/* Later Instruction */}
        <div className="bg-zinc-900/90 border border-zinc-800 rounded-lg p-3.5 space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span className="font-semibold flex items-center gap-1 text-amber-300">
              <ArrowRight className="w-3.5 h-3.5 text-amber-400" />
              <span>Subsequent Instruction</span>
            </span>
            <span className="font-mono text-[10px] bg-zinc-800 px-1.5 py-0.5 rounded text-zinc-400">
              Msg #{conflict.laterInstruction.messageIndex}
            </span>
          </div>
          <p className="text-xs text-zinc-200 font-medium">
            {conflict.laterInstruction.statement}
          </p>
          <div className="text-[11px] text-zinc-400 italic bg-zinc-950/80 p-2 rounded border border-zinc-800/80">
            "{conflict.laterInstruction.quote}"
          </div>
        </div>
      </div>

      {/* Diplomatic Clarification Question Box */}
      <div className="bg-amber-950/20 border border-amber-500/20 rounded-lg p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="space-y-0.5">
          <span className="text-[11px] font-semibold text-amber-400 uppercase tracking-wider block">
            Suggested Clarification for Client:
          </span>
          <p className="text-zinc-200 italic leading-relaxed">
            "{conflict.recommendedQuestion}"
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopyQuestion}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 text-xs shrink-0 transition"
          title="Copy question to clipboard"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-emerald-400">Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Copy Question</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
