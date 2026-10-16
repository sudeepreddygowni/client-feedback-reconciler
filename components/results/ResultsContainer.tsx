import React, { useState, useRef, KeyboardEvent } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Layers,
  FileDown,
  ShieldCheck,
  Check,
  Sliders,
  Bot,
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
import { MobileResultsView } from "./MobileResultsView";
import { TabletResultsView } from "./TabletResultsView";
interface ResultsContainerProps {
  reconciliation: ReconciledFeedback;
  onEditFeedback?: () => void;
  onReset?: () => void;
  analysisDuration?: number | null;
  rawFeedback?: string;
  projectContext?: string;
  isAgentOpen?: boolean;
  onOpenAgent?: () => void;
}

type TabType = "conflicts" | "tensions" | "requirements" | "ambiguities" | "duplicates";

export const ResultsContainer: React.FC<ResultsContainerProps> = ({
  reconciliation,
  onEditFeedback,
  onReset,
  analysisDuration,
  rawFeedback,
  projectContext,
  isAgentOpen = false,
  onOpenAgent,
}) => {
  const hasConflicts = reconciliation.conflicts && reconciliation.conflicts.length > 0;
  const hasTensions = reconciliation.tensions && reconciliation.tensions.length > 0;

  const [activeTab, setActiveTab] = useState<TabType>(
    hasConflicts ? "conflicts" : hasTensions ? "tensions" : "requirements"
  );
  const [selectedReqForEvidence, setSelectedReqForEvidence] = useState<RequirementItem | null>(null);
  const [isExportOpen, setIsExportOpen] = useState(false);

  // Available tabs in order
  const availableTabs: TabType[] = [
    "conflicts",
    ...(reconciliation.tensions && reconciliation.tensions.length > 0 ? (["tensions"] as const) : []),
    "requirements",
    ...(reconciliation.ambiguities && reconciliation.ambiguities.length > 0 ? (["ambiguities"] as const) : []),
    ...(reconciliation.duplicates && reconciliation.duplicates.length > 0 ? (["duplicates"] as const) : []),
  ];

  const tabListRef = useRef<HTMLDivElement>(null);

  // Keyboard navigation for accessible tabs (ArrowLeft, ArrowRight, Home, End)
  const handleTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>, currentTab: TabType) => {
    const currentIndex = availableTabs.indexOf(currentTab);
    let nextIndex = currentIndex;

    if (e.key === "ArrowRight") {
      e.preventDefault();
      nextIndex = (currentIndex + 1) % availableTabs.length;
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      nextIndex = (currentIndex - 1 + availableTabs.length) % availableTabs.length;
    } else if (e.key === "Home") {
      e.preventDefault();
      nextIndex = 0;
    } else if (e.key === "End") {
      e.preventDefault();
      nextIndex = availableTabs.length - 1;
    }

    if (nextIndex !== currentIndex) {
      const nextTab = availableTabs[nextIndex];
      setActiveTab(nextTab);
      const nextButton = document.getElementById(`tab-${nextTab}`);
      nextButton?.focus();
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 1. Phone View (< 768px): Purpose-built mobile workflow */}
      <div className="block md:hidden">
        <MobileResultsView
          reconciliation={reconciliation}
          onEditFeedback={onEditFeedback}
          onReset={onReset}
          analysisDuration={analysisDuration}
          projectContext={projectContext}
        />
      </div>

      {/* 2. Tablet View (768px – 1023px): Touch-first hybrid workflow */}
      <div className="hidden md:block lg:hidden">
        <TabletResultsView
          reconciliation={reconciliation}
          onEditFeedback={onEditFeedback}
          onReset={onReset}
          analysisDuration={analysisDuration}
          projectContext={projectContext}
        />
      </div>

      {/* 3. Desktop Workstation (≥ 1024px): Full desktop workstation experience */}
      <div className="hidden lg:block space-y-6">
        {/* 1. Executive Summary & KPIs */}
        <ExecutiveSummary summary={reconciliation.summary} analysisDuration={analysisDuration} />

        {/* 2. Primary Results Workspace */}
        <div className="flex items-start gap-6">
          <div className="flex-1 min-w-0 bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] rounded-2xl p-5 sm:p-6 shadow-sm space-y-6 text-[#101C3B] dark:text-[#F2F0EA]">
        {/* Navigation Tabs + Action Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E5E3DC] dark:border-white/[0.08] pb-4">
          <div
            ref={tabListRef}
            role="tablist"
            aria-label="Reconciliation findings breakdown"
            className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs"
          >
            {/* Conflicts Tab */}
            <button
              id="tab-conflicts"
              role="tab"
              type="button"
              aria-selected={activeTab === "conflicts"}
              aria-controls="panel-conflicts"
              tabIndex={activeTab === "conflicts" ? 0 : -1}
              onClick={() => setActiveTab("conflicts")}
              onKeyDown={(e) => handleTabKeyDown(e, "conflicts")}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer focus-ring shrink-0 ${
                activeTab === "conflicts"
                  ? "bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700/50 shadow-sm"
                  : "bg-[#F7F6F2] dark:bg-white/5 text-[#64748B] dark:text-[#A7A49C] hover:text-[#101C3B] dark:hover:text-white border border-[#E5E3DC] dark:border-white/[0.08] hover:border-[#CBD5E1]"
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" aria-hidden="true" />
              <span>Contradictions &amp; Decisions</span>
              <span className={`font-mono text-[10px] px-1.5 py-0.5 rounded border font-semibold ${
                activeTab === "conflicts"
                  ? "bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200 border-amber-300 dark:border-amber-700/50"
                  : "bg-white dark:bg-white/10 text-[#64748B] dark:text-[#A7A49C] border-[#E5E3DC] dark:border-white/[0.08]"
              }`}>
                {reconciliation.conflicts.length}
              </span>
            </button>

            {/* Stylistic Tensions Tab */}
            {reconciliation.tensions && reconciliation.tensions.length > 0 && (
              <button
                id="tab-tensions"
                role="tab"
                type="button"
                aria-selected={activeTab === "tensions"}
                aria-controls="panel-tensions"
                tabIndex={activeTab === "tensions" ? 0 : -1}
                onClick={() => setActiveTab("tensions")}
                onKeyDown={(e) => handleTabKeyDown(e, "tensions")}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer focus-ring shrink-0 ${
                  activeTab === "tensions"
                    ? "bg-[#F0EEF9] dark:bg-[#252522] text-[#2146E8] dark:text-[#3B62FF] border border-[#2146E8]/30 dark:border-[#3B62FF]/40 shadow-sm"
                    : "bg-[#F7F6F2] dark:bg-white/5 text-[#64748B] dark:text-[#A7A49C] hover:text-[#101C3B] dark:hover:text-white border border-[#E5E3DC] dark:border-white/[0.08] hover:border-[#CBD5E1]"
                }`}
              >
                <Sliders className="w-3.5 h-3.5 text-[#2146E8] dark:text-[#3B62FF] shrink-0" aria-hidden="true" />
                <span>Stylistic Tensions</span>
                <span className={`font-mono text-[10px] px-1.5 py-0.5 rounded border font-semibold ${
                  activeTab === "tensions"
                    ? "bg-[#E8E4FF] dark:bg-[#2A4FE8]/30 text-[#2146E8] dark:text-[#3B62FF] border-[#2146E8]/20 dark:border-[#3B62FF]/30"
                    : "bg-white dark:bg-white/10 text-[#64748B] dark:text-[#A7A49C] border-[#E5E3DC] dark:border-white/[0.08]"
                }`}>
                  {reconciliation.tensions.length}
                </span>
              </button>
            )}

            {/* Requirements Tab */}
            <button
              id="tab-requirements"
              role="tab"
              type="button"
              aria-selected={activeTab === "requirements"}
              aria-controls="panel-requirements"
              tabIndex={activeTab === "requirements" ? 0 : -1}
              onClick={() => setActiveTab("requirements")}
              onKeyDown={(e) => handleTabKeyDown(e, "requirements")}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer focus-ring shrink-0 ${
                activeTab === "requirements"
                  ? "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700/50 shadow-sm"
                  : "bg-[#F7F6F2] dark:bg-white/5 text-[#64748B] dark:text-[#A7A49C] hover:text-[#101C3B] dark:hover:text-white border border-[#E5E3DC] dark:border-white/[0.08] hover:border-[#CBD5E1]"
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
              <span>Actionable Tasks</span>
              <span className={`font-mono text-[10px] px-1.5 py-0.5 rounded border font-semibold ${
                activeTab === "requirements"
                  ? "bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200 border-emerald-300 dark:border-emerald-700/50"
                  : "bg-white dark:bg-white/10 text-[#64748B] dark:text-[#A7A49C] border-[#E5E3DC] dark:border-white/[0.08]"
              }`}>
                {reconciliation.requirements.length}
              </span>
            </button>

            {/* Ambiguities Tab */}
            {reconciliation.ambiguities.length > 0 && (
              <button
                id="tab-ambiguities"
                role="tab"
                type="button"
                aria-selected={activeTab === "ambiguities"}
                aria-controls="panel-ambiguities"
                tabIndex={activeTab === "ambiguities" ? 0 : -1}
                onClick={() => setActiveTab("ambiguities")}
                onKeyDown={(e) => handleTabKeyDown(e, "ambiguities")}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer focus-ring shrink-0 ${
                  activeTab === "ambiguities"
                    ? "bg-[#F0EEF9] dark:bg-[#252522] text-[#2146E8] dark:text-[#3B62FF] border border-[#2146E8]/30 dark:border-[#3B62FF]/40 shadow-sm"
                    : "bg-[#F7F6F2] dark:bg-white/5 text-[#64748B] dark:text-[#A7A49C] hover:text-[#101C3B] dark:hover:text-white border border-[#E5E3DC] dark:border-white/[0.08] hover:border-[#CBD5E1]"
                }`}
              >
                <HelpCircle className="w-3.5 h-3.5 text-[#2146E8] dark:text-[#3B62FF] shrink-0" aria-hidden="true" />
                <span>Subjective Traps</span>
                <span className={`font-mono text-[10px] px-1.5 py-0.5 rounded border font-semibold ${
                  activeTab === "ambiguities"
                    ? "bg-[#E8E4FF] dark:bg-[#2A4FE8]/30 text-[#2146E8] dark:text-[#3B62FF] border-[#2146E8]/20 dark:border-[#3B62FF]/30"
                    : "bg-white dark:bg-white/10 text-[#64748B] dark:text-[#A7A49C] border-[#E5E3DC] dark:border-white/[0.08]"
                }`}>
                  {reconciliation.ambiguities.length}
                </span>
              </button>
            )}

            {/* Duplicates Tab */}
            {reconciliation.duplicates.length > 0 && (
              <button
                id="tab-duplicates"
                role="tab"
                type="button"
                aria-selected={activeTab === "duplicates"}
                aria-controls="panel-duplicates"
                tabIndex={activeTab === "duplicates" ? 0 : -1}
                onClick={() => setActiveTab("duplicates")}
                onKeyDown={(e) => handleTabKeyDown(e, "duplicates")}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer focus-ring shrink-0 ${
                  activeTab === "duplicates"
                    ? "bg-[#F0EEF9] dark:bg-[#252522] text-[#2146E8] dark:text-[#3B62FF] border border-[#2146E8]/30 dark:border-[#3B62FF]/40 shadow-sm"
                    : "bg-[#F7F6F2] dark:bg-white/5 text-[#64748B] dark:text-[#A7A49C] hover:text-[#101C3B] dark:hover:text-white border border-[#E5E3DC] dark:border-white/[0.08] hover:border-[#CBD5E1]"
                }`}
              >
                <Layers className="w-3.5 h-3.5 text-[#2146E8] dark:text-[#3B62FF] shrink-0" aria-hidden="true" />
                <span>Repeated Mentions</span>
                <span className={`font-mono text-[10px] px-1.5 py-0.5 rounded border font-semibold ${
                  activeTab === "duplicates"
                    ? "bg-[#E8E4FF] dark:bg-[#2A4FE8]/30 text-[#2146E8] dark:text-[#3B62FF] border-[#2146E8]/20 dark:border-[#3B62FF]/30"
                    : "bg-white dark:bg-white/10 text-[#64748B] dark:text-[#A7A49C] border-[#E5E3DC] dark:border-white/[0.08]"
                }`}>
                  {reconciliation.duplicates.length}
                </span>
              </button>
            )}
          </div>

          {/* Action Export Button */}
          <div className="flex items-center gap-2 shrink-0">
            {onEditFeedback && (
              <button
                type="button"
                onClick={onEditFeedback}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#101C3B] dark:text-[#F2F0EA] bg-white dark:bg-[#1B1B19] hover:bg-[#F7F6F2] dark:hover:bg-[#252522] border border-[#E5E3DC] dark:border-white/[0.08] hover:border-[#CBD5E1] dark:hover:border-white/20 transition-colors cursor-pointer focus-ring"
              >
                <span>Edit Raw Feedback</span>
              </button>
            )}
            {onOpenAgent && (
              <button
                type="button"
                onClick={onOpenAgent}
                aria-pressed={isAgentOpen}
                aria-label="Toggle Reconcile Agent"
                className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer focus-ring ${
                  isAgentOpen
                    ? "bg-[#2146E8] text-white border border-[#2146E8] shadow-sm"
                    : "bg-[#F0EEF9] dark:bg-[#252522] text-[#2146E8] dark:text-[#A5B4FC] hover:bg-[#E8E4FF] dark:hover:bg-[#2C2C28] border border-[#2146E8]/20 dark:border-white/[0.08]"
                }`}
              >
                <Bot className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reconcile Agent</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsExportOpen(true)}
              aria-label="Export revision brief and clarification email"
              className="inline-flex items-center justify-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#2146E8] hover:bg-[#1A38BA] text-white transition-colors shadow-sm cursor-pointer self-start sm:self-auto shrink-0 focus-ring"
            >
              <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export Revision Brief</span>
            </button>
          </div>
        </div>

        {/* Tab Content Display */}
        <div>
          {/* Conflicts Panel */}
          {activeTab === "conflicts" && (
            <div
              id="panel-conflicts"
              role="tabpanel"
              aria-labelledby="tab-conflicts"
              tabIndex={0}
              className="space-y-4 focus-ring rounded-lg"
            >
              {/* Human-in-the-Loop Decision Workspace Banner */}
              <div className="bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-700/30 rounded-xl p-4 flex items-start gap-3 text-xs leading-relaxed text-amber-950 dark:text-amber-200">
                <ShieldCheck className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <strong className="text-amber-900 dark:text-amber-300 font-semibold block mb-0.5">
                    Human-in-the-Loop Decision Principle
                  </strong>
                  <span className="text-amber-900/80 dark:text-amber-200/80">
                    The engine flags contradictory or changed client directives for team review. In compliance with strict AI safety, the model isolates discrepancies and formulates clarifying inquiries rather than making unverified guesses about client intent.
                  </span>
                </div>
              </div>

              {reconciliation.conflicts.length === 0 ? (
                <div className="text-center py-12 bg-[#F7F6F2] dark:bg-[#111110]/60 rounded-xl border border-[#E5E3DC] dark:border-white/[0.08] p-6 space-y-2">
                  <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-700 flex items-center justify-center mx-auto text-emerald-700 dark:text-emerald-300">
                    <Check className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <h4 className="text-sm font-semibold text-[#101C3B] dark:text-[#F2F0EA]">No Contradictions Detected</h4>
                  <p className="text-xs text-[#64748B] dark:text-[#A7A49C] max-w-md mx-auto">
                    No conflicting instructions detected in this feedback batch. Directives appear sequential or compatible without opposing statements.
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

          {/* Tensions Panel */}
          {activeTab === "tensions" && reconciliation.tensions && (
            <div
              id="panel-tensions"
              role="tabpanel"
              aria-labelledby="tab-tensions"
              tabIndex={0}
              className="space-y-4 focus-ring rounded-lg"
            >
              <div className="bg-[#F7F6F2] dark:bg-[#111110]/60 border border-[#E5E3DC] dark:border-white/[0.08] rounded-xl p-4 flex items-start gap-3 text-xs leading-relaxed text-[#101C3B] dark:text-[#F2F0EA]">
                <Sliders className="w-4 h-4 text-[#2146E8] dark:text-[#A5B4FC] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <strong className="text-[#101C3B] dark:text-[#F2F0EA] font-semibold block mb-0.5">
                    Design Hierarchy &amp; Stylistic Calibration
                  </strong>
                  <span className="text-[#64748B] dark:text-[#A7A49C]">
                    Unlike hard contradictions that require mutually exclusive client choices, these reflect competing aesthetic directions that can be balanced harmoniously through deliberate visual hierarchy and design craft.
                  </span>
                </div>
              </div>

              {reconciliation.tensions.length === 0 ? (
                <div className="text-center py-12 bg-[#F7F6F2] dark:bg-[#111110]/60 rounded-xl border border-[#E5E3DC] dark:border-white/[0.08] p-6 space-y-2">
                  <h4 className="text-sm font-semibold text-[#101C3B] dark:text-[#F2F0EA]">No Stylistic Tensions Identified</h4>
                  <p className="text-xs text-[#64748B] dark:text-[#A7A49C] max-w-md mx-auto">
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

          {/* Requirements Panel */}
          {activeTab === "requirements" && (
            <div
              id="panel-requirements"
              role="tabpanel"
              aria-labelledby="tab-requirements"
              tabIndex={0}
              className="space-y-4 focus-ring rounded-lg"
            >
              <RequirementList
                requirements={reconciliation.requirements}
                duplicates={reconciliation.duplicates}
                onOpenEvidence={(req) => setSelectedReqForEvidence(req)}
              />
            </div>
          )}

          {/* Ambiguities Panel */}
          {activeTab === "ambiguities" && (
            <div
              id="panel-ambiguities"
              role="tabpanel"
              aria-labelledby="tab-ambiguities"
              tabIndex={0}
              className="space-y-4 focus-ring rounded-lg"
            >
              <div className="bg-[#F7F6F2] dark:bg-[#111110]/60 border border-[#E5E3DC] dark:border-white/[0.08] rounded-xl p-4 text-xs leading-relaxed text-[#101C3B] dark:text-[#F2F0EA]">
                <strong className="text-[#101C3B] dark:text-[#F2F0EA] font-semibold block mb-0.5">
                  Subjective Buzzword Protection
                </strong>
                <span className="text-[#64748B] dark:text-[#A7A49C]">
                  Vague phrases like &ldquo;make it pop&rdquo; or &ldquo;clean modern look&rdquo; trigger scope creep and endless revision loops. Below are isolated phrases with concrete interpretation choices and client questions.
                </span>
              </div>
              <AmbiguitySection ambiguities={reconciliation.ambiguities} />
            </div>
          )}

          {/* Duplicates Panel */}
          {activeTab === "duplicates" && (
            <div
              id="panel-duplicates"
              role="tabpanel"
              aria-labelledby="tab-duplicates"
              tabIndex={0}
              className="space-y-4 focus-ring rounded-lg"
            >
              <div className="bg-[#F7F6F2] dark:bg-[#111110]/60 border border-[#E5E3DC] dark:border-white/[0.08] rounded-xl p-4 text-xs leading-relaxed text-[#101C3B] dark:text-[#F2F0EA]">
                <strong className="text-[#101C3B] dark:text-[#F2F0EA] font-semibold block mb-0.5">
                  Deduplication Summary
                </strong>
                <span className="text-[#64748B] dark:text-[#A7A49C]">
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
        projectContext={projectContext}
      />
    </div>
  </div>
</div>
);
};
