"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Layers,
  FileDown,
  ShieldCheck,
  Check,
  Sliders,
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

  const [activeTab, setActiveTab] = useState<"conflicts" | "tensions" | "requirements" | "ambiguities" | "duplicates">(
    hasConflicts ? "conflicts" : hasTensions ? "tensions" : "requirements"
  );
  const [selectedReqForEvidence, setSelectedReqForEvidence] = useState<RequirementItem | null>(null);
  const [isExportOpen, setIsExportOpen] = useState(false);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* 1. Executive Summary & Grounded KPIs */}
      <ExecutiveSummary summary={reconciliation.summary} />

      {/* 2. Primary Results Workspace */}
      <div className="bg-[#0f1115] border border-white/[0.08] rounded-2xl p-5 sm:p-7 shadow-2xl space-y-6">
        {/* Needs Your Attention Alert Callout (Section 6) */}
        {hasConflicts && (
          <div className="bg-amber-500/[0.06] border border-amber-500/30 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <strong className="text-amber-300 font-semibold block mb-0.5">
                  Needs Your Attention: {reconciliation.conflicts.length} Decision{reconciliation.conflicts.length === 1 ? "" : "s"} Required
                </strong>
                <span className="text-zinc-300">
                  Client directives changed mid-stream or contain opposing instructions. Review the side-by-side evidence before implementation.
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab("conflicts")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 font-medium text-xs self-start sm:self-center transition cursor-pointer shrink-0"
            >
              <span>Review Conflicts</span>
            </button>
          </div>
        )}

        {/* Navigation Tabs + Action Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/[0.06] pb-4">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
            {/* Conflicts Tab */}
            <button
              type="button"
              onClick={() => setActiveTab("conflicts")}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl font-medium transition-all cursor-pointer whitespace-nowrap ${
                activeTab === "conflicts"
                  ? "bg-amber-500/15 text-amber-300 border border-amber-500/35 shadow-sm"
                  : "bg-[#14161a] text-zinc-400 hover:text-zinc-200 border border-white/[0.06] hover:border-white/[0.12]"
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>Contradictions &amp; Decisions</span>
              <span className="font-mono text-[10px] bg-amber-950/80 text-amber-300 px-2 py-0.5 rounded-full border border-amber-500/25 font-semibold">
                {reconciliation.conflicts.length}
              </span>
            </button>

            {/* Stylistic Tensions Tab */}
            {reconciliation.tensions && reconciliation.tensions.length > 0 && (
              <button
                type="button"
                onClick={() => setActiveTab("tensions")}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl font-medium transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === "tensions"
                    ? "bg-purple-500/15 text-purple-300 border border-purple-500/35 shadow-sm"
                    : "bg-[#14161a] text-zinc-400 hover:text-zinc-200 border border-white/[0.06] hover:border-white/[0.12]"
                }`}
              >
                <Sliders className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                <span>Stylistic Tensions</span>
                <span className="font-mono text-[10px] bg-purple-950/80 text-purple-300 px-2 py-0.5 rounded-full border border-purple-500/25 font-semibold">
                  {reconciliation.tensions.length}
                </span>
              </button>
            )}

            {/* Requirements Tab */}
            <button
              type="button"
              onClick={() => setActiveTab("requirements")}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl font-medium transition-all cursor-pointer whitespace-nowrap ${
                activeTab === "requirements"
                  ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 shadow-sm"
                  : "bg-[#14161a] text-zinc-400 hover:text-zinc-200 border border-white/[0.06] hover:border-white/[0.12]"
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>Actionable Tasks</span>
              <span className="font-mono text-[10px] bg-emerald-950/80 text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-500/25 font-semibold">
                {reconciliation.requirements.length}
              </span>
            </button>

            {/* Ambiguities Tab */}
            {reconciliation.ambiguities.length > 0 && (
              <button
                type="button"
                onClick={() => setActiveTab("ambiguities")}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl font-medium transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === "ambiguities"
                    ? "bg-sky-500/15 text-sky-300 border border-sky-500/35 shadow-sm"
                    : "bg-[#14161a] text-zinc-400 hover:text-zinc-200 border border-white/[0.06] hover:border-white/[0.12]"
                }`}
              >
                <HelpCircle className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span>Subjective Traps</span>
                <span className="font-mono text-[10px] bg-sky-950/80 text-sky-300 px-2 py-0.5 rounded-full border border-sky-500/25 font-semibold">
                  {reconciliation.ambiguities.length}
                </span>
              </button>
            )}

            {/* Duplicates Tab */}
            {reconciliation.duplicates.length > 0 && (
              <button
                type="button"
                onClick={() => setActiveTab("duplicates")}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl font-medium transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === "duplicates"
                    ? "bg-zinc-800 text-zinc-100 border border-white/[0.16] shadow-sm"
                    : "bg-[#14161a] text-zinc-400 hover:text-zinc-200 border border-white/[0.06] hover:border-white/[0.12]"
                }`}
              >
                <Layers className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                <span>Repeated Mentions</span>
                <span className="font-mono text-[10px] bg-[#0c0d10] text-zinc-300 px-2 py-0.5 rounded-full border border-white/[0.08] font-semibold">
                  {reconciliation.duplicates.length}
                </span>
              </button>
            )}
          </div>

          {/* Action Export Button */}
          <button
            type="button"
            onClick={() => setIsExportOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-zinc-950 transition-all shadow-md shadow-emerald-500/10 cursor-pointer self-start sm:self-auto shrink-0 active:scale-[0.98]"
          >
            <FileDown className="w-4 h-4" />
            <span>Export Revision Brief</span>
          </button>
        </div>

        {/* Tab Content Display */}
        <div>
          {activeTab === "conflicts" && (
            <div className="space-y-4">
              {/* Human-in-the-Loop Banner */}
              <div className="bg-amber-500/[0.04] border border-amber-500/20 rounded-xl p-4 flex items-start gap-3 text-xs leading-relaxed">
                <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-amber-300 font-semibold block mb-0.5">
                    Human-in-the-Loop Decision Principle
                  </strong>
                  <span className="text-zinc-300">
                    The engine flags contradictory or changed client directives for freelancer review. In strict accordance with AI safety principles, the system isolates discrepancies and formulates clarifying inquiries rather than making unverified guesses about client intent.
                  </span>
                </div>
              </div>

              {reconciliation.conflicts.length === 0 ? (
                <div className="text-center py-12 bg-[#14161a] rounded-xl border border-white/[0.06] p-6 space-y-2">
                  <div className="w-8 h-8 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto text-emerald-400">
                    <Check className="w-4 h-4" />
                  </div>
                  <h4 className="text-sm font-semibold text-zinc-200">No Contradictions Detected</h4>
                  <p className="text-xs text-zinc-400 max-w-md mx-auto">
                    All directives in this batch align logically with no opposing instructions found.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {reconciliation.conflicts.map((conflict) => (
                    <ConflictCard key={conflict.id} conflict={conflict} />
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "tensions" && reconciliation.tensions && (
            <div className="space-y-4">
              <div className="bg-purple-500/[0.04] border border-purple-500/20 rounded-xl p-4 flex items-start gap-3 text-xs leading-relaxed">
                <Sliders className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-purple-300 font-semibold block mb-0.5">
                    Design Hierarchy &amp; Stylistic Calibration
                  </strong>
                  <span className="text-zinc-300">
                    Unlike hard contradictions that require mutually exclusive client choices, these reflect competing aesthetic directions that can be balanced harmoniously through deliberate visual hierarchy and design craft.
                  </span>
                </div>
              </div>

              {reconciliation.tensions.length === 0 ? (
                <div className="text-center py-12 bg-[#14161a] rounded-xl border border-white/[0.06] p-6 space-y-2">
                  <h4 className="text-sm font-semibold text-zinc-200">No Stylistic Tensions Found</h4>
                  <p className="text-xs text-zinc-400 max-w-md mx-auto">
                    All aesthetic preferences in this batch are aligned in a single direction.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {reconciliation.tensions.map((tension) => (
                    <TensionCard key={tension.id} tension={tension} />
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "requirements" && (
            <RequirementList
              requirements={reconciliation.requirements}
              duplicates={reconciliation.duplicates}
              onOpenEvidence={(req) => setSelectedReqForEvidence(req)}
            />
          )}

          {activeTab === "ambiguities" && (
            <div className="space-y-4">
              <div className="bg-sky-500/[0.04] border border-sky-500/20 rounded-xl p-4 text-xs leading-relaxed text-zinc-300">
                <strong className="text-sky-300 font-semibold block mb-0.5">
                  Subjective Buzzword Protection
                </strong>
                <span>
                  Vague phrases like &ldquo;make it pop&rdquo; or &ldquo;clean modern look&rdquo; trigger scope creep and endless revision loops. Below are isolated phrases with concrete interpretation choices and client questions.
                </span>
              </div>
              <AmbiguitySection ambiguities={reconciliation.ambiguities} />
            </div>
          )}

          {activeTab === "duplicates" && (
            <div className="space-y-4">
              <div className="bg-[#14161a] border border-white/[0.06] rounded-xl p-4 text-xs leading-relaxed text-zinc-300">
                <strong className="text-zinc-200 font-semibold block mb-0.5">
                  Deduplication Summary
                </strong>
                <span>
                  Multiple mentions across separate messages have been consolidated into single canonical work items to eliminate duplicate Jira/Linear tickets.
                </span>
              </div>
              <DuplicateList duplicates={reconciliation.duplicates} />
            </div>
          )}
        </div>
      </div>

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
