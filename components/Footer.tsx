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
      className={`relative bg-[#07080b] border-t border-white/[0.08] text-zinc-400 no-print overflow-hidden ${className}`}
      role="contentinfo"
      aria-label="Site Footer"
    >
      {/* 1. Atmospheric subtle backdrop */}
      <div className="absolute inset-0 pointer-events-none select-none overflow-hidden" aria-hidden="true">
        {/* Specular top rim line */}
        <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/[0.18] to-transparent" />
        {/* Subtle ambient bloom */}
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[600px] h-[180px] bg-emerald-600/[0.04] blur-3xl rounded-full" />
        {/* Technical micro-dot grid */}
        <div className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.08)_1px,transparent_1px)] [background-size:24px_24px] opacity-20" />
      </div>

      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
        {/* 2. Main Row: Editorial Identity & Documentation Nav */}
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 pb-6 border-b border-white/[0.06]">
          {/* Left: Product & Editorial Axiom */}
          <div className="space-y-2 max-w-md">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400" aria-hidden="true" />
              <span className="font-sans font-semibold text-sm text-zinc-100 tracking-tight">
                Client Feedback Reconciler
              </span>
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed font-sans">
              Turn messy client feedback into an evidence-backed revision brief.
            </p>
            <p className="text-[11px] font-sans italic text-zinc-400 leading-relaxed pt-1">
              &ldquo;The system doesn&apos;t decide what the client meant. It makes uncertainty visible so the freelancer can decide.&rdquo;
            </p>
          </div>

          {/* Right: Compact Technical Navigation Links */}
          <div className="space-y-2">
            <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-400 font-semibold block">
              Documentation &amp; Workspace
            </span>
            <nav aria-label="Footer Navigation" className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-mono">
              {INFORMATIONAL_NAV_ITEMS.map((item) => (
                <Link
                  key={item.link}
                  href={item.link}
                  className="text-zinc-400 hover:text-emerald-300 transition-colors py-0.5 focus-ring rounded"
                >
                  {item.label}
                </Link>
              ))}
              <Link
                href="/#workspace"
                className="text-emerald-400 hover:text-emerald-300 font-medium transition-colors py-0.5 flex items-center gap-1 focus-ring rounded"
              >
                <span>Workspace</span>
                <span aria-hidden="true">&rarr;</span>
              </Link>
            </nav>
          </div>
        </div>

        {/* 3. Bottom Row: Attribution, Copyright & Top Action */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[11px] font-mono text-zinc-400">
          <div className="flex flex-wrap items-center gap-2">
            <span>Built for YIIC 8.0 Scaler Track</span>
            <span className="text-zinc-600" aria-hidden="true">&bull;</span>
            <span className="text-zinc-400">Human-reviewed by design</span>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-4">
            <span>&copy; {new Date().getFullYear()} Client Feedback Reconciler</span>
            <button
              type="button"
              onClick={handleScrollToTop}
              aria-label="Scroll to top of page"
              className="inline-flex items-center gap-1 text-[11px] font-mono text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer focus-ring rounded px-1.5 py-0.5"
            >
              <ArrowUp className="w-3 h-3 text-emerald-400" aria-hidden="true" />
              <span>Top</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
