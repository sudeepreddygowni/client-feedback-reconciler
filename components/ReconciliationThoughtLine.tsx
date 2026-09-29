'use client';

import React from "react";
import ThoughtLine from "./reactbits/ThoughtLine";
import { ReconciledFeedback } from "@/lib/schemas/reconciliation";

import {
  getDynamicTraceSteps,
  ReconciliationLifecycleStatus,
} from "@/lib/reconciliationTrace";

export type { ReconciliationLifecycleStatus };
export { getDynamicTraceSteps };

export interface ReconciliationThoughtLineProps {
  status: ReconciliationLifecycleStatus;
  elapsed?: number | null;
  summary?: ReconciledFeedback["summary"] | null;
  errorMessage?: string | null;
  className?: string;
}

export const ReconciliationThoughtLine: React.FC<ReconciliationThoughtLineProps> = ({
  status,
  elapsed,
  summary,
  errorMessage,
  className = "",
}) => {
  // 1. IDLE: Standing by for input
  if (status === "idle") {
    return (
      <ThoughtLine
        working={false}
        doneLabel="Reconciliation engine ready"
        showTimer={false}
        glyph="dot"
        glyphColor="#10b981"
        color="#9ca3af"
        fontSize={12}
        collapsible={false}
        steps={[]}
        className={className}
      />
    );
  }

  // 2. REQUEST STARTED / IN FLIGHT: Real in-flight request, minimal and truthful
  if (status === "processing" || status === "request_started" || status === "request_in_flight") {
    return (
      <ThoughtLine
        working={true}
        label="Analyzing client feedback…"
        doneLabel="Reconciliation complete"
        glyph="sparkle"
        glyphColor="#10b981"
        color="#f4f4f6"
        fontSize={13}
        showTimer={true}
        collapsible={false}
        steps={[]}
        className={className}
      />
    );
  }

  // 3. ERROR: Real failure state without pretending analysis completed
  if (status === "error") {
    return (
      <ThoughtLine
        working={false}
        label="Analyzing client feedback…"
        doneLabel="Analysis interrupted after"
        elapsed={elapsed ?? undefined}
        glyph="dot"
        glyphColor="#f43f5e"
        color="#f4f4f6"
        fontSize={12}
        showTimer={true}
        collapsible={false}
        steps={[]}
        className={className}
      />
    );
  }

  // 4. RESPONSE RECEIVED / RESULTS READY: Completed state driven entirely by real result data
  const dynamicSteps = summary ? getDynamicTraceSteps(summary) : [];

  return (
    <ThoughtLine
      working={false}
      label="Analyzing client feedback…"
      doneLabel="Reconciliation complete"
      elapsed={elapsed ?? undefined}
      glyph="sparkle"
      glyphColor="#10b981"
      color="#f4f4f6"
      fontSize={13}
      showTimer={true}
      collapsible={dynamicSteps.length > 0}
      collapseOnSettle={false}
      steps={dynamicSteps}
      className={className}
    />
  );
};

export default ReconciliationThoughtLine;
