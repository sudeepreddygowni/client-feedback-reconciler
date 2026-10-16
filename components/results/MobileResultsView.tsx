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
    <div className="space-y-6 text-[#101C3B] dark:text-[#F2F0EA]">
      {/* 1. Mobile Executive Key Takeaway & Meta Card */}
      <div className="bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] rounded-2xl p-4 space-y-3.5 shadow-sm text-[#101C3B] dark:text-[#F2F0EA]">
        <div className="flex items-center justify-between text-xs border-b border-[#E5E3DC] dark:border-white/[0.08] pb-2.5">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500" aria-hidden="true" />
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#64748B] dark:text-[#A7A49C] font-semibold">
              Reconciliation Summary
            </span>
          </div>
          {analysisDuration != null && (
            <span className="font-mono text-[10px] text-[#64748B] dark:text-[#A7A49C]">
              Completed in {analysisDuration}s
            </span>
          )}
        </div>

        <div>
          <h3 className="text-base font-bold text-[#101C3B] dark:text-[#F2F0EA] leading-snug">
            {summary.keyTakeaway}
          </h3>
        </div>

        {/* Priority KPI Quick Chips (Tappable to jump down) */}
        <div className="grid grid-cols-2 gap-2 pt-1 font-mono text-xs">
          {conflicts.length > 0 && (
            <button
              type="button"
              onClick={() => scrollToSection("mobile-sec-conflicts")}
              className="min-h-[44px] flex items-center justify-between px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-700/50 text-amber-900 dark:text-amber-200 hover:bg-amber-100/60 dark:hover:bg-amber-900/40 transition cursor-pointer text-left focus-ring"
            >
              <span className="flex items-center gap-1.5 font-semibold">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
                <span>Conflicts</span>
              </span>
              <span className="font-bold text-amber-800 dark:text-amber-300">{summary.conflictCount}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => scrollToSection("mobile-sec-requirements")}
            className="min-h-[44px] flex items-center justify-between px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-700/50 text-emerald-900 dark:text-emerald-200 hover:bg-emerald-100/60 dark:hover:bg-emerald-900/40 transition cursor-pointer text-left focus-ring"
          >
            <span className="flex items-center gap-1.5 font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
              <span>Requirements</span>
            </span>
            <span className="font-bold text-emerald-800 dark:text-emerald-300">{summary.requirementCount}</span>
          </button>

          {duplicates.length > 0 && (
            <button
              type="button"
              onClick={() => scrollToSection("mobile-sec-duplicates")}
              className="min-h-[44px] flex items-center justify-between px-3 py-2 rounded-xl bg-[#F0EEF9] dark:bg-[#252522] border border-[#2146E8]/20 dark:border-white/[0.08] text-[#2146E8] dark:text-[#A5B4FC] hover:bg-[#E8E4FF] dark:hover:bg-[#2C2C28] transition cursor-pointer text-left focus-ring"
            >
              <span className="flex items-center gap-1.5 font-semibold">
                <Layers className="w-3.5 h-3.5 text-[#2146E8] dark:text-[#3B62FF] shrink-0" aria-hidden="true" />
                <span>Duplicates</span>
              </span>
              <span className="font-bold text-[#2146E8] dark:text-[#A5B4FC]">{summary.duplicateCount}</span>
            </button>
          )}

          {ambiguities.length > 0 && (
            <button
              type="button"
              onClick={() => scrollToSection("mobile-sec-ambiguities")}
              className="min-h-[44px] flex items-center justify-between px-3 py-2 rounded-xl bg-[#F0EEF9] dark:bg-[#252522] border border-[#2146E8]/20 dark:border-white/[0.08] text-[#2146E8] dark:text-[#A5B4FC] hover:bg-[#E8E4FF] dark:hover:bg-[#2C2C28] transition cursor-pointer text-left focus-ring"
            >
              <span className="flex items-center gap-1.5 font-semibold">
                <HelpCircle className="w-3.5 h-3.5 text-[#2146E8] dark:text-[#3B62FF] shrink-0" aria-hidden="true" />
                <span>Ambiguities</span>
              </span>
              <span className="font-bold text-[#2146E8] dark:text-[#A5B4FC]">{summary.ambiguityCount}</span>
            </button>
          )}
        </div>

        {/* Primary Action Buttons (Touch targets >= 44px) */}
        <div className="flex flex-col sm:flex-row items-stretch gap-2.5 pt-2 border-t border-[#E5E3DC] dark:border-white/[0.08]">
          <button
            type="button"
            onClick={() => setIsExportOpen(true)}
            className="min-h-[44px] w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#2146E8] hover:bg-[#1A38BA] dark:bg-[#3B62FF] dark:hover:bg-[#2A52EE] text-white active:scale-[0.99] transition cursor-pointer shadow-sm focus-ring"
          >
            <FileDown className="w-4 h-4 text-white" aria-hidden="true" />
            <span>Export Revision Brief</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyMarkdownSummary}
              className="min-h-[44px] flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-[#252522] hover:bg-[#F7F6F2] dark:hover:bg-[#2C2C28] text-[#101C3B] dark:text-[#F2F0EA] border border-[#E5E3DC] dark:border-white/[0.08] transition cursor-pointer focus-ring"
            >
              {copiedBrief ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  <span className="text-emerald-700 dark:text-emerald-300">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-[#64748B] dark:text-[#A7A49C]" aria-hidden="true" />
                  <span>Copy Summary</span>
                </>
              )}
            </button>

            {onEditFeedback && (
              <button
                type="button"
                onClick={onEditFeedback}
                className="min-h-[44px] flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-[#252522] hover:bg-[#F7F6F2] dark:hover:bg-[#2C2C28] text-[#101C3B] dark:text-[#F2F0EA] border border-[#E5E3DC] dark:border-white/[0.08] transition cursor-pointer focus-ring"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-[#64748B] dark:text-[#A7A49C]" aria-hidden="true" />
                <span>Edit Input</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 2. PRIORITY SECTION 1: CONFLICTS (Surfaced First) */}
      {conflicts.length > 0 && (
        <section id="mobile-sec-conflicts" className="space-y-3.5 scroll-mt-20">
          <div className="flex items-center justify-between border-b border-amber-500/20 dark:border-amber-500/30 pb-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
              <h4 className="text-sm font-semibold text-[#101C3B] dark:text-[#F2F0EA] font-mono uppercase tracking-wide">
                Direct Contradictions
              </h4>
            </div>
            <span className="text-xs font-mono font-bold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 px-2 py-0.5 rounded border border-amber-200 dark:border-amber-700/60">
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
          <div className="flex items-center justify-between border-b border-amber-500/20 dark:border-amber-500/30 pb-2">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
              <h4 className="text-sm font-semibold text-[#101C3B] dark:text-[#F2F0EA] font-mono uppercase tracking-wide">
                Stylistic Tensions
              </h4>
            </div>
            <span className="text-xs font-mono font-bold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 px-2 py-0.5 rounded border border-amber-200 dark:border-amber-700/60">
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
        <div className="flex items-center justify-between border-b border-[#E5E3DC] dark:border-white/[0.08] pb-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <h4 className="text-sm font-semibold text-[#101C3B] dark:text-[#F2F0EA] font-mono uppercase tracking-wide">
              Actionable Requirements
            </h4>
          </div>
          <span className="text-xs font-mono font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-700">
            {requirements.length} {requirements.length === 1 ? "task" : "tasks"}
          </span>
        </div>

        <div className="space-y-3">
          {requirements.map((req) => (
            <div
              key={req.id}
              className="bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] rounded-2xl p-4 space-y-3 shadow-sm text-[#101C3B] dark:text-[#F2F0EA]"
            >
              {/* Header Badges */}
              <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                <div className="flex items-center gap-1.5">
                  <span className="text-emerald-800 dark:text-emerald-300 font-bold px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-700">
                    {req.id}
                  </span>
                  <span className="text-[#64748B] dark:text-[#A7A49C] px-1.5 py-0.5 rounded bg-[#F7F6F2] dark:bg-[#252522] border border-[#E5E3DC] dark:border-white/[0.08] uppercase">
                    {req.category}
                  </span>
                </div>

                <span
                  className={`px-2 py-0.5 rounded uppercase font-semibold border ${
                    req.priority === "high"
                      ? "bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-700"
                      : req.priority === "medium"
                      ? "bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-700"
                      : "bg-[#F7F6F2] dark:bg-[#252522] text-[#64748B] dark:text-[#A7A49C] border-[#E5E3DC] dark:border-white/[0.08]"
                  }`}
                >
                  {req.priority}
                </span>
              </div>

              {/* Title & Description */}
              <div className="space-y-1">
                <h5 className="text-sm font-semibold text-[#101C3B] dark:text-[#F2F0EA] leading-snug">
                  {req.title}
                </h5>
                <p className="text-xs text-[#64748B] dark:text-[#D5D3CC] leading-relaxed">
                  {req.description}
                </p>
              </div>

              {/* Action Button: Open Evidence Drawer (Min 44px tap target) */}
              <div className="pt-2 border-t border-[#E5E3DC] dark:border-white/[0.08] flex items-center justify-between">
                <span className="text-[10px] font-mono text-[#64748B] dark:text-[#A7A49C]">
                  {req.complexity ? req.complexity.replace("_", " ") : "task"}
                </span>

                <button
                  type="button"
                  onClick={() => setSelectedReqForEvidence(req)}
                  aria-label={`View evidence citations for requirement ${req.id}`}
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-[#2146E8] dark:text-[#A5B4FC] hover:text-[#1A38BA] bg-[#F0EEF9] dark:bg-[#252522] hover:bg-[#E8E4FF] dark:hover:bg-[#2C2C28] border border-[#2146E8]/20 dark:border-white/[0.08] transition cursor-pointer focus-ring"
                >
                  <Quote className="w-3.5 h-3.5 text-[#2146E8] dark:text-[#3B62FF]" aria-hidden="true" />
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
            className="w-full flex items-center justify-between border-b border-[#E5E3DC] dark:border-white/[0.08] pb-2 text-left cursor-pointer focus-ring rounded"
          >
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#2146E8] dark:text-[#3B62FF]" aria-hidden="true" />
              <h4 className="text-sm font-semibold text-[#101C3B] dark:text-[#F2F0EA] font-mono uppercase tracking-wide">
                Semantic Duplicates
              </h4>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-semibold text-[#2146E8] dark:text-[#A5B4FC] bg-[#F0EEF9] dark:bg-[#252522] px-2 py-0.5 rounded border border-[#2146E8]/20 dark:border-white/[0.08]">
                {duplicates.length} consolidated
              </span>
              {showDuplicates ? (
                <ChevronUp className="w-4 h-4 text-[#64748B] dark:text-[#A7A49C]" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#64748B] dark:text-[#A7A49C]" aria-hidden="true" />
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
              className="w-full py-2.5 px-3 rounded-xl bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] text-xs font-mono text-[#64748B] dark:text-[#A7A49C] hover:text-[#101C3B] dark:hover:text-[#F2F0EA] flex items-center justify-center gap-1.5 transition cursor-pointer shadow-sm"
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
            className="w-full flex items-center justify-between border-b border-[#E5E3DC] dark:border-white/[0.08] pb-2 text-left cursor-pointer focus-ring rounded"
          >
            <div className="flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-[#2146E8] dark:text-[#3B62FF]" aria-hidden="true" />
              <h4 className="text-sm font-semibold text-[#101C3B] dark:text-[#F2F0EA] font-mono uppercase tracking-wide">
                Subjective Ambiguities
              </h4>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold text-[#2146E8] dark:text-[#A5B4FC] bg-[#F0EEF9] dark:bg-[#252522] px-2 py-0.5 rounded border border-[#2146E8]/20 dark:border-white/[0.08]">
                {ambiguities.length}
              </span>
              {showAmbiguities ? (
                <ChevronUp className="w-4 h-4 text-[#64748B] dark:text-[#A7A49C]" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#64748B] dark:text-[#A7A49C]" aria-hidden="true" />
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
              className="w-full py-2.5 px-3 rounded-xl bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] text-xs font-mono text-[#64748B] dark:text-[#A7A49C] hover:text-[#101C3B] dark:hover:text-[#F2F0EA] flex items-center justify-center gap-1.5 transition cursor-pointer shadow-sm"
            >
              <span>Tap to reveal {ambiguities.length} ambiguities &amp; clarification questions</span>
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </section>
      )}

      {/* 7. Bottom Navigation & Export Anchor */}
      <div className="pt-4 border-t border-[#E5E3DC] dark:border-white/[0.08] flex flex-col gap-2.5">
        <button
          type="button"
          onClick={() => setIsExportOpen(true)}
          className="min-h-[48px] w-full flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-xs font-semibold bg-[#2146E8] hover:bg-[#1A38BA] dark:bg-[#3B62FF] dark:hover:bg-[#2A52EE] text-white active:scale-[0.99] transition cursor-pointer shadow-sm focus-ring"
        >
          <FileDown className="w-4 h-4 text-white" aria-hidden="true" />
          <span>Export Revision Brief</span>
        </button>

        <div className="grid grid-cols-2 gap-2">
          {onEditFeedback && (
            <button
              type="button"
              onClick={onEditFeedback}
              className="min-h-[44px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-[#252522] hover:bg-[#F7F6F2] dark:hover:bg-[#2C2C28] text-[#101C3B] dark:text-[#F2F0EA] border border-[#E5E3DC] dark:border-white/[0.08] transition cursor-pointer focus-ring"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#64748B] dark:text-[#A7A49C]" aria-hidden="true" />
              <span>Edit Input</span>
            </button>
          )}

          {onReset && (
            <button
              type="button"
              onClick={onReset}
              className="min-h-[44px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-[#252522] hover:bg-[#F7F6F2] dark:hover:bg-[#2C2C28] text-[#64748B] dark:text-[#A7A49C] hover:text-[#101C3B] dark:hover:text-[#F2F0EA] border border-[#E5E3DC] dark:border-white/[0.08] transition cursor-pointer focus-ring"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#64748B] dark:text-[#A7A49C]" aria-hidden="true" />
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
