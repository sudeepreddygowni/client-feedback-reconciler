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
    <div className="bg-white dark:bg-[#0E172F] border border-[#E5E3DC] dark:border-white/10 hover:border-[#2146E8]/30 dark:hover:border-[#3B62FF]/40 rounded-2xl p-5 sm:p-6 shadow-sm space-y-5 relative overflow-hidden transition-all print-break-inside-avoid text-[#101C3B] dark:text-[#F7F6F2]">
      {/* Top Bar: Topic, Design Calibration Badge */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E5E3DC] dark:border-white/10 pb-3.5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono tracking-wider uppercase px-2 py-0.5 rounded bg-[#F0EEF9] dark:bg-[#1E3168]/60 text-[#2146E8] dark:text-[#90B0FF] border border-[#2146E8]/20 dark:border-[#3B62FF]/30 font-bold">
              Stylistic Calibration
            </span>
            <span className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8]">
              Compatible Aesthetic Balance
            </span>
          </div>
          <h4 className="text-base font-semibold text-[#101C3B] dark:text-[#F7F6F2] tracking-tight">
            {tension.topic}
          </h4>
        </div>

        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F7F6F2] dark:bg-[#15244C]/50 border border-[#E5E3DC] dark:border-white/10 text-[11px] text-[#64748B] dark:text-[#94A3B8] self-start sm:self-center font-mono">
          <Sliders className="w-3.5 h-3.5 text-[#2146E8] dark:text-[#3B62FF]" aria-hidden="true" />
          <span>Design Hierarchy &bull; Reconcilable Direction</span>
        </div>
      </div>

      {/* Competing Preferences Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {tension.competingPreferences.map((pref, idx) => (
          <div
            key={idx}
            className="bg-[#F7F6F2] dark:bg-[#0A1024] border border-[#E5E3DC] dark:border-white/10 rounded-xl p-4 space-y-2"
          >
            <div className="flex items-center justify-between text-xs text-[#64748B] dark:text-[#94A3B8]">
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#101C3B] dark:text-[#F7F6F2] font-semibold">
                Preference {idx + 1}: {pref.aspect}
              </span>
              <span className="font-mono text-[10px] bg-white dark:bg-[#15244C] px-1.5 py-0.5 rounded text-[#101C3B] dark:text-[#F7F6F2] border border-[#E5E3DC] dark:border-white/10 font-medium">
                Msg #{pref.messageIndex}
              </span>
            </div>
            <div className="text-[11px] text-[#475569] dark:text-[#CBD5E1] italic bg-white dark:bg-[#0E172F] p-2.5 rounded-lg border border-[#E5E3DC] dark:border-white/10 leading-relaxed">
              &ldquo;{pref.quote}&rdquo;
            </div>
          </div>
        ))}
      </div>

      {/* Editorial Balancing Guidance */}
      <div className="bg-[#F0EEF9] dark:bg-[#1E3168]/40 border border-[#2146E8]/20 dark:border-[#3B62FF]/30 rounded-xl p-3.5 text-xs text-[#101C3B] dark:text-[#F7F6F2] flex items-start gap-2.5">
        <Sparkles className="w-4 h-4 text-[#2146E8] dark:text-[#90B0FF] shrink-0 mt-0.5" aria-hidden="true" />
        <div className="leading-relaxed">
          <strong className="text-[#101C3B] dark:text-[#F7F6F2] font-semibold">Design Reconciliation Strategy: </strong>
          <span className="text-[#475569] dark:text-[#CBD5E1]">{tension.editorialGuidance}</span>
        </div>
      </div>

      {/* Calibration Question for Client */}
      <div className="bg-[#F7F6F2] dark:bg-[#0A1024] border border-[#E5E3DC] dark:border-white/10 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="space-y-1">
          <span className="text-[10px] font-mono uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8] font-semibold block">
            Question for Client
          </span>
          <p className="text-[#101C3B] dark:text-[#F7F6F2] italic leading-relaxed font-sans">
            &ldquo;{tension.clientQuestion}&rdquo;
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopyQuestion}
          aria-label={`Copy calibration question for ${tension.topic}`}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 transition cursor-pointer active:scale-[0.98] focus-ring ${
            copied
              ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700"
              : "bg-[#2146E8] hover:bg-[#1A38BA] dark:bg-[#3B62FF] dark:hover:bg-[#2A52EE] text-white shadow-sm"
          }`}
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span>Copied</span>
              <span className="sr-only" role="status">Question copied to clipboard</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5 text-white/80" aria-hidden="true" />
              <span>Copy Question</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
