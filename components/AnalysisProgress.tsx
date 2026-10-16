import React, { useEffect, useState } from "react";
import { Activity, ShieldCheck, Cpu, Scale, Check, X, Layers, FileText, Paperclip } from "lucide-react";
import {
  ReconciliationThoughtLine,
  ReconciliationLifecycleStatus,
} from "@/components/ReconciliationThoughtLine";
import { getModelById, DEFAULT_MODEL_ID } from "@/lib/models";
import { RequestContext } from "@/lib/requestContext";
import { ReconciledFeedback } from "@/lib/schemas/reconciliation";
import {
  RECONCILIATION_WORKFLOW_STAGES,
  getActiveStageNumber,
  getContextualLifecycle,
} from "@/lib/reconciliationTrace";

export interface AnalysisProgressProps {
  status?: ReconciliationLifecycleStatus;
  context?: RequestContext | null;
  selectedModelId?: string;
  modelUsed?: string;
  fallbackUsed?: boolean;
  summary?: ReconciledFeedback["summary"] | null;
  analysisDuration?: number | null;
  streamChars?: number;
  streamChunks?: number;
  charCount?: number;
  attachmentCount?: number;
  onCancel?: () => void;
}

export const AnalysisProgress: React.FC<AnalysisProgressProps> = ({
  status = "analyzing",
  context,
  selectedModelId = DEFAULT_MODEL_ID,
  modelUsed,
  fallbackUsed,
  summary,
  analysisDuration,
  streamChars,
  streamChunks,
  charCount,
  attachmentCount,
  onCancel,
}) => {
  const [elapsed, setElapsed] = useState(0.0);
  const activeModelId = context?.selectedModelId || selectedModelId;
  const requestedModel = getModelById(activeModelId);
  const activeStageNumber = getActiveStageNumber(status);
  const isSuccess = status === "success";
  const displayElapsed = analysisDuration != null ? analysisDuration : elapsed;

  // Accurate real elapsed time counter based on performance.now()
  useEffect(() => {
    if (status === "cancelled" || status === "error" || status === "success") {
      return;
    }
    const start = performance.now();
    const interval = setInterval(() => {
      const now = performance.now();
      setElapsed(+((now - start) / 1000).toFixed(1));
    }, 100);

    return () => clearInterval(interval);
  }, [status]);

  const contextual = getContextualLifecycle({
    status,
    context,
    modelUsed,
    fallbackUsed,
    streamChars,
    streamChunks,
  });

  const isCancelling = status === "cancelling";
  const isCancelled = status === "cancelled";

  return (
    <div
      role="region"
      aria-label="Reconciliation Progress"
      aria-busy={!isCancelled && status !== "error"}
      className="bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] rounded-2xl p-5 sm:p-6 shadow-sm my-6 space-y-5 text-[#101C3B] dark:text-[#F2F0EA]"
    >
      <span className="sr-only">
        Reconciliation analysis in progress. {contextual.headline}. Elapsed time: {displayElapsed.toFixed(1)} seconds.
      </span>

      {/* 1. Header Bar: Engine Status & Overall Elapsed Metric */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-[#E5E3DC] dark:border-white/[0.08] pb-4">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#F0EEF9] dark:bg-[#252522] border border-[#2146E8]/20 dark:border-[#3B62FF]/30 flex items-center justify-center text-[#2146E8] dark:text-[#90B0FF] shrink-0 mt-0.5">
            <Activity className={`w-4 h-4 ${isCancelled ? "text-amber-600 dark:text-amber-400" : isSuccess ? "text-[#2146E8] dark:text-[#3B62FF]" : "animate-pulse-subtle"}`} aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-xs font-semibold text-[#101C3B] dark:text-[#F2F0EA] uppercase tracking-wider font-mono">
                {contextual.headline}
              </h3>
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-medium border ${
                isCancelled
                  ? "bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-700"
                  : isCancelling
                  ? "bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-700"
                  : isSuccess
                  ? "bg-[#F0EEF9] dark:bg-[#252522] text-[#2146E8] dark:text-[#90B0FF] border-[#2146E8]/30 dark:border-[#3B62FF]/40 font-semibold"
                  : "bg-[#F0EEF9] dark:bg-[#252522] text-[#2146E8] dark:text-[#90B0FF] border-[#2146E8]/20 dark:border-[#3B62FF]/30"
              }`}>
                {contextual.badgeText}
              </span>
            </div>
            <p className="text-[11px] text-[#5A6578] dark:text-[#A7A49C] leading-relaxed">
              {contextual.stageSubtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs font-mono self-start sm:self-center shrink-0">
          <div className="flex items-center gap-1.5 text-[#5A6578] dark:text-[#A7A49C]">
            <span className="text-[#94A3B8] dark:text-[#71716D]">ELAPSED:</span>
            <span className="text-[#101C3B] dark:text-[#F2F0EA] font-semibold" aria-hidden="true">
              {displayElapsed.toFixed(1)}s
            </span>
          </div>

          {onCancel && !isCancelled && !isSuccess && (
            <button
              type="button"
              onClick={onCancel}
              disabled={isCancelling}
              aria-label={isCancelling ? "Cancelling reconciliation" : "Cancel active reconciliation"}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] transition focus-ring ${
                isCancelling
                  ? "bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-700 cursor-wait"
                  : "bg-[#FAF9F5] dark:bg-[#252522] hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-[#E5E3DC] dark:border-white/[0.08] hover:border-rose-300 text-[#5A6578] dark:text-[#A7A49C] hover:text-rose-700 dark:hover:text-rose-300 cursor-pointer"
              }`}
            >
              <X className="w-3 h-3" aria-hidden="true" />
              <span>{isCancelling ? "Cancelling…" : "Cancel"}</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. Compact Context Summary: Real Input Statistics */}
      {context && (
        <div className="bg-[#FAF9F5] dark:bg-[#111110]/60 border border-[#E5E3DC] dark:border-white/[0.08] rounded-xl px-3.5 py-2.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] font-mono text-[#101C3B] dark:text-[#F2F0EA]">
          <div className="flex items-center gap-1.5 text-[#5A6578] dark:text-[#A7A49C]">
            <span className="text-[#94A3B8] dark:text-[#71716D]">Input Tier:</span>
            <span className="text-[#2146E8] dark:text-[#A5B4FC] font-medium px-1.5 py-0.5 rounded bg-[#F0EEF9] dark:bg-[#252522] border border-[#2146E8]/20 dark:border-white/[0.08]">
              {context.inputSize.label}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <FileText className="w-3 h-3 text-[#5A6578] dark:text-[#A7A49C]" aria-hidden="true" />
            <span>{context.characterCount.toLocaleString()} chars</span>
            <span className="text-[#94A3B8] dark:text-[#71716D]">•</span>
            <span>{context.wordCount.toLocaleString()} words</span>
          </div>

          <div className="flex items-center gap-1.5">
            <Layers className="w-3 h-3 text-[#5A6578] dark:text-[#A7A49C]" aria-hidden="true" />
            <span>
              {context.hasDistinctMessages
                ? `${context.messageCount} discrete messages`
                : "Single continuous block"}
            </span>
          </div>

          {context.attachmentCount > 0 && (
            <div className="flex items-center gap-1.5 text-[#101C3B] dark:text-[#F2F0EA]">
              <Paperclip className="w-3 h-3 text-[#5A6578] dark:text-[#A7A49C]" aria-hidden="true" />
              <span>{context.attachmentSummary.summaryLabel}</span>
            </div>
          )}

          <div className="ml-auto hidden md:flex items-center gap-1 text-[#5A6578] dark:text-[#A7A49C]">
            <span className="text-[#94A3B8] dark:text-[#71716D]">Model:</span>
            <span className="text-[#101C3B] dark:text-[#F2F0EA]">{context.selectedModelLabel}</span>
            {fallbackUsed && modelUsed && (
              <span className="text-amber-600 dark:text-amber-400 text-[10px]">(failover: {modelUsed})</span>
            )}
          </div>
        </div>
      )}

      {/* 3. Visual Stage Workflow Stepper */}
      <div
        role="group"
        aria-label="Reconciliation Workflow Stages"
        className="bg-[#FAF9F5] dark:bg-[#111110]/60 border border-[#E5E3DC] dark:border-white/[0.08] rounded-xl p-3 sm:p-4"
      >
        {/* Mobile Vertical Stepper (< sm) */}
        <div className="sm:hidden space-y-2 py-1">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[#5A6578] dark:text-[#A7A49C] font-semibold mb-2">
            Reconciliation Pipeline Steps
          </div>
          {RECONCILIATION_WORKFLOW_STAGES.map((stage) => {
            const isDone = isSuccess || stage.stageNumber < activeStageNumber;
            const isActive = !isSuccess && stage.stageNumber === activeStageNumber && !isCancelled;
            const isPending = !isSuccess && (stage.stageNumber > activeStageNumber || isCancelled);

            return (
              <div
                key={stage.id}
                className={`flex items-center justify-between p-2 rounded-lg text-xs font-mono transition-colors ${
                  isActive
                    ? "bg-[#F0EEF9] dark:bg-[#252522] border border-[#2146E8]/30 dark:border-[#3B62FF]/40 text-[#2146E8] dark:text-[#F2F0EA] font-medium"
                    : isDone
                    ? "text-[#101C3B] dark:text-[#F2F0EA]"
                    : "text-[#94A3B8] dark:text-[#71716D]"
                }`}
                aria-current={isActive ? "step" : undefined}
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-[10px] text-[#5A6578] dark:text-[#A7A49C]">0{stage.stageNumber}</span>
                  <span className={isActive ? "text-[#2146E8] dark:text-[#A5B4FC] font-semibold font-sans" : "font-sans"}>
                    {stage.name}
                  </span>
                </div>
                <div className="shrink-0 flex items-center">
                  {isDone ? (
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1 text-[11px]">
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  ) : isActive ? (
                    <span className="flex items-center gap-1 text-[11px] text-[#2146E8] dark:text-[#A5B4FC] font-semibold animate-pulse-subtle">
                      <span className="w-2 h-2 rounded-full bg-[#2146E8] dark:bg-[#3B62FF] animate-ping inline-block" />
                      <span>in progress</span>
                    </span>
                  ) : (
                    <span className="text-[#94A3B8] dark:text-[#71716D] text-[11px]">&bull;</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop / Tablet Horizontal Stepper (sm+) */}
        <div className="hidden sm:grid grid-cols-5 gap-1 sm:gap-2">
          {RECONCILIATION_WORKFLOW_STAGES.map((stage) => {
            const isDone = isSuccess || stage.stageNumber < activeStageNumber;
            const isActive = !isSuccess && stage.stageNumber === activeStageNumber && !isCancelled;
            const isPending = !isSuccess && (stage.stageNumber > activeStageNumber || isCancelled);

            return (
              <div
                key={stage.id}
                className="flex flex-col items-center text-center gap-1.5"
                aria-current={isActive ? "step" : undefined}
              >
                <div className="flex items-center w-full">
                  <div
                    className={`h-[2px] w-full transition-colors ${
                      stage.stageNumber === 1
                        ? "invisible"
                        : isDone || isActive
                        ? "bg-[#2146E8]/40 dark:bg-[#3B62FF]/40"
                        : "bg-[#E5E3DC] dark:bg-white/[0.08]"
                    }`}
                  />
                  <div
                    className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center text-[11px] font-mono shrink-0 font-medium transition-all ${
                      isDone
                        ? "bg-[#F0EEF9] dark:bg-[#252522] text-[#2146E8] dark:text-[#A5B4FC] border border-[#2146E8]/40 dark:border-[#3B62FF]/40"
                        : isActive
                        ? "bg-[#2146E8] dark:bg-[#3B62FF] text-white border border-[#2146E8] dark:border-[#3B62FF] font-bold shadow-sm"
                        : "bg-white dark:bg-[#1B1B19] text-[#94A3B8] dark:text-[#71716D] border border-[#E5E3DC] dark:border-white/[0.08]"
                    }`}
                  >
                    {isDone ? (
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <span>{stage.stageNumber}</span>
                    )}
                  </div>
                  <div
                    className={`h-[2px] w-full transition-colors ${
                      stage.stageNumber === 5
                        ? "invisible"
                        : isDone
                        ? "bg-[#2146E8]/40 dark:bg-[#3B62FF]/40"
                        : "bg-[#E5E3DC] dark:bg-white/[0.08]"
                    }`}
                  />
                </div>
                <div className="space-y-0.5 max-w-[90px] sm:max-w-none">
                  <p
                    className={`text-[10px] sm:text-xs font-mono font-medium truncate sm:whitespace-normal leading-tight ${
                      isActive
                        ? "text-[#2146E8] dark:text-[#A5B4FC] font-semibold"
                        : isDone
                        ? "text-[#101C3B] dark:text-[#F2F0EA]"
                        : "text-[#94A3B8] dark:text-[#71716D]"
                    }`}
                  >
                    {stage.shortName}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. Prominent React Bits ThoughtLine & Sweep Bar */}
      <div className="space-y-3">
        <div className="bg-[#FAF9F5] dark:bg-[#111110]/60 border border-[#E5E3DC] dark:border-white/[0.08] rounded-xl p-4 sm:p-5 shadow-sm">
          <ReconciliationThoughtLine
            status={status}
            context={context}
            modelUsed={modelUsed}
            fallbackUsed={fallbackUsed}
            summary={summary}
            elapsed={displayElapsed}
            streamChars={streamChars}
            streamChunks={streamChunks}
            fontSize={14}
          />
        </div>

        {/* Sweep / Completion Bar */}
        {!isCancelled && (
          <div className="w-full h-1.5 bg-[#E5E3DC] dark:bg-white/[0.08] rounded-full overflow-hidden border border-[#E5E3DC] dark:border-white/[0.08] relative">
            {isSuccess ? (
              <div className="w-full h-full bg-emerald-500 rounded-full shadow-sm" />
            ) : (
              <div className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-[#2146E8] dark:via-[#3B62FF] to-transparent rounded-full animate-indeterminate" />
            )}
          </div>
        )}
      </div>

      {/* 5. Operational Telemetry: Truthful Architecture Parameters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
        <div className="bg-[#FAF9F5] dark:bg-[#111110]/60 border border-[#E5E3DC] dark:border-white/[0.08] rounded-xl p-3 space-y-1">
          <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-[#5A6578] dark:text-[#A7A49C] font-medium">
            <Cpu className="w-3 h-3 text-[#2146E8] dark:text-[#A5B4FC]" aria-hidden="true" />
            <span>Requested Model</span>
          </div>
          <p className="text-xs text-[#101C3B] dark:text-[#F2F0EA] font-mono font-medium">
            {context?.selectedModelLabel || requestedModel.displayName}
          </p>
          <p className="text-[10px] text-[#5A6578] dark:text-[#A7A49C]">
            {fallbackUsed && modelUsed
              ? `Failover active: ${modelUsed}`
              : "Attempt #1 target • Automated failover configured"}
          </p>
        </div>

        <div className="bg-[#FAF9F5] dark:bg-[#111110]/60 border border-[#E5E3DC] dark:border-white/[0.08] rounded-xl p-3 space-y-1">
          <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-[#5A6578] dark:text-[#A7A49C] font-medium">
            <ShieldCheck className="w-3 h-3 text-[#2146E8] dark:text-[#A5B4FC]" aria-hidden="true" />
            <span>Schema Boundary</span>
          </div>
          <p className="text-xs text-[#101C3B] dark:text-[#F2F0EA] font-mono font-medium">Zod Deterministic</p>
          <p className="text-[10px] text-[#5A6578] dark:text-[#A7A49C]">Strict structural validation</p>
        </div>

        <div className="bg-[#FAF9F5] dark:bg-[#111110]/60 border border-[#E5E3DC] dark:border-white/[0.08] rounded-xl p-3 space-y-1">
          <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-[#5A6578] dark:text-[#A7A49C] font-medium">
            <Scale className="w-3 h-3 text-[#2146E8] dark:text-[#A5B4FC]" aria-hidden="true" />
            <span>Audit Policy</span>
          </div>
          <p className="text-xs text-[#101C3B] dark:text-[#F2F0EA] font-mono font-medium">Human-in-the-Loop</p>
          <p className="text-[10px] text-[#5A6578] dark:text-[#A7A49C]">No silent winners chosen</p>
        </div>
      </div>

      {/* 6. Product Truth Guidance Callout */}
      <div className="bg-[#FAF9F5] dark:bg-[#111110]/60 border border-[#E5E3DC] dark:border-white/[0.08] rounded-xl p-3 text-[11px] text-[#5A6578] dark:text-[#A7A49C] flex flex-col sm:flex-row sm:items-center justify-between gap-1 font-mono">
        <span>Pipeline evaluates feedback for requirements, conflicts, stylistic tensions, duplicates, and ambiguities.</span>
        <span className="text-[#94A3B8] dark:text-[#71716D] hidden md:inline">NO SILENT WINNERS CHOSEN</span>
      </div>
    </div>
  );
};
