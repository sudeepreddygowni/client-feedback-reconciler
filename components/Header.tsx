"use client";

import React from "react";
import { RotateCcw, Info } from "lucide-react";
import { TechText } from "@/components/reactbits/TechText";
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
        {/* Left: Product Identity with restrained TechText */}
        <div className="flex items-center gap-2.5">
          <div className="flex items-center" title="RESOLV • Client Feedback Reconciler">
            <TechText
              text={PRODUCT_CONFIG.appName}
              fontSize={18}
              fontWeight={700}
              letterSpacing={0.05}
              color="#f4f4f5"
              accentColor="#10b981"
              reach={60}
              dashLength={3}
              dashGap={2}
              strokeWidth={1.2}
              reveal="letter"
              labels={false}
              specks={3}
              sweep={false}
              speed={0.5}
              className="w-20 h-6 cursor-default"
            />
          </div>
          <span className="text-zinc-600 hidden sm:inline">&bull;</span>
          <span className="text-xs text-zinc-400 font-normal hidden sm:inline tracking-tight font-mono">
            {PRODUCT_CONFIG.formalName}
          </span>
        </div>

        {/* Right: Actions, Information, and StaggeredMenu spacing */}
        <div className="flex items-center gap-2 sm:gap-3 mr-24 sm:mr-28">
          {/* How It Works Button */}
          {onOpenHowItWorks && (
            <button
              type="button"
              onClick={onOpenHowItWorks}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.05] transition-all cursor-pointer"
              title="Learn how the reconciliation engine operates"
            >
              <Info className="w-3.5 h-3.5 text-zinc-500" />
              <span>How it works</span>
            </button>
          )}

          {/* Subtle Human-in-the-Loop text */}
          <div
            className="hidden md:flex items-center gap-1.5 text-[11px] font-mono text-zinc-400"
            title="The system makes uncertainty visible; the freelancer remains the final decision maker."
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span>Human-in-the-loop</span>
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
