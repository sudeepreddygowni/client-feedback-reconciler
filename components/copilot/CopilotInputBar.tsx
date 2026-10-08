import React, { useRef, useEffect, KeyboardEvent } from "react";
import { ArrowUp, Square } from "lucide-react";

export interface CopilotInputBarProps {
  input: string;
  isStreaming: boolean;
  onInputChange: (val: string) => void;
  onSubmit: () => void;
  onStop: () => void;
  hasReconciliation?: boolean;
}

export const CopilotInputBar: React.FC<CopilotInputBarProps> = ({
  input,
  isStreaming,
  onInputChange,
  onSubmit,
  onStop,
  hasReconciliation = false,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const charCount = input.length;
  const isTooLong = charCount > 2000;
  const canSend = input.trim().length > 0 && !isTooLong && !isStreaming;

  const placeholder = hasReconciliation
    ? "Ask about this reconciliation\u2026"
    : "Ask about the workspace\u2026";

  // Auto-resize textarea height
  useEffect(() => {
    const el = textareaRef.current;
    if (el) {
      el.style.height = "auto";
      el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
    }
  }, [input]);

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (canSend) {
        onSubmit();
      }
    }
  };

  return (
    <div className="p-3 bg-[#0a0b0e] border-t border-white/[0.08] shrink-0">
      <div className="relative flex items-end gap-2 rounded-xl bg-[#12141a] border border-white/[0.08] focus-within:border-white/[0.20] transition-colors p-2 shadow-inner">
        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => onInputChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          rows={1}
          aria-label="Ask Reconcile Agent a question"
          className="flex-1 bg-transparent text-xs sm:text-[13px] text-zinc-100 placeholder-zinc-500 resize-none outline-none px-1.5 py-1 leading-relaxed scrollbar-none min-h-[36px] max-h-[140px] font-sans"
        />

        <div className="flex items-center gap-1.5 shrink-0 pb-0.5 pr-0.5">
          {charCount > 1500 && (
            <span
              className={`text-[10px] font-mono mr-1 select-none ${
                isTooLong ? "text-rose-400 font-bold" : "text-zinc-500"
              }`}
            >
              {charCount} / 2000
            </span>
          )}

          {isStreaming ? (
            <button
              type="button"
              onClick={onStop}
              aria-label="Stop analysis"
              className="p-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-zinc-200 border border-white/[0.10] flex items-center justify-center transition cursor-pointer focus-ring"
            >
              <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onSubmit}
              disabled={!canSend}
              aria-label="Send query"
              className={`p-1.5 rounded-lg flex items-center justify-center transition focus-ring ${
                canSend
                  ? "bg-zinc-200 hover:bg-white text-zinc-950 shadow-sm cursor-pointer active:scale-95"
                  : "bg-white/[0.04] text-zinc-600 border border-white/[0.04] cursor-not-allowed"
              }`}
            >
              <ArrowUp className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
