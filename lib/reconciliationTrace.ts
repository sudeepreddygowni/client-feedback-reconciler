import { ReconciledFeedback } from "./schemas/reconciliation";

export type ReconciliationLifecycleStatus =
  | "idle"
  | "request_started"
  | "request_in_flight"
  | "analyzing"
  | "processing"
  | "response_received"
  | "preparing"
  | "preparing_results"
  | "success"
  | "error";

export interface ProcessingLifecycleInfo {
  label: string;
  steps: string[];
}

/**
 * Returns honest lifecycle label and step trace for in-flight processing.
 * Only transitions based on real frontend lifecycle milestones.
 */
export function getProcessingLifecycle(status: ReconciliationLifecycleStatus): ProcessingLifecycleInfo {
  switch (status) {
    case "preparing":
    case "preparing_results":
      return {
        label: "Preparing results…",
        steps: [
          "Analyzing client feedback…",
          "Processing reconciliation…",
          "Preparing results…",
        ],
      };
    case "processing":
    case "response_received":
      return {
        label: "Processing reconciliation…",
        steps: [
          "Analyzing client feedback…",
          "Processing reconciliation…",
        ],
      };
    case "analyzing":
    case "request_started":
    case "request_in_flight":
    default:
      return {
        label: "Analyzing client feedback…",
        steps: [
          "Analyzing client feedback…",
        ],
      };
  }
}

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
