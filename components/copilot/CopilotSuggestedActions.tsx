import React from "react";

export interface SuggestedAction {
  id: string;
  label: string;
  prompt: string;
}

export const PRE_RECONCILIATION_SUGGESTED_ACTIONS: SuggestedAction[] = [
  {
    id: "how-it-works",
    label: "How reconciliation works",
    prompt: "How does feedback reconciliation work?",
  },
  {
    id: "input-tips",
    label: "Improve my feedback",
    prompt: "What should I put in the feedback box to get the best results?",
  },
  {
    id: "what-to-look-for",
    label: "What should I look for?",
    prompt: "What should I look for once reconciliation completes?",
  },
];

export const COPILOT_SUGGESTED_ACTIONS: SuggestedAction[] = [
  {
    id: "explain-conflicts",
    label: "Explain conflicts",
    prompt: "Walk me through each conflict in detail: what was said, when, and why they contradict.",
  },
  {
    id: "unresolved-decisions",
    label: "Find unresolved decisions",
    prompt: "Which decisions do I need from the client before I start revising?",
  },
  {
    id: "draft-response",
    label: "Draft clarification message",
    prompt: "Draft a professional response asking the client to clarify the unresolved decisions.",
  },
];

export interface CopilotSuggestedActionsProps {
  onSelectAction: (prompt: string) => void;
  disabled?: boolean;
  hasReconciliation?: boolean;
}

export const CopilotSuggestedActions: React.FC<CopilotSuggestedActionsProps> = ({
  onSelectAction,
  disabled = false,
  hasReconciliation = false,
}) => {
  const actions = hasReconciliation
    ? COPILOT_SUGGESTED_ACTIONS
    : PRE_RECONCILIATION_SUGGESTED_ACTIONS;

  return (
    <div
      className="px-3.5 py-2.5 bg-[#0a0b0e] border-t border-white/[0.06] shrink-0"
      role="group"
      aria-label="Suggested next steps"
    >
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 font-medium select-none">
          Suggested next steps
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {actions.map((action) => (
          <button
            key={action.id}
            type="button"
            disabled={disabled}
            onClick={() => onSelectAction(action.prompt)}
            className="px-2.5 py-1 rounded-md text-[11px] font-sans text-zinc-300 hover:text-zinc-100 bg-[#12141a] hover:bg-[#181b22] border border-white/[0.07] hover:border-white/[0.14] transition-colors shrink-0 cursor-pointer focus-ring disabled:opacity-40 disabled:cursor-not-allowed select-none"
          >
            {action.label}
          </button>
        ))}
      </div>
    </div>
  );
};
