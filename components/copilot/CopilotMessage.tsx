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
        <div className="flex items-center gap-1.5 px-1 text-[10px] font-mono tracking-wider text-[#64748B] dark:text-[#A7A49C]">
          <span className="font-bold text-[#101C3B] dark:text-[#F2F0EA]">YOU</span>
          <span>&bull;</span>
          <span>{formattedTime}</span>
        </div>
        <div className="bg-[#F0EEF9] dark:bg-[#252522] border border-[#2146E8]/20 dark:border-white/[0.08] text-[#101C3B] dark:text-[#F2F0EA] rounded-2xl px-4 py-2.5 text-[13px] sm:text-[14px] leading-relaxed shadow-sm font-sans whitespace-pre-wrap break-words">
          {message.content}
        </div>
      </div>
    );
  }

  // Agent Response: Editorial analysis note layout
  return (
    <div className="flex flex-col items-start gap-1.5 w-full self-start">
      {/* Header Attribution */}
      <div className="flex items-center justify-between w-full px-1 text-[10px] font-mono tracking-wider text-[#64748B] dark:text-[#A7A49C] select-none">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#2146E8] dark:bg-[#3B62FF]" aria-hidden="true" />
          <span className="font-bold text-[#101C3B] dark:text-[#F2F0EA]">RECONCILE AGENT</span>
          <span>&bull;</span>
          <span>{formattedTime}</span>
        </div>
        {!isStreaming && message.content && (
          <button
            type="button"
            onClick={handleCopy}
            title="Copy response"
            aria-label="Copy analysis response"
            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] text-[#64748B] dark:text-[#A7A49C] hover:text-[#101C3B] dark:hover:text-[#F2F0EA] hover:bg-[#F7F6F2] dark:hover:bg-white/5 transition cursor-pointer focus-ring"
          >
            {copied ? (
              <>
                <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span className="text-emerald-700 dark:text-emerald-300 font-mono font-medium">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3 h-3 text-[#64748B] dark:text-[#A7A49C]" aria-hidden="true" />
                <span className="font-mono">Copy</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Response Analysis Card */}
      <div
        className={`w-full rounded-2xl p-4 sm:p-5 border transition-colors ${
          isError
            ? "bg-rose-50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-800/40 text-rose-900 dark:text-rose-200"
            : "bg-white dark:bg-[#1B1B19] border-[#E5E3DC] dark:border-white/[0.08] text-[#101C3B] dark:text-[#F2F0EA] shadow-sm"
        }`}
      >
        {isError ? (
          <div className="space-y-3">
            <div className="flex items-start gap-2 text-xs font-mono text-rose-800">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-semibold">Couldn&rsquo;t complete the analysis.</p>
                <p className="text-rose-700 text-[11px] mt-0.5">
                  {message.errorInfo?.message || "Please check your network and try again."}
                </p>
              </div>
            </div>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                aria-label="Retry analysis"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-100 hover:bg-rose-200 border border-rose-300 text-rose-900 text-xs font-mono font-semibold transition cursor-pointer focus-ring"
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
          <div className="mt-3 pt-2.5 border-t border-[#E5E3DC] text-[11px] font-mono text-[#64748B]">
            [Analysis stopped by user]
          </div>
        )}
      </div>
    </div>
  );
};
