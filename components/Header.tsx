import React from "react";
import { GitCompare, RotateCcw } from "lucide-react";

interface HeaderProps {
  hasResults: boolean;
  onReset: () => void;
}

export const Header: React.FC<HeaderProps> = ({ hasResults, onReset }) => {
  return (
    <header className="w-full pt-4 sm:pt-6 pb-2 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto transition-colors no-print">
      <div className="w-full bg-[#0f1115] border border-white/[0.08] rounded-xl px-4 sm:px-5 py-3 shadow-sm flex items-center justify-between gap-4">
        {/* Left: Brand identity & Workspace designation */}
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#15181e] border border-white/[0.1] flex items-center justify-center text-zinc-300 shadow-inner shrink-0">
            <GitCompare className="w-4 h-4 text-emerald-400" strokeWidth={2} aria-hidden="true" />
          </div>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="font-semibold text-zinc-100 tracking-tight text-xs sm:text-sm font-sans">
              CLIENT FEEDBACK RECONCILER
            </span>
            <span className="text-zinc-600 hidden sm:inline" aria-hidden="true">&middot;</span>
            <span className="text-[10px] sm:text-[11px] font-mono tracking-wider px-1.5 py-0.5 rounded bg-[#15181e] text-zinc-300 border border-white/[0.07]">
              YIIC 8.0
            </span>
            <span className="text-zinc-600 hidden md:inline" aria-hidden="true">&middot;</span>
            <span className="text-[10px] sm:text-[11px] font-mono tracking-wider text-zinc-400 hidden md:inline">
              LOCAL WORKSPACE
            </span>
          </div>
        </div>

        {/* Right: Human-in-the-Loop Guard & Actions */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0 mr-16 sm:mr-20">
          <div className="flex items-center gap-2 px-2.5 py-1 rounded-md bg-[#15181e] border border-white/[0.07] text-[11px] font-mono text-zinc-300">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse-subtle" aria-hidden="true" />
            <span className="tracking-wider text-zinc-300 font-medium">HUMAN-IN-THE-LOOP</span>
          </div>

          {hasResults && (
            <button
              onClick={onReset}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium text-zinc-200 bg-[#1a1e26] hover:bg-[#202530] border border-white/[0.08] hover:border-white/[0.16] transition-all cursor-pointer shadow-sm active:scale-[0.98] focus-ring"
              title="Start a new analysis batch"
            >
              <RotateCcw className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
              <span>New Analysis</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
