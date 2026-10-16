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
    <div className="bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] hover:border-amber-300 dark:hover:border-amber-500/50 rounded-2xl p-5 sm:p-6 shadow-sm space-y-5 relative overflow-hidden transition-all print-break-inside-avoid text-[#101C3B] dark:text-[#F2F0EA]">
      {/* Top Bar: Topic, Decision Status & Human-in-the-loop reminder */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E5E3DC] dark:border-white/[0.08] pb-3.5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono tracking-wider uppercase px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-700/50 font-bold">
              Client Decision Required
            </span>
            <span className="text-[11px] font-mono text-[#64748B] dark:text-[#A7A49C]">
              {badge.label}
            </span>
          </div>
          <h4 className="text-base font-semibold text-[#101C3B] dark:text-white tracking-tight">
            {conflict.topic}
          </h4>
        </div>

        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F7F6F2] dark:bg-white/5 border border-[#E5E3DC] dark:border-white/[0.08] text-[11px] text-[#64748B] dark:text-[#A7A49C] self-start sm:self-center font-mono">
          <ShieldAlert className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
          <span>Preserved for Human Review</span>
        </div>
      </div>

      {/* Opposing Directives Comparison Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 relative">
        {/* Earlier Instruction */}
        <div className="bg-[#F7F6F2] dark:bg-[#252522]/50 border border-[#E5E3DC] dark:border-white/[0.08] rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-[#64748B] dark:text-[#A7A49C]">
            <span className="text-[10px] font-mono uppercase tracking-wider text-[#64748B] dark:text-[#A7A49C] font-semibold">
              Earlier Directive
            </span>
            <span className="font-mono text-[10px] bg-white dark:bg-[#1B1B19] px-1.5 py-0.5 rounded text-[#101C3B] dark:text-[#F2F0EA] border border-[#E5E3DC] dark:border-white/[0.08] font-medium">
              Msg #{conflict.earlierInstruction.messageIndex}
            </span>
          </div>
          <p className="text-xs text-[#101C3B] dark:text-[#F2F0EA] font-medium leading-snug">
            {conflict.earlierInstruction.statement}
          </p>
          <div className="text-[11px] text-[#475569] dark:text-zinc-300 italic bg-white dark:bg-[#1B1B19] p-2.5 rounded-lg border border-[#E5E3DC] dark:border-white/[0.08] leading-relaxed">
            &ldquo;{conflict.earlierInstruction.quote}&rdquo;
          </div>
        </div>

        {/* Subsequent Instruction */}
        <div className="bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-700/40 rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-[#64748B] dark:text-[#A7A49C]">
            <span className="text-[10px] font-mono uppercase tracking-wider text-amber-800 dark:text-amber-200 font-semibold">
              Subsequent Directive
            </span>
            <span className="font-mono text-[10px] bg-white dark:bg-[#1B1B19] px-1.5 py-0.5 rounded text-amber-900 dark:text-amber-200 border border-amber-200 dark:border-amber-700/40 font-medium">
              Msg #{conflict.laterInstruction.messageIndex}
            </span>
          </div>
          <p className="text-xs text-[#101C3B] dark:text-[#F2F0EA] font-medium leading-snug">
            {conflict.laterInstruction.statement}
          </p>
          <div className="text-[11px] text-[#475569] dark:text-zinc-300 italic bg-white dark:bg-[#1B1B19] p-2.5 rounded-lg border border-amber-200/60 dark:border-amber-700/30 leading-relaxed">
            &ldquo;{conflict.laterInstruction.quote}&rdquo;
          </div>
        </div>
      </div>

      {/* Why This Is Flagged Callout */}
      <div className="bg-[#F0EEF9] dark:bg-[#252522]/40 border border-[#2146E8]/20 dark:border-[#3B62FF]/20 rounded-xl p-3 text-xs text-[#101C3B] dark:text-[#F2F0EA] flex items-start gap-2.5">
        <Split className="w-3.5 h-3.5 text-[#2146E8] dark:text-[#3B62FF] shrink-0 mt-0.5" aria-hidden="true" />
        <div className="leading-relaxed">
          <strong className="text-[#101C3B] dark:text-white font-semibold">Why this is flagged: </strong>
          <span className="text-[#475569] dark:text-[#A7A49C]">
            {badge.detail}. Because client directives changed mid-stream, the system preserves both instructions so you can confirm client intent before rework occurs.
          </span>
        </div>
      </div>

      {/* Suggested Clarification Box */}
      <div className="bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-700/50 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="space-y-1">
          <span className="text-[10px] font-mono uppercase tracking-wider text-amber-800 dark:text-amber-300 font-semibold block">
            Question for Client
          </span>
          <p className="text-[#101C3B] dark:text-[#F2F0EA] italic leading-relaxed font-sans">
            &ldquo;{conflict.recommendedQuestion}&rdquo;
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleReadConflict}
            aria-label={isPlayingAudio ? `Stop reading conflict for ${conflict.topic}` : `Read conflict aloud for ${conflict.topic}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-white/10 hover:bg-[#F7F6F2] dark:hover:bg-white/20 text-[#101C3B] dark:text-[#F2F0EA] border border-[#E5E3DC] dark:border-white/[0.08] text-xs font-semibold transition cursor-pointer active:scale-[0.98] focus-ring"
          >
            {isPlayingAudio ? (
              <>
                <VolumeX className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span className="text-emerald-700 dark:text-emerald-300">Stop</span>
              </>
            ) : (
              <>
                <Volume2 className="w-3.5 h-3.5 text-[#64748B] dark:text-[#A7A49C]" aria-hidden="true" />
                <span>Read Conflict</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleCopyQuestion}
            aria-label={`Copy clarification question for ${conflict.topic}`}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer active:scale-[0.98] focus-ring ${
              copied
                ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700"
                : "bg-[#2146E8] hover:bg-[#1A38BA] dark:bg-[#3B62FF] dark:hover:bg-[#2A4FE8] text-white shadow-sm"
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
    </div>
  );
};
