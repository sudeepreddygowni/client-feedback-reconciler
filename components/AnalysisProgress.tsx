import React, { useEffect, useState } from "react";
import { Activity } from "lucide-react";
import { ReconciliationThoughtLine } from "@/components/ReconciliationThoughtLine";

export const AnalysisProgress: React.FC = () => {
  const [elapsed, setElapsed] = useState(0.0);

  // Accurate real elapsed time counter based on performance.now()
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
      className="bg-[#0f1115] border border-white/[0.08] rounded-xl p-5 sm:p-6 shadow-xl my-6 space-y-5"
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
                Reconciliation Request In Flight
              </h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/25 font-medium">
                PROCESSING
              </span>
            </div>
            <p className="text-[11px] text-zinc-400 mt-0.5">
              Evaluating feedback batch through Gemini model and relational post-processors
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
          <ReconciliationThoughtLine status="request_in_flight" />
        </div>

        {/* Indeterminate sweep bar */}
        <div className="w-full h-1.5 bg-[#090a0d] rounded-full overflow-hidden border border-white/[0.05] relative">
          <div className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-emerald-400 to-transparent rounded-full animate-indeterminate" />
        </div>
      </div>

      {/* 3. Product Truth Guidance Callout */}
      <div className="bg-[#090a0d] border border-white/[0.06] rounded-lg p-3 text-[11px] text-zinc-400 flex flex-col sm:flex-row sm:items-center justify-between gap-1 font-mono">
        <span>Awaiting upstream Gemini response and deterministic Zod schema validation.</span>
        <span className="text-zinc-600 hidden md:inline">NO SILENT WINNERS CHOSEN</span>
      </div>
    </div>
  );
};
