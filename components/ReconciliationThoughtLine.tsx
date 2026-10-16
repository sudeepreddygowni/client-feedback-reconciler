'use client';

import React from "react";
import ThoughtLine, { ThoughtLineStep } from "./reactbits/ThoughtLine";
import { ReconciledFeedback } from "@/lib/schemas/reconciliation";
import { RequestContext } from "@/lib/requestContext";
import {
  getDynamicTraceSteps,
  getProcessingLifecycle,
  getContextualLifecycle,
  ReconciliationLifecycleStatus,
} from "@/lib/reconciliationTrace";

export type { ReconciliationLifecycleStatus };
export { getDynamicTraceSteps, getProcessingLifecycle, getContextualLifecycle };

export interface ReconciliationThoughtLineProps {
  status: ReconciliationLifecycleStatus;
  context?: RequestContext | null;
  modelUsed?: string;
  fallbackUsed?: boolean;
  elapsed?: number | null;
  summary?: ReconciledFeedback["summary"] | null;
  errorMessage?: string | null;
  streamChars?: number;
  streamChunks?: number;
  fontSize?: number;
  className?: string;
  showAllStages?: boolean;
}

export const ReconciliationThoughtLine: React.FC<ReconciliationThoughtLineProps> = ({
  status,
  context,
  modelUsed,
  fallbackUsed,
  elapsed,
  summary,
  errorMessage,
  streamChars,
  streamChunks,
  fontSize,
  className = "",
  showAllStages = true,
}) => {
  // 1. IDLE: Standing by for input in toolbar or workspace
  if (status === "idle") {
    return (
      <ThoughtLine
        working={false}
        doneLabel="Reconciliation engine ready"
        showTimer={false}
        glyph="dot"
        glyphColor="#10b981"
        color="#9ca3af"
        fontSize={fontSize ?? 12}
        collapsible={false}
        steps={[]}
        className={className}
      />
    );
  }

  // 2. PROCESSING / CANCELLING: In-flight request driven by real context and lifecycle
  const isProcessing =
    status === "analyzing" ||
    status === "request_started" ||
    status === "request_in_flight" ||
    status === "processing" ||
    status === "response_received" ||
    status === "preparing" ||
    status === "preparing_results" ||
    status === "cancelling";

  if (isProcessing) {
    const contextual = getContextualLifecycle({
      status,
      context,
      modelUsed,
      fallbackUsed,
      streamChars,
      streamChunks,
    });
    const traceSteps: ThoughtLineStep[] = showAllStages
      ? contextual.workflowSteps
      : contextual.steps;

    return (
      <div className="space-y-3 text-[#101C3B] dark:text-[#F2F0EA]">
        <ThoughtLine
          working={true}
          label={contextual.label}
          doneLabel="Reconciliation complete"
          glyph="sparkle"
          glyphColor="#2146E8"
          color="currentColor"
          fontSize={fontSize ?? 14}
          showTimer={true}
          collapsible={true}
          collapseOnSettle={false}
          steps={traceSteps}
          className={className}
        />
        {/* Contextual Task Description & Status Line */}
        {context && (
          <div className="pt-2 border-t border-[#E5E3DC] dark:border-white/[0.08] text-xs space-y-1.5 font-mono">
            <p className="text-[#101C3B] dark:text-[#F2F0EA] font-sans font-normal leading-relaxed text-[13px]">
              {contextual.supportingLine}
            </p>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5A6578] dark:text-[#A7A49C] pt-0.5">
              <span className="text-[#5A6578] dark:text-[#A7A49C]">{contextual.statusLine}</span>
              <span className="text-[#94A3B8] dark:text-[#71716D]">{contextual.metadataLine}</span>
            </div>
          </div>
        )}
      </div>
    );
  }

  // 3. CANCELLED: Honest cancellation state
  if (status === "cancelled") {
    const cancelSteps: ThoughtLineStep[] = [
      { text: "Feedback received & verified", status: "done" },
      { text: "Request aborted by user — no workspace changes applied", status: "active" },
    ];

    return (
      <div className="space-y-3">
        <ThoughtLine
          working={false}
          label="Analysis cancelled"
          doneLabel="Analysis cancelled after"
          elapsed={elapsed ?? undefined}
          glyph="dot"
          glyphColor="#f59e0b"
          color="#f4f4f6"
          fontSize={fontSize ?? 13}
          showTimer={true}
          collapsible={true}
          collapseOnSettle={false}
          steps={cancelSteps}
          className={className}
        />
        <div className="pt-2 border-t border-white/[0.06] text-xs font-mono">
          <p className="text-amber-400/90 font-sans text-[12px]">
            Request aborted by user — no workspace changes applied.
          </p>
        </div>
      </div>
    );
  }

  // 4. ERROR: Real failure state without pretending analysis completed
  if (status === "error") {
    const errorSteps: ThoughtLineStep[] = [
      { text: "Feedback received & verified", status: "done" },
      {
        text: errorMessage ? `Request interrupted: ${errorMessage}` : "Reconciliation request interrupted",
        status: "active",
      },
    ];

    return (
      <div className="space-y-3">
        <ThoughtLine
          working={false}
          label="Reconciliation interrupted"
          doneLabel="Analysis interrupted after"
          elapsed={elapsed ?? undefined}
          glyph="dot"
          glyphColor="#f43f5e"
          color="#f4f4f6"
          fontSize={fontSize ?? 13}
          showTimer={true}
          collapsible={true}
          collapseOnSettle={false}
          steps={errorSteps}
          className={className}
        />
        <div className="pt-2 border-t border-white/[0.06] text-xs font-mono">
          <p className="text-rose-400 font-sans text-[12px]">
            {errorMessage ? `Error: ${errorMessage}` : "Reconciliation interrupted. Diagnostic details and retry options below."}
          </p>
        </div>
      </div>
    );
  }

  // 5. SUCCESS / RESULTS READY: Completed state driven entirely by real result counts
  const dynamicSteps = summary ? getDynamicTraceSteps(summary) : [];

  return (
    <div className="space-y-3 text-[#101C3B] dark:text-[#F2F0EA]">
      <ThoughtLine
        working={false}
        label="Reconciliation complete"
        doneLabel="Reconciliation complete"
        elapsed={elapsed ?? undefined}
        glyph="sparkle"
        glyphColor="#2146E8"
        color="currentColor"
        fontSize={fontSize ?? 14}
        showTimer={true}
        collapsible={dynamicSteps.length > 0}
        collapseOnSettle={false}
        steps={dynamicSteps}
        className={className}
      />
      {summary?.keyTakeaway && (
        <div className="pt-2 border-t border-[#E5E3DC] dark:border-white/[0.08] text-xs font-mono">
          <p className="text-[#101C3B] dark:text-[#F2F0EA] font-sans text-[13px] leading-relaxed">
            {summary.keyTakeaway}
          </p>
        </div>
      )}
    </div>
  );
};

export default ReconciliationThoughtLine;
