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
    <div className="bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] rounded-2xl p-5 sm:p-6 shadow-sm space-y-5 text-[#101C3B] dark:text-[#F2F0EA]">
      {/* Top Bar: Status & Key Takeaway */}
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-3 border-b border-[#E5E3DC] dark:border-white/[0.08] pb-4">
        <div className="space-y-1.5 max-w-4xl">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-[10px] font-mono tracking-wider uppercase text-[#2146E8] dark:text-[#3B62FF] bg-[#F0EEF9] dark:bg-[#2146E8]/20 px-2 py-0.5 rounded font-bold">
              Reconciliation Complete
            </span>
            <span className="text-[#94A3B8] dark:text-[#71716D]" aria-hidden="true">&bull;</span>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#101C3B] dark:text-[#F2F0EA] bg-[#F7F6F2] dark:bg-white/5 px-2 py-0.5 rounded border border-[#E5E3DC] dark:border-white/[0.08]">
              <span className="text-[#64748B] dark:text-[#A7A49C]">Tone:</span>
              <span className="font-semibold text-[#101C3B] dark:text-white">{summary.overallTone}</span>
            </div>
          </div>
          <p className="text-sm sm:text-base text-[#101C3B] dark:text-[#F2F0EA] leading-relaxed font-normal">
            {summary.keyTakeaway}
          </p>
        </div>
      </div>

      {/* Dynamic Completed ThoughtLine Trace */}
      <div className="bg-[#F7F6F2] dark:bg-[#111110]/60 border border-[#E5E3DC] dark:border-white/[0.08] rounded-xl p-3 sm:p-3.5">
        <ReconciliationThoughtLine
          status="success"
          elapsed={analysisDuration}
          summary={summary}
        />
      </div>

      {/* Comprehensive Grounded Metrics Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2.5">
        {/* 1. Requirements */}
        <div className="bg-[#F7F6F2] dark:bg-[#252522]/60 border border-[#E5E3DC] dark:border-white/[0.08] rounded-xl p-3.5 space-y-1">
          <div className="flex items-center justify-between text-[#64748B] dark:text-[#A7A49C] text-xs">
            <span className="text-[11px] font-medium text-[#101C3B] dark:text-[#F2F0EA]">Actionable Tasks</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          </div>
          <div className="text-xl font-bold font-mono text-[#101C3B] dark:text-white tracking-tight">
            {summary.requirementCount}
          </div>
          <p className="text-[10px] text-[#64748B] dark:text-[#A7A49C] font-mono">Deduplicated work items</p>
        </div>

        {/* 2. Conflicts */}
        <div
          className={`rounded-xl p-3.5 space-y-1 border ${
            summary.conflictCount > 0
              ? "bg-amber-50/80 dark:bg-amber-950/30 border-amber-200 dark:border-amber-700/50 text-amber-900 dark:text-amber-200"
              : "bg-[#F7F6F2] dark:bg-[#252522]/60 border-[#E5E3DC] dark:border-white/[0.08] text-[#101C3B] dark:text-[#F2F0EA]"
          }`}
        >
          <div className="flex items-center justify-between text-xs">
            <span
              className={`text-[11px] font-medium ${
                summary.conflictCount > 0 ? "text-amber-900 dark:text-amber-200 font-semibold" : "text-[#101C3B] dark:text-[#F2F0EA]"
              }`}
            >
              Client Decisions
            </span>
            <AlertTriangle
              className={`w-3.5 h-3.5 ${
                summary.conflictCount > 0 ? "text-amber-600 dark:text-amber-400" : "text-[#64748B] dark:text-[#A7A49C]"
              }`}
              aria-hidden="true"
            />
          </div>
          <div
            className={`text-xl font-bold font-mono tracking-tight ${
              summary.conflictCount > 0 ? "text-amber-900 dark:text-amber-200" : "text-[#101C3B] dark:text-white"
            }`}
          >
            {summary.conflictCount}
          </div>
          <p className={`text-[10px] font-mono ${summary.conflictCount > 0 ? "text-amber-700 dark:text-amber-300" : "text-[#64748B] dark:text-[#A7A49C]"}`}>
            Opposing directives
          </p>
        </div>

        {/* 3. Stylistic Tensions */}
        <div className="bg-[#F7F6F2] dark:bg-[#252522]/60 border border-[#E5E3DC] dark:border-white/[0.08] rounded-xl p-3.5 space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[11px] font-medium text-[#101C3B] dark:text-[#F2F0EA]">
              Stylistic Tensions
            </span>
            <Sliders
              className="w-3.5 h-3.5 text-[#64748B] dark:text-[#A7A49C]"
              aria-hidden="true"
            />
          </div>
          <div className="text-xl font-bold font-mono tracking-tight text-[#101C3B] dark:text-white">
            {tensionCount}
          </div>
          <p className="text-[10px] text-[#64748B] dark:text-[#A7A49C] font-mono">Compatible goals</p>
        </div>

        {/* 4. Ambiguities */}
        <div className="bg-[#F7F6F2] dark:bg-[#252522]/60 border border-[#E5E3DC] dark:border-white/[0.08] rounded-xl p-3.5 space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[11px] font-medium text-[#101C3B] dark:text-[#F2F0EA]">
              Subjective Traps
            </span>
            <HelpCircle
              className="w-3.5 h-3.5 text-[#64748B] dark:text-[#A7A49C]"
              aria-hidden="true"
            />
          </div>
          <div className="text-xl font-bold font-mono tracking-tight text-[#101C3B] dark:text-white">
            {summary.ambiguityCount}
          </div>
          <p className="text-[10px] text-[#64748B] dark:text-[#A7A49C] font-mono">Vague buzzwords</p>
        </div>

        {/* 5. Messages Analyzed */}
        <div className="bg-[#F7F6F2] dark:bg-[#252522]/60 border border-[#E5E3DC] dark:border-white/[0.08] rounded-xl p-3.5 space-y-1 col-span-2 md:col-span-1">
          <div className="flex items-center justify-between text-[#64748B] dark:text-[#A7A49C] text-xs">
            <span className="text-[11px] font-medium text-[#101C3B] dark:text-[#F2F0EA]">Messages Parsed</span>
            <FileText className="w-3.5 h-3.5 text-[#64748B] dark:text-[#A7A49C]" aria-hidden="true" />
          </div>
          <div className="text-xl font-bold font-mono text-[#101C3B] dark:text-white tracking-tight">
            {summary.totalMessagesAnalyzed}
          </div>
          <p className="text-[10px] text-[#64748B] dark:text-[#A7A49C] font-mono">Discrete statements</p>
        </div>
      </div>
    </div>
  );
};
