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
    });
    const traceSteps: ThoughtLineStep[] = showAllStages
      ? contextual.workflowSteps
      : contextual.steps;

    return (
      <ThoughtLine
        working={true}
        label={contextual.label}
        doneLabel="Reconciliation complete"
        glyph="sparkle"
        glyphColor="#10b981"
        color="#f4f4f6"
        fontSize={fontSize ?? 14}
        showTimer={true}
        collapsible={true}
        collapseOnSettle={false}
        steps={traceSteps}
        className={className}
      />
    );
  }

  // 3. CANCELLED: Honest cancellation state
  if (status === "cancelled") {
    const cancelSteps: ThoughtLineStep[] = [
      { text: "Feedback received & verified", status: "done" },
      { text: "Request aborted by user — no workspace changes applied", status: "active" },
    ];

    return (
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
    );
  }

  // 5. SUCCESS / RESULTS READY: Completed state driven entirely by real result counts
  const dynamicSteps = summary ? getDynamicTraceSteps(summary) : [];

  return (
    <ThoughtLine
      working={false}
      label="Reconciliation complete"
      doneLabel="Reconciliation complete"
      elapsed={elapsed ?? undefined}
      glyph="sparkle"
      glyphColor="#10b981"
      color="#f4f4f6"
      fontSize={fontSize ?? 14}
      showTimer={true}
      collapsible={dynamicSteps.length > 0}
      collapseOnSettle={false}
      steps={dynamicSteps}
      className={className}
    />
  );
};

export default ReconciliationThoughtLine;
