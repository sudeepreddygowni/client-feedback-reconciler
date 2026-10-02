import { ReconciledFeedback } from "./schemas/reconciliation";
import { RequestContext } from "./requestContext";

export type ReconciliationLifecycleStatus =
  | "idle"
  | "request_started"
  | "request_in_flight"
  | "analyzing"
  | "processing"
  | "response_received"
  | "server_complete"
  | "client_finalizing"
  | "preparing"
  | "preparing_results"
  | "success"
  | "cancelling"
  | "cancelled"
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
 * 4. Preparing revision brief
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
    id: "preparing_brief",
    name: "Preparing revision brief",
    shortName: "Preparing Brief",
    description: "Validating received payload and applying brief to workspace",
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

export interface ContextualLifecycleInfo extends ProcessingLifecycleInfo {
  headline: string;
  supportingLine: string;
  statusLine: string;
  metadataLine: string;
  stageSubtitle: string;
  badgeText: string;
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
    case "server_complete":
    case "client_finalizing":
    case "preparing":
    case "preparing_results":
      return 4;
    case "success":
      return 5;
    case "cancelling":
    case "cancelled":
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

  const buildWorkflowSteps = (activeNum: number, allDone = false): WorkflowTraceStep[] => {
    return RECONCILIATION_WORKFLOW_STAGES.map((s) => {
      let stepStatus: "done" | "active" | "pending";
      if (allDone || s.stageNumber < activeNum) {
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
    case "success":
      return {
        label: "Reconciliation complete",
        stageNumber: 5,
        stageName: currentStage.name,
        stageDescription: currentStage.description,
        steps: [
          "Feedback received & validated",
          "Upstream model analysis received",
          "AI response payload verified",
          "Revision brief prepared",
          "Results ready for human-in-the-loop review",
        ],
        workflowSteps: buildWorkflowSteps(5, true),
      };

    case "server_complete":
    case "client_finalizing":
    case "preparing":
    case "preparing_results":
      return {
        label: status === "server_complete" ? "Server stream complete, validating…" : "Preparing revision brief…",
        stageNumber: 4,
        stageName: currentStage.name,
        stageDescription: currentStage.description,
        steps: [
          "Feedback received & validated",
          "Upstream model analysis received",
          "AI response payload verified",
          "Preparing revision brief",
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

    case "cancelling":
      return {
        label: "Cancelling analysis…",
        stageNumber: 1,
        stageName: currentStage.name,
        stageDescription: "Aborting in-flight request",
        steps: ["Feedback received & validated", "Cancelling request…"],
        workflowSteps: buildWorkflowSteps(1),
      };

    case "cancelled":
      return {
        label: "Analysis cancelled",
        stageNumber: 1,
        stageName: "Cancelled",
        stageDescription: "Analysis cancelled by user",
        steps: ["Analysis cancelled by user"],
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
 * Builds rich, contextual, content-aware lifecycle information incorporating RequestContext.
 */
export interface ContextualLifecycleParams {
  status: ReconciliationLifecycleStatus;
  context?: RequestContext | null;
  modelUsed?: string;
  fallbackUsed?: boolean;
  streamChars?: number;
  streamChunks?: number;
}

export function getContextualLifecycle(params: ContextualLifecycleParams): ContextualLifecycleInfo {
  const { status, context, modelUsed, fallbackUsed, streamChars, streamChunks } = params;
  const base = getProcessingLifecycle(status);
  const activeStage = base.stageNumber;
  const stageDef = RECONCILIATION_WORKFLOW_STAGES[activeStage - 1];
  const taskDesc = context?.taskDescription;

  // 1. Derive contextual headline
  let headline = "Reviewing your feedback";
  if (status === "cancelling") {
    headline = "Cancelling reconciliation…";
  } else if (status === "cancelled") {
    headline = "Reconciliation cancelled";
  } else if (status === "error") {
    headline = "Reconciliation interrupted";
  } else if (status === "success") {
    headline = "Reconciliation complete";
  } else if (taskDesc) {
    headline = taskDesc.headline;
  }

  // 2. Primary ThoughtLine label: becomes the content-aware task headline or streaming progress
  let label = base.label;
  if (status === "cancelling") {
    label = "Cancelling analysis…";
  } else if (status === "cancelled") {
    label = "Analysis cancelled";
  } else if (status === "error") {
    label = "Reconciliation interrupted";
  } else if (status === "success") {
    label = "Reconciliation complete";
  } else if (status === "response_received" && streamChars && streamChars > 0) {
    label = `Receiving structured output (${streamChars.toLocaleString()} chars)…`;
  } else if (taskDesc) {
    label = taskDesc.headline;
  }

  // 3. Supporting lines & metadata
  const supportingLine = taskDesc?.supportingLine || "Your submission is ready for reconciliation.";
  const statusLine = streamChars && streamChars > 0
    ? `Stream in progress: ${streamChars.toLocaleString()} characters received over network.`
    : taskDesc?.statusLine || `Waiting for Google Gemini to return the structured analysis.`;
  const metadataLine = streamChunks && streamChunks > 0
    ? `${streamChunks} chunks received • ${streamChars?.toLocaleString() || 0} characters`
    : taskDesc?.metadataLine || "";

  // 4. Derive contextual stage subtitle
  let stageSubtitle = base.stageDescription;
  if (status === "cancelling") {
    stageSubtitle = "Aborting in-flight request. Awaiting abort confirmation.";
  } else if (status === "cancelled") {
    stageSubtitle = "Request cancelled by user. No changes applied to workspace.";
  } else if (status === "error") {
    stageSubtitle = "Reconciliation interrupted. Diagnostic details and retry options below.";
  } else if (status === "response_received" && streamChars && streamChars > 0) {
    stageSubtitle = `Receiving structured output stream (${streamChars.toLocaleString()} characters received from ${modelUsed || "Gemini"}).`;
  } else if (taskDesc) {
    const stepDescs = taskDesc.stepDescriptions;
    switch (activeStage) {
      case 1:
        stageSubtitle = stepDescs.received;
        break;
      case 2:
        stageSubtitle = stepDescs.awaitingModel;
        break;
      case 3:
        stageSubtitle = fallbackUsed && modelUsed
          ? `HTTP response received from server (failover to ${modelUsed}). Reading structured payload.`
          : stepDescs.responseReceived;
        break;
      case 4:
        stageSubtitle = stepDescs.preparingBrief;
        break;
      case 5:
        stageSubtitle = stepDescs.resultsReady;
        break;
    }
  }

  // 5. Derive status badge text
  let badgeText = `STAGE ${activeStage}/5 • ${stageDef.shortName.toUpperCase()}`;
  if (status === "cancelling") {
    badgeText = "CANCELLING";
  } else if (status === "cancelled") {
    badgeText = "CANCELLED";
  } else if (status === "error") {
    badgeText = "REQUEST FAILED";
  } else if (status === "success") {
    badgeText = "STAGE 5/5 • RESULTS READY";
  } else if (status === "response_received" && streamChars && streamChars > 0) {
    badgeText = "STAGE 3/5 • RECEIVING OUTPUT";
  }

  // 6. Enrich workflow steps with task description and context
  const contextualWorkflowSteps: WorkflowTraceStep[] = base.workflowSteps.map((step) => {
    if (!taskDesc) return step;
    const stepDescs = taskDesc.stepDescriptions;

    if (step.stageNumber === 1) {
      return {
        ...step,
        text: stepDescs.received,
      };
    }

    if (step.stageNumber === 2) {
      return {
        ...step,
        text: stepDescs.awaitingModel,
      };
    }

    if (step.stageNumber === 3) {
      if (streamChars && streamChars > 0) {
        return {
          ...step,
          text: `Receiving structured output (${streamChars.toLocaleString()} chars)`,
        };
      }
      if (fallbackUsed && modelUsed) {
        return {
          ...step,
          text: `AI response received (failover: ${modelUsed})`,
        };
      }
      return {
        ...step,
        text: stepDescs.responseReceived,
      };
    }

    if (step.stageNumber === 4) {
      return {
        ...step,
        text: stepDescs.preparingBrief,
      };
    }

    if (step.stageNumber === 5) {
      return {
        ...step,
        text: stepDescs.resultsReady,
      };
    }

    return step;
  });

  return {
    ...base,
    label,
    headline,
    supportingLine,
    statusLine,
    metadataLine,
    stageSubtitle,
    badgeText,
    workflowSteps: contextualWorkflowSteps,
  };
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
