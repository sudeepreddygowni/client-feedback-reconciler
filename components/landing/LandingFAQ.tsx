import React from "react";

export const REPOSITORY_FAQS = [
  {
    q: "Does this tool store my client's confidential messages in an external database?",
    a: "No. The system contains zero external databases, user tracking tables, or telemetry collectors. Data handling is partitioned into four clear stages:\n\n1. Browser-Local Persistence: Working drafts and reconciliation results reside in your browser's origin-scoped localStorage. No application database or user account is used; however, browser storage is local to your device profile and does not by itself guarantee compliance with external NDAs or physical device security.\n\n2. Temporary Server Processing: When you initiate reconciliation, your feedback is transmitted over encrypted HTTPS to our Next.js API route solely for payload validation, delimiter sanitization, and streaming coordination. It is processed in memory and never written to disk or a database.\n\n3. Model-Provider Processing: Prompt and feedback text are transmitted ephemerally to Google's Gemini API for inference. Processing and retention by Google are governed by Google's API terms of service and applicable developer account settings. The application itself does not request model training or persist data on the provider.\n\n4. Operational Logging: To monitor service availability and defend against abuse, serverless runtime logs record operational diagnostic metadata (request IDs, execution latencies, token counters, error codes, and in-memory rate-limiting counters). We do not deliberately log raw client text in application logs, though serverless hosting platforms and network proxies may retain standard HTTP access logs per their respective retention policies.",
  },
  {
    q: "What happens when two client messages directly contradict each other?",
    a: "The reconciler never silently chooses a winner or hallucinates a compromise. Instead, it pairs the conflicting statements side-by-side in the Conflicts view, cites the exact quotes from each message, and generates a polite, neutral clarification question that you can send back to the client to confirm their true intent.",
  },
  {
    q: "Does the AI automatically rewrite my source code or commit changes?",
    a: "No. Client Feedback Reconciler is an analytical compiler and conflict detector, not an autonomous coding agent. It analyzes client requests to produce a human-verifiable brief with exact quote citations. It never opens your IDE, touches files, or commits code.",
  },
  {
    q: "What are the input character and attachment limits?",
    a: "The feedback input requires a minimum of 10 characters and allows up to 25,000 characters per analysis run. You can attach up to 10 context files (including text, markdown, CSV, JSON, PDF, images, and audio files) with an aggregate file ceiling of 25 MB.",
  },
  {
    q: "Which AI models are supported and how does failover work?",
    a: "The reconciler is powered by Google Gemini models, primarily utilizing ultra-low-latency Gemini Flash-Lite (gemini-flash-lite-latest) to maintain rapid streaming within strict serverless execution budgets. The runtime configuration includes an automated candidate cascade with Gemini 3.1 Flash-Lite as fast fallback, alongside selectable options like Gemini 3.6 Flash and Gemini Flash. If a chosen model experiences transient quota exhaustion or latency spikes, the server transparently falls back to an available candidate to prevent workflow disruption.",
  },
  {
    q: "How can I export or share the reconciled revision brief?",
    a: "The workspace results screen provides a Markdown preview, one-click Copy, .md file download, and a Client Email Draft with optional Gmail Web Compose handoff (never auto-sent, with recipient intentionally omitted so you stay in control).",
  },
];

export const LandingFAQ: React.FC = () => {
  return (
    <section className="sec" id="faq">
      <div className="wrap">
        <div className="hd">
          <h2 className="reconciler-h2">Questions.</h2>
          <p>What this tool does and doesn&rsquo;t do.</p>
        </div>

        <div className="faq-list">
          {REPOSITORY_FAQS.map((item) => (
            <details key={item.q}>
              <summary>
                <span>{item.q}</span>
                <i aria-hidden="true" />
              </summary>
              <div className="a">{item.a}</div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
};
