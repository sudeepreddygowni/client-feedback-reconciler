"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUp, ArrowRight, ShieldCheck, Cpu, Terminal, Compass, BookOpen, Layers } from "lucide-react";
import { INFORMATIONAL_NAV_ITEMS } from "@/lib/navigation";

export interface FooterProps {
  className?: string;
}

interface LandingSectionLink {
  id: string;
  label: string;
  description: string;
}

const LANDING_SECTIONS: LandingSectionLink[] = [
  { id: "prologue", label: "Overview", description: "Fragmented directives in flux" },
  { id: "problem", label: "The Problem", description: "Why conventional review fails" },
  { id: "philosophy", label: "The Insight", description: "Uncertainty made visible" },
  { id: "system", label: "The System", description: "5-stage reconciliation pipeline" },
  { id: "workspace", label: "Workspace", description: "Interactive analysis console" },
];

export const Footer: React.FC<FooterProps> = ({ className = "" }) => {
  const pathname = usePathname();
  const isHomePage = pathname === "/" || pathname === "";

  // Pointer spotlight state for ambient atmospheric backdrop (inspired by Framer reference)
  const containerRef = useRef<HTMLElement>(null);
  const [spotlightPos, setSpotlightPos] = useState({ x: 50, y: 50 });
  const [isHovered, setIsHovered] = useState(false);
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

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLElement>) => {
      if (prefersReducedMotion || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      setSpotlightPos({ x, y });
    },
    [prefersReducedMotion]
  );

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
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`relative overflow-hidden bg-[#06070a] text-zinc-400 no-print border-t border-white/[0.08] ${className}`}
      role="contentinfo"
      aria-label="Site Footer"
    >
      {/* ================================================================= */}
      {/* 1. ATMOSPHERIC BACKDROP LAYER (Translated from Framer Reference) */}
      {/* ================================================================= */}
      <div className="absolute inset-0 pointer-events-none select-none overflow-hidden" aria-hidden="true">
        {/* Subtle Specular Top Rim Gradient Line */}
        <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/[0.18] to-transparent" />

        {/* Static Deep Emerald/Teal Ambient Aurora Blooms */}
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[720px] h-[360px] bg-gradient-to-b from-emerald-500/[0.07] via-teal-500/[0.03] to-transparent blur-3xl rounded-full" />
        <div className="absolute bottom-0 left-10 w-[420px] h-[300px] bg-emerald-600/[0.04] blur-3xl rounded-full" />
        <div className="absolute -bottom-20 right-10 w-[480px] h-[320px] bg-teal-600/[0.04] blur-3xl rounded-full" />

        {/* Interactive Pointer Spotlight (Responsive, non-blocking) */}
        {!prefersReducedMotion && (
          <div
            className="absolute inset-0 transition-opacity duration-700 ease-out"
            style={{
              opacity: isHovered ? 1 : 0.4,
              background: `radial-gradient(650px circle at ${spotlightPos.x}% ${spotlightPos.y}%, rgba(16, 185, 129, 0.08), rgba(13, 148, 136, 0.03) 40%, transparent 70%)`,
            }}
          />
        )}

        {/* Technical Micro-Dot Grid Mesh Texture */}
        <div className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.08)_1px,transparent_1px)] [background-size:24px_24px] opacity-25" />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* ================================================================= */}
        {/* 2. UPPER COMPOSITION: BRAND IDENTITY & EDITORIAL MANIFESTO        */}
        {/* ================================================================= */}
        <div className="pt-14 sm:pt-20 pb-12 sm:pb-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 border-b border-white/[0.06]">
          {/* Left Column: Official Logo Card & Core Philosophy */}
          <div className="lg:col-span-7 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              {/* Official Full Brand Logo Lockup Card */}
              <div className="rounded-xl overflow-hidden bg-black/60 border border-white/[0.08] p-3 shadow-2xl backdrop-blur-sm shrink-0 w-fit">
                <img
                  src="/brand/project-logo.png"
                  alt="Client Feedback Reconciler - Organize • Analyze • Clarify"
                  width={220}
                  height={220}
                  className="w-44 sm:w-52 h-auto object-contain transition-transform duration-300 hover:scale-[1.02]"
                />
              </div>

              {/* Contest & System Badges */}
              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[10px] tracking-widest uppercase px-2 py-0.5 rounded bg-white/[0.05] text-emerald-300 border border-emerald-500/30">
                    YIIC 8.0 Scaler Track
                  </span>
                  <span className="font-mono text-[10px] tracking-wider px-2 py-0.5 rounded bg-white/[0.03] text-zinc-400 border border-white/[0.06]">
                    Contest MVP
                  </span>
                </div>
                <p className="font-mono text-[11px] text-zinc-400">
                  Supervisory Revision Engine &bull; Human-in-the-Loop
                </p>
                <div className="flex items-center gap-2 text-[11px] text-zinc-500 font-mono">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse-subtle" aria-hidden="true" />
                  <span>Deterministic Relational Core Active</span>
                </div>
              </div>
            </div>

            {/* Core Manifesto Principle */}
            <div className="space-y-2 max-w-2xl">
              <p className="font-serif italic text-base sm:text-lg text-zinc-200 leading-relaxed">
                &ldquo;The system doesn&apos;t decide what the client meant. It makes uncertainty visible so the freelancer can decide.&rdquo;
              </p>
              <p className="font-sans text-xs sm:text-sm text-zinc-400 leading-relaxed">
                Engineered for freelance designers, developers, and agency leads reconciling contradictory client messages across chat threads, email chains, and meeting transcripts.
              </p>
            </div>
          </div>

          {/* Right Column: Fast Controls & Privacy Guarantee Card */}
          <div className="lg:col-span-5 flex flex-col justify-between space-y-6">
            {/* Quick Actions Header */}
            <div className="flex items-center justify-between sm:justify-end gap-3">
              <Link
                href="/#workspace"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-mono font-medium text-emerald-300 bg-emerald-950/40 hover:bg-emerald-900/50 border border-emerald-500/30 hover:border-emerald-400/50 transition-all duration-200 active:scale-95 shadow-sm"
              >
                <span>Launch Workspace</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>

              <button
                type="button"
                onClick={handleScrollToTop}
                aria-label="Return to top of page"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-mono text-zinc-300 hover:text-white bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] hover:border-white/[0.16] transition-all duration-200 active:scale-95 group focus-ring cursor-pointer"
              >
                <ArrowUp className="w-3.5 h-3.5 transition-transform duration-200 group-hover:-translate-y-0.5 text-emerald-400" aria-hidden="true" />
                <span>Top</span>
              </button>
            </div>

            {/* Local Privacy & Architecture Assurance Card */}
            <div className="rounded-xl bg-[#0b0d12]/90 border border-white/[0.07] p-4 sm:p-5 space-y-3 shadow-lg">
              <div className="flex items-center gap-2 text-xs font-mono text-zinc-300">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                <span className="font-semibold uppercase tracking-wider">Privacy &amp; Operational Core</span>
              </div>
              <ul className="space-y-2 text-xs font-sans text-zinc-400">
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0 mt-1.5" aria-hidden="true" />
                  <span>
                    <strong className="text-zinc-200">Zero Server Storage:</strong> Raw client feedback and drafts remain exclusively in your local browser session.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400/60 shrink-0 mt-1.5" aria-hidden="true" />
                  <span>
                    <strong className="text-zinc-200">Google Gemini 2.5:</strong> Intelligent structured extraction paired with strict JSON schema validation.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400/60 shrink-0 mt-1.5" aria-hidden="true" />
                  <span>
                    <strong className="text-zinc-200">Human Oversight:</strong> Generates contradiction alerts and clarification questions for freelancer approval.
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* ================================================================= */}
        {/* 3. MULTI-COLUMN NAVIGATION & ARCHITECTURE MATRIX                  */}
        {/* ================================================================= */}
        <div className="py-12 sm:py-16 grid grid-cols-2 md:grid-cols-4 gap-8 lg:gap-10">
          {/* Column 1: Landing Chapters */}
          <div className="space-y-3.5">
            <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-zinc-300">
              <Compass className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
              <h3 className="font-semibold">Landing Sections</h3>
            </div>
            <nav aria-label="Landing page sections" className="flex flex-col space-y-2">
              {LANDING_SECTIONS.map((section) => {
                const targetHref = isHomePage ? `#${section.id}` : `/#${section.id}`;
                return (
                  <a
                    key={section.id}
                    href={targetHref}
                    className="text-xs text-zinc-400 hover:text-emerald-300 transition-colors inline-flex items-center gap-1.5 group py-0.5"
                  >
                    <span className="text-zinc-600 transition-transform duration-150 group-hover:translate-x-0.5 text-[10px]">&rarr;</span>
                    <span className="font-medium text-zinc-300 group-hover:text-emerald-300">{section.label}</span>
                  </a>
                );
              })}
            </nav>
          </div>

          {/* Column 2: Documentation & Product Thesis */}
          <div className="space-y-3.5">
            <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-zinc-300">
              <BookOpen className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
              <h3 className="font-semibold">Documentation</h3>
            </div>
            <nav aria-label="Informational routes" className="flex flex-col space-y-2">
              {INFORMATIONAL_NAV_ITEMS.map((item) => (
                <Link
                  key={item.link}
                  href={item.link}
                  className="text-xs text-zinc-400 hover:text-emerald-300 transition-colors inline-flex items-center gap-1.5 group py-0.5"
                >
                  <span className="text-zinc-600 transition-transform duration-150 group-hover:translate-x-0.5 text-[10px]">&rarr;</span>
                  <span className="font-medium text-zinc-300 group-hover:text-emerald-300">{item.label}</span>
                </Link>
              ))}
            </nav>
          </div>

          {/* Column 3: Architecture & Privacy */}
          <div className="space-y-3.5">
            <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-zinc-300">
              <Cpu className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
              <h3 className="font-semibold">Architecture</h3>
            </div>
            <ul className="space-y-2.5 text-xs text-zinc-400">
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                <span>Zero Server Storage</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400/60" aria-hidden="true" />
                <span>Gemini 2.5 Flash / Pro</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400/60" aria-hidden="true" />
                <span>Human-in-the-Loop Core</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400/60" aria-hidden="true" />
                <span>Zod Relational Validation</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400/60" aria-hidden="true" />
                <span>FFmpeg Metadata Probing</span>
              </li>
            </ul>
          </div>

          {/* Column 4: Contest Edition & Action */}
          <div className="space-y-3.5">
            <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-zinc-300">
              <Layers className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
              <h3 className="font-semibold">Contest &amp; Stack</h3>
            </div>
            <ul className="space-y-2.5 text-xs text-zinc-400">
              <li>
                <span className="text-zinc-500 font-mono text-[11px] block">Contest:</span>
                <span className="text-zinc-200 font-medium">YIIC 8.0 Scaler Track</span>
              </li>
              <li>
                <span className="text-zinc-500 font-mono text-[11px] block">Primary Model:</span>
                <span className="text-zinc-200 font-medium">Gemini 2.5 Flash-Lite</span>
              </li>
              <li>
                <span className="text-zinc-500 font-mono text-[11px] block">Failover Model:</span>
                <span className="text-zinc-200 font-medium">Gemini 2.5 Flash / Pro</span>
              </li>
              <li className="pt-1">
                <Link
                  href="/#workspace"
                  className="inline-flex items-center gap-1.5 text-xs font-mono text-emerald-400 hover:text-emerald-300 transition-colors underline-offset-4 hover:underline"
                >
                  <span>Reconcile Feedback Now &rarr;</span>
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* ================================================================= */}
        {/* 4. OVERSIZED TYPOGRAPHIC STATEMENT (Framer Reference Adaptation)  */}
        {/* ================================================================= */}
        <div className="relative py-8 sm:py-12 border-t border-b border-white/[0.06] overflow-hidden select-none">
          {/* Subtle Ambient Glow Behind Typographic Wordmark */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3/4 h-24 bg-emerald-500/[0.05] blur-2xl rounded-full pointer-events-none" aria-hidden="true" />

          {/* Monumental Fluid Display Wordmark */}
          <div
            className="w-full text-center font-sans font-black tracking-[-0.04em] text-[clamp(2.35rem,8.3vw,9.5rem)] leading-[0.88] uppercase text-transparent bg-clip-text bg-gradient-to-b from-white/[0.16] via-zinc-400/[0.08] to-transparent whitespace-nowrap overflow-hidden transition-all duration-300"
            aria-hidden="true"
          >
            CLIENT FEEDBACK RECONCILER
          </div>

          {/* Precision Sub-Label Row */}
          <div className="flex flex-wrap items-center justify-between gap-2 mt-4 text-[10px] sm:text-xs font-mono tracking-widest uppercase text-zinc-400 px-1">
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
              <span>YIIC 8.0 &bull; Human-in-the-Loop</span>
            </span>
            <span className="hidden sm:inline text-zinc-400">Uncertainty Made Visible</span>
            <span>Organize &bull; Analyze &bull; Clarify</span>
          </div>
        </div>

        {/* ================================================================= */}
        {/* 5. BOTTOM BAR: COPYRIGHT, CONTEST ATTRIBUTION, TECH STACK        */}
        {/* ================================================================= */}
        <div className="py-8 flex flex-col md:flex-row items-center justify-between gap-4 text-[11px] font-mono text-zinc-400">
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
            <span>&copy; {new Date().getFullYear()} Client Feedback Reconciler.</span>
            <span className="text-zinc-600 hidden sm:inline" aria-hidden="true">&bull;</span>
            <span className="text-zinc-300">Built for YIIC 8.0 Scaler Track.</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 text-zinc-400">
            <span className="px-2 py-0.5 rounded bg-white/[0.03] border border-white/[0.06] text-zinc-300">Next.js 15</span>
            <span className="text-zinc-600" aria-hidden="true">&bull;</span>
            <span className="px-2 py-0.5 rounded bg-white/[0.03] border border-white/[0.06] text-zinc-300">TypeScript</span>
            <span className="text-zinc-600" aria-hidden="true">&bull;</span>
            <span className="px-2 py-0.5 rounded bg-white/[0.03] border border-white/[0.06] text-zinc-300">Tailwind CSS</span>
            <span className="text-zinc-600" aria-hidden="true">&bull;</span>
            <span className="px-2 py-0.5 rounded bg-white/[0.03] border border-white/[0.06] text-zinc-300">React Bits</span>
            <span className="text-zinc-600" aria-hidden="true">&bull;</span>
            <span className="px-2 py-0.5 rounded bg-white/[0.03] border border-white/[0.06] text-emerald-400/80">Gemini 2.5</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
