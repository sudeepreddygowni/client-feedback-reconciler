import React, { useEffect, useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";

export const AnalysisProgress: React.FC = () => {
  const [currentStep, setCurrentStep] = useState(0);

  const steps = [
    { title: "Segmenting & Indexing Messages", subtitle: "Extracting discrete requests and establishing baseline chronological sequence." },
    { title: "Auditing Contradictions & Temporal Changes", subtitle: "Cross-referencing instructions to detect opposing directives and changed intent." },
    { title: "Isolating Ambiguities & Duplicates", subtitle: "Identifying subjective scope traps and collapsing repetitive statements." },
    { title: "Synthesizing Evidence & Revision Brief", subtitle: "Attaching verbatim quotes and constructing actionable brief." },
  ];

  useEffect(() => {
    const timer1 = setTimeout(() => setCurrentStep(1), 500);
    const timer2 = setTimeout(() => setCurrentStep(2), 1200);
    const timer3 = setTimeout(() => setCurrentStep(3), 2000);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
    };
  }, []);

  return (
    <div className="bg-zinc-900/90 border border-zinc-800 rounded-xl p-6 shadow-xl my-6 space-y-4">
      <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
        <div className="flex items-center gap-2">
          <Loader2 className="w-4 h-4 text-emerald-400 animate-spin" />
          <h3 className="text-sm font-semibold text-zinc-100">Running Semantic Reconciliation Engine</h3>
        </div>
        <span className="text-xs font-mono text-zinc-400">Google Gemini API</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-2">
        {steps.map((step, idx) => {
          const isDone = currentStep > idx;
          const isCurrent = currentStep === idx;

          return (
            <div
              key={idx}
              className={`p-3 rounded-lg border text-left transition-all duration-300 ${
                isDone
                  ? "bg-emerald-950/20 border-emerald-500/30 text-zinc-200"
                  : isCurrent
                  ? "bg-zinc-800/80 border-emerald-500/50 text-zinc-100 shadow-md ring-1 ring-emerald-500/20"
                  : "bg-zinc-950/40 border-zinc-800/60 text-zinc-500"
              }`}
            >
              <div className="flex items-center gap-2">
                {isDone ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : isCurrent ? (
                  <Loader2 className="w-4 h-4 text-emerald-400 animate-spin shrink-0" />
                ) : (
                  <div className="w-4 h-4 rounded-full border border-zinc-700 shrink-0 flex items-center justify-center text-[10px]">
                    {idx + 1}
                  </div>
                )}
                <span className="text-xs font-medium leading-tight">{step.title}</span>
              </div>
              <p className="text-[11px] text-zinc-400 mt-2 leading-relaxed">
                {step.subtitle}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
};
