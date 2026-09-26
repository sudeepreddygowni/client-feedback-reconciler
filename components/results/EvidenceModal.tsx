"use client";

import React, { useEffect } from "react";
import { X, Quote, CheckCircle2, ShieldCheck, Layers } from "lucide-react";
import { RequirementItem, DuplicateItem } from "@/lib/schemas/reconciliation";

interface EvidenceModalProps {
  requirement: RequirementItem | null;
  duplicate?: DuplicateItem | null;
  onClose: () => void;
}

export const EvidenceModal: React.FC<EvidenceModalProps> = ({ requirement, duplicate, onClose }) => {
  // Close on Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (requirement) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [requirement, onClose]);

  if (!requirement) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="evidence-modal-title"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-[#101215] border border-white/[0.12] rounded-2xl max-w-xl w-full p-6 sm:p-7 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200 text-zinc-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-white/[0.08] pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-medium text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/25">
                {requirement.id}
              </span>
              <span className="text-xs font-mono uppercase tracking-wider text-zinc-400 bg-[#16181b] px-2.5 py-0.5 rounded-full border border-white/[0.08]">
                {requirement.category}
              </span>
            </div>
            <h3 id="evidence-modal-title" className="text-base sm:text-lg font-semibold text-zinc-100 mt-1 leading-snug">
              {requirement.title}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-zinc-400 hover:text-zinc-100 p-2 rounded-xl hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Traceability Explanation */}
        <div className="bg-[#15181c] border border-white/[0.06] rounded-xl p-3 text-xs text-zinc-300 flex items-center gap-2.5">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>
            Every requirement is directly traceable to verbatim client statements to eliminate hallucinated scope.
          </span>
        </div>

        {/* Consolidated Repeated Feedback (TEST 005) */}
        {duplicate && duplicate.occurrences.length > 1 && (
          <div className="bg-[#15181c] border border-white/[0.08] rounded-xl p-4 space-y-2 text-xs">
            <div className="flex items-center justify-between text-zinc-300 font-mono text-[11px]">
              <span className="flex items-center gap-1.5 text-zinc-200 font-semibold">
                <Layers className="w-3.5 h-3.5 text-emerald-400" />
                Repeated Feedback Consolidated
              </span>
              <span className="bg-[#0c0d10] text-emerald-400 px-2.5 py-0.5 rounded-full border border-emerald-500/25 font-medium">
                {duplicate.occurrences.map((o) => `Msg #${o.messageIndex}`).join(" ↔ ")}
              </span>
            </div>
            <p className="text-zinc-400 text-xs leading-relaxed">
              This deliverable consolidates multiple identical or repetitive requests into a single canonical task:
              <strong className="text-zinc-200 ml-1 font-medium">&ldquo;{duplicate.consolidatedStatement}&rdquo;</strong>
            </p>
          </div>
        )}

        {/* Evidence Citations */}
        <div className="space-y-3 max-h-[50vh] overflow-y-auto pr-1">
          <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider text-zinc-400 font-medium">
            <span className="flex items-center gap-1.5">
              <Quote className="w-3.5 h-3.5 text-emerald-400" />
              Traceable Evidence Citations
            </span>
            <span>{requirement.evidence.length} {requirement.evidence.length === 1 ? "source" : "sources"}</span>
          </div>

          {requirement.evidence.map((ev, idx) => (
            <div
              key={idx}
              className="bg-[#15181c] border border-white/[0.06] rounded-xl p-4 space-y-2.5 text-xs"
            >
              <div className="flex items-center justify-between text-zinc-400 font-mono text-[11px]">
                <span className="text-emerald-400 font-semibold">Citation #{idx + 1}</span>
                <span className="bg-[#0c0d10] text-zinc-300 px-2 py-0.5 rounded border border-white/[0.08]">
                  Source: Message #{ev.messageIndex}
                </span>
              </div>

              <div className="bg-[#090a0c] p-3 rounded-lg border border-white/[0.06] text-zinc-200 italic leading-relaxed text-xs">
                &ldquo;{ev.quote}&rdquo;
              </div>

              {ev.contextNote && (
                <div className="flex items-start gap-1.5 text-[11px] text-zinc-400 pt-0.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{ev.contextNote}</span>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-white/[0.08] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-[#16181b] hover:bg-[#1f2329] text-xs font-medium text-zinc-200 border border-white/[0.08] transition-colors cursor-pointer"
          >
            Close Evidence Audit
          </button>
        </div>
      </div>
    </div>
  );
};

export default EvidenceModal;
