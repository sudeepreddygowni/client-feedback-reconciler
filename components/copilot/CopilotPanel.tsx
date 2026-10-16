import React, { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { ReconciledFeedback } from "@/lib/schemas/reconciliation";
import { CopilotMessage as CopilotMessageType } from "@/lib/copilot/types";
import { CopilotHeader } from "./CopilotHeader";
import { CopilotMessageList } from "./CopilotMessageList";
import { CopilotInputBar } from "./CopilotInputBar";
import { CopilotSuggestedActions } from "./CopilotSuggestedActions";
import { X } from "lucide-react";

export interface CopilotPanelProps {
  reconciliation?: ReconciledFeedback | null;
  rawFeedback?: string;
  projectContext?: string;
  isOpen: boolean;
  onClose: () => void;
  className?: string;
}

const STORAGE_KEY = "cfr_copilot_v1";

export const CopilotPanel: React.FC<CopilotPanelProps> = ({
  reconciliation,
  rawFeedback,
  projectContext,
  isOpen,
  onClose,
  className = "",
}) => {
  const [messages, setMessages] = useState<CopilotMessageType[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [staleNotice, setStaleNotice] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const lastUserMessageRef = useRef<string>("");

  // Context signature to detect when context transitions occur
  const currentContextId = useMemo(() => {
    if (!reconciliation) return "pre_reconciliation";
    const s = reconciliation.summary;
    return `rec_${s.conflictCount}_${s.requirementCount}_${s.ambiguityCount}_${s.keyTakeaway.slice(0, 30)}_${rawFeedback?.length || 0}`;
  }, [reconciliation, rawFeedback]);

  // Load from sessionStorage on mount or context change
  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      const rawStored = sessionStorage.getItem(STORAGE_KEY);
      if (rawStored) {
        const stored = JSON.parse(rawStored);
        if (stored.reconciliationContextId === currentContextId && Array.isArray(stored.messages)) {
          setMessages(stored.messages);
          setStaleNotice(null);
        } else if (stored.messages && stored.messages.length > 0) {
          // Stale context detected! Isolate new session
          setMessages([]);
          if (stored.reconciliationContextId === "pre_reconciliation" && currentContextId !== "pre_reconciliation") {
            setStaleNotice("Reconciliation results loaded. Agent is now context-aware of your findings.");
          } else {
            setStaleNotice("New reconciliation batch loaded. Fresh conversation started.");
          }
        }
      }
    } catch {
      // Storage unavailable or corrupted - clean start
    }
  }, [currentContextId]);

  // Persist messages to sessionStorage
  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      if (messages.length > 0) {
        sessionStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            messages,
            reconciliationContextId: currentContextId,
            createdAt: Date.now(),
          })
        );
      } else {
        sessionStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // Storage quota or restriction
    }
  }, [messages, currentContextId]);

  // Escape key closes the panel
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Body scroll lock on mobile (< 640px)
  useEffect(() => {
    if (!isOpen) return;

    if (typeof window !== "undefined" && window.innerWidth < 640) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [isOpen]);

  const handleStop = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsStreaming(false);
    setMessages((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.role === "assistant" && last.status === "streaming") {
        return [
          ...prev.slice(0, -1),
          { ...last, status: "aborted" },
        ];
      }
      return prev;
    });
  }, []);

  const handleSendMessage = useCallback(async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isStreaming) return;

    setStaleNotice(null);
    lastUserMessageRef.current = trimmed;
    setInput("");

    const userMessage: CopilotMessageType = {
      id: `usr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      role: "user",
      content: trimmed,
      timestamp: Date.now(),
      status: "complete",
    };

    const assistantMessageId = `ast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const initialAssistantMessage: CopilotMessageType = {
      id: assistantMessageId,
      role: "assistant",
      content: "",
      timestamp: Date.now(),
      status: "streaming",
    };

    setMessages((prev) => [...prev, userMessage, initialAssistantMessage]);
    setIsStreaming(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      // Build conversation history from completed previous turns
      const conversationTurns = messages
        .filter((m) => m.status === "complete" && m.content.trim().length > 0)
        .slice(-20)
        .map((m) => ({
          role: m.role,
          content: m.content,
        }));

      const payload = {
        message: trimmed,
        conversation: conversationTurns,
        reconciliationContext: reconciliation
          ? {
              summary: reconciliation.summary,
              requirements: reconciliation.requirements || [],
              conflicts: reconciliation.conflicts || [],
              tensions: reconciliation.tensions || [],
              ambiguities: reconciliation.ambiguities || [],
              duplicates: reconciliation.duplicates || [],
              changedInstructions: reconciliation.changedInstructions || [],
              clarifications: reconciliation.clarifications || [],
              rawFeedbackExcerpt: rawFeedback,
              projectContext: projectContext,
            }
          : undefined, // Defaults server-side to DEFAULT_EMPTY_COPILOT_CONTEXT
        stream: true,
      };

      const res = await fetch("/api/copilot", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "text/event-stream",
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      if (!res.ok) {
        let errorMsg = `Server error (${res.status})`;
        try {
          const errData = await res.json();
          errorMsg = errData.error || errorMsg;
        } catch {
          // non-JSON error
        }
        throw new Error(errorMsg);
      }

      const reader = res.body?.getReader();
      if (!reader) {
        throw new Error("No readable stream response received.");
      }

      const decoder = new TextDecoder();
      let buffer = "";
      let accumulatedText = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        if (value) {
          buffer += decoder.decode(value, { stream: true });
          const messagesParts = buffer.split("\n\n");
          buffer = messagesParts.pop() || "";

          for (const rawMessage of messagesParts) {
            if (!rawMessage.trim()) continue;

            let eventType = "message";
            let dataStr = "";

            for (const line of rawMessage.split("\n")) {
              const lineTrimmed = line.trim();
              if (lineTrimmed.startsWith("event:")) {
                eventType = lineTrimmed.slice(6).trim();
              } else if (lineTrimmed.startsWith("data:")) {
                dataStr += (dataStr ? "\n" : "") + lineTrimmed.slice(5).trim();
              }
            }

            if (!dataStr) continue;

            try {
              const parsed = JSON.parse(dataStr);

              if (eventType === "chunk" && typeof parsed.text === "string") {
                accumulatedText += parsed.text;
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantMessageId
                      ? { ...m, content: accumulatedText, status: "streaming" }
                      : m
                  )
                );
              } else if (eventType === "complete") {
                const finalContent = parsed.content || accumulatedText;
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantMessageId
                      ? { ...m, content: finalContent, status: "complete" }
                      : m
                  )
                );
              } else if (eventType === "error") {
                throw new Error(parsed.error || "Streaming error from model.");
              }
            } catch (parseErr) {
              if (parseErr instanceof Error && parseErr.message !== "Unexpected end of JSON input") {
                throw parseErr;
              }
            }
          }
        }
      }

      // Ensure marked complete once reader finishes
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantMessageId && m.status === "streaming"
            ? { ...m, status: "complete" }
            : m
        )
      );
    } catch (err: unknown) {
      if (err instanceof Error && err.name === "AbortError") {
        return; // Handled in handleStop
      }

      const message = err instanceof Error ? err.message : "Error generating response.";
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantMessageId
            ? {
                ...m,
                status: "error",
                errorInfo: {
                  code: "GENERATION_ERROR",
                  message,
                  retryable: true,
                },
              }
            : m
        )
      );
    } finally {
      setIsStreaming(false);
      abortControllerRef.current = null;
    }
  }, [isStreaming, messages, reconciliation, rawFeedback, projectContext]);

  const handleRetry = useCallback(() => {
    if (lastUserMessageRef.current) {
      handleSendMessage(lastUserMessageRef.current);
    }
  }, [handleSendMessage]);

  const handleClear = useCallback(() => {
    if (isStreaming) {
      handleStop();
    }
    setMessages([]);
    setInput("");
    setStaleNotice(null);
    if (typeof window !== "undefined") {
      try {
        sessionStorage.removeItem(STORAGE_KEY);
      } catch {}
    }
  }, [isStreaming, handleStop]);

  if (!isOpen) return null;

  return (
    <>
      {/* Mobile backdrop (< 640px) */}
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-xs z-40 sm:hidden transition-opacity duration-150"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        role="dialog"
        aria-label="Reconcile Agent"
        aria-modal="true"
        className={`fixed inset-x-0 bottom-0 top-12 sm:top-auto sm:inset-x-auto sm:bottom-6 sm:right-6 z-40 flex flex-col bg-white dark:bg-[#1B1B19] border-t sm:border border-[#E5E3DC] dark:border-white/[0.08] rounded-t-2xl sm:rounded-2xl shadow-2xl shadow-black/40 overflow-hidden pb-[env(safe-area-inset-bottom)] sm:pb-0 transition-all duration-150 motion-reduce:transition-none ${
          isExpanded ? "sm:w-[500px]" : "sm:w-[410px] lg:w-[420px]"
        } sm:h-[600px] sm:max-h-[calc(100vh-5rem)] ${className}`}
      >
        <CopilotHeader
          isStreaming={isStreaming}
          hasMessages={messages.length > 0}
          isExpanded={isExpanded}
          hasReconciliation={Boolean(reconciliation)}
          onClear={handleClear}
          onClose={onClose}
          onToggleExpand={() => setIsExpanded((prev) => !prev)}
        />

        {/* Stale context notice banner */}
        {staleNotice && (
          <div className="px-3 py-2 bg-[#F0EEF9] dark:bg-[#252522] border-b border-[#2146E8]/20 dark:border-white/[0.08] flex items-center justify-between text-[11px] font-sans text-[#2146E8] dark:text-[#A5B4FC] shrink-0">
            <span className="truncate pr-1 font-medium">{staleNotice}</span>
            <button
              type="button"
              onClick={() => setStaleNotice(null)}
              aria-label="Dismiss notice"
              className="p-0.5 text-[#2146E8]/70 dark:text-[#A5B4FC]/70 hover:text-[#2146E8] dark:hover:text-[#A5B4FC] cursor-pointer"
            >
              <X className="w-3 h-3" aria-hidden="true" />
            </button>
          </div>
        )}

        <CopilotMessageList
          messages={messages}
          isStreaming={isStreaming}
          hasReconciliation={Boolean(reconciliation)}
          onRetry={handleRetry}
          onSelectPrompt={handleSendMessage}
        />

        {/* Suggested Actions product action area (shown during conversation) */}
        {messages.length > 0 && (
          <CopilotSuggestedActions
            onSelectAction={handleSendMessage}
            disabled={isStreaming}
            hasReconciliation={Boolean(reconciliation)}
          />
        )}

        <CopilotInputBar
          input={input}
          isStreaming={isStreaming}
          onInputChange={setInput}
          onSubmit={() => handleSendMessage(input)}
          onStop={handleStop}
          hasReconciliation={Boolean(reconciliation)}
        />
      </aside>
    </>
  );
};
