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
    a: "No. The system contains zero external databases, user tracking tables, or telemetry collectors. Data handling is partitioned into four clear stages:\n\n1. Browser-Local Persistence: Working drafts and reconciliation results reside in your browser's origin-scoped localStorage. No application database or user account is used; however, browser storage is local to your device profile and does not by itself guarantee compliance with external NDAs or physical device security.\n\n2. Temporary Server Processing: When you initiate reconciliation, your feedback is transmitted over encrypted HTTPS to our Next.js API route solely for payload validation, delimiter sanitization, and streaming coordination. It is processed in memory and never written to disk or a database.\n\n3. Model-Provider Processing: Prompt and feedback text are transmitted ephemerally to Google's Gemini API for inference. Processing and retention by Google are governed by Google's API terms of service and applicable developer account settings. The application itself does not request model training or persist data on the provider.\n\n4. Operational Logging: To monitor service availability and defend against abuse, serverless runtime logs record operational diagnostic metadata (request IDs, execution latencies, token counters, error codes, and in-memory rate-limiting counters). We do not deliberately log raw client text in application logs, though serverless hosting platforms and network proxies may retain standard HTTP access logs per their respective retention policies.",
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
    a: "The reconciler is powered by Google Gemini multimodal models, primarily utilizing ultra-low-latency Gemini Flash-Lite (gemini-flash-lite-latest) to maintain rapid streaming within strict serverless execution budgets. The runtime configuration includes an automated candidate cascade with Gemini 3.1 Flash-Lite as fast fallback, alongside selectable options like Gemini Flash. If a chosen model experiences transient quota exhaustion or latency spikes, the server transparently falls back to an available candidate to prevent workflow disruption.",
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
              className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] shadow-sm space-y-3"
            >
              <div className="flex items-start gap-3.5">
                <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#F0EEF9] dark:bg-[#252522] border border-[#2146E8]/20 dark:border-[#3B62FF]/30 text-[#2146E8] dark:text-[#90B0FF] shrink-0 mt-0.5">
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </div>
                <h2 className="text-base sm:text-lg font-display font-semibold text-[#101C3B] dark:text-[#F2F0EA] leading-snug">
                  {faq.q}
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-[#475467] dark:text-[#D5D3CC] leading-relaxed pl-11 whitespace-pre-line">
                {faq.a}
              </p>
            </div>
          );
        })}
      </div>
    </InformationalPageLayout>
  );
}
