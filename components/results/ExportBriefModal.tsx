import React, { useState } from "react";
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

  if (!isOpen) return null;

  // Construct client clarification email dynamically
  const generateClarificationEmail = () => {
    const conflicts = reconciliation.conflicts;
    const ambiguities = reconciliation.ambiguities;

    let email = `Hi Team,\n\nThanks for sending over this batch of revision feedback! We've broken down all requests into actionable tasks and are preparing to begin work.\n\nBefore we dive into implementation, there are ${conflicts.length + ambiguities.length} quick points we want to clarify to make sure we don't build the wrong thing or create unnecessary rework:\n\n`;

    if (conflicts.length > 0) {
      email += `--- CONTRADICTORY INSTRUCTIONS ---\n`;
      conflicts.forEach((c, idx) => {
        email += `${idx + 1}. Regarding ${c.topic}:\n   - Earlier you mentioned: "${c.earlierInstruction.quote}"\n   - Subsequently you mentioned: "${c.laterInstruction.quote}"\n   - Question: ${c.recommendedQuestion}\n\n`;
      });
    }

    if (ambiguities.length > 0) {
      email += `--- SPECIFIC PREFERENCE CHECKS ---\n`;
      ambiguities.forEach((a, idx) => {
        email += `${idx + 1}. Regarding "${a.vaguePhrase}":\n   - Question: ${a.clarificationQuestion}\n   - Potential options: ${a.suggestedOptions.join(" OR ")}\n\n`;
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
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl max-w-3xl w-full p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-150 flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-zinc-100">
                Export Revision Brief & Client Communication
              </h3>
              <p className="text-xs text-zinc-400">
                Actionable artifacts formatted for team handoff or client messaging
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-zinc-400 hover:text-zinc-200 p-1 rounded-lg hover:bg-zinc-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Selection */}
        <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
          <div className="flex items-center gap-2 text-xs">
            <button
              onClick={() => setActiveTab("markdown")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition ${
                activeTab === "markdown"
                  ? "bg-zinc-800 text-zinc-100 border border-zinc-700"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Full Revision Brief (Markdown)</span>
            </button>

            <button
              onClick={() => setActiveTab("email")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition ${
                activeTab === "email"
                  ? "bg-zinc-800 text-zinc-100 border border-zinc-700"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <Mail className="w-3.5 h-3.5 text-amber-400" />
              <span>Clarification Email Draft</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs transition"
              title="Download file"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download</span>
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-medium text-xs transition shadow"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Copied to Clipboard!</span>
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
        <div className="flex-1 overflow-y-auto bg-zinc-950 p-4 rounded-lg border border-zinc-800/80">
          <pre className="text-xs font-mono text-zinc-300 whitespace-pre-wrap leading-relaxed">
            {currentContent}
          </pre>
        </div>
      </div>
    </div>
  );
};
