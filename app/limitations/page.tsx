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
        <h2 className="text-xl sm:text-2xl font-display font-semibold text-[#101C3B] dark:text-[#F2F0EA] flex items-center gap-2">
          <Eye className="w-5 h-5 text-[#2146E8] dark:text-[#3B62FF]" aria-hidden="true" />
          <span>The Non-Negotiable Human Review Principle</span>
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-[#475467] dark:text-[#A7A49C]">
          Large language models are probabilistic inference engines. While extraordinary at semantic synthesis and cross-document comparison, they can misinterpret colloquial sarcasm, domain-specific vernacular, or unspoken organizational context.
        </p>
        <div className="p-5 rounded-xl bg-[#F0EEF9] dark:bg-[#252522] border border-[#2146E8]/20 dark:border-[#3B62FF]/30 space-y-2">
          <span className="font-mono text-xs uppercase tracking-wider text-[#2146E8] dark:text-[#90B0FF] font-semibold">
            Supervisory Guardrail
          </span>
          <p className="font-sans text-sm text-[#101C3B] dark:text-[#F2F0EA] leading-relaxed">
            The Reconciler will never execute changes autonomously or act as an unchecked surrogate for the freelancer. Its sole objective is to illuminate tensions, surface source evidence, and present actionable questions so you make the final informed determination.
          </p>
        </div>
      </section>

      {/* 2. Detected Conflicts vs Confirmed Truth */}
      <section className="space-y-4 pt-4 border-t border-[#E5E3DC] dark:border-white/[0.08]">
        <h2 className="text-xl sm:text-2xl font-display font-semibold text-[#101C3B] dark:text-[#F2F0EA] flex items-center gap-2">
          <Compass className="w-5 h-5 text-[#E7A53D]" aria-hidden="true" />
          <span>Detected Conflicts vs. Confirmed Intent</span>
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-[#475467] dark:text-[#A7A49C]">
          When the engine marks a pair of sentences as contradictory, it is raising a flag for human inspection, not rendering an irrevocable verdict.
        </p>
        <div className="space-y-3 text-xs sm:text-sm font-mono">
          <div className="p-4 rounded-xl bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] shadow-sm space-y-1.5">
            <span className="text-[#2146E8] dark:text-[#3B62FF] font-bold">Case A: Genuine Contradiction</span>
            <p className="text-[#475467] dark:text-[#D5D3CC] font-sans">
              &ldquo;Change button to green&rdquo; vs &ldquo;Keep button navy blue&rdquo;. Requires a clarification question to the client before writing code.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] shadow-sm space-y-1.5">
            <span className="text-[#E7A53D] font-bold">Case B: Conditional Branching</span>
            <p className="text-[#475467] dark:text-[#D5D3CC] font-sans">
              &ldquo;Show the banner on desktop, but hide it on mobile&rdquo;. May trigger a false tension if phrasing is fragmented; human review instantly confirms this is valid responsive logic rather than a true conflict.
            </p>
          </div>
        </div>
      </section>

      {/* 3. Explicit MVP Boundaries */}
      <section className="space-y-4 pt-4 border-t border-[#E5E3DC] dark:border-white/[0.08]">
        <h2 className="text-xl sm:text-2xl font-display font-semibold text-[#101C3B] dark:text-[#F2F0EA] flex items-center gap-2">
          <Cpu className="w-5 h-5 text-[#2146E8] dark:text-[#3B62FF]" aria-hidden="true" />
          <span>Technical MVP Boundaries</span>
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-[#475467] dark:text-[#A7A49C]">
          To maintain strict privacy and high reliability within the YIIC 8.0 contest scope, the following constraints are active:
        </p>

        <ul className="space-y-3 pt-2 text-xs sm:text-sm text-[#475467] dark:text-[#D5D3CC]">
          <li className="flex items-start gap-3 p-3.5 rounded-xl bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] shadow-sm">
            <span className="font-mono text-[#2146E8] dark:text-[#3B62FF] font-bold">01.</span>
            <div>
              <strong className="text-[#101C3B] dark:text-[#F2F0EA]">25,000 Character Input Limit & 25 MB Attachments:</strong> Ingests up to 25,000 characters of raw multiline text and up to 10 context files with an aggregate size ceiling of 25 MB.
            </div>
          </li>
          <li className="flex items-start gap-3 p-3.5 rounded-xl bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] shadow-sm">
            <span className="font-mono text-[#2146E8] dark:text-[#3B62FF] font-bold">02.</span>
            <div>
              <strong className="text-[#101C3B] dark:text-[#F2F0EA]">Attachment Metadata Probing:</strong> Text, markdown, and code files are extracted directly into the analysis prompt. Audio and video attachments are inspected for container metadata (duration, codec, channels) via server probes; speech-to-text audio transcription is not bundled in this MVP.
            </div>
          </li>
          <li className="flex items-start gap-3 p-3.5 rounded-xl bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] shadow-sm">
            <span className="font-mono text-[#2146E8] dark:text-[#3B62FF] font-bold">03.</span>
            <div>
              <strong className="text-[#101C3B] dark:text-[#F2F0EA]">Browser-Local Persistence:</strong> No user accounts or backend databases. Data resides in your browser's localStorage. While this eliminates central database breach risks, browser storage is local to your device profile and does not by itself guarantee compliance with external NDAs or physical device security; export to Markdown for permanent archival.
            </div>
          </li>
          <li className="flex items-start gap-3 p-3.5 rounded-xl bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] shadow-sm">
            <span className="font-mono text-[#2146E8] dark:text-[#3B62FF] font-bold">04.</span>
            <div>
              <strong className="text-[#101C3B] dark:text-[#F2F0EA]">Serverless Streaming & Heartbeats:</strong> Server-Sent Events keep-alive heartbeats mitigate intermediate proxy and gateway idle timeouts during multi-step inference, but cannot eliminate client-side network dropouts or platform-level hard execution limits.
            </div>
          </li>
          <li className="flex items-start gap-3 p-3.5 rounded-xl bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] shadow-sm">
            <span className="font-mono text-[#2146E8] dark:text-[#3B62FF] font-bold">05.</span>
            <div>
              <strong className="text-[#101C3B] dark:text-[#F2F0EA]">Per-Instance Rate Limiting:</strong> In-memory sliding-window rate limiting operates per serverless execution instance to mitigate rapid burst loops, but in a distributed multi-instance deployment, rate limits are not shared across serverless instances without centralized state.
            </div>
          </li>
          <li className="flex items-start gap-3 p-3.5 rounded-xl bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] shadow-sm">
            <span className="font-mono text-[#2146E8] dark:text-[#3B62FF] font-bold">06.</span>
            <div>
              <strong className="text-[#101C3B] dark:text-[#F2F0EA]">No External Tool Mutating:</strong> The reconciler does not write directly to Jira, Linear, or GitHub APIs automatically; it provides formatted copyable Markdown briefs so you review before posting.
            </div>
          </li>
          <li className="flex items-start gap-3 p-3.5 rounded-xl bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] shadow-sm">
            <span className="font-mono text-[#2146E8] dark:text-[#3B62FF] font-bold">07.</span>
            <div>
              <strong className="text-[#101C3B] dark:text-[#F2F0EA]">Upstream Provider Boundaries:</strong> AI analysis is executed via Google's Gemini API endpoints. Processing, logging, and data retention by the upstream AI provider and serverless cloud host are governed by their respective API terms and account tiers.
            </div>
          </li>
        </ul>
      </section>
    </InformationalPageLayout>
  );
}
