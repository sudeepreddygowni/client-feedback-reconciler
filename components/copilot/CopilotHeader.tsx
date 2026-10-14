import React from "react";
import { Trash2, X, Minimize2, Maximize2 } from "lucide-react";

export interface CopilotHeaderProps {
  isStreaming: boolean;
  hasMessages: boolean;
  isExpanded?: boolean;
  hasReconciliation?: boolean;
  onClear: () => void;
  onClose: () => void;
  onToggleExpand?: () => void;
}

export const CopilotHeader: React.FC<CopilotHeaderProps> = ({
  isStreaming,
  hasMessages,
  isExpanded,
  hasReconciliation = false,
  onClear,
  onClose,
  onToggleExpand,
}) => {
  return (
    <div className="flex items-center justify-between px-4 py-3 bg-[#101C3B] border-b border-[#101C3B] select-none shrink-0 text-white">
      {/* Title & Restrained Identity */}
      <div className="flex items-center gap-2.5">
        <div className="w-5 h-5 rounded-full flex items-center justify-center bg-[#2146E8] text-white shadow-sm">
          <span className="w-2 h-2 rounded-full bg-[#C8F44D]" aria-hidden="true" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-[11px] font-mono uppercase tracking-wider text-white font-bold">
              Reconcile Agent
            </h3>
            {isStreaming && (
              <span className="text-[10px] font-mono text-[#C8F44D]">
                &bull; Analyzing&hellip;
              </span>
            )}
          </div>
          <p className="text-[10px] font-sans text-[#CBD5E1]">
            {hasReconciliation
              ? "Grounded in current reconciliation"
              : "Workspace guidance"}
          </p>
        </div>
      </div>

      {/* Action Controls */}
      <div className="flex items-center gap-1">
        {hasMessages && (
          <button
            type="button"
            onClick={onClear}
            disabled={isStreaming}
            title="Clear conversation"
            aria-label="Clear conversation"
            className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition cursor-pointer focus-ring disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}

        {onToggleExpand && (
          <button
            type="button"
            onClick={onToggleExpand}
            title={isExpanded ? "Collapse width" : "Expand width"}
            aria-label={isExpanded ? "Collapse width" : "Expand width"}
            className="hidden sm:inline-flex p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition cursor-pointer focus-ring"
          >
            {isExpanded ? (
              <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        )}

        <button
          type="button"
          onClick={onClose}
          title="Close Reconcile Agent"
          aria-label="Close Reconcile Agent"
          className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition cursor-pointer focus-ring"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
