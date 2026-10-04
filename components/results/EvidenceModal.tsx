import React, { useEffect, useRef } from "react";
import { X, Quote, CheckCircle2, ShieldCheck, Layers } from "lucide-react";
import { RequirementItem, DuplicateItem } from "@/lib/schemas/reconciliation";

interface EvidenceModalProps {
  requirement: RequirementItem | null;
  duplicate?: DuplicateItem | null;
  onClose: () => void;
}

export const EvidenceModal: React.FC<EvidenceModalProps> = ({ requirement, duplicate, onClose }) => {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);

  // Focus management & Escape key
  useEffect(() => {
    if (!requirement) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const previousActiveElement = document.activeElement as HTMLElement | null;
    closeButtonRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }

      // Simple focus trap
      if (e.key === "Tab" && modalRef.current) {
        const focusableElements = modalRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        const first = focusableElements[0];
        const last = focusableElements[focusableElements.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      previousActiveElement?.focus();
    };
  }, [requirement, onClose]);

  if (!requirement) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="evidence-modal-title"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-150 no-print"
      onClick={onClose}
    >
      <div
        ref={modalRef}
        className="bg-[#0f1115] border border-white/[0.12] rounded-2xl max-w-xl w-full p-6 sm:p-7 shadow-2xl space-y-5 animate-in zoom-in-95 duration-150 text-zinc-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-white/[0.08] pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-medium text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                {requirement.id}
              </span>
              <span className="text-xs font-mono uppercase tracking-wider text-zinc-400 bg-[#15181e] px-2 py-0.5 rounded border border-white/[0.06]">
                {requirement.category}
              </span>
            </div>
            <h3 id="evidence-modal-title" className="text-base sm:text-lg font-semibold text-zinc-100 mt-1">
              {requirement.title}
            </h3>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close evidence audit modal"
            className="text-zinc-400 hover:text-zinc-100 p-1.5 rounded-lg hover:bg-zinc-800 transition-colors focus-ring"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Traceability Explanation */}
        <div className="bg-[#14161a] border border-white/[0.06] rounded-lg p-3 text-xs text-zinc-400 flex items-center gap-2.5">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
          <span>
            Every requirement is directly backed by verbatim client feedback to eliminate hallucinations and ambiguity.
          </span>
        </div>

        {/* Consolidated Repeated Feedback */}
        {duplicate && duplicate.occurrences.length > 1 && (
          <div className="bg-[#14161a] border border-white/[0.08] rounded-xl p-3.5 space-y-2.5 text-xs">
            <div className="flex items-center justify-between text-zinc-300 font-mono text-[11px]">
              <span className="flex items-center gap-1.5 text-zinc-200 font-semibold">
                <Layers className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                Repeated Feedback Consolidated
              </span>
              <span className="bg-[#0c0d10] text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/20 font-medium">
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
        <div className="space-y-3 max-h-[50vh] overflow-y-auto pr-1 focus-ring" tabIndex={0}>
          <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider text-zinc-400 font-medium">
            <span className="flex items-center gap-1.5">
              <Quote className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
              Traceable Evidence Citations
            </span>
            <span>{requirement.evidence.length} {requirement.evidence.length === 1 ? "source" : "sources"}</span>
          </div>

          {requirement.evidence.map((ev, idx) => (
            <div
              key={idx}
              className="bg-[#14161a] border border-white/[0.06] rounded-xl p-4 space-y-2.5 text-xs"
            >
              <div className="flex items-center justify-between text-zinc-400 font-mono text-[11px]">
                <span className="text-emerald-400 font-semibold">Citation #{idx + 1}</span>
                <span className="bg-[#0c0d10] text-zinc-300 px-2 py-0.5 rounded border border-white/[0.08]">
                  Source: Message #{ev.messageIndex}
                </span>
              </div>

              <div className="bg-[#090a0d] p-3 rounded-lg border border-white/[0.06] text-zinc-200 italic leading-relaxed text-xs">
                &ldquo;{ev.quote}&rdquo;
              </div>

              {ev.contextNote && (
                <div className="flex items-start gap-1.5 text-[11px] text-zinc-400 pt-0.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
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
            className="px-4 py-2 rounded-lg bg-[#15181e] hover:bg-[#1d2128] text-xs font-medium text-zinc-200 border border-white/[0.08] transition-colors cursor-pointer focus-ring"
          >
            Close Audit
          </button>
        </div>
      </div>
    </div>
  );
};
