import React from "react";
import type { Metadata } from "next";
import { InformationalPageLayout } from "@/components/InformationalPageLayout";

export const metadata: Metadata = {
  title: "Why It Exists | Client Feedback Reconciler",
  description:
    "Why fragmented client feedback drains creative energy and why generic chat AI fails at generating trustworthy revision briefs.",
};

export default function WhyPage() {
  return (
    <InformationalPageLayout
      category="The Motivation"
      title="Why Client Feedback Reconciler Exists"
      subtitle="The fragmentation trap, the dangerous flaw of conversational AI, and the necessity of grounded uncertainty."
      readTime="5 min read"
    >
      <section>
        <h2>The Fragmentation Trap</h2>
        <p>
          In an ideal world, clients submit a single, prioritized revision document with clear acceptance criteria. In reality, client feedback arrives like shrapnel:
        </p>
        <div className="vs">
          <div className="msg">Two WhatsApp voice notes sent at 11:30 PM</div>
          <div className="msg">A 4-person email thread with divergent opinions</div>
          <div className="msg">A Loom video with contradictory spoken remarks</div>
          <div className="msg">A Figma canvas with unaddressed comment pins</div>
        </div>
        <p style={{ marginTop: 16 }}>
          When freelancers attempt to hold this fragmented corpus in working memory while simultaneously writing code or designing layouts, mistakes are inevitable. Critical stipulations are lost, conflicting statements trigger needless rework, and project margins collapse under unbillable revision loops.
        </p>
      </section>

      <section>
        <h2>Why Generic Chat AI Fails at Revision Briefs</h2>
        <p>
          Most freelancers have tried pasting client messages into a standard ChatGPT or Claude prompt: &ldquo;Summarize these client revisions for me.&rdquo;
        </p>
        <p>
          This fails dangerously because large language models are fundamentally optimized for conversational fluency, helpfulness, and synthesis. When given two conflicting directives:
        </p>
        <div className="box2 bad">
          <span className="qs">The Chatbot Failure Mode: Synthetic Compromise</span>
          <p style={{ margin: "8px 0 4px" }}>
            Client Message 1: &ldquo;The hero section must have a dark charcoal background.&rdquo;
          </p>
          <p style={{ margin: "0 0 8px" }}>
            Client Message 2: &ldquo;Keep the whole page clean white so it feels light and airy.&rdquo;
          </p>
          <p style={{ margin: 0 }}>
            &rarr; Generic Chatbot: &ldquo;Sure! I suggest using a light slate gray gradient that bridges both dark charcoal and clean white!&rdquo;
          </p>
        </div>
        <p style={{ marginTop: 16 }}>
          In professional development contracts, <strong>synthetic compromises are toxic</strong>. Neither stakeholder asked for a gray gradient. The client wants either charcoal or white, and building the wrong one wastes two days of engineering.
        </p>
      </section>

      <section>
        <h2>The Core Architectural Axiom</h2>
        <div className="ask">
          <span className="qs">System Design Law</span>
          &ldquo;The system doesn&apos;t decide what the client meant. It makes uncertainty visible so the freelancer can decide.&rdquo;
        </div>
        <p style={{ marginTop: 16 }}>
          Client Feedback Reconciler does not guess. When it detects two opposing directives, it treats them as a compiler error: it isolates the conflict, quotes the exact sentences from the client&apos;s inputs, and drafts a precise clarification question you can paste back into your client thread.
        </p>
      </section>

      <section>
        <h2>Grounded Evidence Protects Scope</h2>
        <p>
          Every requirement and conflict flagged by the Reconciler is grounded in verbatim quote citations. This provides tangible benefits during project delivery:
        </p>
        <div className="vs">
          <div className="card" style={{ marginBottom: 0 }}>
            <h3>Scope Creep Defense</h3>
            <p className="mut" style={{ marginBottom: 0 }}>
              When a client asks &ldquo;Why wasn&apos;t feature X built?&rdquo;, you have an immutable brief citing their subsequent message where they requested it be deprioritized.
            </p>
          </div>
          <div className="card" style={{ marginBottom: 0 }}>
            <h3>Faster Turnarounds</h3>
            <p className="mut" style={{ marginBottom: 0 }}>
              Eliminate the 45-minute re-reading ritual at the start of every sprint. Paste new feedback, compile the diff, and start building immediately.
            </p>
          </div>
        </div>
      </section>
    </InformationalPageLayout>
  );
}
