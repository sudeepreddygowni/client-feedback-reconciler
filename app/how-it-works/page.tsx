import React from "react";
import type { Metadata } from "next";
import { InformationalPageLayout } from "@/components/InformationalPageLayout";
import { Workflow, Cpu, Layers, GitMerge, FileCheck2, DatabaseZap } from "lucide-react";

export const metadata: Metadata = {
  title: "How It Works | Client Feedback Reconciler",
  description: "The 5-stage reconciliation engine architecture: Collect, Understand, Reconcile, Review, and Act.",
};

const STAGES = [
  {
    step: "01",
    name: "Collect",
    tagline: "Ingestion & Boundary Validation",
    icon: Layers,
    description:
      "Ingests up to 25,000 characters of raw unstructured feedback alongside optional context documents and probed media attachments. Performs input sanitization, word counting, and payload integrity checks.",
    details: [
      "Strict payload ceiling enforcement (25,000 chars, max 10 attachments)",
      "Attachment classification: text extraction vs media context probing",
      "Draft autosaving to browser localStorage with instant undo",
    ],
  },
  {
    step: "02",
    name: "Understand",
    tagline: "Semantic Chunking & Entity Parsing",
    icon: Cpu,
    description:
      "The language model breaks multiline streams into discrete feedback units, extracting the speaker's core intent, affected domain (UI, layout, copy, API, performance), and implicit urgency.",
    details: [
      "Domain and topic fingerprinting without fabricating missing facts",
      "Timestamp & message sequence ordering across scattered channels",
      "Contextual task headline generation for realtime progress tracking",
    ],
  },
  {
    step: "03",
    name: "Reconcile",
    tagline: "Cross-Statement Relational Matrix",
    icon: GitMerge,
    description:
      "The relational engine compares all extracted units against each other in an N-to-N matrix to detect contradictions, merge duplicate requests, and flag earlier instructions that were superseded.",
    details: [
      "Direct contradiction identification with opposing requirement pairing",
      "Duplicate cluster consolidation preserving all original mentions",
      "Temporal supersession identification (e.g. late changes overriding early drafts)",
    ],
  },
  {
    step: "04",
    name: "Review",
    tagline: "Uncertainty Highlighting & Evidence Grounding",
    icon: FileCheck2,
    description:
      "Identifies ambiguous phrases ('make it pop', 'clean it up') and formulates actionable, professionally phrased clarification questions paired with verbatim source quotes.",
    details: [
      "Every conflict and requirement is bound to verbatim source quotes",
      "Drafts ready-to-copy client clarification questions",
      "Flags missing assets, missing credentials, or unstated specifications",
    ],
  },
  {
    step: "05",
    name: "Act",
    tagline: "Structured Brief & Actionable Checklist",
    icon: Workflow,
    description:
      "Synthesizes findings into an executive revision brief. Categorizes tasks into Confirmed Changes, Conflicts for Review, Ambiguities, and Superseded Items.",
    details: [
      "One-click formatted Markdown export for GitHub Issues, Linear, or Jira",
      "Printable revision brief layout for client review meetings",
      "Actionable developer checklist with grounded rationale",
    ],
  },
];

