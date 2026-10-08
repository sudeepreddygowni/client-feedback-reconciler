import React from "react";
import { ArrowRight } from "lucide-react";

export interface CopilotEmptyStateProps {
  onSelectPrompt?: (prompt: string) => void;
  hasReconciliation?: boolean;
}

export const CopilotEmptyState: React.FC<CopilotEmptyStateProps> = ({
  onSelectPrompt,
  hasReconciliation = false,
}) => {
  const preReconciliationPrompts = [
    {
      label: "How reconciliation works",
      prompt: "How does feedback reconciliation work?",
    },
    {
      label: "Improve my feedback",
      prompt: "What should I put in the feedback box to get the best results?",
    },
    {
      label: "What counts as an ambiguity?",
      prompt: "What does 'ambiguity' mean in this tool and why does it matter?",
    },
    {
      label: "What to look for in results",
      prompt: "What should I look for once reconciliation completes?",
    },
  ];

  const postReconciliationPrompts = [
    {
      label: "Explain conflicts",
      prompt: "What exactly is conflicting in this feedback?",
    },
    {
      label: "Find unresolved decisions",
      prompt: "Which decisions do I need from the client before I start revising?",
    },
    {
      label: "Draft clarification message",
      prompt: "Draft a professional response asking the client to clarify the unresolved decisions.",
    },
    {
      label: "Summarize directives",
      prompt: "Summarize what the client actually asked for across all messages.",
    },
  ];

  const items = hasReconciliation ? postReconciliationPrompts : preReconciliationPrompts;

  return (
    <div className="flex flex-col justify-center max-w-sm mx-auto px-4 py-8 space-y-6 my-auto text-left select-none">
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-[1px] bg-zinc-400" aria-hidden="true" />
          <h4 className="text-[11px] font-mono uppercase tracking-wider text-zinc-300 font-semibold">
            Reconcile Agent
          </h4>
        </div>
        <p className="text-xs sm:text-[13px] text-zinc-400 leading-relaxed font-sans">
          {hasReconciliation
            ? "Ask me about conflicting directives, subjective ambiguities, supporting evidence, or drafting diplomatic communications for your client."
            : "Ask me about preparing feedback, understanding how reconciliation works, or isolating subjective buzzwords."}
        </p>
      </div>

      {onSelectPrompt && (
        <div className="space-y-2 pt-2 border-t border-white/[0.06]">
          <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 block font-medium">
            Suggested inquiries
          </span>
          <div className="flex flex-col gap-1.5">
            {items.map((item, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onSelectPrompt(item.prompt)}
                className="group flex items-center justify-between px-3 py-2 rounded-lg bg-[#111318] hover:bg-[#161920] border border-white/[0.06] hover:border-white/[0.14] transition-all text-left cursor-pointer focus-ring"
              >
                <span className="text-xs text-zinc-300 group-hover:text-zinc-100 transition-colors font-sans">
                  {item.label}
                </span>
                <ArrowRight
                  className="w-3.5 h-3.5 text-zinc-400 group-hover:text-zinc-200 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
