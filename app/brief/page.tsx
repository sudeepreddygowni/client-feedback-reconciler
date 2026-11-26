import React from "react";
import type { Metadata } from "next";
import { InformationalPageLayout } from "@/components/InformationalPageLayout";

export const metadata: Metadata = {
  title: "Project Brief | Client Feedback Reconciler",
  description:
    "Product brief, target audience, core problem, and MVP scope for the Client Feedback Reconciler (YIIC 8.0 Scaler Track).",
};

export default function BriefPage() {
  return (
    <InformationalPageLayout
      category="Project Brief"
      title="Client Feedback Reconciler: Product Brief"
      subtitle="Transforming scattered, contradictory, and repetitive client feedback into a grounded revision brief."
      readTime="5 min read"
    >
      <section>
        <h2>Executive Summary &amp; Product Thesis</h2>
        <p>
          Client Feedback Reconciler is an analytical compiler designed for independent freelancers, agency developers, and design consultants. Rather than acting as a creative text generator or an automated chatbot, it serves as a strict supervisory intelligence layer that detects tensions, contradictions, duplicates, and ambiguities across messy multi-channel client inputs.
        </p>
        <div className="ask">
          <span className="qs">Core Axiom</span>
          The system doesn&apos;t decide what the client meant. It makes uncertainty visible so the freelancer can decide.
        </div>
      </section>

      <section>
        <h2>Target Audience</h2>
        <p>
          The tool is purpose-built for professionals who deliver custom digital artifacts where revision scope creep and ambiguous direction threaten project margins:
        </p>
        <div style={{ display: "grid", gap: 12, marginTop: 12 }}>
          <div className="card" style={{ marginBottom: 0 }}>
            <span className="qs">01 &bull; Freelancers</span>
            <h3>Solo Contractors</h3>
            <p className="mut">
              Designers and developers who receive unorganized client instructions across WhatsApp, voice notes, and email threads without an account manager buffer.
            </p>
          </div>
          <div className="card" style={{ marginBottom: 0 }}>
            <span className="qs">02 &bull; Boutique Agencies</span>
            <h3>Tech &amp; Design Studios</h3>
            <p className="mut">
              Project managers who must harmonize contradictory feedback submitted simultaneously by marketing, legal, and executive stakeholders.
            </p>
          </div>
          <div className="card" style={{ marginBottom: 0 }}>
            <span className="qs">03 &bull; Technical Leads</span>
            <h3>Product Consultants</h3>
            <p className="mut">
              Consultants converting vague feature requests into verifiable technical acceptance criteria before opening an IDE.
            </p>
          </div>
        </div>
      </section>

      <section>
        <h2>The 5 Feedback Toxins Solved</h2>
        <p>
          Unreconciled feedback costs professionals days of wasted rework. The compiler actively detects five specific structural flaws:
        </p>
        <div style={{ display: "grid", gap: 12, marginTop: 12 }}>
          <div className="card" style={{ marginBottom: 0 }}>
            <span className="tag t-con">01. CONTRADICTIONS</span>
            <p style={{ marginTop: 10, marginBottom: 0 }}>
              Directly opposing directives (e.g. &ldquo;Make the hero background navy blue&rdquo; vs &ldquo;Keep the whole page clean white&rdquo;) that would result in revision churn if executed blindly.
            </p>
          </div>
          <div className="card" style={{ marginBottom: 0 }}>
            <span className="tag t-amb">02. DUPLICATES</span>
            <p style={{ marginTop: 10, marginBottom: 0 }}>
              The exact same request phrased three different ways across multiple emails, creating inflated revision lists that overwhelm developers.
            </p>
          </div>
          <div className="card" style={{ marginBottom: 0 }}>
            <span className="tag t-sup">03. SUPERSEDED</span>
            <p style={{ marginTop: 10, marginBottom: 0 }}>
              Earlier requests that were rendered obsolete by later messages (e.g. &ldquo;Add a testimonials carousel&rdquo; superseded by &ldquo;Remove the testimonials section completely&rdquo;).
            </p>
          </div>
          <div className="card" style={{ marginBottom: 0 }}>
            <span className="tag t-ten">04. AMBIGUITIES</span>
            <p style={{ marginTop: 10, marginBottom: 0 }}>
              Subjective, untestable statements like &ldquo;Make it pop&rdquo; or &ldquo;It needs more punch,&rdquo; automatically accompanied by clarification questions to pin down the client.
            </p>
          </div>
          <div className="card" style={{ marginBottom: 0 }}>
            <span className="tag t-ok">05. UNSUPPORTED</span>
            <p style={{ marginTop: 10, marginBottom: 0 }}>
              Missing context, missing assets, or dangling references to files or discussions that were never provided.
            </p>
          </div>
        </div>
      </section>

      <section>
        <h2>Scope &amp; MVP Boundaries</h2>
        <p>
          To maintain technical reliability and predictable execution, the MVP establishes explicit product boundaries:
        </p>
        <div className="vs">
          <div className="card" style={{ marginBottom: 0 }}>
            <span className="tag t-ok">What the System Does</span>
            <ul style={{ paddingLeft: 18, marginTop: 12, color: "var(--dim)" }}>
              <li>Ingests up to 25,000 characters of raw multiline client text.</li>
              <li>Attaches up to 10 context files (text, code, or probe-inspected media).</li>
              <li>Parses inputs into distinct chronological and semantic revisions.</li>
              <li>Pairs conflicting statements with direct quote citations.</li>
              <li>Generates ready-to-send client clarification questions.</li>
              <li>Exports a clean, structured Markdown revision brief.</li>
            </ul>
          </div>
          <div className="card" style={{ marginBottom: 0 }}>
            <span className="tag t-con">What the System Does NOT Do</span>
            <ul style={{ paddingLeft: 18, marginTop: 12, color: "var(--dim)" }}>
              <li>Does NOT modify source code or commit changes to repositories.</li>
              <li>Does NOT auto-reply to clients without human approval.</li>
              <li>Does NOT guess which conflicting instruction the client &ldquo;really meant.&rdquo;</li>
              <li>Does NOT store client data in an external database.</li>
              <li>Does NOT perform untracked background operations.</li>
            </ul>
          </div>
        </div>
      </section>
    </InformationalPageLayout>
  );
}
