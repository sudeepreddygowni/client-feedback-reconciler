"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, Sparkles } from "lucide-react";
import { StaggeredMenu } from "@/components/StaggeredMenu";
import { Footer } from "@/components/Footer";
import { INFORMATIONAL_NAV_ITEMS, STAGGERED_SOCIAL_ITEMS } from "@/lib/navigation";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";

export interface InformationalPageLayoutProps {
  category: string;
  title: string;
  subtitle: string;
  readTime?: string;
  children: React.ReactNode;
}

export const InformationalPageLayout: React.FC<InformationalPageLayoutProps> = ({
  category,
  title,
  subtitle,
  readTime = "4 min read",
  children,
}) => {
  const brandElement = (
    <Link
      href="/"
      className="inline-flex items-center gap-2.5 text-[#101C3B] dark:text-[#F2F0EA] focus-ring rounded-lg group"
      aria-label="Client Feedback Reconciler - return to overview"
    >
      <img
        src="/brand/fluid-symbol-transparent.png"
        alt="Client Feedback Reconciler brand symbol"
        className="w-7 h-7 object-contain group-hover:scale-105 transition-transform"
      />
      <span className="text-xs sm:text-sm font-semibold tracking-tight text-[#101C3B] dark:text-[#F2F0EA]">
        Client Feedback Reconciler
      </span>
    </Link>
  );

  const headerActions = (
    <div className="flex items-center gap-2 sm:gap-2.5">
      <ThemeSwitcher variant="compact" />
      <Link
        href="/#workspace"
        className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold text-white bg-[#2146E8] hover:bg-[#1A38BF] transition shadow-sm cursor-pointer focus-ring"
        aria-label="Jump directly to reconciliation workspace"
      >
        <span>Reconcile</span>
        <span aria-hidden="true">&rarr;</span>
      </Link>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F6F2] dark:bg-[#111110] text-[#101C3B] dark:text-[#F2F0EA] selection:bg-[#2146E8]/15 selection:text-[#2146E8] transition-colors duration-200">
      {/* Unified StaggeredMenu Header & Drawer Navigation */}
      <StaggeredMenu
        position="right"
        isFixed={true}
        items={INFORMATIONAL_NAV_ITEMS}
        socialItems={STAGGERED_SOCIAL_ITEMS}
        displaySocials={true}
        displayItemNumbering={true}
        brandNode={brandElement}
        headerActions={headerActions}
        accentColor="#2146E8"
        colors={["#101C3B", "#2146E8"]}
      />

      {/* Main Editorial Article Area */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-24 sm:pt-28 pb-12 sm:pb-16">
        {/* Top Breadcrumb & Metadata */}
        <div className="mb-8 space-y-4">
          <div className="flex items-center justify-between text-xs font-mono">
            <Link
              href="/#workspace"
              className="inline-flex items-center gap-1.5 text-[#5A6578] dark:text-[#A7A49C] hover:text-[#2146E8] dark:hover:text-[#3B62FF] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Back to Workspace</span>
            </Link>

            <div className="flex items-center gap-2 text-[#5A6578] dark:text-[#A7A49C]">
              <span className="uppercase tracking-wider text-[#2146E8] dark:text-[#3B62FF] font-semibold">
                {category}
              </span>
              <span aria-hidden="true">&bull;</span>
              <span>{readTime}</span>
            </div>
          </div>

          {/* Editorial Header */}
          <div className="space-y-3 pt-2 border-b border-[#E5E3DC] dark:border-white/[0.08] pb-8">
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-display font-bold tracking-tight text-[#101C3B] dark:text-[#F2F0EA]">
              {title}
            </h1>
            <p className="text-base sm:text-lg text-[#475467] dark:text-[#A7A49C] leading-relaxed font-sans max-w-3xl">
              {subtitle}
            </p>
          </div>
        </div>

        {/* Article Body */}
        <article className="max-w-none space-y-10 sm:space-y-12 text-[#2D3748] dark:text-[#D5D3CC] leading-relaxed">
          {children}
        </article>

        {/* Bottom Callout / Return to Workspace */}
        <div className="mt-16 pt-8 border-t border-[#E5E3DC] dark:border-white/[0.08]">
          <div className="bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 shadow-sm">
            <div className="space-y-2 max-w-lg">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#2146E8]" aria-hidden="true" />
                <span className="font-mono text-xs uppercase tracking-wider text-[#2146E8] dark:text-[#3B62FF] font-semibold">
                  Test In The Reconciler
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-display font-semibold text-[#101C3B] dark:text-[#F2F0EA]">
                Ready to resolve contradictory client feedback?
              </h2>
              <p className="text-xs sm:text-sm text-[#5A6578] dark:text-[#A7A49C] leading-relaxed">
                Paste raw emails, chat messages, or call transcripts directly into the workspace to detect conflicts, duplicates, and ambiguities.
              </p>
            </div>

            <Link
              href="/#workspace"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold font-sans text-white bg-[#2146E8] hover:bg-[#1A38BF] shadow-md shadow-[#2146E8]/20 transition-all duration-200 active:scale-95 shrink-0"
            >
              <span>Open Workspace &rarr;</span>
            </Link>
          </div>
        </div>
      </main>

      {/* Global Footer */}
      <Footer />
    </div>
  );
};

export default InformationalPageLayout;
