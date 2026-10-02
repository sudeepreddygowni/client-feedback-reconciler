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
      className="bg-[#0f1115] border border-white/[0.08] rounded-xl p-5 sm:p-6 shadow-2xl my-6 space-y-5"
    >
      <span className="sr-only">
        Reconciliation analysis in progress. {contextual.headline}. Elapsed time: {displayElapsed.toFixed(1)} seconds.
      </span>

      {/* 1. Header Bar: Engine Status & Overall Elapsed Metric */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-white/[0.06] pb-4">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#15181e] border border-white/[0.1] flex items-center justify-center text-emerald-400 shrink-0 mt-0.5">
            <Activity className={`w-4 h-4 ${isCancelled ? "text-amber-400" : isSuccess ? "text-emerald-400" : "animate-pulse-subtle"}`} aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-xs font-semibold text-zinc-100 uppercase tracking-wider font-mono">
                {contextual.headline}
              </h3>
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-medium border ${
                isCancelled
                  ? "bg-amber-500/10 text-amber-300 border-amber-500/25"
                  : isCancelling
                  ? "bg-rose-500/10 text-rose-300 border-rose-500/25"
                  : isSuccess
                  ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                  : "bg-emerald-500/10 text-emerald-300 border-emerald-500/25"
              }`}>
                {contextual.badgeText}
              </span>
            </div>
            <p className="text-[11px] text-zinc-400 leading-relaxed">
              {contextual.stageSubtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs font-mono self-start sm:self-center shrink-0">
          <div className="flex items-center gap-1.5 text-zinc-400">
            <span className="text-zinc-500">ELAPSED:</span>
            <span className="text-emerald-400 font-semibold" aria-hidden="true">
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
                  ? "bg-amber-500/10 text-amber-300 border border-amber-500/30 cursor-wait"
                  : "bg-[#16181f] hover:bg-rose-500/15 border border-white/[0.08] hover:border-rose-500/30 text-zinc-400 hover:text-rose-300 cursor-pointer"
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
        <div className="bg-[#121419] border border-white/[0.05] rounded-lg px-3.5 py-2.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] font-mono text-zinc-300">
          <div className="flex items-center gap-1.5 text-zinc-400">
            <span className="text-zinc-500">Input Tier:</span>
            <span className="text-emerald-400 font-medium px-1.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20">
              {context.inputSize.label}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <FileText className="w-3 h-3 text-zinc-500" aria-hidden="true" />
            <span>{context.characterCount.toLocaleString()} chars</span>
            <span className="text-zinc-600">•</span>
            <span>{context.wordCount.toLocaleString()} words</span>
          </div>

          <div className="flex items-center gap-1.5">
            <Layers className="w-3 h-3 text-zinc-500" aria-hidden="true" />
            <span>
              {context.hasDistinctMessages
                ? `${context.messageCount} discrete messages`
                : "Single continuous block"}
            </span>
          </div>

          {context.attachmentCount > 0 && (
            <div className="flex items-center gap-1.5 text-zinc-300">
              <Paperclip className="w-3 h-3 text-zinc-500" aria-hidden="true" />
              <span>{context.attachmentSummary.summaryLabel}</span>
            </div>
          )}

          <div className="ml-auto hidden md:flex items-center gap-1 text-zinc-400">
            <span className="text-zinc-500">Model:</span>
            <span className="text-zinc-300">{context.selectedModelLabel}</span>
            {fallbackUsed && modelUsed && (
              <span className="text-amber-400 text-[10px]">(failover: {modelUsed})</span>
            )}
          </div>
        </div>
      )}

      {/* 3. Visual Stage Workflow Stepper */}
      <div
        role="group"
        aria-label="Reconciliation Workflow Stages"
        className="bg-[#111318] border border-white/[0.06] rounded-xl p-3 sm:p-4"
      >
        {/* Mobile Vertical Stepper (< sm) */}
        <div className="sm:hidden space-y-2 py-1">
          <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 font-semibold mb-2">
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
                    ? "bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 font-medium"
                    : isDone
                    ? "text-zinc-300"
                    : "text-zinc-400"
                }`}
                aria-current={isActive ? "step" : undefined}
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-[10px] text-zinc-400">0{stage.stageNumber}</span>
                  <span className={isActive ? "text-emerald-200 font-semibold font-sans" : "font-sans"}>
                    {stage.name}
                  </span>
                </div>
                <div className="shrink-0 flex items-center">
                  {isDone ? (
                    <span className="text-emerald-400 font-bold flex items-center gap-1 text-[11px]">
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  ) : isActive ? (
                    <span className="flex items-center gap-1 text-[11px] text-emerald-400 font-semibold animate-pulse-subtle">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping inline-block" />
                      <span>in progress</span>
                    </span>
                  ) : (
                    <span className="text-zinc-600 text-[11px]">&bull;</span>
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
                        ? "bg-emerald-500/50"
                        : "bg-white/[0.06]"
                    }`}
                  />
                  <div
                    className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center text-[11px] font-mono shrink-0 font-medium transition-all ${
                      isDone
                        ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                        : isActive
                        ? "bg-emerald-500 text-black border border-emerald-400 font-bold shadow-[0_0_12px_rgba(16,185,129,0.35)]"
                        : "bg-[#181a20] text-zinc-500 border border-white/[0.06]"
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
                        ? "bg-emerald-500/50"
                        : "bg-white/[0.06]"
                    }`}
                  />
                </div>
                <div className="space-y-0.5 max-w-[90px] sm:max-w-none">
                  <p
                    className={`text-[10px] sm:text-xs font-mono font-medium truncate sm:whitespace-normal leading-tight ${
                      isActive
                        ? "text-emerald-300"
                        : isDone
                        ? "text-zinc-300"
                        : "text-zinc-500"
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
        <div className="bg-[#13151b] border border-emerald-500/20 rounded-xl p-4 sm:p-5 shadow-lg">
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
          <div className="w-full h-1.5 bg-[#090a0d] rounded-full overflow-hidden border border-white/[0.05] relative">
            {isSuccess ? (
              <div className="w-full h-full bg-emerald-500 rounded-full shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
            ) : (
              <div className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-emerald-400 to-transparent rounded-full animate-indeterminate" />
            )}
          </div>
        )}
      </div>

      {/* 5. Operational Telemetry: Truthful Architecture Parameters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
        <div className="bg-[#121418] border border-white/[0.05] rounded-lg p-3 space-y-1">
          <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-zinc-400 font-medium">
            <Cpu className="w-3 h-3 text-emerald-400" aria-hidden="true" />
            <span>Requested Model</span>
          </div>
          <p className="text-xs text-zinc-200 font-mono font-medium">
            {context?.selectedModelLabel || requestedModel.displayName}
          </p>
          <p className="text-[10px] text-zinc-500">
            {fallbackUsed && modelUsed
              ? `Failover active: ${modelUsed}`
              : "Attempt #1 target • Automated failover configured"}
          </p>
        </div>

        <div className="bg-[#121418] border border-white/[0.05] rounded-lg p-3 space-y-1">
          <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-zinc-400 font-medium">
            <ShieldCheck className="w-3 h-3 text-emerald-400" aria-hidden="true" />
            <span>Schema Boundary</span>
          </div>
          <p className="text-xs text-zinc-200 font-mono font-medium">Zod Deterministic</p>
          <p className="text-[10px] text-zinc-500">Strict structural validation</p>
        </div>

        <div className="bg-[#121418] border border-white/[0.05] rounded-lg p-3 space-y-1">
          <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-zinc-400 font-medium">
            <Scale className="w-3 h-3 text-emerald-400" aria-hidden="true" />
            <span>Audit Policy</span>
          </div>
          <p className="text-xs text-zinc-200 font-mono font-medium">Human-in-the-Loop</p>
          <p className="text-[10px] text-zinc-500">No silent winners chosen</p>
        </div>
      </div>

      {/* 6. Product Truth Guidance Callout */}
      <div className="bg-[#090a0d] border border-white/[0.06] rounded-lg p-3 text-[11px] text-zinc-400 flex flex-col sm:flex-row sm:items-center justify-between gap-1 font-mono">
        <span>Pipeline evaluates feedback for requirements, conflicts, stylistic tensions, duplicates, and ambiguities.</span>
        <span className="text-zinc-600 hidden md:inline">NO SILENT WINNERS CHOSEN</span>
      </div>
    </div>
  );
};
