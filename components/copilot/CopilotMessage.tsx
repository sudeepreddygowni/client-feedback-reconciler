import React, { useState } from "react";
import { Copy, Check, RotateCcw, AlertCircle } from "lucide-react";
import { CopilotMessage as CopilotMessageType } from "@/lib/copilot/types";
import { CopilotRichText } from "./CopilotRichText";

export interface CopilotMessageProps {
  message: CopilotMessageType;
  onRetry?: () => void;
}

export const CopilotMessage: React.FC<CopilotMessageProps> = ({ message, onRetry }) => {
  const [copied, setCopied] = useState(false);
  const isAssistant = message.role === "assistant";
  const isStreaming = message.status === "streaming";
  const isError = message.status === "error";
  const isAborted = message.status === "aborted";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback if clipboard API is restricted
    }
  };

  const formattedTime = new Date(message.timestamp).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  if (!isAssistant) {
    // User Message: Restrained technical query card, not a generic green chatbot bubble
    return (
      <div className="flex flex-col items-end gap-1.5 self-end max-w-[88%] sm:max-w-[82%]">
        <div className="flex items-center gap-1.5 px-1 text-[10px] font-mono tracking-wider text-zinc-400">
          <span className="font-semibold text-zinc-300">YOU</span>
          <span>&bull;</span>
          <span>{formattedTime}</span>
        </div>
        <div className="bg-[#13151b] border border-white/[0.08] text-zinc-100 rounded-lg px-3.5 py-2.5 text-[13px] sm:text-[14px] leading-relaxed shadow-sm font-sans whitespace-pre-wrap break-words">
          {message.content}
        </div>
      </div>
    );
  }

  // Agent Response: Editorial analysis note layout
  return (
    <div className="flex flex-col items-start gap-1.5 w-full self-start">
      {/* Header Attribution */}
      <div className="flex items-center justify-between w-full px-1 text-[10px] font-mono tracking-wider text-zinc-400 select-none">
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-sm bg-zinc-400" aria-hidden="true" />
          <span className="font-semibold text-zinc-300">RECONCILE AGENT</span>
          <span>&bull;</span>
          <span>{formattedTime}</span>
        </div>
        {!isStreaming && message.content && (
          <button
            type="button"
            onClick={handleCopy}
            title="Copy response"
            aria-label="Copy analysis response"
            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04] transition cursor-pointer focus-ring"
          >
            {copied ? (
              <>
                <Check className="w-3 h-3 text-emerald-400" aria-hidden="true" />
                <span className="text-emerald-400 font-mono">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3 h-3" aria-hidden="true" />
                <span className="font-mono">Copy</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Response Analysis Card */}
      <div
        className={`w-full rounded-xl p-4 sm:p-5 border transition-colors ${
          isError
            ? "bg-[#160d0e] border-rose-500/30 text-rose-200"
            : "bg-[#0d0f14] border-white/[0.07] text-zinc-200 shadow-sm"
        }`}
      >
        {isError ? (
          <div className="space-y-3">
            <div className="flex items-start gap-2 text-xs font-mono text-rose-300">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-semibold">Couldn&rsquo;t complete the analysis.</p>
                <p className="text-rose-400/80 text-[11px] mt-0.5">
                  {message.errorInfo?.message || "Please check your network and try again."}
                </p>
              </div>
            </div>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                aria-label="Retry analysis"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-200 text-xs font-mono transition cursor-pointer focus-ring"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>Try again</span>
              </button>
            )}
          </div>
        ) : (
          <CopilotRichText content={message.content} isStreaming={isStreaming} />
        )}

        {/* Aborted Notice */}
        {isAborted && (
          <div className="mt-3 pt-2.5 border-t border-white/[0.06] text-[11px] font-mono text-zinc-400">
            [Analysis stopped by user]
          </div>
        )}
      </div>
    </div>
  );
};
