import React, { useState } from "react";
import { HelpCircle, AlertOctagon, Copy, Check, Compass } from "lucide-react";
import { AmbiguityItem, ClarificationStrategy } from "@/lib/schemas/reconciliation";
import { useToast } from "@/lib/toastContext";

interface AmbiguitySectionProps {
  ambiguities: AmbiguityItem[];
}

export const AmbiguitySection: React.FC<AmbiguitySectionProps> = ({ ambiguities }) => {
  const { showToast } = useToast();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyQuestion = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
      showToast({
        title: "Question copied",
        description: "Clarification question copied to clipboard.",
        variant: "success",
        icon: <Check className="w-4 h-4 text-emerald-400" />,
      });
    } catch (err) {
      console.warn("Clipboard copy failed:", err);
      showToast({
        title: "Copy failed",
        description: "Could not access clipboard. Please copy manually.",
        variant: "error",
      });
    }
  };

  const getStrategyBadge = (strategy?: ClarificationStrategy) => {
    switch (strategy) {
      case "REFERENCE_REQUEST":
        return { label: "Visual Reference Request", color: "text-indigo-400 bg-indigo-500/10 border-indigo-500/20" };
      case "GROUNDED_BINARY":
        return { label: "Grounded Choice", color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20" };
      case "GROUNDED_CHOICE":
        return { label: "Grounded Multi-Choice", color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20" };
      case "OPEN_ENDED":
      default:
        return { label: "Open-Ended Discovery", color: "text-sky-400 bg-sky-500/10 border-sky-500/20" };
    }
  };

  return (
    <div className="space-y-4">
      {ambiguities.map((item) => {
        const badge = getStrategyBadge(item.strategy);

        return (
          <div
            key={item.id}
            className="bg-[#0f1115] border border-sky-500/20 hover:border-sky-500/30 rounded-xl p-5 sm:p-6 transition-all duration-150 space-y-4 print-break-inside-avoid"
          >
            {/* Header Row: Subjective Flag & Origin */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.06] pb-3.5">
              <div className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-md bg-sky-500/10 border border-sky-500/25 flex items-center justify-center text-sky-400 shrink-0">
                  <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <div>
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-sky-400">
                      Subjective Directive
                    </span>
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${badge.color}`}>
                      {badge.label}
                    </span>
                  </div>
                  <h4 className="text-sm sm:text-base font-semibold text-zinc-100">
                    Vague phrase:{" "}
                    <span className="font-mono text-sky-300 font-medium px-1.5 py-0.5 rounded bg-sky-500/10 border border-sky-500/20">
                      &ldquo;{item.vaguePhrase}&rdquo;
                    </span>
                  </h4>
                </div>
              </div>

              <div className="flex items-center gap-2 self-start sm:self-center">
                <span className="font-mono text-[11px] bg-[#15181e] text-zinc-300 px-2 py-0.5 rounded-md border border-white/[0.08]">
                  Source: Msg #{item.messageIndex}
                </span>
              </div>
            </div>

            {/* Scope Creep Risk Analysis */}
            <div className="bg-amber-500/[0.04] border border-amber-500/20 rounded-lg p-3 sm:p-3.5 text-xs text-zinc-300 flex items-start gap-2.5">
              <AlertOctagon className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="leading-relaxed">
                <strong className="font-semibold text-amber-300">Rework Risk: </strong>
                <span>{item.riskExplanation}</span>
              </div>
            </div>

            {/* Interpretation Options or Open-Ended Notice */}
            {item.suggestedOptions && item.suggestedOptions.length > 0 ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono font-medium text-zinc-400 uppercase tracking-wider">
                    Grounded Interpretations to Confirm:
                  </span>
                  <span className="text-[10px] text-zinc-400 font-mono">
                    {item.suggestedOptions.length} text-grounded choices
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {item.suggestedOptions.map((opt, idx) => (
                    <div
                      key={idx}
                      className="bg-[#14161a] border border-white/[0.06] hover:border-white/[0.12] rounded-lg p-3 text-xs text-zinc-300 flex items-start gap-2.5 transition-colors"
                    >
                      <span className="w-4 h-4 rounded bg-sky-500/10 text-sky-400 font-mono text-[10px] font-semibold flex items-center justify-center shrink-0 mt-0.5">
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span className="leading-relaxed">{opt}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="bg-[#14161a] border border-white/[0.06] rounded-lg p-3.5 text-xs text-zinc-300 flex items-start gap-2.5">
                <Compass className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="leading-relaxed">
                  <strong className="font-medium text-indigo-300">Grounded Inquiry: </strong>
                  <span>
                    No specific alternatives were provided in client text. Rather than inventing artificial binary choices, the system requests visual references or URL examples from the client to eliminate guesswork.
                  </span>
                </div>
              </div>
            )}

            {/* Question for Client */}
            <div className="bg-sky-500/[0.03] border border-sky-500/20 rounded-lg p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="space-y-1 pr-2">
                <span className="text-[10px] font-mono font-semibold text-sky-400 uppercase tracking-wider block">
                  Question for Client:
                </span>
                <p className="text-zinc-200 italic leading-relaxed font-sans">
                  &ldquo;{item.clarificationQuestion}&rdquo;
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleCopyQuestion(item.id, item.clarificationQuestion)}
                aria-label={`Copy clarification question for ${item.vaguePhrase}`}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md bg-[#16181e] hover:bg-[#20242c] text-zinc-200 border border-white/[0.08] hover:border-white/[0.16] text-xs shrink-0 transition-colors font-medium cursor-pointer active:scale-[0.98] focus-ring"
              >
                {copiedId === item.id ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                    <span className="text-emerald-400">Copied</span>
                    <span className="sr-only" role="status">Question copied to clipboard</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
                    <span>Copy Question</span>
                  </>
                )}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
};
