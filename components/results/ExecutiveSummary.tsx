import React from "react";
import { CheckCircle2, AlertTriangle, HelpCircle, FileText, Sliders } from "lucide-react";
import { ReconciledFeedback } from "@/lib/schemas/reconciliation";
import { ReconciliationThoughtLine } from "@/components/ReconciliationThoughtLine";

interface ExecutiveSummaryProps {
  summary: ReconciledFeedback["summary"];
  analysisDuration?: number | null;
}

export const ExecutiveSummary: React.FC<ExecutiveSummaryProps> = ({ summary, analysisDuration }) => {
  const tensionCount = summary.tensionCount ?? 0;

  return (
    <div className="bg-[#0f1115] border border-white/[0.08] rounded-xl p-5 sm:p-6 shadow-xl space-y-5">
      {/* Top Bar: Status & Key Takeaway */}
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-3 border-b border-white/[0.06] pb-4">
        <div className="space-y-1.5 max-w-4xl">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-[10px] font-mono tracking-wider uppercase text-zinc-400 font-semibold">
              Reconciliation Complete
            </span>
            <span className="text-zinc-600" aria-hidden="true">&bull;</span>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono text-zinc-300 bg-[#15181e] px-2 py-0.5 rounded border border-white/[0.06]">
              <span className="text-zinc-400">Tone:</span>
              <span className="font-medium text-zinc-200">{summary.overallTone}</span>
            </div>
          </div>
          <p className="text-sm sm:text-base text-zinc-200 leading-relaxed font-normal">
            {summary.keyTakeaway}
          </p>
        </div>
      </div>

      {/* Dynamic Completed ThoughtLine Trace */}
      <div className="bg-[#14161a] border border-white/[0.07] rounded-lg p-3 sm:p-3.5">
        <ReconciliationThoughtLine
          status="success"
          elapsed={analysisDuration}
          summary={summary}
        />
      </div>

      {/* Comprehensive Grounded Metrics Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2.5">
        {/* 1. Requirements */}
        <div className="bg-[#0c0d10] border border-white/[0.06] rounded-lg p-3 space-y-1">
          <div className="flex items-center justify-between text-zinc-400 text-xs">
            <span className="text-[11px] font-medium text-zinc-300">Actionable Tasks</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
          </div>
          <div className="text-xl font-semibold font-mono text-zinc-100 tracking-tight">
            {summary.requirementCount}
          </div>
          <p className="text-[10px] text-zinc-400 font-mono">Deduplicated work items</p>
        </div>

        {/* 2. Conflicts */}
        <div
          className={`rounded-lg p-3 space-y-1 border ${
            summary.conflictCount > 0
              ? "bg-amber-500/[0.04] border-amber-500/25"
              : "bg-[#0c0d10] border-white/[0.06]"
          }`}
        >
          <div className="flex items-center justify-between text-xs">
            <span
              className={`text-[11px] font-medium ${
                summary.conflictCount > 0 ? "text-amber-300" : "text-zinc-300"
              }`}
            >
              Client Decisions
            </span>
            <AlertTriangle
              className={`w-3.5 h-3.5 ${
                summary.conflictCount > 0 ? "text-amber-400" : "text-zinc-500"
              }`}
              aria-hidden="true"
            />
          </div>
          <div
            className={`text-xl font-semibold font-mono tracking-tight ${
              summary.conflictCount > 0 ? "text-amber-300" : "text-zinc-300"
            }`}
          >
            {summary.conflictCount}
          </div>
          <p className="text-[10px] text-zinc-400 font-mono">Opposing directives</p>
        </div>

        {/* 3. Stylistic Tensions */}
        <div
          className={`rounded-lg p-3 space-y-1 border ${
            tensionCount > 0
              ? "bg-purple-500/[0.04] border-purple-500/22"
              : "bg-[#0c0d10] border-white/[0.06]"
          }`}
        >
          <div className="flex items-center justify-between text-xs">
            <span
              className={`text-[11px] font-medium ${
                tensionCount > 0 ? "text-purple-300" : "text-zinc-300"
              }`}
            >
              Stylistic Tensions
            </span>
            <Sliders
              className={`w-3.5 h-3.5 ${
                tensionCount > 0 ? "text-purple-400" : "text-zinc-500"
              }`}
              aria-hidden="true"
            />
          </div>
          <div
            className={`text-xl font-semibold font-mono tracking-tight ${
              tensionCount > 0 ? "text-purple-300" : "text-zinc-300"
            }`}
          >
            {tensionCount}
          </div>
          <p className="text-[10px] text-zinc-400 font-mono">Compatible goals</p>
        </div>

        {/* 4. Ambiguities */}
        <div
          className={`rounded-lg p-3 space-y-1 border ${
            summary.ambiguityCount > 0
              ? "bg-sky-500/[0.04] border-sky-500/22"
              : "bg-[#0c0d10] border-white/[0.06]"
          }`}
        >
          <div className="flex items-center justify-between text-xs">
            <span
              className={`text-[11px] font-medium ${
                summary.ambiguityCount > 0 ? "text-sky-300" : "text-zinc-300"
              }`}
            >
              Subjective Traps
            </span>
            <HelpCircle
              className={`w-3.5 h-3.5 ${
                summary.ambiguityCount > 0 ? "text-sky-400" : "text-zinc-500"
              }`}
              aria-hidden="true"
            />
          </div>
          <div
            className={`text-xl font-semibold font-mono tracking-tight ${
              summary.ambiguityCount > 0 ? "text-sky-300" : "text-zinc-300"
            }`}
          >
            {summary.ambiguityCount}
          </div>
          <p className="text-[10px] text-zinc-400 font-mono">Vague buzzwords</p>
        </div>

        {/* 5. Messages Analyzed */}
        <div className="bg-[#0c0d10] border border-white/[0.06] rounded-lg p-3 space-y-1 col-span-2 md:col-span-1">
          <div className="flex items-center justify-between text-zinc-400 text-xs">
            <span className="text-[11px] font-medium text-zinc-300">Messages Parsed</span>
            <FileText className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
          </div>
          <div className="text-xl font-semibold font-mono text-zinc-100 tracking-tight">
            {summary.totalMessagesAnalyzed}
          </div>
          <p className="text-[10px] text-zinc-400 font-mono">Discrete statements</p>
        </div>
      </div>
    </div>
  );
};
