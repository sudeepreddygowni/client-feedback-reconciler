import React from "react";
import type { Metadata } from "next";
import { InformationalPageLayout } from "@/components/InformationalPageLayout";

export const metadata: Metadata = {
  title: "How It Works | Client Feedback Reconciler",
  description:
    "The 5-stage reconciliation engine architecture: Collect, Understand, Reconcile, Review, and Act.",
};

const STAGES = [
  {
    step: "01",
    name: "Collect",
    tagline: "Ingestion & Boundary Validation",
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
      <section>
        <h2>The 5-Stage Lifecycle</h2>
        <p>
          Unlike conversational chatbots that generate freeform prose, Client Feedback Reconciler executes a disciplined, multi-phase compiler pipeline:
        </p>

        <div style={{ display: "grid", gap: 14, marginTop: 20 }}>
          {STAGES.map((s) => (
            <div key={s.step} className="card" style={{ marginBottom: 0 }}>
              <span className="qs">
                {s.step} &middot; {s.tagline}
              </span>
              <h3>{s.name}</h3>
              <p className="mut">{s.description}</p>
              <ul style={{ paddingLeft: 18, marginTop: 10, color: "var(--dim)" }}>
                {s.details.map((detail, idx) => (
                  <li key={idx} className="mono" style={{ marginTop: 4 }}>
                    {detail}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2>Multi-Model Resilience Architecture</h2>
        <p>
          The reconciler implements an automated model candidate cascade powered by Google Gemini. If quota pressure or transient latency occurs, the system fails over transparently without dropping user input:
        </p>

        <div style={{ display: "grid", gap: 14, marginTop: 16 }}>
          <div className="card" style={{ marginBottom: 0 }}>
            <span className="qs">Primary Fast Tier</span>
            <h3>Gemini Flash-Lite</h3>
            <p className="mut" style={{ marginBottom: 0 }}>
              Configured default primary model (<code>gemini-flash-lite-latest</code>) for rapid relational parsing and real-time streaming feedback within strict serverless time budgets.
            </p>
          </div>
          <div className="card" style={{ marginBottom: 0 }}>
            <span className="qs">Resilient Fallback Tier</span>
            <h3>Gemini 3.1 Flash-Lite</h3>
            <p className="mut" style={{ marginBottom: 0 }}>
              Verified fast fallback candidate (<code>gemini-3.1-flash-lite</code>) invoked automatically by the failover cascade if the primary endpoint experiences transient latency or quota throttling.
            </p>
          </div>
          <div className="card" style={{ marginBottom: 0 }}>
            <span className="qs">High-Capacity Tier</span>
            <h3>Gemini Flash</h3>
            <p className="mut" style={{ marginBottom: 0 }}>
              High-capacity candidate (<code>gemini-3.6-flash</code> / <code>gemini-flash-latest</code>) selectable in the workspace registry for deeper cross-document synthesis.
            </p>
          </div>
        </div>
      </section>
    </InformationalPageLayout>
  );
}
