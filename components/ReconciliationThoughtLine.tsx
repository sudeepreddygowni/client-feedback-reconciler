'use client';

import React from "react";
import ThoughtLine from "./reactbits/ThoughtLine";
import { ReconciledFeedback } from "@/lib/schemas/reconciliation";

export type ReconciliationLifecycleStatus = "idle" | "processing" | "success" | "error";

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

  if (status === "processing") {
    return (
      <ThoughtLine
        working={true}
        label="Evaluating feedback batch with Gemini…"
        doneLabel="Reconciliation analyzed in"
        glyph="sparkle"
        glyphColor="#10b981"
        color="#f4f4f6"
        fontSize={13}
        showTimer={true}
        collapsible={true}
        collapseOnSettle={false}
        steps={[
          "Evaluating feedback batch with Gemini model & relational schema",
        ]}
        className={className}
      />
    );
  }

  if (status === "error") {
    return (
      <ThoughtLine
        working={false}
        label="Reconciling feedback batch…"
        doneLabel="Analysis interrupted after"
        elapsed={elapsed ?? undefined}
        glyph="dot"
        glyphColor="#f43f5e"
        color="#f4f4f6"
        fontSize={12}
        showTimer={true}
        collapsible={true}
        collapseOnSettle={false}
        steps={[errorMessage || "Reconciliation request halted"]}
        className={className}
      />
    );
  }

  // status === "success"
  const dynamicSteps: string[] = [];

  if (summary) {
    // 1. Requirements
    dynamicSteps.push(
      `${summary.requirementCount} actionable task${summary.requirementCount === 1 ? "" : "s"} extracted & categorized`
    );

    // 2. Conflicts
    if (summary.conflictCount > 0) {
      dynamicSteps.push(
        `${summary.conflictCount} client decision${summary.conflictCount === 1 ? "" : "s"} required (unresolved contradictions)`
      );
    } else {
      dynamicSteps.push("No contradictions detected (directives sequential or compatible)");
    }

    // 3. Stylistic Tensions
    if (summary.tensionCount && summary.tensionCount > 0) {
      dynamicSteps.push(
        `${summary.tensionCount} stylistic tension${summary.tensionCount === 1 ? "" : "s"} calibrated for aesthetic balance`
      );
    }

    // 4. Ambiguities
    if (summary.ambiguityCount > 0) {
      dynamicSteps.push(
        `${summary.ambiguityCount} subjective buzzword${summary.ambiguityCount === 1 ? "" : "s"} flagged for clarification`
      );
    } else {
      dynamicSteps.push("No ambiguous buzzwords requiring clarification");
    }

    // 5. Duplicates
    if (summary.duplicateCount > 0) {
      dynamicSteps.push(
        `${summary.duplicateCount} duplicate mention${summary.duplicateCount === 1 ? "" : "s"} consolidated into canonical items`
      );
    }

    // 6. Messages parsed
    dynamicSteps.push(
      `${summary.totalMessagesAnalyzed} discrete message${summary.totalMessagesAnalyzed === 1 ? "" : "s"} parsed across thread`
    );
  }

  return (
    <ThoughtLine
      working={false}
      label="Reconciling feedback batch…"
      doneLabel="Reconciliation analyzed in"
      elapsed={elapsed ?? undefined}
      glyph="sparkle"
      glyphColor="#10b981"
      color="#f4f4f6"
      fontSize={13}
      showTimer={true}
      collapsible={true}
      collapseOnSettle={false}
      steps={dynamicSteps}
      className={className}
    />
  );
};

export default ReconciliationThoughtLine;
