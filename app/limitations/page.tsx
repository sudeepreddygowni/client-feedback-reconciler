import React from "react";
import type { Metadata } from "next";
import { InformationalPageLayout } from "@/components/InformationalPageLayout";

export const metadata: Metadata = {
  title: "Limitations & Principles | Client Feedback Reconciler",
  description:
    "Architectural boundaries, AI fallibility, and the non-negotiable human-in-the-loop review principle.",
};

export default function LimitationsPage() {
  return (
    <InformationalPageLayout
      category="Guiding Principles"
      title="Limitations & Principles"
      subtitle="Architectural constraints, model fallibility rules, and our non-negotiable supervisory philosophy."
      readTime="5 min read"
    >
      <section>
        <h2>The Non-Negotiable Human Review Principle</h2>
        <p>
          Large language models are probabilistic inference engines. While extraordinary at semantic synthesis and cross-document comparison, they can misinterpret colloquial sarcasm, domain-specific vernacular, or unspoken organizational context.
        </p>
        <div className="ask">
          <span className="qs">Supervisory Guardrail</span>
          The Reconciler will never execute changes autonomously or act as an unchecked surrogate for the freelancer. Its sole objective is to illuminate tensions, surface source evidence, and present actionable questions so you make the final informed determination.
        </div>
      </section>

      <section>
        <h2>Detected Conflicts vs. Confirmed Intent</h2>
        <p>
          When the engine marks a pair of sentences as contradictory, it is raising a flag for human inspection, not rendering an irrevocable verdict.
        </p>
        <div style={{ display: "grid", gap: 12, marginTop: 12 }}>
          <div className="card" style={{ marginBottom: 0 }}>
            <span className="qs">Case A: Genuine Contradiction</span>
            <p className="mut" style={{ marginBottom: 0 }}>
              &ldquo;Change button to green&rdquo; vs &ldquo;Keep button navy blue&rdquo;. Requires a clarification question to the client before writing code.
            </p>
          </div>
          <div className="card" style={{ marginBottom: 0 }}>
            <span className="qs">Case B: Conditional Branching</span>
            <p className="mut" style={{ marginBottom: 0 }}>
              &ldquo;Show the banner on desktop, but hide it on mobile&rdquo;. May trigger a false tension if phrasing is fragmented; human review instantly confirms this is valid responsive logic rather than a true conflict.
            </p>
          </div>
        </div>
      </section>

      <section>
        <h2>Technical MVP Boundaries</h2>
        <p>
          To maintain strict privacy and high reliability within the YIIC 8.0 contest scope, the following constraints are active:
        </p>
        <div style={{ display: "grid", gap: 12, marginTop: 12 }}>
          <div className="card" style={{ marginBottom: 0 }}>
            <span className="qs">01.</span>
            <strong>25,000 Character Input Limit &amp; 25 MB Attachments:</strong> Ingests up to 25,000 characters of raw multiline text and up to 10 context files with an aggregate size ceiling of 25 MB.
          </div>
          <div className="card" style={{ marginBottom: 0 }}>
            <span className="qs">02.</span>
            <strong>Attachment Metadata Probing:</strong> Text, markdown, and code files are extracted directly into the analysis prompt. Audio and video attachments are inspected for container metadata (duration, codec, channels) via server probes; speech-to-text audio transcription is not bundled in this MVP.
          </div>
          <div className="card" style={{ marginBottom: 0 }}>
            <span className="qs">03.</span>
            <strong>Browser-Local Persistence:</strong> No user accounts or backend databases. Data resides in your browser&apos;s localStorage. While this eliminates central database breach risks, browser storage is local to your device profile and does not by itself guarantee compliance with external NDAs or physical device security; export to Markdown for permanent archival.
          </div>
          <div className="card" style={{ marginBottom: 0 }}>
            <span className="qs">04.</span>
            <strong>{"Serverless Streaming & Heartbeats:"}</strong> Server-Sent Events keep-alive heartbeats mitigate intermediate proxy and gateway idle timeouts during multi-step inference, but cannot eliminate client-side network dropouts or platform-level hard execution limits.
          </div>
          <div className="card" style={{ marginBottom: 0 }}>
            <span className="qs">05.</span>
            <strong>Per-Instance Rate Limiting:</strong> In-memory sliding-window rate limiting operates per serverless execution instance to mitigate rapid burst loops, but in a distributed multi-instance deployment, rate limits are not shared across serverless instances without centralized state.
          </div>
          <div className="card" style={{ marginBottom: 0 }}>
            <span className="qs">06.</span>
            <strong>No External Tool Mutating:</strong> The reconciler does not write directly to Jira, Linear, or GitHub APIs automatically; it provides formatted copyable Markdown briefs so you review before posting.
          </div>
          <div className="card" style={{ marginBottom: 0 }}>
            <span className="qs">07.</span>
            <strong>Upstream Provider Boundaries:</strong> AI analysis is executed via Google&apos;s Gemini API endpoints. Processing, logging, and data retention by the upstream AI provider and serverless cloud host are governed by their respective API terms and account tiers.
          </div>
        </div>
      </section>
    </InformationalPageLayout>
  );
}
