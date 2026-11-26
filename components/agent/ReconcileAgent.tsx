"use client";

import React, { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { ReconciledFeedback } from "@/lib/schemas/reconciliation";
import { CopilotMessage as CopilotMessageType } from "@/lib/copilot/types";
import { CopilotRichText } from "@/components/copilot/CopilotRichText";
import {
  COPILOT_SUGGESTED_ACTIONS,
  PRE_RECONCILIATION_SUGGESTED_ACTIONS,
} from "@/components/copilot/CopilotSuggestedActions";

export interface ReconcileAgentProps {
  reconciliation?: ReconciledFeedback | null;
  rawFeedback?: string;
  projectContext?: string;
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
}

const STORAGE_KEY = "cfr_copilot_v1";

export const ReconcileAgent: React.FC<ReconcileAgentProps> = ({
  reconciliation,
  rawFeedback,
  projectContext,
  isOpen,
  onToggle,
  onClose,
}) => {
  const [messages, setMessages] = useState<CopilotMessageType[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [staleNotice, setStaleNotice] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const lastUserMessageRef = useRef<string>("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Context signature to isolate sessions when switching reconciliations
  const currentContextId = useMemo(() => {
    if (!reconciliation) return "pre_reconciliation";
    const s = reconciliation.summary;
    return `rec_${s.conflictCount}_${s.requirementCount}_${s.ambiguityCount}_${s.keyTakeaway.slice(
      0,
      30
    )}_${rawFeedback?.length || 0}`;
  }, [reconciliation, rawFeedback]);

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
          setMessages([]);
          setStaleNotice(
            currentContextId !== "pre_reconciliation"
              ? "New reconciliation loaded. Agent context updated."
              : "Workspace reset. Agent conversation cleared."
          );
        }
      }
    } catch {
      // ignore sessionStorage errors
    }
  }, [currentContextId]);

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
      // ignore quota errors
    }
  }, [messages, currentContextId]);

  useEffect(() => {
    if (isOpen) {
      bottomRef.current?.scrollIntoView({ behavior: isStreaming ? "auto" : "smooth" });
    }
  }, [messages, isStreaming, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const t = window.setTimeout(() => inputRef.current?.focus(), 20);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("keydown", onKey);
    };
  }, [isOpen, onClose]);

  const handleStop = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsStreaming(false);
    setMessages((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.role === "assistant" && last.status === "streaming") {
        return [...prev.slice(0, -1), { ...last, status: "aborted" }];
      }
      return prev;
    });
  }, []);

  const handleSendMessage = useCallback(
    async (textToSend: string) => {
      const trimmed = textToSend.trim();
      if (!trimmed || isStreaming || trimmed.length > 2000) return;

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

      const conversationTurns = messages
        .filter((m) => m.status === "complete" && m.content.trim().length > 0)
        .slice(-20)
        .map((m) => ({
          role: m.role,
          content: m.content,
        }));

      setMessages((prev) => [...prev, userMessage, initialAssistantMessage]);
      setIsStreaming(true);

      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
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
                projectContext,
              }
            : undefined,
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
          } catch {}
          throw new Error(errorMsg);
        }

        const reader = res.body?.getReader();
        if (!reader) throw new Error("No readable stream response received.");

        const decoder = new TextDecoder();
        let buffer = "";
        let accumulatedText = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (!value) continue;

          buffer += decoder.decode(value, { stream: true });
          const parts = buffer.split("\n\n");
          buffer = parts.pop() || "";

          for (const rawMsg of parts) {
            if (!rawMsg.trim()) continue;
            let eventType = "message";
            let dataStr = "";

            for (const line of rawMsg.split("\n")) {
              const t = line.trim();
              if (t.startsWith("event:")) eventType = t.slice(6).trim();
              else if (t.startsWith("data:")) dataStr += (dataStr ? "\n" : "") + t.slice(5).trim();
            }
            if (!dataStr) continue;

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
          }
        }

        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMessageId && m.status === "streaming"
              ? { ...m, status: "complete" }
              : m
          )
        );
      } catch (err: unknown) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }
        const message = err instanceof Error ? err.message : "Error generating response.";
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMessageId
              ? {
                  ...m,
                  status: "error",
                  errorInfo: { code: "GENERATION_ERROR", message, retryable: true },
                }
              : m
          )
        );
      } finally {
        setIsStreaming(false);
        abortControllerRef.current = null;
      }
    },
    [isStreaming, messages, reconciliation, rawFeedback, projectContext]
  );

  const handleClear = () => {
    if (isStreaming) handleStop();
    setMessages([]);
    setInput("");
    setStaleNotice(null);
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {}
  };

  const conflictCount = reconciliation?.conflicts?.length || 0;
  const actions = reconciliation
    ? COPILOT_SUGGESTED_ACTIONS
    : PRE_RECONCILIATION_SUGGESTED_ACTIONS;

  return (
    <>
      <button
        type="button"
        className="btn ag no-print"
        aria-expanded={isOpen}
        aria-label="Reconcile Agent"
        onClick={onToggle}
      >
        <span>Reconcile Agent</span>
        {conflictCount > 0 && (
          <span className="mono" style={{ fontSize: 12, opacity: 0.9 }}>
            &middot; {conflictCount} unresolved
          </span>
        )}
      </button>

      {isOpen && (
        <aside
          className="agp no-print"
          role="dialog"
          aria-label="Reconcile Agent"
          aria-modal="false"
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              borderBottom: "1px solid var(--line)",
              paddingBottom: 10,
              marginBottom: 10,
            }}
          >
            <div>
              <b>Reconcile Agent</b>
              <p className="mono mut" style={{ marginTop: 2 }}>
                {reconciliation ? "Grounded in current reconciliation" : "Workspace guidance"}
              </p>
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              {messages.length > 0 && (
                <button
                  type="button"
                  className="btn s"
                  onClick={handleClear}
                  disabled={isStreaming}
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                className="btn s"
                aria-label="Close Reconcile Agent"
                onClick={onClose}
              >
                &times;
              </button>
            </div>
          </div>

          {staleNotice && (
            <div className="ask" style={{ marginTop: 0, marginBottom: 10 }}>
              <span>{staleNotice}</span>
            </div>
          )}

          {/* Conversation log */}
          <div
            role="log"
            aria-live="polite"
            style={{
              flex: 1,
              overflowY: "auto",
              minHeight: 160,
              maxHeight: 280,
              marginBottom: 10,
              paddingRight: 4,
            }}
          >
            {messages.length === 0 ? (
              <div style={{ display: "grid", gap: 6 }}>
                <p className="mut" style={{ fontSize: 14, marginBottom: 6 }}>
                  {reconciliation
                    ? "Ask about conflicts, unresolved decisions, or draft a neutral client message."
                    : "Ask how reconciliation works or how to prepare your feedback."}
                </p>
                {actions.map((act) => (
                  <button
                    key={act.id}
                    type="button"
                    className="chip"
                    style={{ textAlign: "left" }}
                    onClick={() => handleSendMessage(act.prompt)}
                  >
                    {act.label}
                  </button>
                ))}
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={m.role === "user" ? "msg" : "ask"}
                    style={{ margin: 0 }}
                  >
                    <span className="qs">{m.role === "user" ? "YOU" : "RECONCILE AGENT"}</span>
                    {m.status === "error" ? (
                      <div>
                        <p style={{ color: "var(--bad)", fontSize: 14 }}>
                          {m.errorInfo?.message || "Failed to generate reply."}
                        </p>
                        {lastUserMessageRef.current && (
                          <button
                            type="button"
                            className="btn s"
                            style={{ marginTop: 6 }}
                            onClick={() => handleSendMessage(lastUserMessageRef.current)}
                          >
                            Retry
                          </button>
                        )}
                      </div>
                    ) : m.role === "assistant" ? (
                      <CopilotRichText
                        content={m.content || (m.status === "streaming" ? "Thinking…" : "")}
                        isStreaming={m.status === "streaming"}
                      />
                    ) : (
                      <span style={{ fontSize: 14 }}>{m.content}</span>
                    )}
                  </div>
                ))}
                <div ref={bottomRef} />
              </div>
            )}
          </div>

          {/* Quick chips when in conversation */}
          {messages.length > 0 && (
            <div className="fl" style={{ marginBottom: 8 }}>
              {actions.map((act) => (
                <button
                  key={act.id}
                  type="button"
                  className="chip"
                  disabled={isStreaming}
                  style={{ fontSize: 12, padding: "4px 8px" }}
                  onClick={() => handleSendMessage(act.prompt)}
                >
                  {act.label}
                </button>
              ))}
            </div>
          )}

          {/* Input bar */}
          <div className="fld" style={{ display: "flex", alignItems: "flex-end", gap: 6, padding: 6 }}>
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage(input);
                }
              }}
              rows={2}
              maxLength={2000}
              placeholder={
                reconciliation
                  ? "Ask about this reconciliation…"
                  : "Ask about the workspace…"
              }
              aria-label="Ask Reconcile Agent"
              style={{
                padding: 6,
                minHeight: 40,
                maxHeight: 96,
                fontFamily: "var(--font-primary)",
                fontSize: 14,
              }}
            />
            {isStreaming ? (
              <button type="button" className="btn s" onClick={handleStop}>
                Stop
              </button>
            ) : (
              <button
                type="button"
                className="btn s"
                disabled={!input.trim() || input.length > 2000}
                onClick={() => handleSendMessage(input)}
              >
                Send
              </button>
            )}
          </div>
        </aside>
      )}
    </>
  );
};
