import React from "react";
import { AlertCircle, RefreshCw, X } from "lucide-react";
import { ReconciliationThoughtLine } from "@/components/ReconciliationThoughtLine";

interface ErrorBannerProps {
  message: string;
  category?: "client_interrupted" | "server_error" | "validation_error" | null;
  onRetry?: () => void;
  onDismiss?: () => void;
  analysisDuration?: number | null;
}

export const ErrorBanner: React.FC<ErrorBannerProps> = ({
  message,
  category,
  onRetry,
  onDismiss,
  analysisDuration,
}) => {
  const isRateLimit = message.toLowerCase().includes("rate limit") || message.includes("429");
  const isPayloadSize = message.toLowerCase().includes("limit") && message.toLowerCase().includes("size");
  const isTimeout = message.toLowerCase().includes("timeout") || message.toLowerCase().includes("504");

  const getErrorTitle = () => {
    if (category === "client_interrupted" || message.toLowerCase().includes("connection interrupted")) {
      return "Client Connection Interrupted";
    }
    if (category === "validation_error" || message.toLowerCase().includes("validation") || message.toLowerCase().includes("schema")) {
      return "Validation Boundary Error";
    }
    if (isRateLimit) {
      return "Quota / Rate Limit Exceeded";
    }
    if (isTimeout) {
      return "Request Budget Exceeded";
    }
    if (category === "server_error") {
      return "Server / Upstream API Error";
    }
    return "Reconciliation Error";
  };

  const getSuggestedAction = () => {
    if (category === "client_interrupted" || message.toLowerCase().includes("connection interrupted")) {
      return "The connection was interrupted before the stream completed. Check your internet connection and tap Retry.";
    }
    if (isRateLimit) {
      return "Rate limit reached (15 requests/minute quota). Please wait 30–60 seconds before retrying.";
    }
    if (isPayloadSize) {
      return "Feedback batch exceeds the maximum allowed payload size. Please split your input into smaller message sets.";
    }
    if (isTimeout) {
      return "Upstream request took longer than the allocated budget. Please verify connectivity and retry.";
    }
    return "Verify that feedback contains at least 10 characters of actionable text or retry in a few moments.";
  };

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="bg-[#131418] border border-rose-500/30 rounded-xl p-5 my-4 shadow-lg text-zinc-100 space-y-3"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-7 h-7 rounded-md bg-rose-500/10 border border-rose-500/25 flex items-center justify-center text-rose-400 shrink-0 mt-0.5">
            <AlertCircle className="w-4 h-4" aria-hidden="true" />
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono uppercase tracking-wider text-rose-400 font-semibold">
                {getErrorTitle()}
              </span>
            </div>
            <p className="text-xs text-zinc-200 leading-relaxed max-w-2xl font-normal">
              {message}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              aria-label="Retry reconciliation analysis"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium text-zinc-100 bg-[#1c1f26] hover:bg-[#242933] border border-white/[0.1] hover:border-white/[0.18] transition-colors cursor-pointer focus-ring"
            >
              <RefreshCw className="w-3 h-3 text-zinc-400" aria-hidden="true" />
              <span>Retry</span>
            </button>
          )}

          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss error notice"
              className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 transition-colors cursor-pointer focus-ring"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Dynamic Error ThoughtLine Trace */}
      {analysisDuration != null && (
        <div className="bg-[#181a20] border border-rose-500/20 rounded-lg p-3">
          <ReconciliationThoughtLine
            status="error"
            elapsed={analysisDuration}
            errorMessage={message}
          />
        </div>
      )}

      <div className="pt-2.5 border-t border-white/[0.06] text-[11px] text-zinc-400 flex items-center justify-between font-mono">
        <span>Suggested action: {getSuggestedAction()}</span>
      </div>
    </div>
  );
};
