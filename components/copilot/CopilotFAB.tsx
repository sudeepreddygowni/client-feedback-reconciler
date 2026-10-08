import React from "react";
import { ReconcileAgentLauncher, ReconcileAgentLauncherProps } from "./ReconcileAgentLauncher";

export interface CopilotFABProps {
  onClick: () => void;
  isOpen: boolean;
  hasUnresolved?: boolean;
  hasReconciliation?: boolean;
}

/**
 * Legacy wrapper for backward compatibility.
 * Re-exports the unified ReconcileAgentLauncher.
 */
export const CopilotFAB: React.FC<CopilotFABProps> = (props) => {
  return <ReconcileAgentLauncher {...props} />;
};
