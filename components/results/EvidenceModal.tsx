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
        className="bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] rounded-2xl max-w-xl w-full p-6 sm:p-7 shadow-2xl space-y-5 animate-in zoom-in-95 duration-150 text-[#101C3B] dark:text-[#F2F0EA]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#E5E3DC] dark:border-white/[0.08] pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-700">
                {requirement.id}
              </span>
              <span className="text-xs font-mono uppercase tracking-wider text-[#64748B] dark:text-[#A7A49C] bg-[#F7F6F2] dark:bg-[#252522]/50 px-2 py-0.5 rounded border border-[#E5E3DC] dark:border-white/[0.08]">
                {requirement.category}
              </span>
            </div>
            <h3 id="evidence-modal-title" className="text-base sm:text-lg font-bold text-[#101C3B] dark:text-[#F2F0EA] mt-1">
              {requirement.title}
            </h3>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close evidence audit modal"
            className="text-[#64748B] dark:text-[#A7A49C] hover:text-[#101C3B] dark:hover:text-[#F2F0EA] p-1.5 rounded-lg hover:bg-[#F7F6F2] dark:hover:bg-[#252522] transition-colors focus-ring"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Traceability Explanation */}
        <div className="bg-[#F0EEF9] dark:bg-[#252522]/60 border border-[#2146E8]/20 dark:border-[#3B62FF]/30 rounded-xl p-3 text-xs text-[#101C3B] dark:text-[#F2F0EA] flex items-center gap-2.5">
          <ShieldCheck className="w-4 h-4 text-[#2146E8] dark:text-[#90B0FF] shrink-0" aria-hidden="true" />
          <span>
            Every requirement is directly backed by verbatim client feedback to eliminate hallucinations and ambiguity.
          </span>
        </div>

        {/* Consolidated Repeated Feedback */}
        {duplicate && duplicate.occurrences.length > 1 && (
          <div className="bg-[#F7F6F2] dark:bg-[#111110] border border-[#E5E3DC] dark:border-white/[0.08] rounded-xl p-3.5 space-y-2.5 text-xs text-[#101C3B] dark:text-[#F2F0EA]">
            <div className="flex items-center justify-between text-[#64748B] dark:text-[#A7A49C] font-mono text-[11px]">
              <span className="flex items-center gap-1.5 text-[#101C3B] dark:text-[#F2F0EA] font-semibold">
                <Layers className="w-3.5 h-3.5 text-[#2146E8] dark:text-[#3B62FF]" aria-hidden="true" />
                Repeated Feedback Consolidated
              </span>
              <span className="bg-white dark:bg-[#252522] text-[#2146E8] dark:text-[#90B0FF] px-2 py-0.5 rounded border border-[#2146E8]/20 dark:border-[#3B62FF]/30 font-semibold">
                {duplicate.occurrences.map((o) => `Msg #${o.messageIndex}`).join(" ↔ ")}
              </span>
            </div>
            <p className="text-[#64748B] dark:text-[#A7A49C] text-xs leading-relaxed">
              This deliverable consolidates multiple identical or repetitive requests into a single canonical task:
              <strong className="text-[#101C3B] dark:text-[#F2F0EA] ml-1 font-semibold">&ldquo;{duplicate.consolidatedStatement}&rdquo;</strong>
            </p>
          </div>
        )}

        {/* Evidence Citations */}
        <div className="space-y-3 max-h-[50vh] overflow-y-auto pr-1 focus-ring" tabIndex={0}>
          <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider text-[#64748B] dark:text-[#A7A49C] font-semibold">
            <span className="flex items-center gap-1.5">
              <Quote className="w-3.5 h-3.5 text-[#2146E8] dark:text-[#3B62FF]" aria-hidden="true" />
              Traceable Evidence Citations
            </span>
            <span>{requirement.evidence.length} {requirement.evidence.length === 1 ? "source" : "sources"}</span>
          </div>

          {requirement.evidence.map((ev, idx) => (
            <div
              key={idx}
              className="bg-[#F7F6F2] dark:bg-[#111110] border border-[#E5E3DC] dark:border-white/[0.08] rounded-xl p-4 space-y-2.5 text-xs text-[#101C3B] dark:text-[#F2F0EA]"
            >
              <div className="flex items-center justify-between text-[#64748B] dark:text-[#A7A49C] font-mono text-[11px]">
                <span className="text-[#2146E8] dark:text-[#90B0FF] font-bold">Citation #{idx + 1}</span>
                <span className="bg-white dark:bg-[#252522] text-[#101C3B] dark:text-[#F2F0EA] px-2 py-0.5 rounded border border-[#E5E3DC] dark:border-white/[0.08]">
                  Source: Message #{ev.messageIndex}
                </span>
              </div>

              <div className="bg-white dark:bg-[#1B1B19] p-3 rounded-lg border border-[#E5E3DC] dark:border-white/[0.08] text-[#475569] dark:text-[#D5D3CC] italic leading-relaxed text-xs">
                &ldquo;{ev.quote}&rdquo;
              </div>

              {ev.contextNote && (
                <div className="flex items-start gap-1.5 text-[11px] text-[#64748B] dark:text-[#A7A49C] pt-0.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{ev.contextNote}</span>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-[#E5E3DC] dark:border-white/[0.08] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#101C3B] dark:bg-[#252522] hover:bg-[#1E2E55] dark:hover:bg-[#2C2C28] text-xs font-semibold text-white transition-colors cursor-pointer focus-ring shadow-sm"
          >
            Close Audit
          </button>
        </div>
      </div>
    </div>
  );
};
