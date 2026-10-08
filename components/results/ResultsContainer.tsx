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
          <div className="flex-1 min-w-0 bg-[#0f1115] border border-white/[0.08] rounded-xl p-5 sm:p-7 shadow-xl space-y-6">
        {/* Navigation Tabs + Action Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/[0.07] pb-4">
          <div
            ref={tabListRef}
            role="tablist"
            aria-label="Reconciliation findings breakdown"
            className="flex items-center gap-2 overflow-x-auto pb-1 text-xs"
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
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg font-medium transition-all cursor-pointer focus-ring shrink-0 ${
                activeTab === "conflicts"
                  ? "bg-amber-500/15 text-amber-300 border border-amber-500/35 shadow-sm"
                  : "bg-[#14161a] text-zinc-400 hover:text-zinc-200 border border-white/[0.06] hover:border-white/[0.12]"
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
              <span>Contradictions &amp; Decisions</span>
              <span className="font-mono text-[10px] bg-amber-950/80 text-amber-300 px-1.5 py-0.5 rounded border border-amber-500/25 font-semibold">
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
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg font-medium transition-all cursor-pointer focus-ring shrink-0 ${
                  activeTab === "tensions"
                    ? "bg-purple-500/15 text-purple-300 border border-purple-500/35 shadow-sm"
                    : "bg-[#14161a] text-zinc-400 hover:text-zinc-200 border border-white/[0.06] hover:border-white/[0.12]"
                }`}
              >
                <Sliders className="w-3.5 h-3.5 text-purple-400 shrink-0" aria-hidden="true" />
                <span>Stylistic Tensions</span>
                <span className="font-mono text-[10px] bg-purple-950/80 text-purple-300 px-1.5 py-0.5 rounded border border-purple-500/25 font-semibold">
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
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg font-medium transition-all cursor-pointer focus-ring shrink-0 ${
                activeTab === "requirements"
                  ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 shadow-sm"
                  : "bg-[#14161a] text-zinc-400 hover:text-zinc-200 border border-white/[0.06] hover:border-white/[0.12]"
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
              <span>Actionable Tasks</span>
              <span className="font-mono text-[10px] bg-emerald-950/80 text-emerald-300 px-1.5 py-0.5 rounded border border-emerald-500/25 font-semibold">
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
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg font-medium transition-all cursor-pointer focus-ring shrink-0 ${
                  activeTab === "ambiguities"
                    ? "bg-sky-500/15 text-sky-300 border border-sky-500/35 shadow-sm"
                    : "bg-[#14161a] text-zinc-400 hover:text-zinc-200 border border-white/[0.06] hover:border-white/[0.12]"
                }`}
              >
                <HelpCircle className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
                <span>Subjective Traps</span>
                <span className="font-mono text-[10px] bg-sky-950/80 text-sky-300 px-1.5 py-0.5 rounded border border-sky-500/25 font-semibold">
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
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg font-medium transition-all cursor-pointer focus-ring shrink-0 ${
                  activeTab === "duplicates"
                    ? "bg-[#1c2027] text-zinc-100 border border-white/[0.14] shadow-sm"
                    : "bg-[#14161a] text-zinc-400 hover:text-zinc-200 border border-white/[0.06] hover:border-white/[0.12]"
                }`}
              >
                <Layers className="w-3.5 h-3.5 text-zinc-400 shrink-0" aria-hidden="true" />
                <span>Repeated Mentions</span>
                <span className="font-mono text-[10px] bg-[#0c0d10] text-zinc-400 px-1.5 py-0.5 rounded border border-white/[0.06] font-semibold">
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
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium text-zinc-300 bg-[#15181e] hover:bg-[#1d2128] border border-white/[0.08] hover:border-white/[0.14] transition-colors cursor-pointer focus-ring"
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
                className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer focus-ring ${
                  isAgentOpen
                    ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 shadow-sm"
                    : "bg-[#15181e] text-zinc-300 hover:text-zinc-100 border border-white/[0.08] hover:border-white/[0.16]"
                }`}
              >
                <Bot className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                <span>Reconcile Agent</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsExportOpen(true)}
              aria-label="Export revision brief and clarification email"
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-zinc-950 transition-colors shadow-md shadow-emerald-500/10 cursor-pointer self-start sm:self-auto shrink-0 focus-ring"
            >
              <FileDown className="w-4 h-4" aria-hidden="true" />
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
              <div className="bg-amber-500/[0.04] border border-amber-500/20 rounded-xl p-4 flex items-start gap-3 text-xs leading-relaxed">
                <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <strong className="text-amber-300 font-semibold block mb-0.5">
                    Human-in-the-Loop Decision Principle
                  </strong>
                  <span className="text-zinc-300">
                    The engine flags contradictory or changed client directives for team review. In compliance with strict AI safety, the model isolates discrepancies and formulates clarifying inquiries rather than making unverified guesses about client intent.
                  </span>
                </div>
              </div>

              {reconciliation.conflicts.length === 0 ? (
                <div className="text-center py-12 bg-[#13161a] rounded-xl border border-white/[0.07] p-6 space-y-2">
                  <div className="w-8 h-8 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto text-emerald-400">
                    <Check className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <h4 className="text-sm font-semibold text-zinc-200">No Contradictions Detected</h4>
                  <p className="text-xs text-zinc-400 max-w-md mx-auto">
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
              <div className="bg-purple-500/[0.04] border border-purple-500/20 rounded-xl p-4 flex items-start gap-3 text-xs leading-relaxed">
                <Sliders className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" aria-hidden="true" />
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
                <div className="text-center py-12 bg-[#13161a] rounded-xl border border-white/[0.07] p-6 space-y-2">
                  <h4 className="text-sm font-semibold text-zinc-200">No Stylistic Tensions Identified</h4>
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

          {/* Duplicates Panel */}
          {activeTab === "duplicates" && (
            <div
              id="panel-duplicates"
              role="tabpanel"
              aria-labelledby="tab-duplicates"
              tabIndex={0}
              className="space-y-4 focus-ring rounded-lg"
            >
              <div className="bg-[#13161a] border border-white/[0.07] rounded-xl p-4 text-xs leading-relaxed text-zinc-300">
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
        projectContext={projectContext}
      />
    </div>
  </div>
</div>
);
};
