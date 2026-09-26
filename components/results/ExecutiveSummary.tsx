"use client";

import React from "react";
import { CheckCircle2, AlertTriangle, HelpCircle, FileText, Sliders, Sparkles } from "lucide-react";
import { ReconciledFeedback } from "@/lib/schemas/reconciliation";

interface ExecutiveSummaryProps {
  summary: ReconciledFeedback["summary"];
}

export const ExecutiveSummary: React.FC<ExecutiveSummaryProps> = ({ summary }) => {
  const tensionCount = summary.tensionCount ?? 0;

  const getToneBadge = (tone: string) => {
    const t = tone.toLowerCase();
    if (t.includes("constructive") || t.includes("positive") || t.includes("friendly") || t.includes("satisfied")) {
      return "text-emerald-300 bg-emerald-500/10 border-emerald-500/25";
    }
    if (t.includes("urgent") || t.includes("frustrated") || t.includes("critical") || t.includes("demanding")) {
      return "text-amber-300 bg-amber-500/10 border-amber-500/25";
    }
    return "text-zinc-300 bg-zinc-800/80 border-white/[0.08]";
  };

  return (
    <div className="bg-[#0f1115] border border-white/[0.08] hover:border-white/[0.12] rounded-2xl p-5 sm:p-7 shadow-2xl transition-all space-y-6">
      {/* Top Bar: Editorial Status & Metadata */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.06] pb-4">
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-[11px] font-mono font-medium text-emerald-400">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>Reconciliation Complete</span>
          </div>

          <div className={`px-2.5 py-1 rounded-full border text-[11px] font-mono font-medium ${getToneBadge(summary.overallTone)}`}>
            <span className="text-zinc-500 mr-1.5">Client Tone:</span>
            <span>{summary.overallTone}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono text-zinc-500">
          <span>{summary.totalMessagesAnalyzed} discrete statements reconciled</span>
        </div>
      </div>

      {/* Editorial Key Takeaway */}
      <div className="relative pl-4 border-l-2 border-emerald-500/60 py-1 space-y-1">
        <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400/90 font-semibold flex items-center gap-1.5">
          <Sparkles className="w-3 h-3 text-emerald-400" />
          <span>Synthesis &amp; Strategic Context</span>
        </div>
        <p className="text-sm sm:text-base text-zinc-100 font-normal leading-relaxed">
          {summary.keyTakeaway}
        </p>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 pt-2">
        {/* 1. Actionable Tasks */}
        <div className="bg-[#14161a] border border-white/[0.06] hover:border-white/[0.12] rounded-xl p-3.5 space-y-1.5 transition-all">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span className="text-[11px] font-medium text-zinc-300">Actionable Tasks</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-zinc-100 tracking-tight">
            {summary.requirementCount}
          </div>
          <p className="text-[10px] text-zinc-500 font-mono">Deduplicated work items</p>
        </div>

        {/* 2. Client Decisions */}
        <div
          className={`rounded-xl p-3.5 space-y-1.5 border transition-all ${
            summary.conflictCount > 0
              ? "bg-amber-500/[0.05] border-amber-500/30 hover:border-amber-500/50"
              : "bg-[#14161a] border-white/[0.06] hover:border-white/[0.12]"
          }`}
        >
          <div className="flex items-center justify-between text-xs">
            <span className={`text-[11px] font-medium ${summary.conflictCount > 0 ? "text-amber-300" : "text-zinc-300"}`}>
              Client Decisions
            </span>
            <AlertTriangle className={`w-4 h-4 ${summary.conflictCount > 0 ? "text-amber-400" : "text-zinc-600"}`} />
          </div>
          <div className={`text-2xl font-bold font-mono tracking-tight ${summary.conflictCount > 0 ? "text-amber-300" : "text-zinc-100"}`}>
            {summary.conflictCount}
          </div>
          <p className="text-[10px] text-zinc-500 font-mono">Opposing directives</p>
        </div>

        {/* 3. Stylistic Tensions */}
        <div
          className={`rounded-xl p-3.5 space-y-1.5 border transition-all ${
            tensionCount > 0
              ? "bg-purple-500/[0.05] border-purple-500/30 hover:border-purple-500/50"
              : "bg-[#14161a] border-white/[0.06] hover:border-white/[0.12]"
          }`}
        >
          <div className="flex items-center justify-between text-xs">
            <span className={`text-[11px] font-medium ${tensionCount > 0 ? "text-purple-300" : "text-zinc-300"}`}>
              Stylistic Tensions
            </span>
            <Sliders className={`w-4 h-4 ${tensionCount > 0 ? "text-purple-400" : "text-zinc-600"}`} />
          </div>
          <div className={`text-2xl font-bold font-mono tracking-tight ${tensionCount > 0 ? "text-purple-300" : "text-zinc-100"}`}>
            {tensionCount}
          </div>
          <p className="text-[10px] text-zinc-500 font-mono">Design balance points</p>
        </div>

        {/* 4. Subjective Traps */}
        <div
          className={`rounded-xl p-3.5 space-y-1.5 border transition-all ${
            summary.ambiguityCount > 0
              ? "bg-sky-500/[0.05] border-sky-500/30 hover:border-sky-500/50"
              : "bg-[#14161a] border-white/[0.06] hover:border-white/[0.12]"
          }`}
        >
          <div className="flex items-center justify-between text-xs">
            <span className={`text-[11px] font-medium ${summary.ambiguityCount > 0 ? "text-sky-300" : "text-zinc-300"}`}>
              Subjective Traps
            </span>
            <HelpCircle className={`w-4 h-4 ${summary.ambiguityCount > 0 ? "text-sky-400" : "text-zinc-600"}`} />
          </div>
          <div className={`text-2xl font-bold font-mono tracking-tight ${summary.ambiguityCount > 0 ? "text-sky-300" : "text-zinc-100"}`}>
            {summary.ambiguityCount}
          </div>
          <p className="text-[10px] text-zinc-500 font-mono">Vague buzzwords flagged</p>
        </div>

        {/* 5. Messages Analyzed */}
        <div className="bg-[#14161a] border border-white/[0.06] hover:border-white/[0.12] rounded-xl p-3.5 space-y-1.5 transition-all col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span className="text-[11px] font-medium text-zinc-300">Messages Parsed</span>
            <FileText className="w-4 h-4 text-zinc-500" />
          </div>
          <div className="text-2xl font-bold font-mono text-zinc-100 tracking-tight">
            {summary.totalMessagesAnalyzed}
          </div>
          <p className="text-[10px] text-zinc-500 font-mono">Segmented directives</p>
        </div>
      </div>
    </div>
  );
};

export default ExecutiveSummary;
