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
        className="group flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-[#0d0f14] hover:bg-[#13161d] active:scale-[0.98] border border-white/[0.12] hover:border-white/[0.22] text-zinc-200 shadow-xl shadow-black/80 transition-all duration-150 cursor-pointer focus-ring min-h-[44px]"
      >
        {/* Subtle Agent Mark */}
        <span
          className="w-4 h-4 rounded-[2px] bg-white/[0.06] border border-white/[0.12] flex items-center justify-center shrink-0 text-zinc-300"
          aria-hidden="true"
        >
          <span className="w-1.5 h-1.5 rounded-[1px] bg-zinc-300" />
        </span>

        {/* Label */}
        <span className="text-xs font-semibold text-zinc-200 group-hover:text-white transition-colors tracking-tight font-sans">
          Reconcile Agent
        </span>

        {/* Unresolved items note if present */}
        {hasUnresolved && (
          <span className="text-[11px] font-mono text-zinc-400 pl-1 border-l border-white/[0.08]">
            &bull; {unresolvedCount ? `${unresolvedCount} unresolved` : "unresolved"}
          </span>
        )}
      </button>
    </aside>
  );
};
