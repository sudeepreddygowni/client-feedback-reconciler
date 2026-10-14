import React from "react";
import type { Metadata } from "next";
import { InformationalPageLayout } from "@/components/InformationalPageLayout";
import { HelpCircle, Shield, Lock, FileCode2, Scale, SlidersHorizontal, Share2 } from "lucide-react";

export const metadata: Metadata = {
  title: "Frequently Asked Questions | Client Feedback Reconciler",
  description: "Factual, technically grounded answers regarding privacy, data storage, AI models, and operational limits.",
};

const FAQS = [
  {
    icon: Lock,
    q: "Does this tool store my client's confidential messages in an external database?",
    a: "No. The system contains zero external databases, user tracking tables, or telemetry collectors. Feedback entered into the workspace is sent ephemerally to the Next.js /api/reconcile route and streamed directly to the Google Gemini API. Your working drafts and analysis results reside solely in your browser's private localStorage.",
  },
  {
    icon: FileCode2,
    q: "Does the AI automatically rewrite my source code or commit changes?",
    a: "No. Client Feedback Reconciler is an analytical compiler and conflict detector, not an autonomous coding agent. It analyzes client requests to produce a human-verifiable brief with exact quote citations. It never opens your IDE, touches files, or commits code.",
  },
  {
    icon: Scale,
    q: "What happens when two client messages directly contradict each other?",
    a: "The reconciler never silently chooses a winner or hallucinates a compromise. Instead, it pairs the conflicting statements side-by-side in the 'Conflicts for Review' section, cites the exact quotes from each message, and generates a polite, professional clarification question that you can send back to the client to confirm their true intent.",
  },
  {
    icon: SlidersHorizontal,
    q: "What are the input character and attachment limits?",
    a: "The feedback input requires a minimum of 10 characters and allows up to 25,000 characters per analysis run. You can attach up to 10 context files (including text, markdown, source code, images, and audio files) with an aggregate file ceiling of 25 MB.",
  },
  {
    icon: Shield,
    q: "Which AI models are supported and how does failover work?",
    a: "The reconciler is built on Google Gemini 2.5 Flash, Gemini 2.5 Flash-Lite, and Gemini 2.5 Pro. Users can manually select their preferred model via the workspace dropdown. If a chosen model experiences transient quota exhaustion or network timeouts, the server's authoritative candidate cascade transparently falls back to an available candidate to prevent workflow disruption.",
  },
  {
    icon: Share2,
    q: "How can I export or share the reconciled revision brief?",
    a: "The workspace results screen provides a one-click 'Copy Markdown' button formatted with GitHub Flavored Markdown (compatible with Linear, Jira, GitHub Issues, and Notion), as well as a clean print-optimized layout for PDF generation.",
  },
];

export default function FAQPage() {
  return (
    <InformationalPageLayout
      category="Technical FAQ"
      title="Frequently Asked Questions"
      subtitle="Factual, architecture-grounded answers about data security, model execution, and compiler mechanics."
      readTime="4 min read"
    >
      <div className="space-y-6">
        {FAQS.map((faq, idx) => {
          const Icon = faq.icon;
          return (
            <div
              key={idx}
              className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#0E172F] border border-[#E5E3DC] dark:border-white/10 shadow-sm space-y-3"
            >
              <div className="flex items-start gap-3.5">
                <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#F0EEF9] dark:bg-[#1E3168]/60 border border-[#2146E8]/20 dark:border-[#3B62FF]/30 text-[#2146E8] dark:text-[#90B0FF] shrink-0 mt-0.5">
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </div>
                <h2 className="text-base sm:text-lg font-display font-semibold text-[#101C3B] dark:text-[#F7F6F2] leading-snug">
                  {faq.q}
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-[#475467] dark:text-[#CBD5E1] leading-relaxed pl-11">
                {faq.a}
              </p>
            </div>
          );
        })}
      </div>
    </InformationalPageLayout>
  );
}
