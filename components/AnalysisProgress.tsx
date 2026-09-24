import React, { useEffect, useState } from "react";
import { Check, Loader2, Activity, Terminal } from "lucide-react";

export const AnalysisProgress: React.FC = () => {
  const [currentStep, setCurrentStep] = useState(0);
  const [percent, setPercent] = useState(12);
  const [elapsed, setElapsed] = useState(0.0);
  const [logs, setLogs] = useState<Array<{ time: string; text: string }>>([
    { time: "00:00.12", text: "Initializing deterministic reconciliation workspace..." },
  ]);

  const stages = [
    {
      code: "COLLECT",
      number: "01",
      title: "Message Segmentation",
      description: "Extracting discrete feedback requests and establishing baseline sequence.",
      currentAction: "Segmenting raw text into discrete numbered client directives...",
    },
    {
      code: "UNDERSTAND",
      number: "02",
      title: "Semantic Normalization",
      description: "Classifying design elements, categories, and client directives.",
      currentAction: "Mapping elements to design domains and identifying target components...",
    },
    {
      code: "RECONCILE",
      number: "03",
      title: "Contradiction & Scope Audit",
      description: "Detecting opposing instructions, temporal changes, and repetitive requests.",
      currentAction: "Auditing temporal supersession and isolating direct contradictions...",
    },
    {
      code: "REVIEW",
      number: "04",
      title: "Evidence & Brief Synthesis",
      description: "Grounding findings in verbatim quotes and generating clarification items.",
      currentAction: "Validating verbatim client citations and generating structured revision brief...",
    },
  ];

  // Stage transitions
  useEffect(() => {
    const timer1 = setTimeout(() => {
      setCurrentStep(1);
      setPercent(38);
      setLogs((prev) => [
        ...prev,
        { time: "00:00.84", text: "Directives parsed. Classifying semantic categories and target components." },
      ]);
    }, 800);

    const timer2 = setTimeout(() => {
      setCurrentStep(2);
      setPercent(68);
      setLogs((prev) => [
        ...prev,
        { time: "00:01.65", text: "Cross-referencing directives. Evaluating temporal supersession and contradictions." },
      ]);
    }, 1800);

    const timer3 = setTimeout(() => {
      setCurrentStep(3);
      setPercent(89);
      setLogs((prev) => [
        ...prev,
        { time: "00:02.70", text: "Synthesizing evidence citations and preparing grounded client inquiries." },
      ]);
    }, 3000);

    // Elapsed timer
    const interval = setInterval(() => {
      setElapsed((prev) => +(prev + 0.1).toFixed(1));
    }, 100);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      clearInterval(interval);
    };
  }, []);

  return (
    <div className="bg-[#101214] border border-white/[0.09] rounded-xl p-5 sm:p-6 shadow-2xl my-6 space-y-6 animate-in fade-in duration-200">
      {/* 1. Header Bar: Engine Status & Overall Progress */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.06] pb-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#16181b] border border-white/[0.1] flex items-center justify-center text-emerald-400">
            <Activity className="w-4 h-4 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-semibold text-zinc-100 uppercase tracking-wider font-mono">
                Reconciliation Pipeline Active
              </h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/25">
                OPERATIONAL
              </span>
            </div>
            <p className="text-[11px] text-zinc-400 mt-0.5">
              Executing multi-stage analysis with strict human-in-the-loop verification
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono self-start sm:self-center">
          <div className="flex items-center gap-1.5 text-zinc-400">
            <span className="text-zinc-500">STAGE:</span>
            <span className="text-zinc-200 font-semibold">{currentStep + 1} / 4</span>
          </div>
          <div className="flex items-center gap-1.5 text-zinc-400">
            <span className="text-zinc-500">ELAPSED:</span>
            <span className="text-emerald-400 font-semibold">{elapsed.toFixed(1)}s</span>
          </div>
        </div>
      </div>

      {/* 2. Progress Meter */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] font-mono">
          <span className="text-zinc-400 flex items-center gap-1.5">
            <Loader2 className="w-3 h-3 text-zinc-400 animate-spin" />
            <span>{stages[currentStep].currentAction}</span>
          </span>
          <span className="text-zinc-300 font-semibold">{percent}%</span>
        </div>
        <div className="w-full h-1.5 bg-[#090a0c] rounded-full overflow-hidden border border-white/[0.05]">
          <div
            className="h-full bg-emerald-500 transition-all duration-500 ease-out rounded-full"
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>

      {/* 3. The 4 Analytical Stages Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        {stages.map((stage, idx) => {
          const isDone = currentStep > idx;
          const isCurrent = currentStep === idx;

          return (
            <div
              key={idx}
              className={`p-3.5 rounded-lg border text-left transition-all duration-200 ${
                isDone
                  ? "bg-[#141619] border-emerald-500/20 text-zinc-300"
                  : isCurrent
                  ? "bg-[#161a1d] border-white/[0.22] text-zinc-100 shadow-md"
                  : "bg-[#0c0d0f] border-white/[0.04] text-zinc-600"
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-mono tracking-wider text-zinc-500 uppercase">
                  {stage.number} / {stage.code}
                </span>
                {isDone ? (
                  <div className="w-4 h-4 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                    <Check className="w-2.5 h-2.5" />
                  </div>
                ) : isCurrent ? (
                  <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                ) : (
                  <div className="w-2 h-2 rounded-full bg-zinc-800" />
                )}
              </div>
              <h4 className="text-xs font-semibold text-zinc-200 leading-tight">
                {stage.title}
              </h4>
              <p className="text-[11px] text-zinc-500 mt-1 leading-relaxed">
                {stage.description}
              </p>
            </div>
          );
        })}
      </div>

      {/* 4. System Operational Activity Feed */}
      <div className="bg-[#090a0c] border border-white/[0.06] rounded-lg p-3.5 space-y-2">
        <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400 border-b border-white/[0.05] pb-2">
          <div className="flex items-center gap-1.5">
            <Terminal className="w-3.5 h-3.5 text-zinc-500" />
            <span className="text-zinc-300 font-semibold uppercase tracking-wider text-[10px]">
              Pipeline Event Stream
            </span>
          </div>
          <span className="text-zinc-600 text-[10px]">LIVE RECONCILIATION TELEMETRY</span>
        </div>

        <div className="space-y-1 font-mono text-[11px] max-h-24 overflow-y-auto">
          {logs.map((log, index) => (
            <div key={index} className="flex items-start gap-2.5 text-zinc-400">
              <span className="text-zinc-600 shrink-0 select-none">[{log.time}]</span>
              <span className="text-zinc-300">{log.text}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

