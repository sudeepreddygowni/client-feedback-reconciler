'use client';

import React from "react";
import ThoughtLine from "./reactbits/ThoughtLine";
import { ReconciledFeedback } from "@/lib/schemas/reconciliation";

import {
  getDynamicTraceSteps,
  getProcessingLifecycle,
  ReconciliationLifecycleStatus,
} from "@/lib/reconciliationTrace";

export type { ReconciliationLifecycleStatus };
export { getDynamicTraceSteps, getProcessingLifecycle };

export interface ReconciliationThoughtLineProps {
  status: ReconciliationLifecycleStatus;
  elapsed?: number | null;
  summary?: ReconciledFeedback["summary"] | null;
  errorMessage?: string | null;
  fontSize?: number;
  className?: string;
  showAllStages?: boolean;
}

export const ReconciliationThoughtLine: React.FC<ReconciliationThoughtLineProps> = ({
  status,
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

  // 2. PROCESSING: Real in-flight request, rich expandable trace driven by real frontend lifecycle events
  const isProcessing =
    status === "analyzing" ||
    status === "request_started" ||
    status === "request_in_flight" ||
    status === "processing" ||
    status === "response_received" ||
    status === "preparing" ||
    status === "preparing_results";

  if (isProcessing) {
    const lifecycle = getProcessingLifecycle(status);
    const traceSteps = showAllStages ? lifecycle.workflowSteps : lifecycle.steps;

    return (
      <ThoughtLine
        working={true}
        label={lifecycle.label}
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

  // 3. ERROR: Real failure state without pretending analysis completed
  if (status === "error") {
    const errorSteps = [
      { text: "Feedback received & validated", status: "done" as const },
      {
        text: errorMessage ? `Request interrupted: ${errorMessage}` : "Reconciliation request interrupted",
        status: "active" as const,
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

  // 4. RESPONSE RECEIVED / RESULTS READY: Completed state driven entirely by real result counts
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
