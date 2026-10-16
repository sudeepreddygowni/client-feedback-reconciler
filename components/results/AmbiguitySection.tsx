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
        return { label: "Visual Reference Request", color: "text-[#2146E8] dark:text-[#90B0FF] bg-[#F0EEF9] dark:bg-[#252522] border-[#2146E8]/20 dark:border-[#3B62FF]/30" };
      case "GROUNDED_BINARY":
        return { label: "Grounded Choice", color: "text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-700" };
      case "GROUNDED_CHOICE":
        return { label: "Grounded Multi-Choice", color: "text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-700" };
      case "OPEN_ENDED":
      default:
        return { label: "Open-Ended Discovery", color: "text-[#64748B] dark:text-[#A7A49C] bg-[#F7F6F2] dark:bg-[#252522]/50 border-[#E5E3DC] dark:border-white/[0.08]" };
    }
  };

  return (
    <div className="space-y-4">
      {ambiguities.map((item) => {
        const badge = getStrategyBadge(item.strategy);

        return (
          <div
            key={item.id}
            className="bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] hover:border-[#CBD5E1] dark:hover:border-white/20 rounded-2xl p-5 sm:p-6 transition-all duration-150 space-y-4 print-break-inside-avoid shadow-sm text-[#101C3B] dark:text-[#F2F0EA]"
          >
            {/* Header Row: Subjective Flag & Origin */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E5E3DC] dark:border-white/[0.08] pb-3.5">
              <div className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-lg bg-[#F0EEF9] dark:bg-[#252522] border border-[#2146E8]/20 dark:border-[#3B62FF]/30 flex items-center justify-center text-[#2146E8] dark:text-[#90B0FF] shrink-0">
                  <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <div>
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#64748B] dark:text-[#A7A49C]">
                      Subjective Directive
                    </span>
                    <span className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded border ${badge.color}`}>
                      {badge.label}
                    </span>
                  </div>
                  <h4 className="text-sm sm:text-base font-semibold text-[#101C3B] dark:text-[#F2F0EA]">
                    Vague phrase:{" "}
                    <span className="font-mono text-[#101C3B] dark:text-[#F2F0EA] font-medium px-1.5 py-0.5 rounded bg-[#F7F6F2] dark:bg-[#252522]/60 border border-[#E5E3DC] dark:border-white/[0.08]">
                      &ldquo;{item.vaguePhrase}&rdquo;
                    </span>
                  </h4>
                </div>
              </div>

              <div className="flex items-center gap-2 self-start sm:self-center">
                <span className="font-mono text-[11px] bg-[#F7F6F2] dark:bg-[#252522]/50 text-[#101C3B] dark:text-[#F2F0EA] px-2 py-0.5 rounded-lg border border-[#E5E3DC] dark:border-white/[0.08] font-medium">
                  Source: Msg #{item.messageIndex}
                </span>
              </div>
            </div>

            {/* Scope Creep Risk Analysis */}
            <div className="bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-700/40 rounded-xl p-3 sm:p-3.5 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-2.5">
              <AlertOctagon className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="leading-relaxed">
                <strong className="font-semibold text-amber-900 dark:text-amber-300">Rework Risk: </strong>
                <span className="text-amber-900/80 dark:text-amber-200/80">{item.riskExplanation}</span>
              </div>
            </div>

            {/* Interpretation Options or Open-Ended Notice */}
            {item.suggestedOptions && item.suggestedOptions.length > 0 ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono font-semibold text-[#64748B] dark:text-[#A7A49C] uppercase tracking-wider">
                    Grounded Interpretations to Confirm:
                  </span>
                  <span className="text-[10px] text-[#64748B] dark:text-[#A7A49C] font-mono">
                    {item.suggestedOptions.length} text-grounded choices
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {item.suggestedOptions.map((opt, idx) => (
                    <div
                      key={idx}
                      className="bg-[#F7F6F2] dark:bg-[#111110] border border-[#E5E3DC] dark:border-white/[0.08] hover:border-[#CBD5E1] dark:hover:border-white/20 rounded-xl p-3 text-xs text-[#101C3B] dark:text-[#F2F0EA] flex items-start gap-2.5 transition-colors"
                    >
                      <span className="w-4 h-4 rounded bg-white dark:bg-[#252522] text-[#101C3B] dark:text-[#F2F0EA] font-mono text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5 border border-[#E5E3DC] dark:border-white/[0.08]">
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span className="leading-relaxed">{opt}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="bg-[#F7F6F2] dark:bg-[#111110] border border-[#E5E3DC] dark:border-white/[0.08] rounded-xl p-3.5 text-xs text-[#101C3B] dark:text-[#F2F0EA] flex items-start gap-2.5">
                <Compass className="w-4 h-4 text-[#2146E8] dark:text-[#3B62FF] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="leading-relaxed">
                  <strong className="font-semibold text-[#101C3B] dark:text-[#F2F0EA]">Grounded Inquiry: </strong>
                  <span className="text-[#64748B] dark:text-[#A7A49C]">
                    No specific alternatives were provided in client text. Rather than inventing artificial binary choices, the system requests visual references or URL examples from the client to eliminate guesswork.
                  </span>
                </div>
              </div>
            )}

            {/* Question for Client */}
            <div className="bg-[#F7F6F2] dark:bg-[#111110] border border-[#E5E3DC] dark:border-white/[0.08] rounded-xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="space-y-1 pr-2">
                <span className="text-[10px] font-mono font-semibold text-[#64748B] dark:text-[#A7A49C] uppercase tracking-wider block">
                  Question for Client:
                </span>
                <p className="text-[#101C3B] dark:text-[#F2F0EA] italic leading-relaxed font-sans">
                  &ldquo;{item.clarificationQuestion}&rdquo;
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleCopyQuestion(item.id, item.clarificationQuestion)}
                aria-label={`Copy clarification question for ${item.vaguePhrase}`}
                className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs shrink-0 transition-colors font-semibold cursor-pointer active:scale-[0.98] focus-ring ${
                  copiedId === item.id
                    ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700"
                    : "bg-[#2146E8] hover:bg-[#1A38BA] dark:bg-[#3B62FF] dark:hover:bg-[#2A52EE] text-white shadow-sm"
                }`}
              >
                {copiedId === item.id ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    <span>Copied</span>
                    <span className="sr-only" role="status">Question copied to clipboard</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-white/80" aria-hidden="true" />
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
