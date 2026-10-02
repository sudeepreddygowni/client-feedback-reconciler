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
        <h2 className="text-xl sm:text-2xl font-sans font-semibold text-zinc-100 flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-emerald-400" aria-hidden="true" />
          <span>The Fragmentation Trap</span>
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-zinc-300">
          In an ideal world, clients submit a single, prioritized revision document with clear acceptance criteria. In reality, client feedback arrives like shrapnel:
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs font-mono text-zinc-400">
          <div className="p-3.5 rounded-lg bg-[#0e1014] border border-white/[0.06] flex items-center gap-3">
            <span className="text-emerald-400 text-base">&bull;</span>
            <span>Two WhatsApp voice notes sent at 11:30 PM</span>
          </div>
          <div className="p-3.5 rounded-lg bg-[#0e1014] border border-white/[0.06] flex items-center gap-3">
            <span className="text-emerald-400 text-base">&bull;</span>
            <span>A 4-person email thread with divergent opinions</span>
          </div>
          <div className="p-3.5 rounded-lg bg-[#0e1014] border border-white/[0.06] flex items-center gap-3">
            <span className="text-emerald-400 text-base">&bull;</span>
            <span>A Loom video with contradictory spoken remarks</span>
          </div>
          <div className="p-3.5 rounded-lg bg-[#0e1014] border border-white/[0.06] flex items-center gap-3">
            <span className="text-emerald-400 text-base">&bull;</span>
            <span>A Figma canvas with unaddressed comment pins</span>
          </div>
        </div>
        <p className="text-sm sm:text-base leading-relaxed text-zinc-300 pt-2">
          When freelancers attempt to hold this fragmented corpus in working memory while simultaneously writing code or designing layouts, mistakes are inevitable. Critical stipulations are lost, conflicting statements trigger needless rework, and project margins collapse under unbillable revision loops.
        </p>
      </section>

      {/* 2. Why Generic Chat AI Fails */}
      <section className="space-y-4 pt-4 border-t border-white/[0.06]">
        <h2 className="text-xl sm:text-2xl font-sans font-semibold text-zinc-100 flex items-center gap-2">
          <BrainCircuit className="w-5 h-5 text-amber-400" aria-hidden="true" />
          <span>Why Generic Chat AI Fails at Revision Briefs</span>
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-zinc-300">
          Most freelancers have tried pasting client messages into a standard ChatGPT or Claude prompt: &ldquo;Summarize these client revisions for me.&rdquo;
        </p>
        <p className="text-sm sm:text-base leading-relaxed text-zinc-300">
          This fails dangerously because large language models are fundamentally optimized for conversational fluency, helpfulness, and synthesis. When given two conflicting directives:
        </p>

        <div className="p-5 rounded-xl bg-[#140e10] border border-red-500/20 space-y-3 font-mono text-xs">
          <div className="text-red-400 font-semibold uppercase">The Chatbot Failure Mode: Synthetic Compromise</div>
          <div className="text-zinc-300 space-y-1.5 pl-2 border-l-2 border-red-500/40">
            <p><span className="text-zinc-500">Client Message 1:</span> &ldquo;The hero section must have a dark charcoal background.&rdquo;</p>
            <p><span className="text-zinc-500">Client Message 2:</span> &ldquo;Keep the whole page clean white so it feels light and airy.&rdquo;</p>
            <p className="text-red-300 pt-1 font-sans">
              <span className="font-mono text-red-400 font-bold">&rarr; Generic Chatbot:</span> &ldquo;Sure! I suggest using a light slate gray gradient that bridges both dark charcoal and clean white!&rdquo;
            </p>
          </div>
        </div>

        <p className="text-sm sm:text-base leading-relaxed text-zinc-300">
          In professional development contracts, <strong>synthetic compromises are toxic</strong>. Neither stakeholder asked for a gray gradient. The client wants either charcoal or white, and building the wrong one wastes two days of engineering.
        </p>
      </section>

      {/* 3. The Core Axiom */}
      <section className="space-y-4 pt-4 border-t border-white/[0.06]">
        <h2 className="text-xl sm:text-2xl font-sans font-semibold text-zinc-100 flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-emerald-400" aria-hidden="true" />
          <span>The Core Architectural Axiom</span>
        </h2>
        <div className="p-6 rounded-2xl bg-gradient-to-r from-emerald-950/40 via-[#0d1217] to-[#0a0d11] border border-emerald-500/30 space-y-2">
          <div className="text-xs font-mono uppercase tracking-widest text-emerald-400 font-semibold">
            System Design Law
          </div>
          <blockquote className="font-serif italic text-lg sm:text-xl text-zinc-100 leading-snug">
            &ldquo;The system doesn&apos;t decide what the client meant. It makes uncertainty visible so the freelancer can decide.&rdquo;
          </blockquote>
        </div>
        <p className="text-sm sm:text-base leading-relaxed text-zinc-300">
          Client Feedback Reconciler does not guess. When it detects two opposing directives, it treats them as a compiler error: it isolates the conflict, quotes the exact sentences from the client&apos;s inputs, and drafts a precise clarification question you can paste back into your client thread.
        </p>
      </section>

      {/* 4. Grounded Evidence */}
      <section className="space-y-4 pt-4 border-t border-white/[0.06]">
        <h2 className="text-xl sm:text-2xl font-sans font-semibold text-zinc-100 flex items-center gap-2">
          <Quote className="w-5 h-5 text-emerald-400" aria-hidden="true" />
          <span>Grounded Evidence Protects Scope</span>
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-zinc-300">
          Every requirement and conflict flagged by the Reconciler is grounded in verbatim quote citations. This provides tangible benefits during project delivery:
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div className="p-4 rounded-xl bg-[#0e1014] border border-white/[0.06] space-y-2">
            <h3 className="font-sans font-semibold text-sm text-zinc-100 flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-400" />
              <span>Scope Creep Defense</span>
            </h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              When a client asks &ldquo;Why wasn&apos;t feature X built?&rdquo;, you have an immutable brief citing their subsequent message where they requested it be deprioritized.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#0e1014] border border-white/[0.06] space-y-2">
            <h3 className="font-sans font-semibold text-sm text-zinc-100 flex items-center gap-2">
              <Clock className="w-4 h-4 text-emerald-400" />
              <span>Faster Turnarounds</span>
            </h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Eliminate the 45-minute re-reading ritual at the start of every sprint. Paste new feedback, compile the diff, and start building immediately.
            </p>
          </div>
        </div>
      </section>
    </InformationalPageLayout>
  );
}
