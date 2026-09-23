import React, { useState } from "react";
import { AlertTriangle, CheckCircle, HelpCircle, Layers, FileDown, Quote } from "lucide-react";
import { ReconciledFeedback, RequirementItem } from "@/lib/schemas/reconciliation";
import { ExecutiveSummary } from "./ExecutiveSummary";
import { ConflictCard } from "./ConflictCard";
import { RequirementList } from "./RequirementList";
import { AmbiguitySection } from "./AmbiguitySection";
import { DuplicateList } from "./DuplicateList";
import { EvidenceModal } from "./EvidenceModal";
import { ExportBriefModal } from "./ExportBriefModal";

interface ResultsContainerProps {
  reconciliation: ReconciledFeedback;
}

export const ResultsContainer: React.FC<ResultsContainerProps> = ({ reconciliation }) => {
  const [activeTab, setActiveTab] = useState<"conflicts" | "requirements" | "ambiguities" | "duplicates">(
    reconciliation.conflicts.length > 0 ? "conflicts" : "requirements"
  );
  const [selectedReqForEvidence, setSelectedReqForEvidence] = useState<RequirementItem | null>(null);
  const [isExportOpen, setIsExportOpen] = useState(false);

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 1. Executive Summary & KPIs */}
      <ExecutiveSummary summary={reconciliation.summary} />

      {/* 2. Primary Results Workspace */}
      <div className="bg-zinc-900/90 border border-zinc-800 rounded-xl p-5 sm:p-6 shadow-xl space-y-6">
        {/* Navigation Tabs + Action Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
            {/* Conflicts Tab */}
            <button
              type="button"
              onClick={() => setActiveTab("conflicts")}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg font-medium transition ${
                activeTab === "conflicts"
                  ? "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                  : "bg-zinc-950/60 text-zinc-400 hover:text-zinc-200 border border-zinc-800"
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
              <span>Contradictions & Changes</span>
              <span className="font-mono text-[10px] bg-amber-950/80 text-amber-400 px-1.5 py-0.2 rounded border border-amber-500/20">
                {reconciliation.conflicts.length}
              </span>
            </button>

            {/* Requirements Tab */}
            <button
              type="button"
              onClick={() => setActiveTab("requirements")}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg font-medium transition ${
                activeTab === "requirements"
                  ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                  : "bg-zinc-950/60 text-zinc-400 hover:text-zinc-200 border border-zinc-800"
              }`}
            >
              <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
              <span>Actionable Tasks</span>
              <span className="font-mono text-[10px] bg-emerald-950/80 text-emerald-400 px-1.5 py-0.2 rounded border border-emerald-500/20">
                {reconciliation.requirements.length}
              </span>
            </button>

            {/* Ambiguities Tab */}
            {reconciliation.ambiguities.length > 0 && (
              <button
                type="button"
                onClick={() => setActiveTab("ambiguities")}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg font-medium transition ${
                  activeTab === "ambiguities"
                    ? "bg-sky-500/15 text-sky-300 border border-sky-500/30"
                    : "bg-zinc-950/60 text-zinc-400 hover:text-zinc-200 border border-zinc-800"
                }`}
              >
                <HelpCircle className="w-3.5 h-3.5 text-sky-400" />
                <span>Subjective Traps</span>
                <span className="font-mono text-[10px] bg-sky-950/80 text-sky-400 px-1.5 py-0.2 rounded border border-sky-500/20">
                  {reconciliation.ambiguities.length}
                </span>
              </button>
            )}

            {/* Duplicates Tab */}
            {reconciliation.duplicates.length > 0 && (
              <button
                type="button"
                onClick={() => setActiveTab("duplicates")}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg font-medium transition ${
                  activeTab === "duplicates"
                    ? "bg-zinc-800 text-zinc-200 border border-zinc-700"
                    : "bg-zinc-950/60 text-zinc-400 hover:text-zinc-200 border border-zinc-800"
                }`}
              >
                <Layers className="w-3.5 h-3.5 text-zinc-400" />
                <span>Repeated Requests</span>
                <span className="font-mono text-[10px] bg-zinc-900 text-zinc-400 px-1.5 py-0.2 rounded border border-zinc-800">
                  {reconciliation.duplicates.length}
                </span>
              </button>
            )}
          </div>

          {/* Action Export Button */}
          <button
            type="button"
            onClick={() => setIsExportOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-zinc-950 transition shadow-md shadow-emerald-500/10 cursor-pointer self-start sm:self-auto shrink-0"
          >
            <FileDown className="w-4 h-4" />
            <span>Export Revision Brief</span>
          </button>
        </div>

        {/* Tab Content Display */}
        <div>
          {activeTab === "conflicts" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <p>
                  The AI detected opposing or changed directives. In accordance with the{" "}
                  <strong className="text-zinc-200">Human-in-the-Loop Principle</strong>, these are left unresolved for client clarification.
                </p>
              </div>

              {reconciliation.conflicts.length === 0 ? (
                <div className="text-center py-10 bg-zinc-950/40 rounded-lg border border-zinc-800 text-zinc-400 text-xs">
                  No contradictions detected in this feedback batch.
                </div>
              ) : (
                <div className="space-y-3">
                  {reconciliation.conflicts.map((conflict) => (
                    <ConflictCard key={conflict.id} conflict={conflict} />
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "requirements" && (
            <RequirementList
              requirements={reconciliation.requirements}
              onOpenEvidence={(req) => setSelectedReqForEvidence(req)}
            />
          )}

          {activeTab === "ambiguities" && (
            <div className="space-y-4">
              <div className="text-xs text-zinc-400">
                Subjective phrases that risk infinite revisions. Suggested concrete options are provided to send back to the client.
              </div>
              <AmbiguitySection ambiguities={reconciliation.ambiguities} />
            </div>
          )}

          {activeTab === "duplicates" && (
            <div className="space-y-4">
              <div className="text-xs text-zinc-400">
                Repetitive requests from multiple messages collapsed into single canonical tasks.
              </div>
              <DuplicateList duplicates={reconciliation.duplicates} />
            </div>
          )}
        </div>
      </div>

      {/* Evidence Modal */}
      <EvidenceModal
        requirement={selectedReqForEvidence}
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
