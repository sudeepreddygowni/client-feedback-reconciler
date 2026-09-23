import React from "react";
import { AlertCircle, RefreshCw } from "lucide-react";

interface ErrorBannerProps {
  message: string;
  onRetry?: () => void;
}

export const ErrorBanner: React.FC<ErrorBannerProps> = ({ message, onRetry }) => {
  return (
    <div className="bg-[#141517] border border-rose-500/30 rounded-xl p-5 my-6 shadow-lg text-zinc-100 space-y-3">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-7 h-7 rounded-md bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 shrink-0 mt-0.5">
            <AlertCircle className="w-4 h-4" />
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono uppercase tracking-wider text-rose-400 font-medium">
                Analysis Interrupted
              </span>
            </div>
            <p className="text-xs text-zinc-300 leading-relaxed max-w-2xl font-normal">
              {message}
            </p>
          </div>
        </div>

        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium text-zinc-200 bg-zinc-800 hover:bg-zinc-700 border border-white/[0.1] transition cursor-pointer shrink-0"
          >
            <RefreshCw className="w-3 h-3 text-zinc-400" />
            <span>Retry</span>
          </button>
        )}
      </div>

      <div className="pt-2.5 border-t border-white/[0.06] text-[11px] text-zinc-500 flex items-center justify-between">
        <span>Suggested action: Verify feedback text length or retry in a few moments.</span>
      </div>
    </div>
  );
};
