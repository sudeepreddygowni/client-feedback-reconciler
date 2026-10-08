import React, { useEffect, useRef } from "react";
import { CopilotMessage as CopilotMessageType } from "@/lib/copilot/types";
import { CopilotMessage } from "./CopilotMessage";
import { CopilotEmptyState } from "./CopilotEmptyState";

export interface CopilotMessageListProps {
  messages: CopilotMessageType[];
  isStreaming: boolean;
  hasReconciliation?: boolean;
  onRetry?: () => void;
  onSelectPrompt?: (prompt: string) => void;
}

export const CopilotMessageList: React.FC<CopilotMessageListProps> = ({
  messages,
  isStreaming,
  hasReconciliation = false,
  onRetry,
  onSelectPrompt,
}) => {
  const bottomRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom on streaming deltas or new messages
  useEffect(() => {
    if (bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: isStreaming ? "auto" : "smooth" });
    }
  }, [messages, isStreaming]);

  if (messages.length === 0) {
    return (
      <div className="flex-1 overflow-y-auto px-4 py-4 flex flex-col justify-center">
        <CopilotEmptyState
          onSelectPrompt={onSelectPrompt}
          hasReconciliation={hasReconciliation}
        />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="flex-1 overflow-y-auto px-4 py-4 space-y-4 scrollbar-thin scrollbar-thumb-zinc-800 scrollbar-track-transparent"
      role="log"
      aria-live="polite"
      aria-label="Reconcile Agent conversation transcript"
    >
      {messages.map((msg, idx) => (
        <CopilotMessage
          key={msg.id || idx}
          message={msg}
          onRetry={idx === messages.length - 1 ? onRetry : undefined}
        />
      ))}
      <div ref={bottomRef} className="h-1" />
    </div>
  );
};
