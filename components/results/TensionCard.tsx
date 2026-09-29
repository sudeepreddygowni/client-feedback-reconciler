import React, { useState } from "react";
import { Sliders, Copy, Check, Sparkles } from "lucide-react";
import { TensionItem } from "@/lib/schemas/reconciliation";
import { useToast } from "@/lib/toastContext";

interface TensionCardProps {
  tension: TensionItem;
}

export const TensionCard: React.FC<TensionCardProps> = ({ tension }) => {
  const { showToast } = useToast();
  const [copied, setCopied] = useState(false);

  const handleCopyQuestion = async () => {
    try {
      await navigator.clipboard.writeText(tension.clientQuestion);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      showToast({
        title: "Question copied",
        description: "Design tension calibration question copied to clipboard.",
        variant: "success",
        icon: <Check className="w-4 h-4 text-emerald-400" />,
      });
    } catch (err) {
      console.warn("Clipboard copy failed:", err);
      showToast({
        title: "Copy failed",
        description: "Could not access clipboard. Please copy manually.",
        variant: "error",
      });
    }
  };

  return (
    <div className="bg-[#0f1115] border border-purple-500/25 rounded-xl p-5 sm:p-6 shadow-lg space-y-5 relative overflow-hidden transition-all print-break-inside-avoid">
      {/* Top Bar: Topic, Design Calibration Badge */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.06] pb-3.5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono tracking-wider uppercase px-2 py-0.5 rounded bg-purple-500/10 text-purple-300 border border-purple-500/25 font-semibold">
              Stylistic Calibration
            </span>
            <span className="text-[11px] font-mono text-zinc-400">
              Compatible Aesthetic Balance
            </span>
          </div>
          <h4 className="text-base font-semibold text-zinc-100 tracking-tight">
            {tension.topic}
          </h4>
        </div>

        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#15181e] border border-white/[0.08] text-[11px] text-purple-300/80 self-start sm:self-center font-mono">
          <Sliders className="w-3.5 h-3.5 text-purple-400" aria-hidden="true" />
          <span>Design Hierarchy &bull; Reconcilable Direction</span>
        </div>
      </div>

      {/* Competing Preferences Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {tension.competingPreferences.map((pref, idx) => (
          <div
            key={idx}
            className="bg-[#14161a] border border-white/[0.06] rounded-lg p-4 space-y-2"
          >
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span className="text-[10px] font-mono uppercase tracking-wider text-purple-300 font-semibold">
                Preference {idx + 1}: {pref.aspect}
              </span>
              <span className="font-mono text-[10px] bg-[#0c0d10] px-1.5 py-0.5 rounded text-zinc-300 border border-white/[0.08]">
                Msg #{pref.messageIndex}
              </span>
            </div>
            <div className="text-[11px] text-zinc-300 italic bg-[#090a0d] p-2.5 rounded border border-white/[0.04] leading-relaxed">
              &ldquo;{pref.quote}&rdquo;
            </div>
          </div>
        ))}
      </div>

      {/* Editorial Balancing Guidance */}
      <div className="bg-purple-500/[0.04] border border-purple-500/20 rounded-lg p-3 sm:p-3.5 text-xs text-zinc-300 flex items-start gap-2.5">
        <Sparkles className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="leading-relaxed">
          <strong className="text-purple-300 font-medium">Design Reconciliation Strategy: </strong>
          <span>{tension.editorialGuidance}</span>
        </div>
      </div>

      {/* Calibration Question for Client */}
      <div className="bg-purple-500/[0.03] border border-purple-500/20 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="space-y-1">
          <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 font-medium block">
            Question for Client
          </span>
          <p className="text-zinc-200 italic leading-relaxed font-sans">
            &ldquo;{tension.clientQuestion}&rdquo;
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopyQuestion}
          aria-label={`Copy calibration question for ${tension.topic}`}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#16181e] hover:bg-[#20242c] text-zinc-200 border border-white/[0.08] hover:border-white/[0.16] text-xs font-medium shrink-0 transition cursor-pointer active:scale-[0.98] focus-ring"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
              <span className="text-emerald-400">Copied</span>
              <span className="sr-only" role="status">Question copied to clipboard</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
              <span>Copy Question</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