export default function HowItWorksPage() {
  return (
    <InformationalPageLayout
      category="Architecture"
      title="How the Reconciliation Engine Works"
      subtitle="A deterministic, grounded 5-stage compilation pipeline that turns messy client chatter into verified technical specs."
      readTime="6 min read"
    >
      {/* 1. Visual Workflow Timeline */}
      <section className="space-y-6">
        <h2 className="text-xl sm:text-2xl font-display font-semibold text-[#101C3B] dark:text-[#F2F0EA] flex items-center gap-2">
          <Workflow className="w-5 h-5 text-[#2146E8] dark:text-[#3B62FF]" aria-hidden="true" />
          <span>The 5-Stage Lifecycle</span>
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-[#475467] dark:text-[#A7A49C]">
          Unlike conversational chatbots that generate freeform prose, Client Feedback Reconciler executes a disciplined, multi-phase compiler pipeline:
        </p>

        {/* Visual Pipeline Bar */}
        <div className="grid grid-cols-5 gap-1.5 sm:gap-2 p-2 bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] shadow-sm rounded-xl text-center font-mono text-[11px] sm:text-xs">
          <div className="p-2 rounded bg-[#F0EEF9] dark:bg-[#252522] text-[#2146E8] dark:text-[#90B0FF] border border-[#2146E8]/20 dark:border-[#3B62FF]/30">
            <span className="block font-bold">01</span>
            <span className="truncate">Collect</span>
          </div>
          <div className="p-2 rounded bg-[#F0EEF9] dark:bg-[#252522] text-[#2146E8] dark:text-[#90B0FF] border border-[#2146E8]/20 dark:border-[#3B62FF]/30">
            <span className="block font-bold">02</span>
            <span className="truncate">Understand</span>
          </div>
          <div className="p-2 rounded bg-[#F0EEF9] dark:bg-[#252522] text-[#2146E8] dark:text-[#90B0FF] border border-[#2146E8]/20 dark:border-[#3B62FF]/30">
            <span className="block font-bold">03</span>
            <span className="truncate">Reconcile</span>
          </div>
          <div className="p-2 rounded bg-[#F0EEF9] dark:bg-[#252522] text-[#2146E8] dark:text-[#90B0FF] border border-[#2146E8]/20 dark:border-[#3B62FF]/30">
            <span className="block font-bold">04</span>
            <span className="truncate">Review</span>
          </div>
          <div className="p-2 rounded bg-[#F0EEF9] dark:bg-[#252522] text-[#2146E8] dark:text-[#90B0FF] border border-[#2146E8]/20 dark:border-[#3B62FF]/30">
            <span className="block font-bold">05</span>
            <span className="truncate">Act</span>
          </div>
        </div>

        {/* Detailed Stage Cards */}
        <div className="space-y-4 pt-2">
          {STAGES.map((s) => {
            const Icon = s.icon;
            return (
              <div
                key={s.step}
                className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] shadow-sm space-y-3 hover:border-[#2146E8]/40 dark:hover:border-[#3B62FF]/40 transition-colors"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#F0EEF9] dark:bg-[#252522] border border-[#2146E8]/20 dark:border-[#3B62FF]/30 text-[#2146E8] dark:text-[#90B0FF] font-mono text-xs font-bold">
                      {s.step}
                    </span>
                    <div>
                      <h3 className="font-display font-bold text-base sm:text-lg text-[#101C3B] dark:text-[#F2F0EA]">
                        {s.name}
                      </h3>
                      <span className="font-mono text-xs text-[#5A6578] dark:text-[#A7A49C]">{s.tagline}</span>
                    </div>
                  </div>
                  <Icon className="w-5 h-5 text-[#5A6578] dark:text-[#A7A49C] shrink-0 mt-1" aria-hidden="true" />
                </div>

                <p className="text-xs sm:text-sm text-[#475467] dark:text-[#D5D3CC] leading-relaxed">
                  {s.description}
                </p>

                <div className="pt-2 border-t border-[#E5E3DC] dark:border-white/[0.08]">
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono text-[#5A6578] dark:text-[#A7A49C]">
                    {s.details.map((detail, idx) => (
                      <li key={idx} className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#2146E8] dark:bg-[#3B62FF]" aria-hidden="true" />
                        <span>{detail}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. Multi-Model Failover Architecture */}
      <section className="space-y-4 pt-6 border-t border-[#E5E3DC] dark:border-white/[0.08]">
        <h2 className="text-xl sm:text-2xl font-display font-semibold text-[#101C3B] dark:text-[#F2F0EA] flex items-center gap-2">
          <DatabaseZap className="w-5 h-5 text-[#2146E8] dark:text-[#3B62FF]" aria-hidden="true" />
          <span>Multi-Model Resilience Architecture</span>
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-[#475467] dark:text-[#A7A49C]">
          The reconciler implements an automated model candidate cascade powered by Google Gemini. If quota pressure or transient latency occurs, the system fails over transparently without dropping user input:
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          <div className="p-4 rounded-xl bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] shadow-sm space-y-2">
            <span className="font-mono text-xs text-[#2146E8] dark:text-[#90B0FF] font-semibold uppercase">
              Primary Fast Tier
            </span>
            <h3 className="font-display font-semibold text-sm text-[#101C3B] dark:text-[#F2F0EA]">Gemini Flash-Lite</h3>
            <p className="text-xs text-[#475467] dark:text-[#D5D3CC] leading-relaxed">
              Configured default primary model (<code>gemini-flash-lite-latest</code>) for rapid relational parsing and real-time streaming feedback within strict serverless time budgets.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] shadow-sm space-y-2">
            <span className="font-mono text-xs text-[#0284C7] dark:text-[#38BDF8] font-semibold uppercase">
              Resilient Fallback Tier
            </span>
            <h3 className="font-display font-semibold text-sm text-[#101C3B] dark:text-[#F2F0EA]">Gemini 3.1 Flash-Lite</h3>
            <p className="text-xs text-[#475467] dark:text-[#D5D3CC] leading-relaxed">
              Verified fast fallback candidate (<code>gemini-3.1-flash-lite</code>) invoked automatically by the failover cascade if the primary endpoint experiences transient latency or quota throttling.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] shadow-sm space-y-2">
            <span className="font-mono text-xs text-[#7C3AED] dark:text-[#A78BFA] font-semibold uppercase">
              High-Capacity Tier
            </span>
            <h3 className="font-display font-semibold text-sm text-[#101C3B] dark:text-[#F2F0EA]">Gemini Flash</h3>
            <p className="text-xs text-[#475467] dark:text-[#D5D3CC] leading-relaxed">
              High-capacity candidate (<code>gemini-3.6-flash</code> / <code>gemini-flash-latest</code>) selectable in the workspace registry for deeper cross-document synthesis.
            </p>
          </div>
        </div>
      </section>
    </InformationalPageLayout>
  );
}
