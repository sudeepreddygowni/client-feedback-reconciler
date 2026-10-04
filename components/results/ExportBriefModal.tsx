import React, { useState, useEffect, useRef } from "react";
import { X, Copy, Check, FileText, Mail, Download } from "lucide-react";
import { ReconciledFeedback } from "@/lib/schemas/reconciliation";
import { useToast } from "@/lib/toastContext";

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
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);

  // Focus management & Escape key
  useEffect(() => {
    if (!isOpen) return;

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
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Construct client clarification email dynamically
  const generateClarificationEmail = () => {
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
        email += `${idx + 1}. Regarding ${t.topic}:\n   - Balance: ${t.competingPreferences.map((p) => `"${p.aspect}"`).join(" vs ")}\n   - Question: ${t.clientQuestion}\n\n`;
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

  const { showToast } = useToast();

  const currentContent =
    activeTab === "markdown"
      ? reconciliation.clientRevisionBriefMarkdown
      : generateClarificationEmail();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(currentContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      showToast({
        title: activeTab === "markdown" ? "Revision brief copied" : "Clarification draft copied",
        description: activeTab === "markdown" ? "Full structured brief copied to clipboard." : "Client email draft copied to clipboard.",
        variant: "success",
        icon: <Check className="w-4 h-4 text-emerald-400" />,
      });
    } catch (err) {
      console.warn("Clipboard write failed:", err);
      showToast({
        title: "Copy failed",
        description: "Could not access clipboard. Please copy manually.",
        variant: "error",
      });
    }
  };

  const handleDownload = () => {
    const fileName =
      activeTab === "markdown"
        ? "revision-brief.md"
        : "client-clarification-email.txt";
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
      description: `${fileName} saved to your downloads.`,
      variant: "success",
      icon: <Download className="w-4 h-4 text-emerald-400" />,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-150 no-print"
      onClick={onClose}
    >
      <div
        ref={modalRef}
        className="bg-[#0f1115] border border-white/[0.12] rounded-2xl max-w-3xl w-full p-6 sm:p-7 shadow-2xl space-y-4 animate-in zoom-in-95 duration-150 flex flex-col max-h-[90vh] text-zinc-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <FileText className="w-4 h-4" aria-hidden="true" />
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
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close export dialog"
            className="text-zinc-400 hover:text-zinc-100 p-1.5 rounded-lg hover:bg-zinc-800 transition-colors focus-ring"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Tab Selection & Top Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.06] pb-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 p-1 bg-[#14161a] rounded-lg border border-white/[0.08] text-xs w-full sm:w-auto">
            <button
              onClick={() => setActiveTab("markdown")}
              className={`flex items-center justify-center sm:justify-start gap-2 px-3 py-2 sm:py-1.5 rounded-md font-medium transition-all focus-ring min-h-[38px] sm:min-h-0 ${
                activeTab === "markdown"
                  ? "bg-[#1f232b] text-zinc-100 shadow-sm border border-white/[0.1]"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Full Revision Brief</span>
            </button>

            <button
              onClick={() => setActiveTab("email")}
              className={`flex items-center justify-center sm:justify-start gap-2 px-3 py-2 sm:py-1.5 rounded-md font-medium transition-all focus-ring min-h-[38px] sm:min-h-0 ${
                activeTab === "email"
                  ? "bg-[#1f232b] text-zinc-100 shadow-sm border border-white/[0.1]"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <Mail className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
              <span>Clarification Email Draft</span>
            </button>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={handleDownload}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-lg bg-[#15181e] hover:bg-[#1d2128] text-zinc-300 text-xs font-medium border border-white/[0.08] transition-colors cursor-pointer focus-ring min-h-[40px] sm:min-h-0"
              title="Download content as text/markdown file"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Download</span>
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2 sm:py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-medium text-xs transition-colors shadow-md shadow-emerald-500/10 cursor-pointer focus-ring min-h-[40px] sm:min-h-0"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-950" aria-hidden="true" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-zinc-950" aria-hidden="true" />
                  <span>Copy Content</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Content Box */}
        <div className="flex-1 overflow-y-auto bg-[#090a0d] p-4 sm:p-5 rounded-xl border border-white/[0.08] focus-ring" tabIndex={0}>
          <pre className="text-xs font-mono text-zinc-300 whitespace-pre-wrap leading-relaxed select-all">
            {currentContent}
          </pre>
        </div>
      </div>
    </div>
  );
};
