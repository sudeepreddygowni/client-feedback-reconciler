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

export interface WorkflowStageDefinition {
  stageNumber: number;
  id: string;
  name: string;
  shortName: string;
  description: string;
}

/**
 * 5 authoritative stages matching the verified architecture:
 * 1. Feedback received
 * 2. Sending request / waiting for analysis
 * 3. AI response received
 * 4. Structured output validation and post-processing
 * 5. Results ready
 */
export const RECONCILIATION_WORKFLOW_STAGES: readonly WorkflowStageDefinition[] = [
  {
    stageNumber: 1,
    id: "received",
    name: "Feedback received",
    shortName: "Received",
    description: "Input sanitized and verified against validation boundaries",
  },
  {
    stageNumber: 2,
    id: "awaiting_model",
    name: "Sending request / waiting for analysis",
    shortName: "Awaiting Model",
    description: "Request in flight to upstream Google Gemini endpoint",
  },
  {
    stageNumber: 3,
    id: "response_received",
    name: "AI response received",
    shortName: "Response Arrived",
    description: "Upstream generation completed and HTTP response stream received",
  },
  {
    stageNumber: 4,
    id: "post_processing",
    name: "Structured output validation and post-processing",
    shortName: "Post-Processing",
    description: "Zod deterministic validation & relational post-processing applied",
  },
  {
    stageNumber: 5,
    id: "results_ready",
    name: "Results ready",
    shortName: "Results Ready",
    description: "Revision brief loaded and ready for human-in-the-loop review",
  },
] as const;

export interface WorkflowTraceStep {
  text: string;
  status: "done" | "active" | "pending";
  stageNumber: number;
}

export interface ProcessingLifecycleInfo {
  label: string;
  stageNumber: number;
  stageName: string;
  stageDescription: string;
  steps: string[];
  workflowSteps: WorkflowTraceStep[];
}

export function getActiveStageNumber(status: ReconciliationLifecycleStatus): number {
  switch (status) {
    case "request_started":
      return 1;
    case "request_in_flight":
    case "analyzing":
      return 2;
    case "response_received":
    case "processing":
      return 3;
    case "preparing":
    case "preparing_results":
      return 4;
    case "success":
      return 5;
    case "idle":
    case "error":
    default:
      return 1;
  }
}

/**
 * Returns honest lifecycle label, active stage, and step trace for in-flight processing.
 * Strictly transitions based on real frontend lifecycle milestones without repeated generic messages.
 */
export function getProcessingLifecycle(status: ReconciliationLifecycleStatus): ProcessingLifecycleInfo {
  const stageNum = getActiveStageNumber(status);
  const currentStage = RECONCILIATION_WORKFLOW_STAGES[stageNum - 1];

  const buildWorkflowSteps = (activeNum: number): WorkflowTraceStep[] => {
    return RECONCILIATION_WORKFLOW_STAGES.map((s) => {
      let stepStatus: "done" | "active" | "pending";
      if (s.stageNumber < activeNum) {
        stepStatus = "done";
      } else if (s.stageNumber === activeNum) {
        stepStatus = "active";
      } else {
        stepStatus = "pending";
      }
      return {
        text: s.name,
        status: stepStatus,
        stageNumber: s.stageNumber,
      };
    });
  };

  switch (status) {
    case "preparing":
    case "preparing_results":
      return {
        label: "Validating schema & relational rules…",
        stageNumber: 4,
        stageName: currentStage.name,
        stageDescription: currentStage.description,
        steps: [
          "Feedback received & validated",
          "Upstream model analysis received",
          "AI response payload verified",
          "Structured output validation and post-processing",
        ],
        workflowSteps: buildWorkflowSteps(4),
      };

    case "processing":
    case "response_received":
      return {
        label: "AI response received from server…",
        stageNumber: 3,
        stageName: currentStage.name,
        stageDescription: currentStage.description,
        steps: [
          "Feedback received & validated",
          "Upstream model analysis received",
          "AI response received",
        ],
        workflowSteps: buildWorkflowSteps(3),
      };

    case "request_started":
      return {
        label: "Receiving feedback batch…",
        stageNumber: 1,
        stageName: currentStage.name,
        stageDescription: currentStage.description,
        steps: [
          "Feedback received & validated",
        ],
        workflowSteps: buildWorkflowSteps(1),
      };

    case "analyzing":
    case "request_in_flight":
    default:
      return {
        label: "Awaiting upstream model analysis…",
        stageNumber: 2,
        stageName: currentStage.name,
        stageDescription: currentStage.description,
        steps: [
          "Feedback received & validated",
          "Sending request / waiting for analysis",
        ],
        workflowSteps: buildWorkflowSteps(2),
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
