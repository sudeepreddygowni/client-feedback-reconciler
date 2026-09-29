import React, { useState, useEffect } from "react";
import { Check, Copy, ShieldAlert, Split, Volume2, VolumeX } from "lucide-react";
import { ConflictItem } from "@/lib/schemas/reconciliation";
import { useToast } from "@/lib/toastContext";

interface ConflictCardProps {
  conflict: ConflictItem;
}

export const ConflictCard: React.FC<ConflictCardProps> = ({ conflict }) => {
  const { showToast } = useToast();
  const [copied, setCopied] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const toggleReadConflict = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (isPlayingAudio) {
      window.speechSynthesis.cancel();
      setIsPlayingAudio(false);
      return;
    }
    window.speechSynthesis.cancel();
    const text = `Conflict on topic: ${conflict.topic}. Earlier directive from message ${conflict.earlierInstruction.messageIndex}: ${conflict.earlierInstruction.statement}. Subsequent directive from message ${conflict.laterInstruction.messageIndex}: ${conflict.laterInstruction.statement}. Clarification question: ${conflict.recommendedQuestion}`;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.95;
    utterance.onstart = () => setIsPlayingAudio(true);
    utterance.onend = () => setIsPlayingAudio(false);
    utterance.onerror = () => setIsPlayingAudio(false);
    window.speechSynthesis.speak(utterance);
  };

  const handleCopyQuestion = async () => {
    try {
      await navigator.clipboard.writeText(conflict.recommendedQuestion);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      showToast({
        title: "Question copied",
        description: "Conflict resolution question copied to clipboard.",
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

  const getConflictTypeBadge = (type: ConflictItem["conflictType"]) => {
    switch (type) {
      case "direct_contradiction":
        return { label: "Direct Contradiction", detail: "Opposing statements on the same element" };
      case "temporal_change":
        return { label: "Instruction Changed", detail: "Later feedback altered earlier request" };
      case "stylistic_tension":
        return { label: "Stylistic Tension", detail: "Competing aesthetic directions" };
      case "scope_discrepancy":
        return { label: "Scope Discrepancy", detail: "Discrepancy in project boundaries" };
      default:
        return { label: "Unresolved Directive", detail: "Competing instructions" };
    }
  };

  const badge = getConflictTypeBadge(conflict.conflictType);

  return (
    <div className="bg-[#0f1115] border border-amber-500/25 rounded-xl p-5 sm:p-6 shadow-lg space-y-5 relative overflow-hidden transition-all print-break-inside-avoid">
      {/* Top Bar: Topic, Decision Status & Human-in-the-loop reminder */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.06] pb-3.5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono tracking-wider uppercase px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/25 font-semibold">
              Client Decision Required
            </span>
            <span className="text-[11px] font-mono text-zinc-400">
              {badge.label}
            </span>
          </div>
          <h4 className="text-base font-semibold text-zinc-100 tracking-tight">
            {conflict.topic}
          </h4>
        </div>

        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#15181e] border border-white/[0.08] text-[11px] text-zinc-400 self-start sm:self-center font-mono">
          <ShieldAlert className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
          <span>Preserved for Human Review</span>
        </div>
      </div>

      {/* Opposing Directives Comparison Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 relative">
        {/* Earlier Instruction */}
        <div className="bg-[#14161a] border border-white/[0.06] rounded-lg p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 font-semibold">
              Earlier Directive
            </span>
            <span className="font-mono text-[10px] bg-[#0c0d10] px-1.5 py-0.5 rounded text-zinc-300 border border-white/[0.08]">
              Msg #{conflict.earlierInstruction.messageIndex}
            </span>
          </div>
          <p className="text-xs text-zinc-200 font-medium leading-snug">
            {conflict.earlierInstruction.statement}
          </p>
          <div className="text-[11px] text-zinc-300 italic bg-[#090a0d] p-2.5 rounded border border-white/[0.04] leading-relaxed">
            &ldquo;{conflict.earlierInstruction.quote}&rdquo;
          </div>
        </div>

        {/* Subsequent Instruction */}
        <div className="bg-[#14161a] border border-white/[0.06] rounded-lg p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span className="text-[10px] font-mono uppercase tracking-wider text-amber-300/90 font-semibold">
              Subsequent Directive
            </span>
            <span className="font-mono text-[10px] bg-[#0c0d10] px-1.5 py-0.5 rounded text-zinc-300 border border-white/[0.08]">
              Msg #{conflict.laterInstruction.messageIndex}
            </span>
          </div>
          <p className="text-xs text-zinc-200 font-medium leading-snug">
            {conflict.laterInstruction.statement}
          </p>
          <div className="text-[11px] text-zinc-300 italic bg-[#090a0d] p-2.5 rounded border border-white/[0.04] leading-relaxed">
            &ldquo;{conflict.laterInstruction.quote}&rdquo;
          </div>
        </div>
      </div>

      {/* Why This Is Flagged Callout */}
      <div className="bg-[#14161a] border border-white/[0.06] rounded-lg p-3 text-xs text-zinc-400 flex items-start gap-2.5">
        <Split className="w-3.5 h-3.5 text-zinc-400 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="leading-relaxed">
          <strong className="text-zinc-200 font-medium">Why this is flagged: </strong>
          <span>
            {badge.detail}. Because client directives changed mid-stream, the system preserves both instructions so you can confirm client intent before rework occurs.
          </span>
        </div>
      </div>

      {/* Suggested Clarification Box */}
      <div className="bg-amber-500/[0.03] border border-amber-500/20 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="space-y-1">
          <span className="text-[10px] font-mono uppercase tracking-wider text-amber-300 font-medium block">
            Question for Client
          </span>
          <p className="text-zinc-200 italic leading-relaxed font-sans">
            &ldquo;{conflict.recommendedQuestion}&rdquo;
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleReadConflict}
            aria-label={isPlayingAudio ? `Stop reading conflict for ${conflict.topic}` : `Read conflict aloud for ${conflict.topic}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#16181e] hover:bg-[#20242c] text-zinc-300 border border-white/[0.08] hover:border-white/[0.16] text-xs font-medium transition cursor-pointer active:scale-[0.98] focus-ring"
          >
            {isPlayingAudio ? (
              <>
                <VolumeX className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                <span className="text-emerald-400">Stop</span>
              </>
            ) : (
              <>
                <Volume2 className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
                <span>Read Conflict</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleCopyQuestion}
            aria-label={`Copy clarification question for ${conflict.topic}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#16181e] hover:bg-[#20242c] text-zinc-200 border border-white/[0.08] hover:border-white/[0.16] text-xs font-medium transition cursor-pointer active:scale-[0.98] focus-ring"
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
    </div>
  );
};
