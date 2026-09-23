import React from "react";
import { GitCompare, RotateCcw, ShieldCheck } from "lucide-react";

interface HeaderProps {
  hasResults: boolean;
  onReset: () => void;
}

export const Header: React.FC<HeaderProps> = ({ hasResults, onReset }) => {
  return (
    <header className="border-b border-white/[0.07] bg-[#090a0c]/85 backdrop-blur-md sticky top-0 z-40 transition-colors">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-15 flex items-center justify-between">
        {/* Brand identity */}
        <div className="flex items-center space-x-3.5">
          <div className="w-8 h-8 rounded-md bg-zinc-900 border border-white/[0.12] flex items-center justify-center text-zinc-200 shadow-inner">
            <GitCompare className="w-4 h-4 text-zinc-300" strokeWidth={2} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-medium text-zinc-100 tracking-tight text-sm">
                Client Feedback Reconciler
              </span>
              <span className="text-[10px] font-mono tracking-wider px-1.5 py-0.5 rounded bg-zinc-900 text-zinc-400 border border-white/[0.08]">
                YIIC 8.0
              </span>
            </div>
            <p className="text-[11px] text-zinc-500 hidden sm:block leading-none mt-0.5">
              Structured reconciliation workspace for creative revisions
            </p>
          </div>
        </div>

        {/* Status indicator and actions */}
        <div className="flex items-center gap-3">
          <div className="hidden md:flex items-center gap-1.5 text-[11px] text-zinc-400 bg-zinc-900/60 px-2.5 py-1 rounded-full border border-white/[0.07]">
            <ShieldCheck className="w-3.5 h-3.5 text-zinc-400" />
            <span>Human-in-the-Loop Guard</span>
          </div>

          {hasResults && (
            <button
              onClick={onReset}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium text-zinc-300 bg-zinc-900 hover:bg-zinc-800 border border-white/[0.1] hover:border-white/[0.18] transition-all cursor-pointer shadow-sm active:scale-[0.98]"
              title="Start a new analysis"
            >
              <RotateCcw className="w-3.5 h-3.5 text-zinc-400" />
              <span>New Analysis</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
