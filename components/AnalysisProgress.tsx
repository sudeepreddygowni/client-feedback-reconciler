import React, { useEffect, useState } from "react";
import { Activity, ShieldCheck, Cpu, Scale, Check, X } from "lucide-react";
import {
  ReconciliationThoughtLine,
  ReconciliationLifecycleStatus,
} from "@/components/ReconciliationThoughtLine";
import { getModelById, DEFAULT_MODEL_ID } from "@/lib/models";
import {
  RECONCILIATION_WORKFLOW_STAGES,
  getActiveStageNumber,
  getProcessingLifecycle,
} from "@/lib/reconciliationTrace";

export interface AnalysisProgressProps {
  status?: ReconciliationLifecycleStatus;
  selectedModelId?: string;
  charCount?: number;
  attachmentCount?: number;
  onCancel?: () => void;
}

export const AnalysisProgress: React.FC<AnalysisProgressProps> = ({
  status = "analyzing",
  selectedModelId = DEFAULT_MODEL_ID,
  charCount,
  attachmentCount,
  onCancel,
}) => {
  const [elapsed, setElapsed] = useState(0.0);
  const requestedModel = getModelById(selectedModelId);
  const activeStageNumber = getActiveStageNumber(status);
  const currentStage = RECONCILIATION_WORKFLOW_STAGES[activeStageNumber - 1];

  // Accurate real elapsed time counter based on performance.now()
  useEffect(() => {
    const start = performance.now();
    const interval = setInterval(() => {
      const now = performance.now();
      setElapsed(+((now - start) / 1000).toFixed(1));
    }, 100);

    return () => clearInterval(interval);
  }, []);

  const getStageSubtitle = () => {
    switch (activeStageNumber) {
      case 1:
        return charCount
          ? `Feedback batch received (${charCount.toLocaleString()} chars${attachmentCount ? `, ${attachmentCount} attachment${attachmentCount === 1 ? '' : 's'}` : ''}). Preparing payload.`
          : "Feedback received and verified against character boundaries.";
      case 2:
        return `Request in flight to upstream Google Gemini (${requestedModel.displayName}). Awaiting model response.`;
      case 3:
        return "HTTP response received from server. Parsing structured JSON brief payload.";
      case 4:
        return "Executing Zod deterministic schema validation and relational conflict rules.";
      case 5:
        return "Reconciliation complete. Revision brief ready for human review.";
      default:
        return "Evaluating feedback batch through Gemini model and relational post-processors.";
    }
  };

  return (
    <div
      role="region"
      aria-label="Reconciliation Progress"
      aria-busy="true"
      className="bg-[#0f1115] border border-white/[0.08] rounded-xl p-5 sm:p-6 shadow-2xl my-6 space-y-5"
    >
      <span className="sr-only">
        Reconciliation analysis in progress. Current stage: {currentStage.name}. Elapsed time: {elapsed.toFixed(1)} seconds.
      </span>

      {/* 1. Header Bar: Engine Status & Overall Elapsed Metric */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.06] pb-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#15181e] border border-white/[0.1] flex items-center justify-center text-emerald-400 shrink-0">
            <Activity className="w-4 h-4 animate-pulse-subtle" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-semibold text-zinc-100 uppercase tracking-wider font-mono">
                Reconciliation Pipeline Active
              </h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/25 font-medium">
                STAGE {activeStageNumber}/5 • {currentStage.shortName.toUpperCase()}
              </span>
            </div>
            <p className="text-[11px] text-zinc-400 mt-0.5">
              {getStageSubtitle()}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs font-mono self-start sm:self-center">
          <div className="flex items-center gap-1.5 text-zinc-400">
            <span className="text-zinc-500">ELAPSED:</span>
            <span className="text-emerald-400 font-semibold" aria-hidden="true">
              {elapsed.toFixed(1)}s
            </span>
          </div>

          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              aria-label="Cancel active reconciliation"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#16181f] hover:bg-rose-500/15 border border-white/[0.08] hover:border-rose-500/30 text-[11px] text-zinc-400 hover:text-rose-300 transition cursor-pointer focus-ring"
            >
              <X className="w-3 h-3" aria-hidden="true" />
              <span>Cancel</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. Visual Stage Workflow Stepper */}
      <div
        role="group"
        aria-label="Reconciliation Workflow Stages"
        className="bg-[#111318] border border-white/[0.06] rounded-xl p-3 sm:p-4"
      >
        <div className="grid grid-cols-5 gap-1 sm:gap-2">
          {RECONCILIATION_WORKFLOW_STAGES.map((stage) => {
            const isDone = stage.stageNumber < activeStageNumber;
            const isActive = stage.stageNumber === activeStageNumber;
            const isPending = stage.stageNumber > activeStageNumber;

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

      {/* 3. Prominent React Bits ThoughtLine & Sweep Bar */}
      <div className="space-y-3">
        <div className="bg-[#13151b] border border-emerald-500/20 rounded-xl p-4 sm:p-5 shadow-lg">
          <ReconciliationThoughtLine status={status} fontSize={14} />
        </div>

        {/* Indeterminate sweep bar */}
        <div className="w-full h-1.5 bg-[#090a0d] rounded-full overflow-hidden border border-white/[0.05] relative">
          <div className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-emerald-400 to-transparent rounded-full animate-indeterminate" />
        </div>
      </div>

      {/* 4. Operational Telemetry: Truthful Architecture Parameters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
        <div className="bg-[#121418] border border-white/[0.05] rounded-lg p-3 space-y-1">
          <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-zinc-400 font-medium">
            <Cpu className="w-3 h-3 text-emerald-400" aria-hidden="true" />
            <span>Requested Model</span>
          </div>
          <p className="text-xs text-zinc-200 font-mono font-medium">{requestedModel.displayName}</p>
          <p className="text-[10px] text-zinc-500">Attempt #1 target • Automated failover configured</p>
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

      {/* 5. Product Truth Guidance Callout */}
      <div className="bg-[#090a0d] border border-white/[0.06] rounded-lg p-3 text-[11px] text-zinc-400 flex flex-col sm:flex-row sm:items-center justify-between gap-1 font-mono">
        <span>Pipeline evaluates feedback for requirements, conflicts, stylistic tensions, duplicates, and ambiguities.</span>
        <span className="text-zinc-600 hidden md:inline">NO SILENT WINNERS CHOSEN</span>
      </div>
    </div>
  );
};
