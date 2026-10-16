"use client";

import React, { useEffect, useRef } from "react";
import { X, Quote, CheckCircle2, ShieldCheck, Layers } from "lucide-react";
import { RequirementItem, DuplicateItem } from "@/lib/schemas/reconciliation";

interface EvidenceDrawerProps {
  isOpen: boolean;
  requirement: RequirementItem | null;
  duplicate?: DuplicateItem | null;
  onClose: () => void;
}

export const EvidenceDrawer: React.FC<EvidenceDrawerProps> = ({
  isOpen,
  requirement,
  duplicate,
  onClose,
}) => {
  const drawerRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  // Focus lock and Escape key listener
  useEffect(() => {
    if (!isOpen || !requirement) return;

    // Prevent body scroll when drawer is open on mobile
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    closeButtonRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, requirement, onClose]);

  if (!isOpen || !requirement) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="evidence-drawer-title"
      className="fixed inset-0 z-50 flex flex-col justify-end bg-black/75 backdrop-blur-sm animate-in fade-in duration-200 no-print"
      onClick={onClose}
    >
      <div
        ref={drawerRef}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-h-[85vh] bg-white dark:bg-[#1B1B19] border-t border-[#E5E3DC] dark:border-white/[0.08] rounded-t-2xl shadow-2xl flex flex-col overflow-hidden text-[#101C3B] dark:text-[#F2F0EA] animate-in slide-in-from-bottom duration-200"
      >
        {/* Grab Handle */}
        <div className="flex justify-center pt-3 pb-1 cursor-grab" aria-hidden="true">
          <div className="w-10 h-1 rounded-full bg-[#CBD5E1] dark:bg-zinc-600/80" />
        </div>

        {/* Drawer Header */}
        <div className="px-5 py-3 border-b border-[#E5E3DC] dark:border-white/[0.08] flex items-start justify-between gap-3 shrink-0">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-mono font-medium text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-700">
                {requirement.id}
              </span>
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#64748B] dark:text-[#A7A49C] bg-[#F7F6F2] dark:bg-[#252522]/50 px-2 py-0.5 rounded border border-[#E5E3DC] dark:border-white/[0.08]">
                {requirement.category}
              </span>
              <span className="text-[10px] font-mono text-[#64748B] dark:text-[#A7A49C]">
                {requirement.evidence.length} {requirement.evidence.length === 1 ? "Citation" : "Citations"}
              </span>
            </div>
            <h3
              id="evidence-drawer-title"
              className="text-sm font-semibold text-[#101C3B] dark:text-[#F2F0EA] leading-snug line-clamp-2"
            >
              {requirement.title}
            </h3>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close evidence drawer"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#64748B] dark:text-[#A7A49C] hover:text-[#101C3B] dark:hover:text-[#F2F0EA] hover:bg-[#F7F6F2] dark:hover:bg-[#252522] active:bg-[#E5E3DC] dark:active:bg-[#2C2C28] transition cursor-pointer shrink-0 focus-ring"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="px-5 py-4 space-y-4 overflow-y-auto flex-1 overscroll-contain">
          {/* Grounded Truth Note */}
          <div className="bg-[#F0EEF9] dark:bg-[#252522]/60 border border-[#2146E8]/20 dark:border-[#3B62FF]/30 rounded-xl p-3 text-xs text-[#101C3B] dark:text-[#F2F0EA] flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#2146E8] dark:text-[#90B0FF] shrink-0 mt-0.5" aria-hidden="true" />
            <p className="leading-relaxed text-[11px]">
              Every requirement is verified against verbatim client quotes so you can cite their exact words rather than relying on synthetic assumptions.
            </p>
          </div>

          {/* Consolidated Repeated Feedback (if any) */}
          {duplicate && duplicate.occurrences.length > 1 && (
            <div className="bg-[#F7F6F2] dark:bg-[#111110] border border-[#E5E3DC] dark:border-white/[0.08] rounded-xl p-3.5 space-y-2 text-xs">
              <div className="flex items-center justify-between text-[#64748B] dark:text-[#A7A49C] font-mono text-[11px]">
                <span className="flex items-center gap-1.5 text-[#101C3B] dark:text-[#F2F0EA] font-semibold">
                  <Layers className="w-3.5 h-3.5 text-[#2146E8] dark:text-[#3B62FF]" aria-hidden="true" />
                  Repeated Feedback Consolidated
                </span>
                <span className="bg-white dark:bg-[#252522] text-[#2146E8] dark:text-[#90B0FF] px-2 py-0.5 rounded border border-[#2146E8]/20 dark:border-[#3B62FF]/30 font-medium">
                  {duplicate.occurrences.map((o) => `#${o.messageIndex}`).join(" ↔ ")}
                </span>
              </div>
              <p className="text-[#64748B] dark:text-[#A7A49C] text-xs leading-relaxed">
                Consolidates multiple identical instructions:
                <strong className="text-[#101C3B] dark:text-[#F2F0EA] ml-1 font-medium">&ldquo;{duplicate.consolidatedStatement}&rdquo;</strong>
              </p>
            </div>
          )}

          {/* Requirement Description */}
          <div className="bg-[#F7F6F2] dark:bg-[#111110] border border-[#E5E3DC] dark:border-white/[0.08] rounded-xl p-3 space-y-1">
            <span className="text-[10px] font-mono text-[#64748B] dark:text-[#A7A49C] uppercase tracking-wider">Directive Description</span>
            <p className="text-xs text-[#475569] dark:text-[#D5D3CC] leading-relaxed">
              {requirement.description}
            </p>
          </div>

          {/* Verbatim Citations List */}
          <div className="space-y-3 pt-1">
            <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-[#64748B] dark:text-[#A7A49C]">
              <span className="flex items-center gap-1.5">
                <Quote className="w-3.5 h-3.5 text-[#2146E8] dark:text-[#3B62FF]" aria-hidden="true" />
                <span>Verbatim Source Evidence</span>
              </span>
              <span>{requirement.evidence.length} {requirement.evidence.length === 1 ? "source" : "sources"}</span>
            </div>

            {requirement.evidence.map((ev, idx) => (
              <div
                key={idx}
                className="bg-[#F7F6F2] dark:bg-[#111110] border border-[#E5E3DC] dark:border-white/[0.08] rounded-xl p-3.5 space-y-2 text-xs shadow-sm"
              >
                <div className="flex items-center justify-between font-mono text-[11px]">
                  <span className="text-[#2146E8] dark:text-[#90B0FF] font-semibold">Citation #{idx + 1}</span>
                  <span className="bg-white dark:bg-[#252522] text-[#101C3B] dark:text-[#F2F0EA] px-2 py-0.5 rounded border border-[#E5E3DC] dark:border-white/[0.08]">
                    Source: Message #{ev.messageIndex}
                  </span>
                </div>

                <blockquote className="bg-white dark:bg-[#1B1B19] p-3 rounded-lg border border-[#E5E3DC] dark:border-white/[0.08] text-[#475569] dark:text-[#D5D3CC] italic leading-relaxed text-xs">
                  &ldquo;{ev.quote}&rdquo;
                </blockquote>

                {ev.contextNote && (
                  <div className="flex items-start gap-1.5 text-[11px] text-[#64748B] dark:text-[#A7A49C] pt-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{ev.contextNote}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Drawer Sticky Bottom Dismiss */}
        <div className="p-4 border-t border-[#E5E3DC] dark:border-white/[0.08] bg-[#F7F6F2] dark:bg-[#1B1B19] flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-xl bg-[#101C3B] dark:bg-[#252522] hover:bg-[#1E2E55] dark:hover:bg-[#2C2C28] text-xs font-semibold text-white border border-[#101C3B] dark:border-white/[0.08] transition cursor-pointer focus-ring text-center"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
