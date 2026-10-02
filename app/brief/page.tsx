import React from "react";
import type { Metadata } from "next";
import { InformationalPageLayout } from "@/components/InformationalPageLayout";
import { Target, AlertTriangle, ShieldCheck, CheckCircle2, XCircle } from "lucide-react";

export const metadata: Metadata = {
  title: "Project Brief | Client Feedback Reconciler",
  description: "Product brief, target audience, core problem, and MVP scope for the Client Feedback Reconciler (YIIC 8.0 Scaler Track).",
};

export default function BriefPage() {
  return (
    <InformationalPageLayout
      category="Project Brief"
      title="Client Feedback Reconciler: Product Brief"
      subtitle="Transforming scattered, contradictory, and repetitive client feedback into a grounded revision brief."
      readTime="5 min read"
    >
      {/* 1. Executive Summary */}
      <section className="space-y-4">
        <h2 className="text-xl sm:text-2xl font-sans font-semibold text-zinc-100 flex items-center gap-2">
          <Target className="w-5 h-5 text-emerald-400" aria-hidden="true" />
          <span>Executive Summary & Product Thesis</span>
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-zinc-300">
          Client Feedback Reconciler is an analytical compiler designed for independent freelancers, agency developers, and design consultants. Rather than acting as a creative text generator or an automated chatbot, it serves as a strict supervisory intelligence layer that detects tensions, contradictions, duplicates, and ambiguities across messy multi-channel client inputs.
        </p>
        <div className="p-4 sm:p-5 rounded-xl bg-[#0f1115] border border-emerald-500/20 text-emerald-200/90 text-sm leading-relaxed font-sans">
          <span className="font-semibold text-emerald-400">Core Axiom:</span> The system doesn&apos;t decide what the client meant. It makes uncertainty visible so the freelancer can decide.
        </div>
      </section>

      {/* 2. Target Audience */}
      <section className="space-y-4 pt-4 border-t border-white/[0.06]">
        <h2 className="text-xl sm:text-2xl font-sans font-semibold text-zinc-100">
          Target Audience
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-zinc-300">
          The tool is purpose-built for professionals who deliver custom digital artifacts where revision scope creep and ambiguous direction threaten project margins:
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          <div className="p-4 rounded-xl bg-[#0e1014] border border-white/[0.06] space-y-2">
            <span className="font-mono text-xs uppercase tracking-wider text-emerald-400 font-semibold">
              01 &bull; Freelancers
            </span>
            <h3 className="font-sans font-semibold text-sm text-zinc-100">Solo Contractors</h3>
            <p className="text-xs text-zinc-400 leading-normal">
              Designers and developers who receive unorganized client instructions across WhatsApp, voice notes, and email threads without an account manager buffer.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#0e1014] border border-white/[0.06] space-y-2">
            <span className="font-mono text-xs uppercase tracking-wider text-emerald-400 font-semibold">
              02 &bull; Boutique Agencies
            </span>
            <h3 className="font-sans font-semibold text-sm text-zinc-100">Tech & Design Studios</h3>
            <p className="text-xs text-zinc-400 leading-normal">
              Project managers who must harmonize contradictory feedback submitted simultaneously by marketing, legal, and executive stakeholders.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#0e1014] border border-white/[0.06] space-y-2">
            <span className="font-mono text-xs uppercase tracking-wider text-emerald-400 font-semibold">
              03 &bull; Technical Leads
            </span>
            <h3 className="font-sans font-semibold text-sm text-zinc-100">Product Consultants</h3>
            <p className="text-xs text-zinc-400 leading-normal">
              Consultants converting vague feature requests into verifiable technical acceptance criteria before opening an IDE.
            </p>
          </div>
        </div>
      </section>

      {/* 3. The 5 Feedback Toxins */}
      <section className="space-y-4 pt-4 border-t border-white/[0.06]">
        <h2 className="text-xl sm:text-2xl font-sans font-semibold text-zinc-100 flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-amber-400" aria-hidden="true" />
          <span>The 5 Feedback Toxins Solved</span>
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-zinc-300">
          Unreconciled feedback costs professionals days of wasted rework. The compiler actively detects five specific structural flaws:
        </p>
        <ul className="space-y-3 pt-2 text-sm text-zinc-300">
          <li className="flex items-start gap-3 p-3 rounded-lg bg-[#0e1014] border border-white/[0.05]">
            <span className="font-mono text-xs text-red-400 bg-red-950/40 border border-red-500/20 px-2 py-0.5 rounded shrink-0">
              01. CONTRADICTIONS
            </span>
            <span>
              Directly opposing directives (e.g. &ldquo;Make the hero background navy blue&rdquo; vs &ldquo;Keep the whole page clean white&rdquo;) that would result in revision churn if executed blindly.
            </span>
          </li>
          <li className="flex items-start gap-3 p-3 rounded-lg bg-[#0e1014] border border-white/[0.05]">
            <span className="font-mono text-xs text-amber-400 bg-amber-950/40 border border-amber-500/20 px-2 py-0.5 rounded shrink-0">
              02. DUPLICATES
            </span>
            <span>
              The exact same request phrased three different ways across multiple emails, creating inflated revision lists that overwhelm developers.
            </span>
          </li>
          <li className="flex items-start gap-3 p-3 rounded-lg bg-[#0e1014] border border-white/[0.05]">
            <span className="font-mono text-xs text-sky-400 bg-sky-950/40 border border-sky-500/20 px-2 py-0.5 rounded shrink-0">
              03. SUPERSEDED
            </span>
            <span>
              Earlier requests that were rendered obsolete by later messages (e.g. &ldquo;Add a testimonials carousel&rdquo; superseded by &ldquo;Remove the testimonials section completely&rdquo;).
            </span>
          </li>
          <li className="flex items-start gap-3 p-3 rounded-lg bg-[#0e1014] border border-white/[0.05]">
            <span className="font-mono text-xs text-purple-400 bg-purple-950/40 border border-purple-500/20 px-2 py-0.5 rounded shrink-0">
              04. AMBIGUITIES
            </span>
            <span>
              Subjective, untestable statements like &ldquo;Make it pop&rdquo; or &ldquo;It needs more punch,&rdquo; automatically accompanied by clarification questions to pin down the client.
            </span>
          </li>
          <li className="flex items-start gap-3 p-3 rounded-lg bg-[#0e1014] border border-white/[0.05]">
            <span className="font-mono text-xs text-emerald-400 bg-emerald-950/40 border border-emerald-500/20 px-2 py-0.5 rounded shrink-0">
              05. UNSUPPORTED
            </span>
            <span>
              Missing context, missing assets, or dangling references to files or discussions that were never provided.
            </span>
          </li>
        </ul>
      </section>

      {/* 4. Scope & MVP Boundaries */}
      <section className="space-y-4 pt-4 border-t border-white/[0.06]">
        <h2 className="text-xl sm:text-2xl font-sans font-semibold text-zinc-100 flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-emerald-400" aria-hidden="true" />
          <span>Scope & MVP Boundaries</span>
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-zinc-300">
          To maintain technical reliability and predictable execution, the MVP establishes explicit product boundaries:
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div className="p-4 rounded-xl bg-[#0b1210] border border-emerald-500/20 space-y-3">
            <h3 className="font-sans font-semibold text-sm text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>What the System Does</span>
            </h3>
            <ul className="text-xs text-zinc-300 space-y-2 leading-relaxed">
              <li>&bull; Ingests up to 25,000 characters of raw multiline client text.</li>
              <li>&bull; Attaches up to 10 context files (text, code, or probe-inspected media).</li>
              <li>&bull; Parses inputs into distinct chronological and semantic revisions.</li>
              <li>&bull; Pairs conflicting statements with direct quote citations.</li>
              <li>&bull; Generates ready-to-send client clarification questions.</li>
              <li>&bull; Exports a clean, structured Markdown revision brief.</li>
            </ul>
          </div>

          <div className="p-4 rounded-xl bg-[#140f10] border border-rose-500/20 space-y-3">
            <h3 className="font-sans font-semibold text-sm text-rose-300 flex items-center gap-2">
              <XCircle className="w-4 h-4 text-rose-400" />
              <span>What the System Does NOT Do</span>
            </h3>
            <ul className="text-xs text-zinc-300 space-y-2 leading-relaxed">
              <li>&bull; Does NOT modify source code or commit changes to repositories.</li>
              <li>&bull; Does NOT auto-reply to clients without human approval.</li>
              <li>&bull; Does NOT guess which conflicting instruction the client &ldquo;really meant.&rdquo;</li>
              <li>&bull; Does NOT store client data in an external database.</li>
              <li>&bull; Does NOT perform untracked background operations.</li>
            </ul>
          </div>
        </div>
      </section>
    </InformationalPageLayout>
  );
}
