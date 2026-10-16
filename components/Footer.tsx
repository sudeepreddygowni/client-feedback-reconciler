"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowUp, ArrowRight } from "lucide-react";
import { INFORMATIONAL_NAV_ITEMS } from "@/lib/navigation";

export interface FooterProps {
  className?: string;
}

export const Footer: React.FC<FooterProps> = ({ className = "" }) => {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
      setPrefersReducedMotion(mediaQuery.matches);

      const handler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
      mediaQuery.addEventListener("change", handler);
      return () => mediaQuery.removeEventListener("change", handler);
    }
  }, []);

  const handleScrollToTop = () => {
    if (typeof window !== "undefined") {
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion ? "auto" : "smooth",
      });
    }
  };

  return (
    <footer
      className={`relative bg-[#F7F6F2] dark:bg-[#111110] border-t border-[#E5E3DC] dark:border-white/[0.08] text-[#101C3B] dark:text-[#F2F0EA] transition-colors duration-200 no-print overflow-hidden ${className}`}
      role="contentinfo"
      aria-label="Site Footer"
    >
      {/* Atmospheric subtle backdrop active in dark mode; silent in light mode */}
      <div className="absolute inset-0 pointer-events-none select-none overflow-hidden opacity-0 dark:opacity-100" aria-hidden="true">
        {/* Specular top rim line */}
        <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/[0.18] to-transparent" />
        {/* Subtle ambient bloom */}
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[600px] h-[180px] bg-emerald-600/[0.04] blur-3xl rounded-full" />
        {/* Technical micro-dot grid */}
        <div className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.08)_1px,transparent_1px)] [background-size:24px_24px] opacity-20" />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 sm:pt-20 pb-8 space-y-12">
        {/* Upper Section: Editorial Brand Identity & Navigation */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
          
          {/* Left Column: Product & Editorial Axiom */}
          <div className="lg:col-span-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#2146E8] dark:bg-[#3B62FF]" aria-hidden="true" />
              <span className="font-display font-extrabold text-base sm:text-lg tracking-tight uppercase text-[#101C3B] dark:text-white">
                Client Feedback Reconciler
              </span>
            </div>

            <p className="text-sm sm:text-base text-[#475467] dark:text-[#A7A49C] leading-relaxed font-sans max-w-lg">
              Turn messy client feedback into an evidence-backed revision brief.
            </p>

            <blockquote className="border-l-2 border-[#2146E8] dark:border-[#3B62FF] pl-3.5 py-1 text-xs sm:text-sm font-editorial italic text-[#101C3B]/80 dark:text-zinc-300 max-w-md">
              &ldquo;The system doesn&apos;t decide what the client meant. It makes uncertainty visible so the freelancer can decide.&rdquo;
            </blockquote>
          </div>

          {/* Right Column: Architectural Documentation & Workspace Navigation */}
          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-8">
            <div className="space-y-3">
              <span className="text-[10px] sm:text-[11px] font-mono uppercase tracking-[0.15em] text-[#2146E8] dark:text-[#3B62FF] font-semibold block">
                01 // Architectural Bounds
              </span>
              <ul className="space-y-2 text-xs font-mono">
                {INFORMATIONAL_NAV_ITEMS.map((item) => (
                  <li key={item.link}>
                    <Link
                      href={item.link}
                      className="text-[#475467] dark:text-[#A7A49C] hover:text-[#2146E8] dark:hover:text-[#3B62FF] transition-colors py-0.5 inline-block focus-ring rounded"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3">
              <span className="text-[10px] sm:text-[11px] font-mono uppercase tracking-[0.15em] text-[#101C3B] dark:text-zinc-400 font-semibold block">
                02 // Interactive Engine
              </span>
              <div className="space-y-3">
                <p className="text-xs text-[#64748B] dark:text-[#A7A49C] font-sans leading-relaxed">
                  Direct access to the 5-stage synthesis workbench.
                </p>
                <Link
                  href="/#workspace"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold bg-[#C8F44D] text-[#101C3B] hover:bg-[#B6E838] transition-all shadow-sm focus-ring"
                >
                  <span>Open Workspace</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>

        </div>

        {/* Monumental Typographic Horizon: Editorial Studio Plinth */}
        <div className="w-full select-none overflow-hidden py-6 sm:py-8 border-y border-[#E5E3DC] dark:border-white/[0.08] my-4 flex items-center justify-center">
          <div
            className="w-full font-display font-extrabold text-[8vw] sm:text-[7vw] lg:text-[6.5vw] xl:text-[6vw] leading-none tracking-[-0.03em] uppercase text-[#101C3B]/[0.10] dark:text-white/[0.08] text-center transition-colors select-none px-4"
            aria-hidden="true"
          >
            RECONCILER
          </div>
        </div>

        {/* Bottom Bar: Attribution, Copyright & Back to Top */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs font-mono text-[#64748B] dark:text-[#A7A49C] pt-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-[#101C3B] dark:text-white">
              Built for YIIC 8.0 Scaler Track
            </span>
            <span className="text-[#94A3B8] dark:text-zinc-600" aria-hidden="true">&bull;</span>
            <span>Human-reviewed by design</span>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-6">
            <span>&copy; {new Date().getFullYear()} Client Feedback Reconciler</span>
            <button
              type="button"
              onClick={handleScrollToTop}
              aria-label="Scroll to top of page"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-medium text-[#101C3B] dark:text-white bg-white/70 dark:bg-white/10 border border-[#E5E3DC] dark:border-white/[0.08] hover:border-[#2146E8] dark:hover:border-[#3B62FF] transition-all cursor-pointer focus-ring"
            >
              <ArrowUp className="w-3.5 h-3.5 text-[#2146E8] dark:text-[#3B62FF]" aria-hidden="true" />
              <span>Top</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
