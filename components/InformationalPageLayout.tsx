"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, Sparkles } from "lucide-react";
import { Header } from "@/components/Header";
import { StaggeredMenu } from "@/components/StaggeredMenu";
import { Footer } from "@/components/Footer";
import { INFORMATIONAL_NAV_ITEMS, STAGGERED_SOCIAL_ITEMS } from "@/lib/navigation";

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
  return (
    <div className="min-h-screen flex flex-col bg-[#090a0d] text-zinc-100 selection:bg-emerald-500/20 selection:text-emerald-300">
      {/* Liquid Glass Navbar */}
      <Header
        hasResults={false}
        onReset={() => {
          if (typeof window !== "undefined") {
            window.location.href = "/#workspace";
          }
        }}
      />

      {/* StaggeredMenu: Informational Drawer Navigation */}
      <StaggeredMenu
        position="right"
        isFixed={true}
        items={INFORMATIONAL_NAV_ITEMS}
        socialItems={STAGGERED_SOCIAL_ITEMS}
        displaySocials={true}
        displayItemNumbering={true}
        menuButtonColor="#f4f4f6"
        openMenuButtonColor="#10b981"
        changeMenuColorOnOpen={true}
        colors={["#14161d", "#10b981"]}
        accentColor="#10b981"
      />

      {/* Main Editorial Article Area */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Top Breadcrumb & Metadata */}
        <div className="mb-8 space-y-4">
          <div className="flex items-center justify-between text-xs font-mono">
            <Link
              href="/#workspace"
              className="inline-flex items-center gap-1.5 text-zinc-400 hover:text-emerald-400 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Back to Workspace</span>
            </Link>

            <div className="flex items-center gap-2 text-zinc-500">
              <span className="uppercase tracking-wider text-emerald-400 font-medium">
                {category}
              </span>
              <span aria-hidden="true">&bull;</span>
              <span>{readTime}</span>
            </div>
          </div>

          {/* Editorial Header */}
          <div className="space-y-3 pt-2 border-b border-white/[0.08] pb-8">
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-sans font-bold tracking-tight text-zinc-100">
              {title}
            </h1>
            <p className="text-base sm:text-lg text-zinc-400 leading-relaxed font-sans max-w-3xl">
              {subtitle}
            </p>
          </div>
        </div>

        {/* Article Body */}
        <article className="prose prose-invert max-w-none space-y-10 sm:space-y-12 text-zinc-300">
          {children}
        </article>

        {/* Bottom Callout / Return to Workspace */}
        <div className="mt-16 pt-8 border-t border-white/[0.08]">
          <div className="bg-gradient-to-br from-[#12151c] to-[#0c0e12] border border-white/[0.1] rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 shadow-xl">
            <div className="space-y-2 max-w-lg">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                <span className="font-mono text-xs uppercase tracking-wider text-emerald-400 font-semibold">
                  Test In The Reconciler
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-sans font-semibold text-zinc-100">
                Ready to resolve contradictory client feedback?
              </h2>
              <p className="text-xs sm:text-sm text-zinc-400">
                Paste raw emails, chat messages, or call transcripts directly into the workspace to detect conflicts, duplicates, and ambiguities.
              </p>
            </div>

            <Link
              href="/#workspace"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs sm:text-sm font-medium font-sans text-zinc-100 bg-emerald-600 hover:bg-emerald-500 shadow-md shadow-emerald-950/50 transition-all duration-200 active:scale-95 shrink-0"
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
