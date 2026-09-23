import React from "react";
import { AlertCircle, CheckCircle, HelpCircle, Layers, MessageSquareText } from "lucide-react";
import { ReconciledFeedback } from "@/lib/schemas/reconciliation";

interface ExecutiveSummaryProps {
  summary: ReconciledFeedback["summary"];
}

export const ExecutiveSummary: React.FC<ExecutiveSummaryProps> = ({ summary }) => {
  return (
    <div className="bg-zinc-900/90 border border-zinc-800 rounded-xl p-5 sm:p-6 shadow-xl space-y-5">
      {/* Top Banner: Key Takeaway */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800/80 pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Executive Synthesis
            </span>
            <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              Tone: {summary.overallTone}
            </span>
          </div>
          <p className="text-sm text-zinc-200 leading-relaxed font-normal">
            {summary.keyTakeaway}
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-zinc-950/60 border border-zinc-800/80 rounded-lg p-3.5 space-y-1">
          <div className="flex items-center justify-between text-zinc-400 text-xs">
            <span>Messages Parsed</span>
            <MessageSquareText className="w-3.5 h-3.5 text-zinc-400" />
          </div>
          <div className="text-2xl font-bold text-zinc-100 font-mono">
            {summary.totalMessagesAnalyzed}
          </div>
          <p className="text-[11px] text-zinc-400">Discrete requests extracted</p>
        </div>

        <div className="bg-zinc-950/60 border border-zinc-800/80 rounded-lg p-3.5 space-y-1">
          <div className="flex items-center justify-between text-zinc-400 text-xs">
            <span>Actionable Tasks</span>
            <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-emerald-400 font-mono">
            {summary.requirementCount}
          </div>
          <p className="text-[11px] text-zinc-400">Deduplicated requirements</p>
        </div>

        <div className={`rounded-lg p-3.5 space-y-1 border ${
          summary.conflictCount > 0
            ? "bg-amber-950/20 border-amber-500/30"
            : "bg-zinc-950/60 border-zinc-800/80"
        }`}>
          <div className="flex items-center justify-between text-zinc-400 text-xs">
            <span className={summary.conflictCount > 0 ? "text-amber-300 font-medium" : ""}>
              Conflicts Detected
            </span>
            <AlertCircle className={`w-3.5 h-3.5 ${summary.conflictCount > 0 ? "text-amber-400" : "text-zinc-500"}`} />
          </div>
          <div className={`text-2xl font-bold font-mono ${summary.conflictCount > 0 ? "text-amber-400" : "text-zinc-400"}`}>
            {summary.conflictCount}
          </div>
          <p className="text-[11px] text-zinc-400">Requires client decision</p>
        </div>

        <div className={`rounded-lg p-3.5 space-y-1 border ${
          summary.ambiguityCount > 0
            ? "bg-sky-950/20 border-sky-500/30"
            : "bg-zinc-950/60 border-zinc-800/80"
        }`}>
          <div className="flex items-center justify-between text-zinc-400 text-xs">
            <span className={summary.ambiguityCount > 0 ? "text-sky-300 font-medium" : ""}>
              Subjective Traps
            </span>
            <HelpCircle className={`w-3.5 h-3.5 ${summary.ambiguityCount > 0 ? "text-sky-400" : "text-zinc-500"}`} />
          </div>
          <div className={`text-2xl font-bold font-mono ${summary.ambiguityCount > 0 ? "text-sky-400" : "text-zinc-400"}`}>
            {summary.ambiguityCount}
          </div>
          <p className="text-[11px] text-zinc-400">Vague buzzwords flagged</p>
        </div>
      </div>
    </div>
  );
};
