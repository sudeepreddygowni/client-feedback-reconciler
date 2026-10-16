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
    <div className="flex flex-col justify-center max-w-sm mx-auto px-4 py-8 space-y-6 my-auto text-left select-none text-[#101C3B]">
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#2146E8] dark:bg-[#3B62FF]" aria-hidden="true" />
          <h4 className="text-[11px] font-mono uppercase tracking-wider text-[#101C3B] dark:text-[#F2F0EA] font-bold">
            Reconcile Agent
          </h4>
        </div>
        <p className="text-xs sm:text-[13px] text-[#64748B] dark:text-[#A7A49C] leading-relaxed font-sans">
          {hasReconciliation
            ? "Ask me about conflicting directives, subjective ambiguities, supporting evidence, or drafting diplomatic communications for your client."
            : "Ask me about preparing feedback, understanding how reconciliation works, or isolating subjective buzzwords."}
        </p>
      </div>

      {onSelectPrompt && (
        <div className="space-y-2 pt-2 border-t border-[#E5E3DC] dark:border-white/[0.08]">
          <span className="text-[10px] font-mono uppercase tracking-wider text-[#64748B] dark:text-[#A7A49C] block font-semibold">
            Suggested inquiries
          </span>
          <div className="flex flex-col gap-1.5">
            {items.map((item, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onSelectPrompt(item.prompt)}
                className="group flex items-center justify-between px-3 py-2 rounded-xl bg-[#F7F6F2] dark:bg-[#111110] hover:bg-white dark:hover:bg-[#252522] border border-[#E5E3DC] dark:border-white/[0.08] hover:border-[#2146E8]/30 dark:hover:border-[#3B62FF]/40 transition-all text-left cursor-pointer focus-ring shadow-sm"
              >
                <span className="text-xs text-[#101C3B] dark:text-[#F2F0EA] group-hover:text-[#2146E8] dark:group-hover:text-[#A5B4FC] transition-colors font-sans font-medium">
                  {item.label}
                </span>
                <ArrowRight
                  className="w-3.5 h-3.5 text-[#64748B] dark:text-[#A7A49C] group-hover:text-[#2146E8] dark:group-hover:text-[#A5B4FC] transition-transform group-hover:translate-x-0.5"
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
