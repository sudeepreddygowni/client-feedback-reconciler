import React from "react";

export interface ReconcileAgentLauncherProps {
  isOpen: boolean;
  onClick: () => void;
  hasUnresolved?: boolean;
  unresolvedCount?: number;
  hasReconciliation?: boolean;
  className?: string;
}

export const ReconcileAgentLauncher: React.FC<ReconcileAgentLauncherProps> = ({
  isOpen,
  onClick,
  hasUnresolved = false,
  unresolvedCount,
  hasReconciliation = false,
  className = "",
}) => {
  if (isOpen) return null;

  return (
    <aside
      aria-label="Reconcile Agent launcher"
      className={`fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 pointer-events-auto select-none ${className}`}
    >
      <button
        type="button"
        onClick={onClick}
        aria-label="Open Reconcile Agent"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        className="group flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-[#101C3B] hover:bg-[#1A2E62] active:scale-[0.98] border border-[#101C3B]/20 text-white shadow-xl shadow-[#101C3B]/25 transition-all duration-150 cursor-pointer focus-ring min-h-[44px]"
      >
        {/* Subtle Agent Mark with lime pulse */}
        <span
          className="w-4 h-4 rounded-full bg-[#2146E8] flex items-center justify-center shrink-0 shadow-sm"
          aria-hidden="true"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-[#C8F44D]" />
        </span>

        {/* Label */}
        <span className="text-xs font-bold text-white tracking-tight font-sans">
          Reconcile Agent
        </span>

        {/* Unresolved items note if present */}
        {hasUnresolved && (
          <span className="text-[11px] font-mono text-[#CBD5E1] pl-1.5 border-l border-white/20 font-medium">
            &bull; {unresolvedCount ? `${unresolvedCount} unresolved` : "unresolved"}
          </span>
        )}
      </button>
    </aside>
  );
};
