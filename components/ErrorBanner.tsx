import React from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

interface ErrorBannerProps {
  message: string;
  onRetry?: () => void;
}

export const ErrorBanner: React.FC<ErrorBannerProps> = ({ message, onRetry }) => {
  return (
    <div className="bg-rose-950/40 border border-rose-800/60 rounded-xl p-5 my-6 shadow-xl flex items-start gap-4 text-zinc-100">
      <div className="w-9 h-9 rounded-lg bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 shrink-0">
        <AlertTriangle className="w-5 h-5" />
      </div>

      <div className="flex-1 space-y-1">
        <h4 className="text-sm font-semibold text-rose-200">Reconciliation Error</h4>
        <p className="text-xs text-rose-300/90 leading-relaxed">{message}</p>
      </div>

      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-rose-200 bg-rose-900/50 hover:bg-rose-900 border border-rose-700/60 transition shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Retry</span>
        </button>
      )}
    </div>
  );
};
