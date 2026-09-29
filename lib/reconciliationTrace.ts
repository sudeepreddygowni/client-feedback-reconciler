import { ReconciledFeedback } from "./schemas/reconciliation";
import { RequestContext } from "./requestContext";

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
        label: "Preparing revision brief…",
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
        stageNumber: 2,
        stageName: currentStage.name,
        stageDescription: "Aborting in-flight request",
        steps: ["Feedback received & validated", "Cancelling request…"],
        workflowSteps: buildWorkflowSteps(2),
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
 * Builds rich, contextual, and truthful lifecycle information incorporating the actual RequestContext.
 */
export function getContextualLifecycle(params: {
  status: ReconciliationLifecycleStatus;
  context?: RequestContext | null;
  modelUsed?: string;
  fallbackUsed?: boolean;
}): ContextualLifecycleInfo {
  const { status, context, modelUsed, fallbackUsed } = params;
  const base = getProcessingLifecycle(status);
  const activeStage = base.stageNumber;
  const stageDef = RECONCILIATION_WORKFLOW_STAGES[activeStage - 1];

  // Derive contextual headline
  let headline = "Reconciling your feedback";
  if (status === "cancelling") {
    headline = "Cancelling reconciliation…";
  } else if (status === "cancelled") {
    headline = "Reconciliation cancelled";
  } else if (status === "error") {
    headline = "Reconciliation interrupted";
  } else if (context) {
    if (context.hasDistinctMessages) {
      headline = `Reconciling feedback across ${context.messageCount} messages`;
    } else if (context.inputSize.category === "large") {
      headline = `Reconciling a large feedback batch (~${context.characterCount.toLocaleString()} chars)`;
    } else if (context.attachmentCount > 0) {
      headline = `Reconciling feedback with ${context.attachmentSummary.summaryLabel}`;
    } else if (context.inputSize.category === "short") {
      headline = `Reconciling short feedback (${context.characterCount} chars)`;
    }
  }

  // Derive contextual stage subtitle
  let stageSubtitle = base.stageDescription;
  if (status === "cancelling") {
    stageSubtitle = "Aborting in-flight request. Awaiting abort confirmation.";
  } else if (status === "cancelled") {
    stageSubtitle = "Request cancelled by user. No changes applied to workspace.";
  } else if (status === "error") {
    stageSubtitle = "Reconciliation interrupted. Diagnostic details and retry options below.";
  } else if (context) {
    const modelLabel = context.selectedModelLabel;
    switch (activeStage) {
      case 1:
        stageSubtitle = `Feedback received (${context.characterCount.toLocaleString()} chars${context.hasDistinctMessages ? `, ${context.messageCount} messages` : ''}${context.attachmentCount > 0 ? `, ${context.attachmentSummary.summaryLabel}` : ''}). Preparing submission.`;
        break;
      case 2:
        stageSubtitle = `Request in flight to Google Gemini (${modelLabel}). Waiting for model response.`;
        break;
      case 3:
        stageSubtitle = fallbackUsed && modelUsed
          ? `HTTP response received from server (failover to ${modelUsed}). Reading structured payload.`
          : `HTTP response received from server. Reading structured payload.`;
        break;
      case 4:
        stageSubtitle = `Applying analysis to workspace and validating schema boundaries.`;
        break;
      case 5:
        stageSubtitle = `Reconciliation complete. Revision brief ready for human review.`;
        break;
    }
  }

  // Derive status badge text
  let badgeText = `STAGE ${activeStage}/5 • ${stageDef.shortName.toUpperCase()}`;
  if (status === "cancelling") {
    badgeText = "CANCELLING";
  } else if (status === "cancelled") {
    badgeText = "CANCELLED";
  } else if (status === "error") {
    badgeText = "REQUEST FAILED";
  } else if (status === "success") {
    badgeText = "STAGE 5/5 • RESULTS READY";
  }

  // Enrich workflow steps with context if available
  const contextualWorkflowSteps: WorkflowTraceStep[] = base.workflowSteps.map((step) => {
    if (!context) return step;

    if (step.stageNumber === 1) {
      const parts = [`${context.characterCount.toLocaleString()} chars`];
      if (context.hasDistinctMessages) parts.push(`${context.messageCount} messages`);
      if (context.attachmentCount > 0) parts.push(`${context.attachmentCount} att`);
      return {
        ...step,
        text: `Feedback received (${parts.join(", ")})`,
      };
    }

    if (step.stageNumber === 2) {
      return {
        ...step,
        text: `Sending request to ${context.selectedModelLabel} / waiting for analysis`,
      };
    }

    if (step.stageNumber === 3 && fallbackUsed && modelUsed) {
      return {
        ...step,
        text: `AI response received (failover: ${modelUsed})`,
      };
    }

    return step;
  });

  return {
    ...base,
    headline,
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
