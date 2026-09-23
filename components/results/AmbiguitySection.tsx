import React, { useState } from "react";
import { HelpCircle, AlertOctagon, Copy, Check, ChevronRight } from "lucide-react";
import { AmbiguityItem } from "@/lib/schemas/reconciliation";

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

  return (
    <div className="space-y-3">
      {ambiguities.map((item) => (
        <div
          key={item.id}
          className="bg-zinc-950/70 border border-sky-500/30 rounded-xl p-5 shadow-sm space-y-4 relative overflow-hidden"
        >
          {/* Subtle side accent */}
          <div className="absolute top-0 left-0 bottom-0 w-1 bg-sky-500" />

          {/* Title & Quoted Phrase */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400 shrink-0">
                <HelpCircle className="w-3.5 h-3.5" />
              </span>
              <span className="text-sm font-semibold text-zinc-100">
                Subjective Phrase: <span className="text-sky-300 font-mono">"{item.vaguePhrase}"</span>
              </span>
            </div>

            <span className="font-mono text-[10px] bg-zinc-800 text-zinc-400 px-2 py-0.5 rounded self-start">
              Origin: Msg #{item.messageIndex}
            </span>
          </div>

          {/* Rework Risk Explanation */}
          <div className="bg-zinc-900/90 border border-zinc-800 rounded-lg p-3 text-xs text-zinc-300 flex items-start gap-2.5">
            <AlertOctagon className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-zinc-200">Scope Creep Risk: </span>
              <span>{item.riskExplanation}</span>
            </div>
          </div>

          {/* Concrete Interpretation Options */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
              Recommended Concrete Interpretation Options to Offer:
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {item.suggestedOptions.map((opt, idx) => (
                <div
                  key={idx}
                  className="bg-zinc-900/60 border border-zinc-800/80 rounded-lg p-2.5 text-xs text-zinc-300 flex items-start gap-2"
                >
                  <ChevronRight className="w-3.5 h-3.5 text-sky-400 shrink-0 mt-0.5" />
                  <span>{opt}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Targeted Clarification Question */}
          <div className="bg-sky-950/20 border border-sky-500/20 rounded-lg p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="space-y-0.5">
              <span className="text-[11px] font-semibold text-sky-400 uppercase tracking-wider block">
                Recommended Clarification Question:
              </span>
              <p className="text-zinc-200 italic leading-relaxed">
                "{item.clarificationQuestion}"
              </p>
            </div>

            <button
              type="button"
              onClick={() => handleCopyQuestion(item.id, item.clarificationQuestion)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 text-xs shrink-0 transition"
              title="Copy question"
            >
              {copiedId === item.id ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Question</span>
                </>
              )}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};
