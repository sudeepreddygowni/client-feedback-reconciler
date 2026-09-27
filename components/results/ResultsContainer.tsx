"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Layers,
  FileDown,
  ShieldAlert,
  Sliders,
  Sparkles,
} from "lucide-react";
import { ReconciledFeedback, RequirementItem } from "@/lib/schemas/reconciliation";
import { ExecutiveSummary } from "./ExecutiveSummary";
import { ConflictCard } from "./ConflictCard";
import { TensionCard } from "./TensionCard";
import { RequirementList } from "./RequirementList";
import { AmbiguitySection } from "./AmbiguitySection";
import { DuplicateList } from "./DuplicateList";
import { EvidenceModal } from "./EvidenceModal";
import { ExportBriefModal } from "./ExportBriefModal";

interface ResultsContainerProps {
  reconciliation: ReconciledFeedback;
}

export const ResultsContainer: React.FC<ResultsContainerProps> = ({ reconciliation }) => {
  const hasConflicts = reconciliation.conflicts && reconciliation.conflicts.length > 0;
  const hasTensions = reconciliation.tensions && reconciliation.tensions.length > 0;
  const hasAmbiguities = reconciliation.ambiguities && reconciliation.ambiguities.length > 0;
  const hasDuplicates = reconciliation.duplicates && reconciliation.duplicates.length > 0;

  const [selectedReqForEvidence, setSelectedReqForEvidence] = useState<RequirementItem | null>(null);
  const [isExportOpen, setIsExportOpen] = useState(false);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* 1. Executive Summary & Grounded Counts */}
      <ExecutiveSummary summary={reconciliation.summary} />

      {/* Quick Jump Bar + Export Action (No tabs: everything is visible in the document) */}
      <div className="sticky top-16 z-20 bg-[#090a0c]/90 backdrop-blur-md border border-white/[0.08] rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shadow-lg">
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-zinc-500 font-mono text-[11px] mr-1 hidden sm:inline">Jump to:</span>

          {hasConflicts && (
            <button
              type="button"
              onClick={() => scrollToSection("section-conflicts")}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/25 font-medium transition cursor-pointer"
            >
              <AlertTriangle className="w-3 h-3 text-amber-400" />
              <span>Decisions ({reconciliation.conflicts.length})</span>
            </button>
          )}

          {hasTensions && (
            <button
              type="button"
              onClick={() => scrollToSection("section-tensions")}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-purple-500/10 hover:bg-purple-500/20 text-purple-300 border border-purple-500/25 font-medium transition cursor-pointer"
            >
              <Sliders className="w-3 h-3 text-purple-400" />
              <span>Tensions ({reconciliation.tensions.length})</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => scrollToSection("section-requirements")}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/25 font-medium transition cursor-pointer"
          >
            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
            <span>Tasks ({reconciliation.requirements.length})</span>
          </button>

          {hasAmbiguities && (
            <button
              type="button"
              onClick={() => scrollToSection("section-ambiguities")}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-sky-500/10 hover:bg-sky-500/20 text-sky-300 border border-sky-500/25 font-medium transition cursor-pointer"
            >
              <HelpCircle className="w-3 h-3 text-sky-400" />
              <span>Ambiguities ({reconciliation.ambiguities.length})</span>
            </button>
          )}

          {hasDuplicates && (
            <button
              type="button"
              onClick={() => scrollToSection("section-duplicates")}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-white/[0.08] font-medium transition cursor-pointer"
            >
              <Layers className="w-3 h-3 text-zinc-400" />
              <span>Duplicates ({reconciliation.duplicates.length})</span>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setIsExportOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-zinc-950 transition shadow-sm cursor-pointer ml-auto"
        >
          <FileDown className="w-3.5 h-3.5" />
          <span>Export Revision Brief</span>
        </button>
      </div>

      {/* 2. NEEDS YOUR ATTENTION: CONFLICTS & CHANGED INSTRUCTIONS */}
      {hasConflicts && (
        <section id="section-conflicts" className="space-y-4 pt-2">
          <div className="flex items-center justify-between border-b border-amber-500/20 pb-2">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-400" />
              <h3 className="text-sm font-semibold uppercase tracking-wider text-amber-300 font-mono">
                Needs Your Attention &bull; Client Decisions Required ({reconciliation.conflicts.length})
              </h3>
            </div>
            <span className="text-[11px] font-mono text-zinc-500 hidden sm:inline">
              Preserved for human confirmation — not silently resolved
            </span>
          </div>

          <div className="space-y-4">
            {reconciliation.conflicts.map((conflict) => (
              <ConflictCard key={conflict.id} conflict={conflict} />
            ))}
          </div>
        </section>
      )}

      {/* 3. STYLISTIC TENSIONS (COMPATIBLE DESIGN GOALS) */}
      {hasTensions && (
        <section id="section-tensions" className="space-y-4 pt-2">
          <div className="flex items-center justify-between border-b border-purple-500/20 pb-2">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-purple-400" />
              <h3 className="text-sm font-semibold uppercase tracking-wider text-purple-300 font-mono">
                Stylistic Calibration &bull; Design Balance ({reconciliation.tensions.length})
              </h3>
            </div>
            <span className="text-[11px] font-mono text-zinc-500 hidden sm:inline">
              Compatible aesthetic directions reconcilable through visual hierarchy
            </span>
          </div>

          <div className="space-y-4">
            {reconciliation.tensions.map((tension) => (
              <TensionCard key={tension.id} tension={tension} />
            ))}
          </div>
        </section>
      )}

      {/* 4. CONFIRMED ACTIONABLE REQUIREMENTS */}
      <section id="section-requirements" className="space-y-4 pt-2">
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-semibold uppercase tracking-wider text-emerald-300 font-mono">
              Actionable Requirements ({reconciliation.requirements.length})
            </h3>
          </div>
          <span className="text-[11px] font-mono text-zinc-500 hidden sm:inline">
            Deduplicated deliverables backed by verbatim client citations
          </span>
        </div>

        <RequirementList
          requirements={reconciliation.requirements}
          duplicates={reconciliation.duplicates}
          onOpenEvidence={(req) => setSelectedReqForEvidence(req)}
        />
      </section>

      {/* 5. SUBJECTIVE AMBIGUITIES */}
      {hasAmbiguities && (
        <section id="section-ambiguities" className="space-y-4 pt-2">
          <div className="flex items-center justify-between border-b border-sky-500/20 pb-2">
            <div className="flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-sky-400" />
              <h3 className="text-sm font-semibold uppercase tracking-wider text-sky-300 font-mono">
                Subjective Traps &bull; Scope Creep Protection ({reconciliation.ambiguities.length})
              </h3>
            </div>
            <span className="text-[11px] font-mono text-zinc-500 hidden sm:inline">
              Vague buzzwords isolated with grounded clarification inquiries
            </span>
          </div>

          <AmbiguitySection ambiguities={reconciliation.ambiguities} />
        </section>
      )}

      {/* 6. REPEATED MENTIONS (DEDUPLICATION AUDIT) */}
      {hasDuplicates && (
        <section id="section-duplicates" className="space-y-4 pt-2">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-zinc-400" />
              <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-300 font-mono">
                Repeated Requests Consolidated ({reconciliation.duplicates.length})
              </h3>
            </div>
            <span className="text-[11px] font-mono text-zinc-500 hidden sm:inline">
              Consolidated into canonical deliverables to eliminate duplicate tickets
            </span>
          </div>

          <DuplicateList duplicates={reconciliation.duplicates} />
        </section>
      )}

      {/* Evidence Modal */}
      <EvidenceModal
        requirement={selectedReqForEvidence}
        duplicate={
          selectedReqForEvidence
            ? reconciliation.duplicates.find(
                (d) => d.canonicalRequirementId === selectedReqForEvidence.id
              ) || null
            : null
        }
        onClose={() => setSelectedReqForEvidence(null)}
      />

      {/* Export Brief Modal */}
      <ExportBriefModal
        reconciliation={reconciliation}
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
      />
    </div>
  );
};

export default ResultsContainer;
