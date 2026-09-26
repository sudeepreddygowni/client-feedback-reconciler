"use client";

import React from "react";
import { RotateCcw, Info } from "lucide-react";
import { PRODUCT_CONFIG } from "@/lib/config/product";

interface HeaderProps {
  hasResults: boolean;
  onReset: () => void;
  onOpenHowItWorks?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  hasResults,
  onReset,
  onOpenHowItWorks,
}) => {
  return (
    <header className="sticky top-0 z-30 w-full backdrop-blur-md bg-[#090a0c]/90 border-b border-white/[0.07] transition-all">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
        {/* Left: Product Identity Architecture */}
        <div className="flex items-center gap-3">
          <div className="flex items-baseline gap-2.5">
            <span className="font-bold text-zinc-100 tracking-tight text-base sm:text-lg">
              {PRODUCT_CONFIG.appName}
            </span>
            <span className="text-zinc-600 hidden sm:inline">&bull;</span>
            <span className="text-xs sm:text-sm text-zinc-400 font-normal hidden sm:inline tracking-tight">
              {PRODUCT_CONFIG.formalName}
            </span>
          </div>
        </div>

        {/* Right: Actions and Guards (leaving room for StaggeredMenu toggle button at far right) */}
        <div className="flex items-center gap-2 sm:gap-3 mr-24 sm:mr-28">
          {/* How It Works Button */}
          {onOpenHowItWorks && (
            <button
              type="button"
              onClick={onOpenHowItWorks}
              className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.05] transition-all cursor-pointer"
              title="Learn how the reconciliation engine operates"
            >
              <Info className="w-3.5 h-3.5" />
              <span>How It Works</span>
            </button>
          )}

          {/* Decision Guard Pill */}
          <div
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#121417] border border-white/[0.08] text-[11px] text-zinc-300"
            title="The engine isolates uncertainty; all revision decisions remain with the human creative professional."
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span className="text-zinc-500 hidden lg:inline">Decision Guard:</span>
            <span className="font-medium text-zinc-300">{PRODUCT_CONFIG.humanInTheLoopShort}</span>
          </div>

          {/* New Analysis Button if results are active */}
          {hasResults && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-zinc-200 bg-[#16181c] hover:bg-[#1f2228] border border-white/[0.1] hover:border-white/[0.18] transition-all cursor-pointer active:scale-[0.98]"
              title="Start a new reconciliation batch"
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

export default Header;
