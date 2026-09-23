import React from "react";
import { Sparkles, RotateCcw, CheckCircle2 } from "lucide-react";

interface HeaderProps {
  hasResults: boolean;
  onReset: () => void;
}

export const Header: React.FC<HeaderProps> = ({ hasResults, onReset }) => {
  return (
    <header className="border-b border-zinc-800 bg-zinc-950/80 backdrop-blur sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-zinc-100 tracking-tight text-base">
                Client Feedback Reconciler
              </span>
              <span className="px-2 py-0.5 text-[11px] font-medium tracking-wide bg-zinc-800 text-zinc-300 rounded border border-zinc-700">
                YIIC 8.0 MVP
              </span>
            </div>
            <p className="text-xs text-zinc-400 hidden sm:block">
              Turn scattered, contradictory client messages into a verified revision brief
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden md:flex items-center gap-1.5 text-xs text-zinc-400 bg-zinc-900/60 px-3 py-1.5 rounded-full border border-zinc-800">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>Human-in-the-Loop Guard</span>
          </div>

          {hasResults && (
            <button
              onClick={onReset}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-zinc-300 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 transition"
              title="Start a new analysis"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>New Analysis</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
