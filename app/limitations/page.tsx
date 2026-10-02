import React from "react";
import type { Metadata } from "next";
import { InformationalPageLayout } from "@/components/InformationalPageLayout";
import { AlertCircle, ShieldAlert, Cpu, Eye, Compass, CheckCircle2 } from "lucide-react";

export const metadata: Metadata = {
  title: "Limitations & Principles | Client Feedback Reconciler",
  description: "Architectural boundaries, AI fallibility, and the non-negotiable human-in-the-loop review principle.",
};

export default function LimitationsPage() {
  return (
    <InformationalPageLayout
      category="Guiding Principles"
      title="Limitations & Principles"
      subtitle="Architectural constraints, model fallibility rules, and our non-negotiable supervisory philosophy."
      readTime="5 min read"
    >
      {/* 1. Human-in-the-Loop Supervisory Philosophy */}
      <section className="space-y-4">
        <h2 className="text-xl sm:text-2xl font-sans font-semibold text-zinc-100 flex items-center gap-2">
          <Eye className="w-5 h-5 text-emerald-400" aria-hidden="true" />
          <span>The Non-Negotiable Human Review Principle</span>
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-zinc-300">
          Large language models are probabilistic inference engines. While extraordinary at semantic synthesis and cross-document comparison, they can misinterpret colloquial sarcasm, domain-specific vernacular, or unspoken organizational context.
        </p>
        <div className="p-5 rounded-xl bg-[#0f1115] border border-emerald-500/20 space-y-2">
          <span className="font-mono text-xs uppercase tracking-wider text-emerald-400 font-semibold">
            Supervisory Guardrail
          </span>
          <p className="font-sans text-sm text-zinc-200 leading-relaxed">
            The Reconciler will never execute changes autonomously or act as an unchecked surrogate for the freelancer. Its sole objective is to illuminate tensions, surface source evidence, and present actionable questions so you make the final informed determination.
          </p>
        </div>
      </section>

      {/* 2. Detected Conflicts vs Confirmed Truth */}
      <section className="space-y-4 pt-4 border-t border-white/[0.06]">
        <h2 className="text-xl sm:text-2xl font-sans font-semibold text-zinc-100 flex items-center gap-2">
          <Compass className="w-5 h-5 text-amber-400" aria-hidden="true" />
          <span>Detected Conflicts vs. Confirmed Intent</span>
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-zinc-300">
          When the engine marks a pair of sentences as contradictory, it is raising a flag for human inspection, not rendering an irrevocable verdict.
        </p>
        <div className="space-y-3 text-xs sm:text-sm text-zinc-300 font-mono">
          <div className="p-4 rounded-xl bg-[#0e1014] border border-white/[0.06] space-y-1.5">
            <span className="text-emerald-400 font-bold">Case A: Genuine Contradiction</span>
            <p className="text-zinc-400 font-sans">
              &ldquo;Change button to green&rdquo; vs &ldquo;Keep button navy blue&rdquo;. Requires a clarification question to the client before writing code.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#0e1014] border border-white/[0.06] space-y-1.5">
            <span className="text-amber-400 font-bold">Case B: Conditional Branching</span>
            <p className="text-zinc-400 font-sans">
              &ldquo;Show the banner on desktop, but hide it on mobile&rdquo;. May trigger a false tension if phrasing is fragmented; human review instantly confirms this is valid responsive logic rather than a true conflict.
            </p>
          </div>
        </div>
      </section>

      {/* 3. Explicit MVP Boundaries */}
      <section className="space-y-4 pt-4 border-t border-white/[0.06]">
        <h2 className="text-xl sm:text-2xl font-sans font-semibold text-zinc-100 flex items-center gap-2">
          <Cpu className="w-5 h-5 text-emerald-400" aria-hidden="true" />
          <span>Technical MVP Boundaries</span>
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-zinc-300">
          To maintain strict privacy and high reliability within the YIIC 8.0 contest scope, the following constraints are active:
        </p>

        <ul className="space-y-3 pt-2 text-xs sm:text-sm text-zinc-300">
          <li className="flex items-start gap-3 p-3.5 rounded-xl bg-[#0e1014] border border-white/[0.06]">
            <span className="font-mono text-emerald-400 font-bold">01.</span>
            <div>
              <strong className="text-zinc-100">25,000 Character Input Limit:</strong> Large enough for 10-15 pages of chat exports or email threads. For larger corpora, analyze in sequential thematic batches.
            </div>
          </li>
          <li className="flex items-start gap-3 p-3.5 rounded-xl bg-[#0e1014] border border-white/[0.06]">
            <span className="font-mono text-emerald-400 font-bold">02.</span>
            <div>
              <strong className="text-zinc-100">Attachment Metadata Probing:</strong> Text, markdown, and code files are extracted directly into the analysis prompt. Audio and video attachments are inspected for container metadata (duration, codec, channels) via server probes, but speech-to-text audio transcription is not bundled in this MVP.
            </div>
          </li>
          <li className="flex items-start gap-3 p-3.5 rounded-xl bg-[#0e1014] border border-white/[0.06]">
            <span className="font-mono text-emerald-400 font-bold">03.</span>
            <div>
              <strong className="text-zinc-100">Client-First Persistence:</strong> No user accounts or backend databases. Clearing your browser cache or opening an incognito session clears your stored brief. Export to Markdown for permanent archival.
            </div>
          </li>
          <li className="flex items-start gap-3 p-3.5 rounded-xl bg-[#0e1014] border border-white/[0.06]">
            <span className="font-mono text-emerald-400 font-bold">04.</span>
            <div>
              <strong className="text-zinc-100">No External Tool Mutating:</strong> The reconciler does not write directly to Jira, Linear, or GitHub APIs automatically; it provides formatted copyable Markdown briefs so you review before posting.
            </div>
          </li>
        </ul>
      </section>
    </InformationalPageLayout>
  );
}
