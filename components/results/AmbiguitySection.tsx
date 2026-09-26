"use client";

import React, { useState } from "react";
import { HelpCircle, AlertOctagon, Copy, Check, Compass } from "lucide-react";
import { AmbiguityItem, ClarificationStrategy } from "@/lib/schemas/reconciliation";

interface AmbiguitySectionProps {
  ambiguities: AmbiguityItem[];
}

export const AmbiguitySection: React.FC<AmbiguitySectionProps> = ({ ambiguities }) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyQuestion = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const getStrategyBadge = (strategy?: ClarificationStrategy) => {
    switch (strategy) {
      case "REFERENCE_REQUEST":
        return { label: "Visual Reference Request", color: "text-indigo-300 bg-indigo-500/10 border-indigo-500/25" };
      case "GROUNDED_BINARY":
        return { label: "Grounded Choice", color: "text-emerald-300 bg-emerald-500/10 border-emerald-500/25" };
      case "GROUNDED_CHOICE":
        return { label: "Grounded Multi-Choice", color: "text-emerald-300 bg-emerald-500/10 border-emerald-500/25" };
      case "OPEN_ENDED":
      default:
        return { label: "Open-Ended Discovery", color: "text-sky-300 bg-sky-500/10 border-sky-500/25" };
    }
  };

  return (
    <div className="space-y-4">
      {ambiguities.map((item) => {
        const badge = getStrategyBadge(item.strategy);

        return (
          <div
            key={item.id}
            className="bg-[#101215] border border-white/[0.08] hover:border-white/[0.14] rounded-2xl p-5 sm:p-6 transition-all space-y-4 shadow-xl"
          >
            {/* Header Row: Subjective Flag & Origin */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.06] pb-3.5">
              <div className="flex items-center gap-3">
                <span className="w-7 h-7 rounded-lg bg-sky-500/10 border border-sky-500/25 flex items-center justify-center text-sky-400 shrink-0">
                  <HelpCircle className="w-4 h-4" />
                </span>
                <div>
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-sky-400">
                      Subjective Directive
                    </span>
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${badge.color}`}>
                      {badge.label}
                    </span>
                  </div>
                  <h4 className="text-sm sm:text-base font-semibold text-zinc-100 flex items-center gap-2 flex-wrap">
                    <span>Vague Phrase:</span>
                    <span className="font-mono text-sky-300 font-medium px-2 py-0.5 rounded-md bg-sky-500/10 border border-sky-500/20">
                      &ldquo;{item.vaguePhrase}&rdquo;
                    </span>
                  </h4>
                </div>
              </div>

              <div className="flex items-center gap-2 self-start sm:self-center">
                <span className="font-mono text-[11px] bg-[#15181c] text-zinc-300 px-2.5 py-1 rounded-md border border-white/[0.08]">
                  Source: Message #{item.messageIndex}
                </span>
              </div>
            </div>

            {/* Scope Creep Risk Analysis */}
            <div className="bg-amber-500/[0.04] border border-amber-500/25 rounded-xl p-3.5 sm:p-4 text-xs text-zinc-300 flex items-start gap-2.5">
              <AlertOctagon className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div className="leading-relaxed">
                <strong className="font-semibold text-amber-300">Rework Risk: </strong>
                <span className="text-zinc-300">{item.riskExplanation}</span>
              </div>
            </div>

            {/* Interpretation Options or Open-Ended Notice */}
            {item.suggestedOptions && item.suggestedOptions.length > 0 ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono font-medium text-zinc-400 uppercase tracking-wider">
                    Grounded Interpretations to Confirm:
                  </span>
                  <span className="text-[10px] text-zinc-500 font-mono">
                    {item.suggestedOptions.length} text-grounded choices
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {item.suggestedOptions.map((opt, idx) => (
                    <div
                      key={idx}
                      className="bg-[#14161a] border border-white/[0.06] hover:border-white/[0.12] rounded-xl p-3 text-xs text-zinc-300 flex items-start gap-2.5 transition-colors"
                    >
                      <span className="w-5 h-5 rounded-md bg-sky-500/10 text-sky-300 font-mono text-[10px] font-semibold flex items-center justify-center shrink-0 mt-0.5 border border-sky-500/20">
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span className="leading-relaxed">{opt}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="bg-[#14161a] border border-white/[0.06] rounded-xl p-4 text-xs text-zinc-300 flex items-start gap-2.5">
                <Compass className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                <div className="leading-relaxed">
                  <strong className="font-medium text-indigo-300">Source-Grounded Inquiry: </strong>
                  <span className="text-zinc-400">
                    No concrete design alternatives were provided in client text. Rather than inventing artificial multiple choices, the system requests visual references or live URLs from the client to eliminate guesswork.
                  </span>
                </div>
              </div>
            )}

            {/* Question for Client */}
            <div className="bg-sky-500/[0.03] border border-sky-500/20 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="space-y-1 pr-2">
                <span className="text-[10px] font-mono font-semibold text-sky-400 uppercase tracking-wider block">
                  Suggested Client Clarification Question:
                </span>
                <p className="text-zinc-100 italic leading-relaxed font-sans text-xs sm:text-sm">
                  &ldquo;{item.clarificationQuestion}&rdquo;
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleCopyQuestion(item.id, item.clarificationQuestion)}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#14161a] hover:bg-[#1a1d22] text-zinc-200 border border-white/[0.1] hover:border-white/[0.2] text-xs shrink-0 transition-colors font-medium cursor-pointer active:scale-[0.98]"
                title="Copy clarification question to clipboard"
              >
                {copiedId === item.id ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-400 font-medium">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-zinc-400" />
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

export default AmbiguitySection;
