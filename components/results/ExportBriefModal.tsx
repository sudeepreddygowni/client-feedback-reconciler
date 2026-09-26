"use client";

import React, { useState, useEffect } from "react";
import { X, Copy, Check, FileText, Mail, Download } from "lucide-react";
import { ReconciledFeedback } from "@/lib/schemas/reconciliation";

interface ExportBriefModalProps {
  reconciliation: ReconciledFeedback;
  isOpen: boolean;
  onClose: () => void;
}

export const ExportBriefModal: React.FC<ExportBriefModalProps> = ({
  reconciliation,
  isOpen,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<"markdown" | "email">("markdown");
  const [copied, setCopied] = useState(false);

  // Close on Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Construct client clarification email dynamically
  const generateClarificationEmail = () => {
    const conflicts = reconciliation.conflicts || [];
    const tensions = reconciliation.tensions || [];
    const ambiguities = reconciliation.ambiguities || [];
    const totalClarifications = conflicts.length + tensions.length + ambiguities.length;

    let email = `Hi Team,\n\nThanks for sending over this revision feedback! We've broken down all requests into actionable tasks and are preparing to begin implementation.\n\nBefore we dive into development, there are ${totalClarifications} quick points we'd like to clarify to ensure complete alignment and eliminate rework:\n\n`;

    if (conflicts.length > 0) {
      email += `--- CLIENT DECISIONS REQUIRED (CONTRADICTIONS & CHANGES) ---\n`;
      conflicts.forEach((c, idx) => {
        email += `${idx + 1}. Regarding ${c.topic}:\n   - Earlier you mentioned: "${c.earlierInstruction.quote}"\n   - Subsequently you mentioned: "${c.laterInstruction.quote}"\n   - Question: ${c.recommendedQuestion}\n\n`;
      });
    }

    if (tensions.length > 0) {
      email += `--- STYLISTIC CALIBRATION CHECKS ---\n`;
      tensions.forEach((t, idx) => {
        email += `${idx + 1}. Regarding ${t.topic}:\n   - Balance: ${t.competingPreferences.map((p) => `"${p.aspect}"`).join(" vs ")}\n   - Guidance: ${t.editorialGuidance}\n   - Question: ${t.clientQuestion}\n\n`;
      });
    }

    if (ambiguities.length > 0) {
      email += `--- SPECIFIC PREFERENCE CHECKS ---\n`;
      ambiguities.forEach((a, idx) => {
        const optionText = a.suggestedOptions && a.suggestedOptions.length > 0
          ? `Grounded options: ${a.suggestedOptions.join(" OR ")}`
          : `Discovery: Visual reference or examples requested`;
        email += `${idx + 1}. Regarding "${a.vaguePhrase}":\n   - Question: ${a.clarificationQuestion}\n   - ${optionText}\n\n`;
      });
    }

    email += `Once you let us know your preferences on these items, we'll proceed immediately with the rest of the confirmed updates.\n\nBest regards,\nYour Creative Partner`;
    return email;
  };

  const currentContent =
    activeTab === "markdown"
      ? reconciliation.clientRevisionBriefMarkdown
      : generateClarificationEmail();

  const handleCopy = () => {
    navigator.clipboard.writeText(currentContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([currentContent], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download =
      activeTab === "markdown"
        ? "revision-brief.md"
        : "client-clarification-email.txt";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-[#101215] border border-white/[0.12] rounded-2xl max-w-3xl w-full p-6 sm:p-7 shadow-2xl space-y-4 animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh] text-zinc-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-400">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h3 id="export-modal-title" className="text-base sm:text-lg font-semibold text-zinc-100">
                Export Revision Brief &amp; Client Communication
              </h3>
              <p className="text-xs text-zinc-400">
                Actionable artifacts formatted for team handoff or client messaging
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close export dialog"
            className="text-zinc-400 hover:text-zinc-100 p-2 rounded-xl hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Selection & Top Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.06] pb-3">
          <div className="flex items-center gap-1.5 p-1 bg-[#15181c] rounded-xl border border-white/[0.08] text-xs">
            <button
              onClick={() => setActiveTab("markdown")}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg font-medium transition-all cursor-pointer ${
                activeTab === "markdown"
                  ? "bg-[#1f2329] text-zinc-100 shadow-sm border border-white/[0.1]"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Full Revision Brief (Markdown)</span>
            </button>

            <button
              onClick={() => setActiveTab("email")}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg font-medium transition-all cursor-pointer ${
                activeTab === "email"
                  ? "bg-[#1f2329] text-zinc-100 shadow-sm border border-white/[0.1]"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <Mail className="w-3.5 h-3.5 text-amber-400" />
              <span>Clarification Email Draft</span>
            </button>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-center">
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#16181b] hover:bg-[#1f2329] text-zinc-300 text-xs font-medium border border-white/[0.08] transition-colors cursor-pointer"
              title="Download content as text/markdown file"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download</span>
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs transition-colors shadow-md shadow-emerald-500/10 cursor-pointer active:scale-[0.98]"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Content</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Content Box */}
        <div className="flex-1 overflow-y-auto bg-[#090a0c] p-4 sm:p-5 rounded-xl border border-white/[0.08]">
          <pre className="text-xs font-mono text-zinc-300 whitespace-pre-wrap leading-relaxed select-all">
            {currentContent}
          </pre>
        </div>
      </div>
    </div>
  );
};

export default ExportBriefModal;
