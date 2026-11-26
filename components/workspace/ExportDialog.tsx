"use client";

import React, { useState, useEffect, useRef } from "react";
import { ReconciledFeedback } from "@/lib/schemas/reconciliation";
import { useToast } from "@/lib/toastContext";
import {
  buildGmailComposeUrl,
  buildGmailHandoffDraft,
  openGmailComposeTab,
} from "@/lib/email/gmailCompose";

export interface ExportDialogProps {
  reconciliation: ReconciledFeedback;
  isOpen: boolean;
  onClose: () => void;
  projectContext?: string;
}

export function buildFullClarificationEmail(reconciliation: ReconciledFeedback): string {
  const conflicts = reconciliation.conflicts || [];
  const tensions = reconciliation.tensions || [];
  const ambiguities = reconciliation.ambiguities || [];
  const totalClarifications = conflicts.length + tensions.length + ambiguities.length;

  let email = `Hi Team,\n\nThanks for sending over this batch of revision feedback! We've broken down all requests into actionable tasks and are preparing to begin work.\n\nBefore we dive into implementation, there are ${totalClarifications} quick points we want to clarify to make sure we don't build the wrong thing or create unnecessary rework:\n\n`;

  if (conflicts.length > 0) {
    email += `--- CLIENT DECISIONS REQUIRED (CONTRADICTIONS) ---\n`;
    conflicts.forEach((c, idx) => {
      email += `${idx + 1}. Regarding ${c.topic}:\n   - Earlier you mentioned: "${c.earlierInstruction.quote}"\n   - Subsequently you mentioned: "${c.laterInstruction.quote}"\n   - Question: ${c.recommendedQuestion}\n\n`;
    });
  }

  if (tensions.length > 0) {
    email += `--- STYLISTIC CALIBRATION CHECKS ---\n`;
    tensions.forEach((t, idx) => {
      email += `${idx + 1}. Regarding ${t.topic}:\n   - Balance: ${t.competingPreferences
        .map((p) => `"${p.aspect}"`)
        .join(" vs ")}\n   - Question: ${t.clientQuestion}\n\n`;
    });
  }

  if (ambiguities.length > 0) {
    email += `--- SPECIFIC PREFERENCE CHECKS ---\n`;
    ambiguities.forEach((a, idx) => {
      const optionText =
        a.suggestedOptions && a.suggestedOptions.length > 0
          ? `Grounded options: ${a.suggestedOptions.join(" OR ")}`
          : `Discovery: Visual reference or examples requested`;
      email += `${idx + 1}. Regarding "${a.vaguePhrase}":\n   - Question: ${a.clarificationQuestion}\n   - ${optionText}\n\n`;
    });
  }

  email += `Once you let us know your preferences on these items, we'll proceed immediately with the rest of the confirmed updates.\n\nBest regards,\nYour Creative Partner`;
  return email;
}

export const ExportDialog: React.FC<ExportDialogProps> = ({
  reconciliation,
  isOpen,
  onClose,
  projectContext,
}) => {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<"markdown" | "email">("markdown");
  const [copied, setCopied] = useState(false);

  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const t = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 20);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === "Tab" && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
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
      window.clearTimeout(t);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const currentContent =
    activeTab === "markdown"
      ? reconciliation.clientRevisionBriefMarkdown
      : buildFullClarificationEmail(reconciliation);

  const handleCopy = async () => {
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard API unavailable");
      }
      await navigator.clipboard.writeText(currentContent);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
      showToast({
        title: activeTab === "markdown" ? "Revision brief copied" : "Clarification draft copied",
        description:
          activeTab === "markdown"
            ? "Full structured brief copied to clipboard."
            : "Client email draft copied to clipboard.",
        variant: "success",
      });
    } catch {
      showToast({
        title: "Copy failed",
        description: "Could not access clipboard. Select text inside the preview to copy manually.",
        variant: "error",
      });
    }
  };

  const handleDownload = () => {
    const fileName =
      activeTab === "markdown" ? "revision-brief.md" : "client-clarification-email.txt";
    const blob = new Blob([currentContent], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast({
      title: "File downloaded",
      description: `${fileName} saved.`,
      variant: "success",
    });
  };

  const handleOpenInGmail = () => {
    const compactDraft = buildGmailHandoffDraft({
      reconciliation,
      projectContext,
      existingDraft: currentContent,
    });
    const result = buildGmailComposeUrl({
      body: compactDraft,
      projectContext,
    });

    if (!result.ok) {
      showToast({
        title: result.reason === "too_long" ? "Draft too long for URL handoff" : "Cannot open Gmail",
        description: result.message,
        variant: result.reason === "too_long" ? "warning" : "error",
      });
      return;
    }

    const popup = openGmailComposeTab(result.url);
    if (popup.blocked) {
      showToast({
        title: "Pop-up blocked",
        description: popup.message,
        variant: "warning",
      });
      return;
    }

    showToast({
      title: "Draft opened in Gmail",
      description: popup.message,
      variant: "success",
    });
  };

  return (
    <>
      <div className="sc2 no-print" aria-hidden="true" onClick={onClose} />
      <div
        ref={dialogRef}
        className="dlg no-print"
        role="dialog"
        aria-modal="true"
        aria-labelledby="export-dialog-title"
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
          }}
        >
          <h3 id="export-dialog-title" className="reconciler-h3">
            Export brief
          </h3>
          <button
            ref={closeBtnRef}
            type="button"
            className="ib"
            aria-label="Close export dialog"
            onClick={onClose}
          >
            &times;
          </button>
        </div>

        <div className="tabs" role="tablist" aria-label="Export format">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "markdown"}
            onClick={() => setActiveTab("markdown")}
          >
            Markdown
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "email"}
            onClick={() => setActiveTab("email")}
          >
            Client email draft
          </button>
        </div>

        <pre tabIndex={0}>{currentContent}</pre>

        <div style={{ display: "flex", gap: 8, marginTop: 14, flexWrap: "wrap" }}>
          <button type="button" className="btn" onClick={handleCopy}>
            {copied ? "Copied" : "Copy"}
          </button>
          <button type="button" className="btn g" onClick={handleDownload}>
            {activeTab === "markdown" ? "Download .md" : "Download .txt"}
          </button>
          {activeTab === "email" && (
            <button type="button" className="btn g" onClick={handleOpenInGmail}>
              Open in Gmail
            </button>
          )}
        </div>
      </div>
    </>
  );
};
