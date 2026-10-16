import React from "react";
import type { Metadata } from "next";
import { InformationalPageLayout } from "@/components/InformationalPageLayout";
import { HelpCircle, BrainCircuit, ShieldAlert, Quote, Clock, CheckCircle } from "lucide-react";

export const metadata: Metadata = {
  title: "Why It Exists | Client Feedback Reconciler",
  description: "Why fragmented client feedback drains creative energy and why generic chat AI fails at generating trustworthy revision briefs.",
};

export default function WhyPage() {
  return (
    <InformationalPageLayout
      category="The Motivation"
      title="Why Client Feedback Reconciler Exists"
      subtitle="The fragmentation trap, the dangerous flaw of conversational AI, and the necessity of grounded uncertainty."
      readTime="5 min read"
    >
      {/* 1. The Fragmentation Trap */}
      <section className="space-y-4">
        <h2 className="text-xl sm:text-2xl font-display font-semibold text-[#101C3B] dark:text-[#F2F0EA] flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-[#2146E8] dark:text-[#3B62FF]" aria-hidden="true" />
          <span>The Fragmentation Trap</span>
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-[#475467] dark:text-[#A7A49C]">
          In an ideal world, clients submit a single, prioritized revision document with clear acceptance criteria. In reality, client feedback arrives like shrapnel:
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs font-mono text-[#5A6578] dark:text-[#D5D3CC]">
          <div className="p-3.5 rounded-lg bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] shadow-sm flex items-center gap-3">
            <span className="text-[#2146E8] dark:text-[#3B62FF] text-base">&bull;</span>
            <span>Two WhatsApp voice notes sent at 11:30 PM</span>
          </div>
          <div className="p-3.5 rounded-lg bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] shadow-sm flex items-center gap-3">
            <span className="text-[#2146E8] dark:text-[#3B62FF] text-base">&bull;</span>
            <span>A 4-person email thread with divergent opinions</span>
          </div>
          <div className="p-3.5 rounded-lg bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] shadow-sm flex items-center gap-3">
            <span className="text-[#2146E8] dark:text-[#3B62FF] text-base">&bull;</span>
            <span>A Loom video with contradictory spoken remarks</span>
          </div>
          <div className="p-3.5 rounded-lg bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] shadow-sm flex items-center gap-3">
            <span className="text-[#2146E8] dark:text-[#3B62FF] text-base">&bull;</span>
            <span>A Figma canvas with unaddressed comment pins</span>
          </div>
        </div>
        <p className="text-sm sm:text-base leading-relaxed text-[#475467] dark:text-[#A7A49C] pt-2">
          When freelancers attempt to hold this fragmented corpus in working memory while simultaneously writing code or designing layouts, mistakes are inevitable. Critical stipulations are lost, conflicting statements trigger needless rework, and project margins collapse under unbillable revision loops.
        </p>
      </section>

      {/* 2. Why Generic Chat AI Fails */}
      <section className="space-y-4 pt-4 border-t border-[#E5E3DC] dark:border-white/[0.08]">
        <h2 className="text-xl sm:text-2xl font-display font-semibold text-[#101C3B] dark:text-[#F2F0EA] flex items-center gap-2">
          <BrainCircuit className="w-5 h-5 text-[#E7A53D]" aria-hidden="true" />
          <span>Why Generic Chat AI Fails at Revision Briefs</span>
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-[#475467] dark:text-[#A7A49C]">
          Most freelancers have tried pasting client messages into a standard ChatGPT or Claude prompt: &ldquo;Summarize these client revisions for me.&rdquo;
        </p>
        <p className="text-sm sm:text-base leading-relaxed text-[#475467] dark:text-[#A7A49C]">
          This fails dangerously because large language models are fundamentally optimized for conversational fluency, helpfulness, and synthesis. When given two conflicting directives:
        </p>

        <div className="p-5 rounded-xl bg-[#FEF2F2] dark:bg-rose-950/30 border border-[#FCA5A5] dark:border-rose-800/40 space-y-3 font-mono text-xs">
          <div className="text-[#DC2626] dark:text-rose-400 font-semibold uppercase">The Chatbot Failure Mode: Synthetic Compromise</div>
          <div className="text-[#101C3B] dark:text-[#F2F0EA] space-y-1.5 pl-2 border-l-2 border-[#DC2626] dark:border-rose-500">
            <p><span className="text-[#64748B] dark:text-[#A7A49C]">Client Message 1:</span> &ldquo;The hero section must have a dark charcoal background.&rdquo;</p>
            <p><span className="text-[#64748B] dark:text-[#A7A49C]">Client Message 2:</span> &ldquo;Keep the whole page clean white so it feels light and airy.&rdquo;</p>
            <p className="text-[#B91C1C] dark:text-rose-300 pt-1 font-sans">
              <span className="font-mono text-[#DC2626] dark:text-rose-400 font-bold">&rarr; Generic Chatbot:</span> &ldquo;Sure! I suggest using a light slate gray gradient that bridges both dark charcoal and clean white!&rdquo;
            </p>
          </div>
        </div>

        <p className="text-sm sm:text-base leading-relaxed text-[#475467] dark:text-[#A7A49C]">
          In professional development contracts, <strong>synthetic compromises are toxic</strong>. Neither stakeholder asked for a gray gradient. The client wants either charcoal or white, and building the wrong one wastes two days of engineering.
        </p>
      </section>

      {/* 3. The Core Axiom */}
      <section className="space-y-4 pt-4 border-t border-[#E5E3DC] dark:border-white/[0.08]">
        <h2 className="text-xl sm:text-2xl font-display font-semibold text-[#101C3B] dark:text-[#F2F0EA] flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-[#2146E8] dark:text-[#3B62FF]" aria-hidden="true" />
          <span>The Core Architectural Axiom</span>
        </h2>
        <div className="p-6 rounded-2xl bg-[#F0EEF9] dark:bg-[#252522] border border-[#2146E8]/20 dark:border-[#3B62FF]/30 space-y-2">
          <div className="text-xs font-mono uppercase tracking-widest text-[#2146E8] dark:text-[#90B0FF] font-semibold">
            System Design Law
          </div>
          <blockquote className="font-serif italic text-lg sm:text-xl text-[#101C3B] dark:text-[#F2F0EA] leading-snug">
            &ldquo;The system doesn&apos;t decide what the client meant. It makes uncertainty visible so the freelancer can decide.&rdquo;
          </blockquote>
        </div>
        <p className="text-sm sm:text-base leading-relaxed text-[#475467] dark:text-[#A7A49C]">
          Client Feedback Reconciler does not guess. When it detects two opposing directives, it treats them as a compiler error: it isolates the conflict, quotes the exact sentences from the client&apos;s inputs, and drafts a precise clarification question you can paste back into your client thread.
        </p>
      </section>

      {/* 4. Grounded Evidence */}
      <section className="space-y-4 pt-4 border-t border-[#E5E3DC] dark:border-white/[0.08]">
        <h2 className="text-xl sm:text-2xl font-display font-semibold text-[#101C3B] dark:text-[#F2F0EA] flex items-center gap-2">
          <Quote className="w-5 h-5 text-[#2146E8] dark:text-[#3B62FF]" aria-hidden="true" />
          <span>Grounded Evidence Protects Scope</span>
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-[#475467] dark:text-[#A7A49C]">
          Every requirement and conflict flagged by the Reconciler is grounded in verbatim quote citations. This provides tangible benefits during project delivery:
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div className="p-4 rounded-xl bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] shadow-sm space-y-2">
            <h3 className="font-display font-semibold text-sm text-[#101C3B] dark:text-[#F2F0EA] flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-[#2146E8] dark:text-[#3B62FF]" />
              <span>Scope Creep Defense</span>
            </h3>
            <p className="text-xs text-[#475467] dark:text-[#D5D3CC] leading-relaxed">
              When a client asks &ldquo;Why wasn&apos;t feature X built?&rdquo;, you have an immutable brief citing their subsequent message where they requested it be deprioritized.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] shadow-sm space-y-2">
            <h3 className="font-display font-semibold text-sm text-[#101C3B] dark:text-[#F2F0EA] flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#2146E8] dark:text-[#3B62FF]" />
              <span>Faster Turnarounds</span>
            </h3>
            <p className="text-xs text-[#475467] dark:text-[#D5D3CC] leading-relaxed">
              Eliminate the 45-minute re-reading ritual at the start of every sprint. Paste new feedback, compile the diff, and start building immediately.
            </p>
          </div>
        </div>
      </section>
    </InformationalPageLayout>
  );
}
