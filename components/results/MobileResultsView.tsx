"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Layers,
  FileDown,
  Quote,
  ArrowLeft,
  Sliders,
  Share2,
  Copy,
  Check,
  RotateCcw,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { ReconciledFeedback, RequirementItem } from "@/lib/schemas/reconciliation";
import { ConflictCard } from "./ConflictCard";
import { TensionCard } from "./TensionCard";
import { AmbiguitySection } from "./AmbiguitySection";
import { DuplicateList } from "./DuplicateList";
import { EvidenceDrawer } from "./EvidenceDrawer";
import { ExportBriefModal } from "./ExportBriefModal";
import { useToast } from "@/lib/toastContext";

interface MobileResultsViewProps {
  reconciliation: ReconciledFeedback;
  onEditFeedback?: () => void;
  onReset?: () => void;
  analysisDuration?: number | null;
  projectContext?: string;
}

export const MobileResultsView: React.FC<MobileResultsViewProps> = ({
  reconciliation,
  onEditFeedback,
  onReset,
  analysisDuration,
  projectContext,
}) => {
  const { showToast } = useToast();
  const [selectedReqForEvidence, setSelectedReqForEvidence] = useState<RequirementItem | null>(null);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [copiedBrief, setCopiedBrief] = useState(false);
  const [showDuplicates, setShowDuplicates] = useState(false);
  const [showAmbiguities, setShowAmbiguities] = useState(false);

  const summary = reconciliation.summary;
  const conflicts = reconciliation.conflicts || [];
  const tensions = reconciliation.tensions || [];
  const requirements = reconciliation.requirements || [];
  const duplicates = reconciliation.duplicates || [];
  const ambiguities = reconciliation.ambiguities || [];

  const handleCopyMarkdownSummary = async () => {
    try {
      const markdown = `# Revision Brief — ${summary.keyTakeaway}\n\n- Requirements: ${summary.requirementCount}\n- Conflicts: ${summary.conflictCount}\n- Ambiguities: ${summary.ambiguityCount}\n- Duplicates: ${summary.duplicateCount}\n\n${requirements.map((r, i) => `${i + 1}. [${r.priority.toUpperCase()}] ${r.title}: ${r.description}`).join("\n")}`;
      await navigator.clipboard.writeText(markdown);
      setCopiedBrief(true);
      setTimeout(() => setCopiedBrief(false), 2000);
      showToast({
        title: "Brief summary copied",
        description: "Markdown brief summary copied to clipboard.",
        variant: "success",
        icon: <Check className="w-4 h-4 text-emerald-400" />,
      });
    } catch {
      showToast({
        title: "Copy failed",
        description: "Could not access clipboard.",
        variant: "error",
      });
    }
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="space-y-6 text-zinc-100">
      {/* 1. Mobile Executive Key Takeaway & Meta Card */}
      <div className="bg-[#0f1115] border border-white/[0.08] rounded-xl p-4 space-y-3.5 shadow-md">
        <div className="flex items-center justify-between text-xs border-b border-white/[0.06] pb-2.5">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400" aria-hidden="true" />
            <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400 font-semibold">
              Reconciliation Summary
            </span>
          </div>
          {analysisDuration != null && (
            <span className="font-mono text-[10px] text-zinc-400">
              Completed in {analysisDuration}s
            </span>
          )}
        </div>

        <div>
          <h3 className="text-base font-semibold text-zinc-50 leading-snug">
            {summary.keyTakeaway}
          </h3>
        </div>

        {/* Priority KPI Quick Chips (Tappable to jump down) */}
        <div className="grid grid-cols-2 gap-2 pt-1 font-mono text-xs">
          {conflicts.length > 0 && (
            <button
              type="button"
              onClick={() => scrollToSection("mobile-sec-conflicts")}
              className="min-h-[44px] flex items-center justify-between px-3 py-2 rounded-lg bg-amber-500/10 border border-amber-500/25 text-amber-300 hover:bg-amber-500/15 transition cursor-pointer text-left focus-ring"
            >
              <span className="flex items-center gap-1.5 font-medium">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                <span>Conflicts</span>
              </span>
              <span className="font-bold text-amber-400">{summary.conflictCount}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => scrollToSection("mobile-sec-requirements")}
            className="min-h-[44px] flex items-center justify-between px-3 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 hover:bg-emerald-500/15 transition cursor-pointer text-left focus-ring"
          >
            <span className="flex items-center gap-1.5 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
              <span>Requirements</span>
            </span>
            <span className="font-bold text-emerald-400">{summary.requirementCount}</span>
          </button>

          {duplicates.length > 0 && (
            <button
              type="button"
              onClick={() => scrollToSection("mobile-sec-duplicates")}
              className="min-h-[44px] flex items-center justify-between px-3 py-2 rounded-lg bg-zinc-800/60 border border-white/[0.08] text-zinc-300 hover:bg-zinc-800 transition cursor-pointer text-left focus-ring"
            >
              <span className="flex items-center gap-1.5 font-medium">
                <Layers className="w-3.5 h-3.5 text-zinc-400 shrink-0" aria-hidden="true" />
                <span>Duplicates</span>
              </span>
              <span className="font-bold text-zinc-200">{summary.duplicateCount}</span>
            </button>
          )}

          {ambiguities.length > 0 && (
            <button
              type="button"
              onClick={() => scrollToSection("mobile-sec-ambiguities")}
              className="min-h-[44px] flex items-center justify-between px-3 py-2 rounded-lg bg-sky-500/10 border border-sky-500/25 text-sky-300 hover:bg-sky-500/15 transition cursor-pointer text-left focus-ring"
            >
              <span className="flex items-center gap-1.5 font-medium">
                <HelpCircle className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
                <span>Ambiguities</span>
              </span>
              <span className="font-bold text-sky-400">{summary.ambiguityCount}</span>
            </button>
          )}
        </div>

        {/* Primary Action Buttons (Touch targets >= 44px) */}
        <div className="flex flex-col sm:flex-row items-stretch gap-2.5 pt-2 border-t border-white/[0.06]">
          <button
            type="button"
            onClick={() => setIsExportOpen(true)}
            className="min-h-[44px] w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-black active:scale-[0.99] transition cursor-pointer shadow-md shadow-emerald-500/10 focus-ring"
          >
            <FileDown className="w-4 h-4 text-black" aria-hidden="true" />
            <span>Export Revision Brief</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyMarkdownSummary}
              className="min-h-[44px] flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-[#16181f] hover:bg-[#1f222b] text-zinc-300 border border-white/[0.08] transition cursor-pointer focus-ring"
            >
              {copiedBrief ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                  <span className="text-emerald-300">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
                  <span>Copy Summary</span>
                </>
              )}
            </button>

            {onEditFeedback && (
              <button
                type="button"
                onClick={onEditFeedback}
                className="min-h-[44px] flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-[#16181f] hover:bg-[#1f222b] text-zinc-300 border border-white/[0.08] transition cursor-pointer focus-ring"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
                <span>Edit Input</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 2. PRIORITY SECTION 1: CONFLICTS (Surfaced First) */}
      {conflicts.length > 0 && (
        <section id="mobile-sec-conflicts" className="space-y-3.5 scroll-mt-20">
          <div className="flex items-center justify-between border-b border-amber-500/20 pb-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400" aria-hidden="true" />
              <h4 className="text-sm font-semibold text-zinc-100 font-mono uppercase tracking-wide">
                Direct Contradictions
              </h4>
            </div>
            <span className="text-xs font-mono font-bold text-amber-400 bg-amber-500/15 px-2 py-0.5 rounded border border-amber-500/30">
              {conflicts.length} {conflicts.length === 1 ? "conflict" : "conflicts"}
            </span>
          </div>

          <div className="space-y-4">
            {conflicts.map((conflict) => (
              <ConflictCard key={conflict.id} conflict={conflict} />
            ))}
          </div>
        </section>
      )}

      {/* 3. PRIORITY SECTION 2: STYLISTIC TENSIONS (If any) */}
      {tensions.length > 0 && (
        <section id="mobile-sec-tensions" className="space-y-3.5 scroll-mt-20">
          <div className="flex items-center justify-between border-b border-amber-500/20 pb-2">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-amber-400" aria-hidden="true" />
              <h4 className="text-sm font-semibold text-zinc-100 font-mono uppercase tracking-wide">
                Stylistic Tensions
              </h4>
            </div>
            <span className="text-xs font-mono font-bold text-amber-400 bg-amber-500/15 px-2 py-0.5 rounded border border-amber-500/30">
              {tensions.length}
            </span>
          </div>

          <div className="space-y-4">
            {tensions.map((tension) => (
              <TensionCard key={tension.id} tension={tension} />
            ))}
          </div>
        </section>
      )}

      {/* 4. PRIORITY SECTION 3: ATOMIC REQUIREMENTS */}
      <section id="mobile-sec-requirements" className="space-y-3.5 scroll-mt-20">
        <div className="flex items-center justify-between border-b border-emerald-500/20 pb-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" aria-hidden="true" />
            <h4 className="text-sm font-semibold text-zinc-100 font-mono uppercase tracking-wide">
              Actionable Requirements
            </h4>
          </div>
          <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-500/15 px-2 py-0.5 rounded border border-emerald-500/30">
            {requirements.length} {requirements.length === 1 ? "task" : "tasks"}
          </span>
        </div>

        <div className="space-y-3">
          {requirements.map((req) => (
            <div
              key={req.id}
              className="bg-[#0f1115] border border-white/[0.08] rounded-xl p-4 space-y-3 shadow-sm"
            >
              {/* Header Badges */}
              <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                <div className="flex items-center gap-1.5">
                  <span className="text-emerald-400 font-semibold px-1.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20">
                    {req.id}
                  </span>
                  <span className="text-zinc-400 px-1.5 py-0.5 rounded bg-[#15181e] border border-white/[0.06] uppercase">
                    {req.category}
                  </span>
                </div>

                <span
                  className={`px-2 py-0.5 rounded uppercase font-medium border ${
                    req.priority === "high"
                      ? "bg-rose-500/10 text-rose-300 border-rose-500/20"
                      : req.priority === "medium"
                      ? "bg-amber-500/10 text-amber-300 border-amber-500/20"
                      : "bg-zinc-800 text-zinc-400 border-white/[0.06]"
                  }`}
                >
                  {req.priority}
                </span>
              </div>

              {/* Title & Description */}
              <div className="space-y-1">
                <h5 className="text-sm font-medium text-zinc-100 leading-snug">
                  {req.title}
                </h5>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  {req.description}
                </p>
              </div>

              {/* Action Button: Open Evidence Drawer (Min 44px tap target) */}
              <div className="pt-2 border-t border-white/[0.05] flex items-center justify-between">
                <span className="text-[10px] font-mono text-zinc-400">
                  {req.complexity ? req.complexity.replace("_", " ") : "task"}
                </span>

                <button
                  type="button"
                  onClick={() => setSelectedReqForEvidence(req)}
                  aria-label={`View evidence citations for requirement ${req.id}`}
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-emerald-300 hover:text-emerald-200 bg-emerald-950/30 hover:bg-emerald-900/40 border border-emerald-500/25 transition cursor-pointer focus-ring"
                >
                  <Quote className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                  <span>View Evidence ({req.evidence.length})</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 5. PRIORITY SECTION 4: CONSOLIDATED DUPLICATES (Progressive Disclosure) */}
      {duplicates.length > 0 && (
        <section id="mobile-sec-duplicates" className="space-y-3.5 scroll-mt-20">
          <button
            type="button"
            onClick={() => setShowDuplicates((prev) => !prev)}
            aria-expanded={showDuplicates}
            className="w-full flex items-center justify-between border-b border-white/[0.08] pb-2 text-left cursor-pointer focus-ring rounded"
          >
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-zinc-300" aria-hidden="true" />
              <h4 className="text-sm font-semibold text-zinc-100 font-mono uppercase tracking-wide">
                Semantic Duplicates
              </h4>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-medium text-zinc-300 bg-zinc-800 px-2 py-0.5 rounded border border-white/[0.08]">
                {duplicates.length} consolidated
              </span>
              {showDuplicates ? (
                <ChevronUp className="w-4 h-4 text-zinc-400" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-4 h-4 text-zinc-400" aria-hidden="true" />
              )}
            </div>
          </button>

          {showDuplicates ? (
            <div className="space-y-4 animate-in fade-in duration-200">
              <DuplicateList duplicates={duplicates} />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowDuplicates(true)}
              className="w-full py-2.5 px-3 rounded-lg bg-[#14161a] border border-white/[0.06] text-xs font-mono text-zinc-400 hover:text-zinc-200 flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <span>Tap to reveal {duplicates.length} consolidated duplicates</span>
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </section>
      )}

      {/* 6. PRIORITY SECTION 5: AMBIGUITIES (Progressive Disclosure) */}
      {ambiguities.length > 0 && (
        <section id="mobile-sec-ambiguities" className="space-y-3.5 scroll-mt-20">
          <button
            type="button"
            onClick={() => setShowAmbiguities((prev) => !prev)}
            aria-expanded={showAmbiguities}
            className="w-full flex items-center justify-between border-b border-sky-500/20 pb-2 text-left cursor-pointer focus-ring rounded"
          >
            <div className="flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-sky-400" aria-hidden="true" />
              <h4 className="text-sm font-semibold text-zinc-100 font-mono uppercase tracking-wide">
                Subjective Ambiguities
              </h4>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold text-sky-400 bg-sky-500/15 px-2 py-0.5 rounded border border-sky-500/30">
                {ambiguities.length}
              </span>
              {showAmbiguities ? (
                <ChevronUp className="w-4 h-4 text-sky-400" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-4 h-4 text-sky-400" aria-hidden="true" />
              )}
            </div>
          </button>

          {showAmbiguities ? (
            <div className="space-y-4 animate-in fade-in duration-200">
              <AmbiguitySection ambiguities={ambiguities} />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowAmbiguities(true)}
              className="w-full py-2.5 px-3 rounded-lg bg-[#14161a] border border-white/[0.06] text-xs font-mono text-sky-300/80 hover:text-sky-200 flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <span>Tap to reveal {ambiguities.length} ambiguities & clarification questions</span>
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </section>
      )}

      {/* 7. Bottom Navigation & Export Anchor */}
      <div className="pt-4 border-t border-white/[0.08] flex flex-col gap-2.5">
        <button
          type="button"
          onClick={() => setIsExportOpen(true)}
          className="min-h-[48px] w-full flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-black active:scale-[0.99] transition cursor-pointer shadow-lg shadow-emerald-500/15 focus-ring"
        >
          <FileDown className="w-4 h-4 text-black" aria-hidden="true" />
          <span>Export Revision Brief</span>
        </button>

        <div className="grid grid-cols-2 gap-2">
          {onEditFeedback && (
            <button
              type="button"
              onClick={onEditFeedback}
              className="min-h-[44px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-[#13151b] hover:bg-[#1a1d25] text-zinc-300 border border-white/[0.08] transition cursor-pointer focus-ring"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
              <span>Edit Input</span>
            </button>
          )}

          {onReset && (
            <button
              type="button"
              onClick={onReset}
              className="min-h-[44px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-transparent hover:bg-zinc-800/60 text-zinc-400 hover:text-zinc-200 border border-white/[0.06] transition cursor-pointer focus-ring"
            >
              <RotateCcw className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
              <span>New Batch</span>
            </button>
          )}
        </div>
      </div>

      {/* 8. Slide-up Evidence Drawer */}
      <EvidenceDrawer
        isOpen={Boolean(selectedReqForEvidence)}
        requirement={selectedReqForEvidence}
        duplicate={
          selectedReqForEvidence
            ? duplicates.find((d) => d.canonicalRequirementId === selectedReqForEvidence.id)
            : null
        }
        onClose={() => setSelectedReqForEvidence(null)}
      />

      {/* 9. Export Brief Modal */}
      <ExportBriefModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        reconciliation={reconciliation}
        projectContext={projectContext}
      />
    </div>
  );
};
