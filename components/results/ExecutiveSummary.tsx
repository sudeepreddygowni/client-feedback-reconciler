import React from "react";
import { CheckCircle2, AlertTriangle, Layers, HelpCircle, FileText } from "lucide-react";
import { ReconciledFeedback } from "@/lib/schemas/reconciliation";

interface ExecutiveSummaryProps {
  summary: ReconciledFeedback["summary"];
}

export const ExecutiveSummary: React.FC<ExecutiveSummaryProps> = ({ summary }) => {
  return (
    <div className="bg-[#111315] border border-white/[0.08] rounded-xl p-5 sm:p-6 shadow-xl space-y-5">
      {/* Top Bar: Status & Key Takeaway */}
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 border-b border-white/[0.06] pb-4">
        <div className="space-y-1.5 max-w-3xl">
          <div className="flex items-center gap-2.5">
            <span className="text-[10px] font-mono tracking-wider uppercase text-zinc-400 font-semibold">
              Reconciliation Complete
            </span>
            <span className="text-zinc-600">•</span>
            <span className="text-[11px] font-mono text-zinc-400">
              Tone: {summary.overallTone}
            </span>
          </div>
          <p className="text-sm text-zinc-200 leading-relaxed font-normal">
            {summary.keyTakeaway}
          </p>
        </div>
      </div>

      {/* Compact Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {/* Requirements */}
        <div className="bg-[#0e0f12] border border-white/[0.05] rounded-lg p-3 space-y-1">
          <div className="flex items-center justify-between text-zinc-500 text-xs">
            <span className="text-[11px] font-medium text-zinc-400">Actionable Tasks</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-zinc-400" />
          </div>
          <div className="text-xl font-semibold font-mono text-zinc-100 tracking-tight">
            {summary.requirementCount}
          </div>
          <p className="text-[10px] text-zinc-500">Deduplicated implementation items</p>
        </div>

        {/* Conflicts */}
        <div className={`rounded-lg p-3 space-y-1 border ${
          summary.conflictCount > 0
            ? "bg-amber-500/[0.04] border-amber-500/25"
            : "bg-[#0e0f12] border-white/[0.05]"
        }`}>
          <div className="flex items-center justify-between text-xs">
            <span className={`text-[11px] font-medium ${summary.conflictCount > 0 ? "text-amber-300" : "text-zinc-400"}`}>
              Client Decisions
            </span>
            <AlertTriangle className={`w-3.5 h-3.5 ${summary.conflictCount > 0 ? "text-amber-400" : "text-zinc-600"}`} />
          </div>
          <div className={`text-xl font-semibold font-mono tracking-tight ${summary.conflictCount > 0 ? "text-amber-300" : "text-zinc-400"}`}>
            {summary.conflictCount}
          </div>
          <p className="text-[10px] text-zinc-500">Opposing directives flagged</p>
        </div>

        {/* Ambiguities */}
        <div className={`rounded-lg p-3 space-y-1 border ${
          summary.ambiguityCount > 0
            ? "bg-sky-500/[0.04] border-sky-500/25"
            : "bg-[#0e0f12] border-white/[0.05]"
        }`}>
          <div className="flex items-center justify-between text-xs">
            <span className={`text-[11px] font-medium ${summary.ambiguityCount > 0 ? "text-sky-300" : "text-zinc-400"}`}>
              Subjective Traps
            </span>
            <HelpCircle className={`w-3.5 h-3.5 ${summary.ambiguityCount > 0 ? "text-sky-400" : "text-zinc-600"}`} />
          </div>
          <div className={`text-xl font-semibold font-mono tracking-tight ${summary.ambiguityCount > 0 ? "text-sky-300" : "text-zinc-400"}`}>
            {summary.ambiguityCount}
          </div>
          <p className="text-[10px] text-zinc-500">Vague buzzwords needing clarity</p>
        </div>

        {/* Messages Analyzed */}
        <div className="bg-[#0e0f12] border border-white/[0.05] rounded-lg p-3 space-y-1">
          <div className="flex items-center justify-between text-zinc-500 text-xs">
            <span className="text-[11px] font-medium text-zinc-400">Messages Parsed</span>
            <FileText className="w-3.5 h-3.5 text-zinc-500" />
          </div>
          <div className="text-xl font-semibold font-mono text-zinc-100 tracking-tight">
            {summary.totalMessagesAnalyzed}
          </div>
          <p className="text-[10px] text-zinc-500">Discrete statements indexed</p>
        </div>
      </div>
    </div>
  );
};
