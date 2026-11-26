"use client";

import React, { useEffect, useRef } from "react";
import { AttachmentItem } from "@/lib/media/types";

export interface SourceEvidenceDrawerProps {
  isOpen: boolean;
  messages: string[];
  highlightedIndices: number[];
  selectedQuote?: string;
  contextNote?: string;
  attachments?: AttachmentItem[];
  onClose: () => void;
}

export const SourceEvidenceDrawer: React.FC<SourceEvidenceDrawerProps> = ({
  isOpen,
  messages,
  highlightedIndices,
  selectedQuote,
  contextNote,
  attachments = [],
  onClose,
}) => {
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const highlightedRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
      highlightedRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }, 30);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === "Tab" && drawerRef.current) {
        const focusables = drawerRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [isOpen, onClose]);

  const uniqueIndices = Array.from(new Set(highlightedIndices.filter((n) => n > 0))).sort(
    (a, b) => a - b
  );
  const firstIdx = uniqueIndices[0];

  return (
    <>
      {isOpen && (
        <div
          className="sc2 no-print"
          aria-hidden="true"
          onClick={onClose}
        />
      )}
      <aside
        ref={drawerRef}
        className={`dr no-print${isOpen ? " o" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="Source evidence"
        aria-hidden={!isOpen}
        hidden={!isOpen}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
          }}
        >
          <h3 className="reconciler-h3">Source evidence</h3>
          <button
            ref={closeBtnRef}
            type="button"
            className="ib"
            aria-label="Close evidence"
            onClick={onClose}
          >
            &times;
          </button>
        </div>

        <p className="mono mut" style={{ margin: "8px 0 16px" }}>
          {uniqueIndices.length > 1
            ? `Messages ${uniqueIndices.join(", ")} of ${messages.length}, in context.`
            : firstIdx
            ? `Message ${firstIdx} of ${messages.length}, in context.`
            : `${messages.length} source messages in context.`}
        </p>

        {selectedQuote && (
          <div className="ask" style={{ marginBottom: 16 }}>
            <span className="qs">Cited excerpt</span>
            &ldquo;{selectedQuote}&rdquo;
            {contextNote && (
              <span className="mono mut" style={{ display: "block", marginTop: 6 }}>
                {contextNote}
              </span>
            )}
          </div>
        )}

        <div>
          {messages.length === 0 ? (
            <p className="mut">No source messages available in current session.</p>
          ) : (
            messages.map((msg, i) => {
              const msgNum = i + 1;
              const isHighlighted = uniqueIndices.includes(msgNum);
              return (
                <div
                  key={msgNum}
                  ref={msgNum === firstIdx ? highlightedRef : undefined}
                  className={`msg${isHighlighted ? " h" : ""}`}
                >
                  <b>MSG {msgNum}</b>
                  <span>{msg}</span>
                </div>
              );
            })
          )}
        </div>

        {attachments.length > 0 && (
          <div style={{ marginTop: 24, borderTop: "1px solid var(--line)", paddingTop: 16 }}>
            <p className="mono mut" style={{ marginBottom: 8 }}>
              Attached context files ({attachments.length})
            </p>
            {attachments.map((att) => (
              <div key={att.id} className="msg">
                <b>{att.kind.toUpperCase()}</b>
                <span>
                  {att.name} ({Math.max(1, Math.ceil(att.size / 1024))} KB)
                </span>
                {att.statusMessage && (
                  <span className="mono mut" style={{ display: "block", marginTop: 4 }}>
                    {att.statusMessage}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </aside>
    </>
  );
};
