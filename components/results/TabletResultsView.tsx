"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Layers,
  FileDown,
  Quote,
  ShieldCheck,
  Check,
  Sliders,
  ChevronRight,
  ArrowLeft,
  Columns,
  List,
} from "lucide-react";
import { ReconciledFeedback, RequirementItem, ConflictItem } from "@/lib/schemas/reconciliation";
import { ExecutiveSummary } from "./ExecutiveSummary";
import { ConflictCard } from "./ConflictCard";
import { TensionCard } from "./TensionCard";
import { AmbiguitySection } from "./AmbiguitySection";
import { DuplicateList } from "./DuplicateList";
import { EvidenceDrawer } from "./EvidenceDrawer";
import { ExportBriefModal } from "./ExportBriefModal";

interface TabletResultsViewProps {
  reconciliation: ReconciledFeedback;
  onEditFeedback?: () => void;
  onReset?: () => void;
  analysisDuration?: number | null;
  projectContext?: string;
}

type TabletTabType = "requirements" | "conflicts" | "tensions" | "duplicates" | "ambiguities";

export const TabletResultsView: React.FC<TabletResultsViewProps> = ({
  reconciliation,
  onEditFeedback,
  onReset,
  analysisDuration,
  projectContext,
}) => {
  const hasConflicts = Boolean(reconciliation.conflicts && reconciliation.conflicts.length > 0);
  const [activeTab, setActiveTab] = useState<TabletTabType>(
    hasConflicts ? "conflicts" : "requirements"
  );

  // Selected item for iPad landscape two-column inspection
  const [selectedReq, setSelectedReq] = useState<RequirementItem>(
    reconciliation.requirements?.[0] || null
  );
  const [selectedReqForDrawer, setSelectedReqForDrawer] = useState<RequirementItem | null>(null);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"stacked" | "split">("stacked");

  const summary = reconciliation.summary;
  const conflicts = reconciliation.conflicts || [];
  const tensions = reconciliation.tensions || [];
  const requirements = reconciliation.requirements || [];
  const duplicates = reconciliation.duplicates || [];
  const ambiguities = reconciliation.ambiguities || [];

  return (
    <div className="space-y-6 text-zinc-100">
      {/* 1. Executive Summary adapted for touch screens */}
      <ExecutiveSummary summary={summary} analysisDuration={analysisDuration} />

      {/* 2. Hybrid Touch Navigation Tabs */}
      <div className="bg-[#0f1115] border border-white/[0.08] rounded-xl p-5 shadow-lg space-y-5">
        <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] pb-3.5 flex-wrap">
          <div
            role="tablist"
            aria-label="Tablet reconciliation view selection"
            className="flex items-center gap-2 overflow-x-auto pb-1"
          >
            {conflicts.length > 0 && (
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "conflicts"}
                onClick={() => setActiveTab("conflicts")}
                className={`min-h-[44px] flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium transition cursor-pointer focus-ring shrink-0 ${
                  activeTab === "conflicts"
                    ? "bg-amber-500/15 text-amber-300 border border-amber-500/35 shadow-sm"
                    : "bg-[#14161a] text-zinc-400 hover:text-zinc-200 border border-white/[0.06]"
                }`}
              >
                <AlertTriangle className="w-4 h-4 text-amber-400" aria-hidden="true" />
                <span>Conflicts</span>
                <span className="font-mono text-[10px] bg-amber-950 text-amber-300 px-1.5 py-0.5 rounded border border-amber-500/30 font-bold">
                  {conflicts.length}
                </span>
              </button>
            )}

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "requirements"}
              onClick={() => setActiveTab("requirements")}
              className={`min-h-[44px] flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium transition cursor-pointer focus-ring shrink-0 ${
                activeTab === "requirements"
                  ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 shadow-sm"
                  : "bg-[#14161a] text-zinc-400 hover:text-zinc-200 border border-white/[0.06]"
              }`}
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-400" aria-hidden="true" />
              <span>Requirements</span>
              <span className="font-mono text-[10px] bg-emerald-950 text-emerald-300 px-1.5 py-0.5 rounded border border-emerald-500/30 font-bold">
                {requirements.length}
              </span>
            </button>

            {duplicates.length > 0 && (
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "duplicates"}
                onClick={() => setActiveTab("duplicates")}
                className={`min-h-[44px] flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium transition cursor-pointer focus-ring shrink-0 ${
                  activeTab === "duplicates"
                    ? "bg-zinc-200 text-zinc-950 font-semibold shadow-sm"
                    : "bg-[#14161a] text-zinc-400 hover:text-zinc-200 border border-white/[0.06]"
                }`}
              >
                <Layers className="w-4 h-4" aria-hidden="true" />
                <span>Duplicates</span>
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-black/40 text-inherit font-bold">
                  {duplicates.length}
                </span>
              </button>
            )}

            {ambiguities.length > 0 && (
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "ambiguities"}
                onClick={() => setActiveTab("ambiguities")}
                className={`min-h-[44px] flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium transition cursor-pointer focus-ring shrink-0 ${
                  activeTab === "ambiguities"
                    ? "bg-sky-500/15 text-sky-300 border border-sky-500/35 shadow-sm"
                    : "bg-[#14161a] text-zinc-400 hover:text-zinc-200 border border-white/[0.06]"
                }`}
              >
                <HelpCircle className="w-4 h-4 text-sky-400" aria-hidden="true" />
                <span>Ambiguities</span>
                <span className="font-mono text-[10px] bg-sky-950 text-sky-300 px-1.5 py-0.5 rounded border border-sky-500/30 font-bold">
                  {ambiguities.length}
                </span>
              </button>
            )}
          </div>

          {/* Action & Layout Switcher */}
          <div className="flex items-center gap-2.5 ml-auto">
            {activeTab === "requirements" && (
              <div className="inline-flex items-center p-1 rounded-lg bg-[#14161a] border border-white/[0.06] text-xs">
                <button
                  type="button"
                  onClick={() => setViewMode("stacked")}
                  className={`min-h-[34px] px-2.5 py-1 rounded flex items-center gap-1.5 transition cursor-pointer ${
                    viewMode === "stacked"
                      ? "bg-zinc-800 text-zinc-100 font-medium shadow-sm"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                  title="Single column stacked card view"
                >
                  <List className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">List</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("split")}
                  className={`min-h-[34px] px-2.5 py-1 rounded flex items-center gap-1.5 transition cursor-pointer ${
                    viewMode === "split"
                      ? "bg-zinc-800 text-zinc-100 font-medium shadow-sm"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                  title="Two-column master-detail split view"
                >
                  <Columns className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Split</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setIsExportOpen(true)}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-black active:scale-[0.99] transition cursor-pointer shadow-md focus-ring"
            >
              <FileDown className="w-4 h-4" aria-hidden="true" />
              <span>Export Brief</span>
            </button>
          </div>
        </div>

        {/* 3. Panel Content */}
        {activeTab === "conflicts" && (
          <div className="space-y-4">
            {conflicts.map((conflict) => (
              <ConflictCard key={conflict.id} conflict={conflict} />
            ))}
          </div>
        )}

        {activeTab === "requirements" && (
          <div>
            {viewMode === "split" ? (
              /* Two-Column Master-Detail Split View */
              <div className="grid grid-cols-12 gap-5 items-start">
                {/* Left Column: Requirements Selector List */}
                <div className="col-span-7 space-y-3">
                  <div className="text-[11px] font-mono text-zinc-400 uppercase tracking-wider font-semibold">
                    Select a Requirement to inspect verbatim source evidence:
                  </div>
                  {requirements.map((req) => {
                    const isSelected = selectedReq?.id === req.id;
                    return (
                      <button
                        key={req.id}
                        type="button"
                        onClick={() => setSelectedReq(req)}
                        className={`w-full text-left p-4 rounded-xl border transition-all cursor-pointer focus-ring flex items-start justify-between gap-3 ${
                          isSelected
                            ? "bg-[#141820] border-emerald-500/40 shadow-md ring-1 ring-emerald-500/30"
                            : "bg-[#101217] border-white/[0.06] hover:bg-[#15171d] hover:border-white/[0.12]"
                        }`}
                      >
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[10px] text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
                              {req.id}
                            </span>
                            <span className="font-mono text-[10px] uppercase text-zinc-400 bg-[#16181f] px-1.5 py-0.5 rounded border border-white/[0.06]">
                              {req.category}
                            </span>
                            <span className="font-mono text-[10px] uppercase text-zinc-400">
                              [{req.priority}]
                            </span>
                          </div>
                          <h4 className="text-sm font-semibold text-zinc-100 leading-snug">
                            {req.title}
                          </h4>
                          <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed">
                            {req.description}
                          </p>
                        </div>

                        <ChevronRight
                          className={`w-4 h-4 shrink-0 mt-1 transition-transform ${
                            isSelected ? "text-emerald-400 translate-x-1" : "text-zinc-600"
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    );
                  })}
                </div>

                {/* Right Column: Sticky Evidence Inspection Panel */}
                <div className="col-span-5 sticky top-20 bg-[#12141a] border border-white/[0.08] rounded-xl p-5 space-y-4 shadow-xl">
                  {selectedReq ? (
                    <>
                      <div className="border-b border-white/[0.07] pb-3 space-y-1">
                        <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400">
                          <span className="text-emerald-400 font-semibold">{selectedReq.id}</span>
                          <span>{selectedReq.category}</span>
                        </div>
                        <h4 className="text-base font-semibold text-zinc-100 leading-snug">
                          {selectedReq.title}
                        </h4>
                      </div>

                      <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
                        <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 flex items-center justify-between">
                          <span className="flex items-center gap-1.5">
                            <Quote className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                            <span>Verbatim Citations</span>
                          </span>
                          <span>{selectedReq.evidence.length} sources</span>
                        </div>

                        {selectedReq.evidence.map((ev, idx) => (
                          <div
                            key={idx}
                            className="bg-[#0b0c10] border border-white/[0.06] rounded-lg p-3 space-y-2 text-xs"
                          >
                            <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400">
                              <span className="text-emerald-400 font-semibold">Citation #{idx + 1}</span>
                              <span>Message #{ev.messageIndex}</span>
                            </div>
                            <blockquote className="italic text-zinc-300 text-xs bg-[#121419] p-2.5 rounded border border-white/[0.04]">
                              &ldquo;{ev.quote}&rdquo;
                            </blockquote>
                            {ev.contextNote && (
                              <p className="text-[11px] text-zinc-400">{ev.contextNote}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <div className="py-12 text-center text-xs text-zinc-400">
                      Select a requirement from the list to view citations.
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* Stacked Cards with Drawer trigger (Default on Tablet Portrait) */
              <div className="space-y-3">
                {requirements.map((req) => (
                  <div
                    key={req.id}
                    className="bg-[#101217] border border-white/[0.08] rounded-xl p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between text-[11px] font-mono">
                      <div className="flex items-center gap-2">
                        <span className="text-emerald-400 font-semibold px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20">
                          {req.id}
                        </span>
                        <span className="text-zinc-400 px-2 py-0.5 rounded bg-[#16181f] border border-white/[0.06]">
                          {req.category}
                        </span>
                      </div>
                      <span className="text-zinc-400 uppercase">[{req.priority}]</span>
                    </div>

                    <div className="space-y-1">
                      <h4 className="text-sm font-semibold text-zinc-100">{req.title}</h4>
                      <p className="text-xs text-zinc-400 leading-relaxed">{req.description}</p>
                    </div>

                    <div className="pt-2 border-t border-white/[0.05] flex items-center justify-end">
                      <button
                        type="button"
                        onClick={() => setSelectedReqForDrawer(req)}
                        className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-emerald-300 hover:text-emerald-200 bg-emerald-950/40 border border-emerald-500/25 transition cursor-pointer focus-ring"
                      >
                        <Quote className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                        <span>View Evidence ({req.evidence.length})</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "duplicates" && (
          <DuplicateList duplicates={duplicates} />
        )}

        {activeTab === "ambiguities" && (
          <AmbiguitySection ambiguities={ambiguities} />
        )}
      </div>

      {/* Drawer for Portrait Tablet */}
      <EvidenceDrawer
        isOpen={Boolean(selectedReqForDrawer)}
        requirement={selectedReqForDrawer}
        duplicate={
          selectedReqForDrawer
            ? duplicates.find((d) => d.canonicalRequirementId === selectedReqForDrawer.id)
            : null
        }
        onClose={() => setSelectedReqForDrawer(null)}
      />

      {/* Export Modal */}
      <ExportBriefModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        reconciliation={reconciliation}
        projectContext={projectContext}
      />
    </div>
  );
};
