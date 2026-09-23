import React, { useEffect, useState } from "react";
import { Check, Loader2 } from "lucide-react";

export const AnalysisProgress: React.FC = () => {
  const [currentStep, setCurrentStep] = useState(0);

  const stages = [
    {
      code: "COLLECT",
      title: "Message Segmentation",
      description: "Extracting discrete feedback requests and establishing baseline sequence.",
    },
    {
      code: "UNDERSTAND",
      title: "Semantic Normalization",
      description: "Classifying design elements, categories, and client directives.",
    },
    {
      code: "RECONCILE",
      title: "Contradiction & Scope Audit",
      description: "Detecting opposing instructions, temporal changes, and repetitive requests.",
    },
    {
      code: "REVIEW",
      title: "Evidence & Brief Synthesis",
      description: "Grounding findings in verbatim quotes and generating clarification items.",
    },
  ];

  useEffect(() => {
    const timer1 = setTimeout(() => setCurrentStep(1), 600);
    const timer2 = setTimeout(() => setCurrentStep(2), 1400);
    const timer3 = setTimeout(() => setCurrentStep(3), 2200);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
    };
  }, []);

  return (
    <div className="bg-[#111315] border border-white/[0.08] rounded-xl p-6 shadow-xl my-6 space-y-5 animate-in fade-in duration-200">
      {/* Header bar */}
      <div className="flex items-center justify-between border-b border-white/[0.06] pb-3.5">
        <div className="flex items-center gap-2.5">
          <Loader2 className="w-4 h-4 text-zinc-300 animate-spin" />
          <h3 className="text-xs font-semibold text-zinc-200 uppercase tracking-wider font-mono">
            Reconciliation Engine Running
          </h3>
        </div>
        <span className="text-[11px] font-mono text-zinc-500">
          Stage {currentStep + 1} of {stages.length}
        </span>
      </div>

      {/* Progress Stepper Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        {stages.map((stage, idx) => {
          const isDone = currentStep > idx;
          const isCurrent = currentStep === idx;

          return (
            <div
              key={idx}
              className={`p-3.5 rounded-lg border text-left transition-all duration-200 ${
                isDone
                  ? "bg-[#141619] border-white/[0.1] text-zinc-300"
                  : isCurrent
                  ? "bg-zinc-800/50 border-white/[0.22] text-zinc-100 shadow-sm"
                  : "bg-[#0d0e10] border-white/[0.04] text-zinc-600"
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-mono tracking-wider text-zinc-500 uppercase">
                  {stage.code}
                </span>
                {isDone ? (
                  <div className="w-4 h-4 rounded-full bg-zinc-800 border border-white/[0.16] flex items-center justify-center text-zinc-300">
                    <Check className="w-2.5 h-2.5" />
                  </div>
                ) : isCurrent ? (
                  <div className="w-2 h-2 rounded-full bg-zinc-300 animate-pulse" />
                ) : (
                  <div className="w-2 h-2 rounded-full bg-zinc-800" />
                )}
              </div>
              <h4 className="text-xs font-medium text-zinc-200 leading-tight">
                {stage.title}
              </h4>
              <p className="text-[11px] text-zinc-500 mt-1.5 leading-relaxed">
                {stage.description}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
};
