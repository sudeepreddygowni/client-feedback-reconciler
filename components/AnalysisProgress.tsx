import React, { useEffect, useState } from "react";
import { Activity, Layers } from "lucide-react";
import { ThoughtLine } from "@/components/ThoughtLine";

export const AnalysisProgress: React.FC = () => {
  const [elapsed, setElapsed] = useState(0.0);

  const stages = [
    {
      code: "COLLECT",
      number: "01",
      title: "Segmentation",
      description: "Extracting discrete feedback requests and establishing baseline sequence.",
    },
    {
      code: "UNDERSTAND",
      number: "02",
      title: "Normalization",
      description: "Classifying design elements, categories, and client directives.",
    },
    {
      code: "RECONCILE",
      number: "03",
      title: "Contradiction Audit",
      description: "Detecting opposing instructions, temporal changes, and deduplicating repetitive requests.",
    },
    {
      code: "SYNTHESIZE",
      number: "04",
      title: "Grounded Review",
      description: "Validating verbatim client citations and generating structured revision brief.",
    },
  ];

  // Accurate real elapsed time counter
  useEffect(() => {
    const start = performance.now();
    const interval = setInterval(() => {
      const now = performance.now();
      setElapsed(+((now - start) / 1000).toFixed(1));
    }, 100);

    return () => clearInterval(interval);
  }, []);

  return (
    <div
      role="region"
      aria-label="Reconciliation Progress"
      aria-busy="true"
      className="bg-[#0f1115] border border-white/[0.08] rounded-xl p-5 sm:p-6 shadow-xl my-6 space-y-6"
    >
      <span className="sr-only">
        Reconciliation analysis in progress. Elapsed time: {elapsed.toFixed(1)} seconds.
      </span>

      {/* 1. Header Bar: Engine Status & Overall Elapsed Metric */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.06] pb-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#15181e] border border-white/[0.1] flex items-center justify-center text-emerald-400">
            <Activity className="w-4 h-4 animate-pulse-subtle" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-semibold text-zinc-100 uppercase tracking-wider font-mono">
                Reconciliation Pipeline Active
              </h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/25 font-medium">
                PROCESSING
              </span>
            </div>
            <p className="text-[11px] text-zinc-400 mt-0.5">
              Evaluating client feedback batch through Gemini model and relational post-processors
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono self-start sm:self-center">
          <div className="flex items-center gap-1.5 text-zinc-400">
            <span className="text-zinc-500">ELAPSED:</span>
            <span className="text-emerald-400 font-semibold" aria-hidden="true">
              {elapsed.toFixed(1)}s
            </span>
          </div>
        </div>
      </div>

      {/* 2. React Bits ThoughtLine & Honest Progress Bar */}
      <div className="space-y-3">
        <div className="bg-[#14161a] border border-white/[0.07] rounded-lg p-3.5 sm:p-4">
          <ThoughtLine
            working={true}
            label="Reconciling feedback batch…"
            doneLabel="Reconciliation analyzed in"
            glyph="sparkle"
            glyphColor="#10b981"
            color="#f4f4f6"
            fontSize={13}
            showTimer={true}
            collapsible={true}
            collapseOnSettle={false}
            steps={[
              "Extracting discrete directives & sequence order",
              "Auditing opposing instructions & temporal shifts",
              "Deduplicating repeated requests & isolating tensions",
              "Grounding verbatim quotes & formatting revision brief",
            ]}
          />
        </div>

        {/* Indeterminate sweep bar */}
        <div className="w-full h-1.5 bg-[#090a0d] rounded-full overflow-hidden border border-white/[0.05] relative">
          <div className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-emerald-400 to-transparent rounded-full animate-indeterminate" />
        </div>
      </div>

      {/* 3. The 4 Analytical Pipeline Stages (Honest Architectural Overview) */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-zinc-400 font-medium">
          <Layers className="w-3 h-3 text-zinc-500" aria-hidden="true" />
          <span>Pipeline Architecture in Execution</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {stages.map((stage, idx) => (
            <div
              key={idx}
              className="p-3.5 rounded-lg border bg-[#13161a] border-white/[0.07] text-zinc-300 text-left transition-colors"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-mono tracking-wider text-zinc-400 uppercase font-semibold">
                  {stage.number} / {stage.code}
                </span>
                <div className="w-2 h-2 rounded-full bg-emerald-400/80 animate-pulse-subtle" aria-hidden="true" />
              </div>
              <h4 className="text-xs font-semibold text-zinc-100 leading-tight">
                {stage.title}
              </h4>
              <p className="text-[11px] text-zinc-400 mt-1 leading-relaxed">
                {stage.description}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* 4. Product Truth Guidance Callout */}
      <div className="bg-[#090a0d] border border-white/[0.06] rounded-lg p-3 text-[11px] text-zinc-400 flex items-center justify-between font-mono">
        <span>AI analysis is bounded by deterministic Zod schemas and human review gates.</span>
        <span className="text-zinc-600 hidden md:inline">NO SILENT WINNERS CHOSEN</span>
      </div>
    </div>
  );
};
