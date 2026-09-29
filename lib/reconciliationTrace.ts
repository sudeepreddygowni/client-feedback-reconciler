import { ReconciledFeedback } from "./schemas/reconciliation";

export type ReconciliationLifecycleStatus =
  | "idle"
  | "request_started"
  | "request_in_flight"
  | "processing"
  | "response_received"
  | "success"
  | "error";

/**
 * Derives completed ThoughtLine trace steps dynamically from actual reconciliation results.
 * Only includes categories that actually exist and have positive counts.
 * Zero-count categories are omitted naturally rather than inventing content.
 */
export function getDynamicTraceSteps(summary: ReconciledFeedback["summary"]): string[] {
  const steps: string[] = [];

  if (summary.requirementCount > 0) {
    steps.push(
      `${summary.requirementCount} requirement${summary.requirementCount === 1 ? "" : "s"} identified`
    );
  }

  if (summary.conflictCount > 0) {
    steps.push(
      `${summary.conflictCount} conflict${summary.conflictCount === 1 ? "" : "s"} surfaced`
    );
  }

  if (summary.tensionCount && summary.tensionCount > 0) {
    steps.push(
      `${summary.tensionCount} stylistic tension${summary.tensionCount === 1 ? "" : "s"} identified`
    );
  }

  if (summary.duplicateCount > 0) {
    steps.push(
      `${summary.duplicateCount} duplicate${summary.duplicateCount === 1 ? "" : "s"} grouped`
    );
  }

  if (summary.ambiguityCount > 0) {
    steps.push(
      `${summary.ambiguityCount} ambiguit${summary.ambiguityCount === 1 ? "y" : "ies"} flagged`
    );
  }

  return steps;
}
