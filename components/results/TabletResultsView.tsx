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
    <div className="space-y-6 text-[#101C3B] dark:text-[#F2F0EA]">
      {/* 1. Executive Summary adapted for touch screens */}
      <ExecutiveSummary summary={summary} analysisDuration={analysisDuration} />

      {/* 2. Hybrid Touch Navigation Tabs */}
      <div className="bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] rounded-2xl p-5 shadow-sm space-y-5 text-[#101C3B] dark:text-[#F2F0EA]">
        <div className="flex items-center justify-between gap-3 border-b border-[#E5E3DC] dark:border-white/[0.08] pb-3.5 flex-wrap">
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
                className={`min-h-[44px] flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer focus-ring shrink-0 ${
                  activeTab === "conflicts"
                    ? "bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700 shadow-sm"
                    : "bg-[#F7F6F2] dark:bg-[#111110] text-[#64748B] dark:text-[#A7A49C] hover:text-[#101C3B] dark:hover:text-[#F2F0EA] border border-[#E5E3DC] dark:border-white/[0.08]"
                }`}
              >
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                <span>Conflicts</span>
                <span className="font-mono text-[10px] bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300 px-1.5 py-0.5 rounded border border-amber-300 dark:border-amber-700 font-bold">
                  {conflicts.length}
                </span>
              </button>
            )}

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "requirements"}
              onClick={() => setActiveTab("requirements")}
              className={`min-h-[44px] flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer focus-ring shrink-0 ${
                activeTab === "requirements"
                  ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700 shadow-sm"
                  : "bg-[#F7F6F2] dark:bg-[#111110] text-[#64748B] dark:text-[#A7A49C] hover:text-[#101C3B] dark:hover:text-[#F2F0EA] border border-[#E5E3DC] dark:border-white/[0.08]"
              }`}
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span>Requirements</span>
              <span className="font-mono text-[10px] bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 px-1.5 py-0.5 rounded border border-emerald-300 dark:border-emerald-700 font-bold">
                {requirements.length}
              </span>
            </button>

            {duplicates.length > 0 && (
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "duplicates"}
                onClick={() => setActiveTab("duplicates")}
                className={`min-h-[44px] flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer focus-ring shrink-0 ${
                  activeTab === "duplicates"
                    ? "bg-[#F0EEF9] dark:bg-[#3B62FF]/15 text-[#2146E8] dark:text-[#A5B4FC] border border-[#2146E8]/30 dark:border-[#3B62FF]/40 shadow-sm"
                    : "bg-[#F7F6F2] dark:bg-[#111110] text-[#64748B] dark:text-[#A7A49C] hover:text-[#101C3B] dark:hover:text-[#F2F0EA] border border-[#E5E3DC] dark:border-white/[0.08]"
                }`}
              >
                <Layers className="w-4 h-4 text-[#2146E8] dark:text-[#3B62FF]" aria-hidden="true" />
                <span>Duplicates</span>
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#E8E4FF] dark:bg-[#3B62FF]/25 text-[#2146E8] dark:text-[#A5B4FC] font-bold">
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
                className={`min-h-[44px] flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer focus-ring shrink-0 ${
                  activeTab === "ambiguities"
                    ? "bg-[#F0EEF9] dark:bg-[#3B62FF]/15 text-[#2146E8] dark:text-[#A5B4FC] border border-[#2146E8]/30 dark:border-[#3B62FF]/40 shadow-sm"
                    : "bg-[#F7F6F2] dark:bg-[#111110] text-[#64748B] dark:text-[#A7A49C] hover:text-[#101C3B] dark:hover:text-[#F2F0EA] border border-[#E5E3DC] dark:border-white/[0.08]"
                }`}
              >
                <HelpCircle className="w-4 h-4 text-[#2146E8] dark:text-[#3B62FF]" aria-hidden="true" />
                <span>Ambiguities</span>
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#E8E4FF] dark:bg-[#3B62FF]/25 text-[#2146E8] dark:text-[#A5B4FC] font-bold">
                  {ambiguities.length}
                </span>
              </button>
            )}
          </div>

          {/* Action & Layout Switcher */}
          <div className="flex items-center gap-2.5 ml-auto">
            {activeTab === "requirements" && (
              <div className="inline-flex items-center p-1 rounded-xl bg-[#F7F6F2] dark:bg-[#111110] border border-[#E5E3DC] dark:border-white/[0.08] text-xs">
                <button
                  type="button"
                  onClick={() => setViewMode("stacked")}
                  className={`min-h-[34px] px-2.5 py-1 rounded-lg flex items-center gap-1.5 transition cursor-pointer font-semibold ${
                    viewMode === "stacked"
                      ? "bg-white dark:bg-[#252522] text-[#101C3B] dark:text-[#F2F0EA] shadow-sm border border-[#E5E3DC] dark:border-white/[0.08]"
                      : "text-[#64748B] dark:text-[#A7A49C] hover:text-[#101C3B] dark:hover:text-[#F2F0EA]"
                  }`}
                  title="Single column stacked card view"
                >
                  <List className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">List</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("split")}
                  className={`min-h-[34px] px-2.5 py-1 rounded-lg flex items-center gap-1.5 transition cursor-pointer font-semibold ${
                    viewMode === "split"
                      ? "bg-white dark:bg-[#252522] text-[#101C3B] dark:text-[#F2F0EA] shadow-sm border border-[#E5E3DC] dark:border-white/[0.08]"
                      : "text-[#64748B] dark:text-[#A7A49C] hover:text-[#101C3B] dark:hover:text-[#F2F0EA]"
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
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-[#2146E8] hover:bg-[#1A38BA] dark:bg-[#3B62FF] dark:hover:bg-[#2A52EE] text-white active:scale-[0.99] transition cursor-pointer shadow-sm focus-ring"
            >
              <FileDown className="w-4 h-4 text-white" aria-hidden="true" />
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
                  <div className="text-[11px] font-mono text-[#64748B] dark:text-[#A7A49C] uppercase tracking-wider font-semibold">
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
                            ? "bg-[#F0EEF9] dark:bg-[#3B62FF]/15 border-[#2146E8] dark:border-[#3B62FF] shadow-sm ring-1 ring-[#2146E8]/30 dark:ring-[#3B62FF]/40"
                            : "bg-[#F7F6F2] dark:bg-[#111110] border-[#E5E3DC] dark:border-white/[0.08] hover:bg-white dark:hover:bg-[#252522] hover:border-[#CBD5E1] dark:hover:border-white/20"
                        }`}
                      >
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[10px] text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 px-1.5 py-0.5 rounded border border-emerald-200 dark:border-emerald-700 font-bold">
                              {req.id}
                            </span>
                            <span className="font-mono text-[10px] uppercase text-[#64748B] dark:text-[#A7A49C] bg-white dark:bg-[#252522] px-1.5 py-0.5 rounded border border-[#E5E3DC] dark:border-white/[0.08]">
                              {req.category}
                            </span>
                            <span className="font-mono text-[10px] uppercase text-[#64748B] dark:text-[#A7A49C] font-semibold">
                              [{req.priority}]
                            </span>
                          </div>
                          <h4 className="text-sm font-semibold text-[#101C3B] dark:text-[#F2F0EA] leading-snug">
                            {req.title}
                          </h4>
                          <p className="text-xs text-[#64748B] dark:text-[#D5D3CC] line-clamp-2 leading-relaxed">
                            {req.description}
                          </p>
                        </div>

                        <ChevronRight
                          className={`w-4 h-4 shrink-0 mt-1 transition-transform ${
                            isSelected ? "text-[#2146E8] dark:text-[#3B62FF] translate-x-1" : "text-[#94A3B8]"
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    );
                  })}
                </div>

                {/* Right Column: Sticky Evidence Inspection Panel */}
                <div className="col-span-5 sticky top-20 bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] rounded-xl p-5 space-y-4 shadow-sm text-[#101C3B] dark:text-[#F2F0EA]">
                  {selectedReq ? (
                    <>
                      <div className="border-b border-[#E5E3DC] dark:border-white/[0.08] pb-3 space-y-1">
                        <div className="flex items-center justify-between text-[11px] font-mono text-[#64748B] dark:text-[#A7A49C]">
                          <span className="text-emerald-800 dark:text-emerald-300 font-bold">{selectedReq.id}</span>
                          <span>{selectedReq.category}</span>
                        </div>
                        <h4 className="text-base font-bold text-[#101C3B] dark:text-[#F2F0EA] leading-snug">
                          {selectedReq.title}
                        </h4>
                      </div>

                      <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
                        <div className="text-[11px] font-mono uppercase tracking-wider text-[#64748B] dark:text-[#A7A49C] flex items-center justify-between font-semibold">
                          <span className="flex items-center gap-1.5">
                            <Quote className="w-3.5 h-3.5 text-[#2146E8] dark:text-[#3B62FF]" aria-hidden="true" />
                            <span>Verbatim Citations</span>
                          </span>
                          <span>{selectedReq.evidence.length} sources</span>
                        </div>

                        {selectedReq.evidence.map((ev, idx) => (
                          <div
                            key={idx}
                            className="bg-[#F7F6F2] dark:bg-[#111110] border border-[#E5E3DC] dark:border-white/[0.08] rounded-xl p-3 space-y-2 text-xs text-[#101C3B] dark:text-[#F2F0EA]"
                          >
                            <div className="flex items-center justify-between text-[10px] font-mono text-[#64748B] dark:text-[#A7A49C]">
                              <span className="text-[#2146E8] dark:text-[#90B0FF] font-bold">Citation #{idx + 1}</span>
                              <span>Message #{ev.messageIndex}</span>
                            </div>
                            <blockquote className="italic text-[#475569] dark:text-[#D5D3CC] text-xs bg-white dark:bg-[#1B1B19] p-2.5 rounded-lg border border-[#E5E3DC] dark:border-white/[0.08]">
                              &ldquo;{ev.quote}&rdquo;
                            </blockquote>
                            {ev.contextNote && (
                              <p className="text-[11px] text-[#64748B] dark:text-[#A7A49C]">{ev.contextNote}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <div className="py-12 text-center text-xs text-[#64748B] dark:text-[#A7A49C]">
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
                    className="bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] rounded-xl p-4 space-y-3 text-[#101C3B] dark:text-[#F2F0EA] shadow-sm"
                  >
                    <div className="flex items-center justify-between text-[11px] font-mono">
                      <div className="flex items-center gap-2">
                        <span className="text-emerald-800 dark:text-emerald-300 font-bold px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-700">
                          {req.id}
                        </span>
                        <span className="text-[#64748B] dark:text-[#A7A49C] px-2 py-0.5 rounded bg-[#F7F6F2] dark:bg-[#252522] border border-[#E5E3DC] dark:border-white/[0.08]">
                          {req.category}
                        </span>
                      </div>
                      <span className="text-[#64748B] dark:text-[#A7A49C] uppercase font-semibold">[{req.priority}]</span>
                    </div>

                    <div className="space-y-1">
                      <h4 className="text-sm font-semibold text-[#101C3B] dark:text-[#F2F0EA]">{req.title}</h4>
                      <p className="text-xs text-[#64748B] dark:text-[#D5D3CC] leading-relaxed">{req.description}</p>
                    </div>

                    <div className="pt-2 border-t border-[#E5E3DC] dark:border-white/[0.08] flex items-center justify-end">
                      <button
                        type="button"
                        onClick={() => setSelectedReqForDrawer(req)}
                        className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#2146E8] dark:text-[#A5B4FC] hover:text-[#1A38BA] bg-[#F0EEF9] dark:bg-[#252522] hover:bg-[#E8E4FF] dark:hover:bg-[#2C2C28] border border-[#2146E8]/20 dark:border-white/[0.08] transition cursor-pointer focus-ring"
                      >
                        <Quote className="w-3.5 h-3.5 text-[#2146E8] dark:text-[#3B62FF]" aria-hidden="true" />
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
