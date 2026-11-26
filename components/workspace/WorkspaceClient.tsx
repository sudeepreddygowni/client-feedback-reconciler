"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { DEMO_PRESETS } from "@/lib/presets";
import {
  DEFAULT_MODEL_ID,
  MANUALLY_SELECTABLE_MODELS,
  getModelById,
} from "@/lib/models";
import {
  ReconciledFeedback,
  MAX_ATTACHMENT_COUNT,
  MAX_AGGREGATE_ATTACHMENT_BYTES,
  MAX_INDIVIDUAL_ATTACHMENT_BYTES,
} from "@/lib/schemas/reconciliation";
import { AttachmentItem } from "@/lib/media/types";
import { ReconciliationLifecycleStatus } from "@/lib/reconciliationTrace";
import { createRequestContext, RequestContext } from "@/lib/requestContext";
import { storage } from "@/lib/storage/localStorageAdapter";
import { useToast } from "@/lib/toastContext";
import { HERO_HANDOFF_KEY } from "@/components/landing/HeroSection";
import { WorkspaceResults, ResultTabId } from "./WorkspaceResults";
import { ReconcileAgent } from "@/components/agent/ReconcileAgent";

const MIN_CHARS = 10;
const MAX_CHARS = 25000;

export const WorkspaceClient: React.FC = () => {
  const { showToast } = useToast();
  const searchParams = useSearchParams();

  const [selectedPresetIdx, setSelectedPresetIdx] = useState<string>("");
  const [rawFeedback, setRawFeedback] = useState<string>("");
  const [projectContext, setProjectContext] = useState<string>("");
  const [selectedModelId, setSelectedModelId] = useState<string>(DEFAULT_MODEL_ID);
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);
  const [isInspectingFile, setIsInspectingFile] = useState(false);

  const [validationError, setValidationError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [lifecycleStatus, setLifecycleStatus] =
    useState<ReconciliationLifecycleStatus>("idle");
  const [streamChars, setStreamChars] = useState(0);
  const [streamChunks, setStreamChunks] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [reconciliation, setReconciliation] = useState<ReconciledFeedback | null>(null);
  const [analysisDuration, setAnalysisDuration] = useState<number | null>(null);
  const [lastMeta, setLastMeta] = useState<{
    modelRequested?: string;
    modelUsed?: string;
    fallbackUsed?: boolean;
    durationMs?: number;
  } | null>(null);
  const [currentRequestContext, setCurrentRequestContext] =
    useState<RequestContext | null>(null);

  const [isAgentOpen, setIsAgentOpen] = useState(false);
  const [showMessageStream, setShowMessageStream] = useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);
  const activeRequestIdRef = useRef<string | null>(null);
  const feedbackRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mountedRef = useRef(true);

  const rawFeedbackRef = useRef(rawFeedback);
  rawFeedbackRef.current = rawFeedback;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      abortControllerRef.current?.abort();
    };
  }, []);

  const runReconcile = useCallback(
    async (overrideFeedback?: string, overrideContext?: string) => {
      const fb = (overrideFeedback !== undefined ? overrideFeedback : rawFeedbackRef.current).trim();
      const ctx = overrideContext !== undefined ? overrideContext : projectContext;

      if (fb.length < MIN_CHARS) {
        setValidationError("Add at least 10 characters of feedback.");
        feedbackRef.current?.focus();
        return;
      }
      if (fb.length > MAX_CHARS) {
        setValidationError("Feedback exceeds maximum character limit of 25,000 characters.");
        feedbackRef.current?.focus();
        return;
      }
      if (isInspectingFile) {
        setValidationError("Wait for attachment inspection to finish before reconciling.");
        return;
      }
      const unsupportedAtt = attachments.find((a) => a.status === "unsupported");
      if (unsupportedAtt) {
        setValidationError(
          `Remove unsupported attachment "${unsupportedAtt.name}" before running reconciliation.`
        );
        return;
      }
      if (isLoading) return;

      const reqContext = createRequestContext({
        rawFeedback: fb,
        projectContext: ctx,
        selectedModelId,
        attachments,
      });
      activeRequestIdRef.current = reqContext.requestId;
      setCurrentRequestContext(reqContext);

      const abortController = new AbortController();
      abortControllerRef.current = abortController;

      setValidationError(null);
      setError(null);
      setIsLoading(true);
      setLifecycleStatus("request_started");
      setStreamChars(0);
      setStreamChunks(0);
      const startTime = performance.now();

      try {
        setLifecycleStatus("request_in_flight");

        const response = await fetch("/api/reconcile", {
          method: "POST",
          signal: abortController.signal,
          headers: {
            "Content-Type": "application/json",
            Accept: "text/event-stream",
          },
          body: JSON.stringify({
            rawFeedback: fb,
            projectContext: ctx.trim() || undefined,
            model: selectedModelId,
            attachments: attachments.length > 0 ? attachments : undefined,
            stream: true,
          }),
        });

        if (!mountedRef.current || activeRequestIdRef.current !== reqContext.requestId) return;

        if (!response.ok) {
          let errorMsg = `Server returned status ${response.status}`;
          try {
            const errData = await response.json();
            if (errData?.error) errorMsg = errData.error;
          } catch {}
          throw new Error(errorMsg);
        }

        const contentType = response.headers.get("content-type") || "";
        if (contentType.includes("text/event-stream") && response.body) {
          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          let buffer = "";
          let receivedComplete = false;
          let finalData: ReconciledFeedback | null = null;
          let finalMeta: typeof lastMeta = null;

          try {
            while (!receivedComplete) {
              const { done, value } = await reader.read();
              if (done) break;
              if (!mountedRef.current || activeRequestIdRef.current !== reqContext.requestId) {
                reader.cancel().catch(() => {});
                return;
              }

              buffer += decoder.decode(value, { stream: true });
              let boundaryIndex: number;
              while ((boundaryIndex = buffer.indexOf("\n\n")) !== -1) {
                const rawMessage = buffer.slice(0, boundaryIndex);
                buffer = buffer.slice(boundaryIndex + 2);
                if (!rawMessage.trim()) continue;

                let eventType = "message";
                let dataStr = "";
                for (const line of rawMessage.split("\n")) {
                  const trimmed = line.trim();
                  if (trimmed.startsWith("event:")) eventType = trimmed.slice(6).trim();
                  else if (trimmed.startsWith("data:")) {
                    dataStr += (dataStr ? "\n" : "") + trimmed.slice(5).trim();
                  }
                }
                if (!dataStr) continue;

                let payload: any;
                try {
                  payload = JSON.parse(dataStr);
                } catch {
                  continue;
                }

                if (eventType === "start" && payload.modelUsed) {
                  setLastMeta({
                    modelRequested: payload.modelRequested,
                    modelUsed: payload.modelUsed,
                    fallbackUsed: payload.fallbackUsed,
                  });
                } else if (eventType === "chunk") {
                  setLifecycleStatus("response_received");
                  setStreamChars(payload.totalChars || 0);
                  setStreamChunks(payload.chunkIndex || 0);
                } else if (eventType === "validating") {
                  setLifecycleStatus("preparing_results");
                  if (payload.totalChars) setStreamChars(payload.totalChars);
                } else if (eventType === "complete") {
                  receivedComplete = true;
                  finalData = payload.result;
                  finalMeta = payload.meta || null;
                  setLifecycleStatus("server_complete");
                  break;
                } else if (eventType === "error") {
                  throw new Error(payload.error || "Reconciliation error occurred during stream.");
                }
              }
            }
          } finally {
            try {
              reader.releaseLock();
            } catch {}
          }

          if (!mountedRef.current || activeRequestIdRef.current !== reqContext.requestId) return;
          if (!receivedComplete || !finalData) {
            throw new Error("Connection interrupted before reconciliation completed. Please retry.");
          }

          const duration = +((performance.now() - startTime) / 1000).toFixed(1);
          setAnalysisDuration(duration);
          setLastMeta(finalMeta);
          setReconciliation(finalData);
          setLifecycleStatus("success");

          showToast({
            title: "Reconciliation complete",
            description: `${finalData.summary.requirementCount} requirements and ${finalData.summary.conflictCount} conflicts surfaced.`,
            variant: "success",
          });

          await storage.saveSession({
            id: `session_${Date.now()}`,
            createdAt: new Date().toISOString(),
            title: ctx || "Client Feedback Batch",
            rawFeedback: fb,
            projectContext: ctx,
            result: finalData,
          });
        } else {
          setLifecycleStatus("response_received");
          const text = await response.text();
          let data: any;
          try {
            data = JSON.parse(text);
          } catch {
            throw new Error(
              response.status === 413
                ? "Feedback payload exceeds the server size limit."
                : `Server returned unexpected response format (Status ${response.status}).`
            );
          }
          if (!mountedRef.current || activeRequestIdRef.current !== reqContext.requestId) return;

          setLifecycleStatus("preparing_results");
          const duration = +((performance.now() - startTime) / 1000).toFixed(1);
          setAnalysisDuration(duration);
          setLastMeta(data.meta || null);
          setReconciliation(data);
          setLifecycleStatus("success");

          showToast({
            title: "Reconciliation complete",
            description: `${data.summary.requirementCount} requirements and ${data.summary.conflictCount} conflicts surfaced.`,
            variant: "success",
          });

          await storage.saveSession({
            id: `session_${Date.now()}`,
            createdAt: new Date().toISOString(),
            title: ctx || "Client Feedback Batch",
            rawFeedback: fb,
            projectContext: ctx,
            result: data,
          });
        }
      } catch (err: unknown) {
        if (!mountedRef.current || activeRequestIdRef.current !== reqContext.requestId) return;
        if (err instanceof Error && err.name === "AbortError") {
          setLifecycleStatus("cancelled");
          setError("Reconciliation cancelled by user.");
          return;
        }
        const duration = +((performance.now() - startTime) / 1000).toFixed(1);
        setAnalysisDuration(duration);
        setLifecycleStatus("error");
        setError(
          err instanceof Error
            ? err.message
            : "An unexpected error occurred while analyzing the feedback."
        );
      } finally {
        if (mountedRef.current && activeRequestIdRef.current === reqContext.requestId) {
          setIsLoading(false);
          abortControllerRef.current = null;
        }
      }
    },
    [attachments, isInspectingFile, isLoading, projectContext, selectedModelId, showToast]
  );

  // Initial load: check hero handoff first, otherwise restore draft or latest session
  const handoffCheckedRef = useRef(false);
  useEffect(() => {
    if (handoffCheckedRef.current) return;
    handoffCheckedRef.current = true;

    async function initWorkspace() {
      try {
        const rawHandoff = sessionStorage.getItem(HERO_HANDOFF_KEY);
        if (rawHandoff) {
          sessionStorage.removeItem(HERO_HANDOFF_KEY);
          const handoff = JSON.parse(rawHandoff);
          if (handoff?.rawFeedback) {
            setRawFeedback(handoff.rawFeedback);
            if (handoff.projectContext) setProjectContext(handoff.projectContext);
            if (handoff.autoRun) {
              runReconcile(handoff.rawFeedback, handoff.projectContext || "");
              return;
            }
          }
        }
      } catch {}

      try {
        const draft = await storage.getDraft();
        if (draft?.rawFeedback) {
          setRawFeedback(draft.rawFeedback);
          if (draft.projectContext) setProjectContext(draft.projectContext);
        }
      } catch {}
    }

    initWorkspace();
  }, [runReconcile]);

  const handleFeedbackChange = (val: string) => {
    setRawFeedback(val);
    setSelectedPresetIdx("");
    setValidationError(null);
    storage.saveDraft(val, projectContext).catch(() => {});
  };

  const handleContextChange = (val: string) => {
    setProjectContext(val);
    storage.saveDraft(rawFeedback, val).catch(() => {});
  };

  const handlePresetChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    setSelectedPresetIdx(val);
    if (val === "") return;
    const preset = DEMO_PRESETS[Number(val)];
    if (!preset) return;
    setRawFeedback(preset.rawFeedback);
    setProjectContext(preset.projectContext);
    setValidationError(null);
    storage.saveDraft(preset.rawFeedback, preset.projectContext).catch(() => {});
  };

  const handleAttachmentChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setAttachmentError(null);

    if (attachments.length + files.length > MAX_ATTACHMENT_COUNT) {
      setAttachmentError(`Maximum of ${MAX_ATTACHMENT_COUNT} attachments allowed.`);
      e.target.value = "";
      return;
    }

    const currentBytes = attachments.reduce((sum, a) => sum + (a.size || 0), 0);
    const incomingBytes = Array.from(files).reduce((sum, f) => sum + f.size, 0);
    if (currentBytes + incomingBytes > MAX_AGGREGATE_ATTACHMENT_BYTES) {
      setAttachmentError("Total attachment size must not exceed 25 MB.");
      e.target.value = "";
      return;
    }

    setIsInspectingFile(true);
    let latestFeedback = rawFeedback;

    for (const file of Array.from(files)) {
      if (file.size > MAX_INDIVIDUAL_ATTACHMENT_BYTES) {
        setAttachmentError(`"${file.name}" exceeds the 25 MB individual limit.`);
        continue;
      }

      try {
        const formData = new FormData();
        formData.append("file", file);

        const res = await fetch("/api/media/inspect", {
          method: "POST",
          body: formData,
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          setAttachmentError(errData.error || `Could not inspect "${file.name}".`);
          continue;
        }

        const data = await res.json();
        if (data.attachment) {
          setAttachments((prev) => [...prev, data.attachment]);
          if (data.attachment.status === "unsupported") {
            setAttachmentError(
              `"${file.name}": ${data.attachment.statusMessage || "Unsupported file format."}`
            );
          } else if (data.usableText && data.usableText.trim()) {
            const sep = `\n\n--- [Attachment: ${file.name}] ---\n`;
            latestFeedback = latestFeedback.trim()
              ? `${latestFeedback.trimEnd()}${sep}${data.usableText.trim()}`
              : data.usableText.trim();
            setRawFeedback(latestFeedback);
            storage.saveDraft(latestFeedback, projectContext).catch(() => {});
          }
        }
      } catch {
        setAttachmentError(`Network error inspecting "${file.name}".`);
      }
    }

    setIsInspectingFile(false);
    e.target.value = "";
  };

  const handleRemoveAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
    setAttachmentError(null);
  };

  const handleReset = async () => {
    if (isLoading) {
      abortControllerRef.current?.abort();
      activeRequestIdRef.current = null;
      setIsLoading(false);
    }
    setSelectedPresetIdx("");
    setRawFeedback("");
    setProjectContext("");
    setAttachments([]);
    setAttachmentError(null);
    setValidationError(null);
    setError(null);
    setReconciliation(null);
    setLifecycleStatus("idle");
    setLastMeta(null);
    setAnalysisDuration(null);
    setCurrentRequestContext(null);
    setStreamChars(0);
    setStreamChunks(0);
    if (fileInputRef.current) fileInputRef.current.value = "";
    await storage.clearDraft();
  };

  const handleCancel = () => {
    setLifecycleStatus("cancelling");
    abortControllerRef.current?.abort();
  };

  const messageLines = rawFeedback
    .split(/\n+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  const currentModel = getModelById(selectedModelId);

  const tabHint = searchParams.get("tab") as ResultTabId | null;
  const validTabs: ResultTabId[] = ["reqs", "con", "ten", "chg", "dup", "amb", "brief"];
  const initialTab = tabHint && validTabs.includes(tabHint) ? tabHint : undefined;

  // Stage status helper for truthful loading UI
  const stageIndex =
    lifecycleStatus === "request_started"
      ? 0
      : lifecycleStatus === "request_in_flight"
      ? 1
      : lifecycleStatus === "response_received"
      ? 2
      : lifecycleStatus === "preparing_results" ||
        lifecycleStatus === "server_complete" ||
        lifecycleStatus === "client_finalizing"
      ? 3
      : 4;

  const stageItems = [
    "Feedback received and validated",
    `Waiting for analysis (${currentModel.displayName})`,
    streamChars > 0
      ? `Receiving response (${streamChars.toLocaleString()} chars, ${streamChunks} chunks)`
      : "Receiving AI response",
    "Preparing and grounding revision brief",
  ];

  return (
    <>
      <div className="ws">
        {/* Left Input Panel */}
        <div className="ws-in">
          <div>
            <h3>Client feedback</h3>
            <p className="mono mut" style={{ marginTop: 4 }}>
              One message per line. Order is treated as chronological.
            </p>
          </div>

          <div className="fld">
            <label htmlFor="ws-preset">Sample fixture</label>
            <select
              id="ws-preset"
              value={selectedPresetIdx}
              onChange={handlePresetChange}
              disabled={isLoading}
            >
              <option value="">Choose a fixture…</option>
              {DEMO_PRESETS.map((p, idx) => (
                <option key={p.id} value={String(idx)}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="fld">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                paddingRight: 12,
              }}
            >
              <label htmlFor="ws-feedback">Raw feedback</label>
              {messageLines.length > 0 && (
                <button
                  type="button"
                  className="mono mut"
                  style={{
                    background: "none",
                    border: 0,
                    cursor: "pointer",
                    textDecoration: "underline",
                    paddingTop: 8,
                  }}
                  onClick={() => setShowMessageStream((v) => !v)}
                >
                  {showMessageStream ? "Editor view" : "Message stream"}
                </button>
              )}
            </div>

            {showMessageStream ? (
              <div
                style={{
                  minHeight: 240,
                  maxHeight: 360,
                  overflowY: "auto",
                  padding: "12px 16px",
                }}
              >
                {messageLines.map((line, i) => (
                  <div key={i} className="msg">
                    <b>MSG {i + 1}</b>
                    <span>{line}</span>
                  </div>
                ))}
              </div>
            ) : (
              <textarea
                id="ws-feedback"
                ref={feedbackRef}
                value={rawFeedback}
                onChange={(e) => handleFeedbackChange(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                    e.preventDefault();
                    runReconcile();
                  }
                }}
                style={{ minHeight: 240 }}
                maxLength={MAX_CHARS}
                disabled={isLoading}
                placeholder="Paste client messages here, one per line…"
              />
            )}
          </div>

          <div
            className="mono mut"
            style={{ display: "flex", justifyContent: "space-between" }}
          >
            <span>
              {rawFeedback.length.toLocaleString()} / 25,000
            </span>
            <span>
              {messageLines.length} {messageLines.length === 1 ? "message" : "messages"}
            </span>
          </div>

          <div className="fld">
            <label htmlFor="ws-context">Project context (optional)</label>
            <input
              id="ws-context"
              value={projectContext}
              onChange={(e) => handleContextChange(e.target.value)}
              maxLength={500}
              disabled={isLoading}
              placeholder="e.g. B2B analytics homepage redesign"
            />
          </div>

          <div className="fld">
            <label htmlFor="ws-attachments">
              Attachments (optional, max 10 &middot; 25 MB)
            </label>
            <input
              ref={fileInputRef}
              id="ws-attachments"
              type="file"
              multiple
              disabled={isLoading || isInspectingFile}
              accept=".txt,.md,.csv,.json,.pdf,.png,.jpg,.jpeg,.webp,.mp3,.wav,.m4a"
              onChange={handleAttachmentChange}
            />
          </div>

          {isInspectingFile && (
            <p className="mono mut">Inspecting attachment…</p>
          )}

          {attachmentError && (
            <p className="mono" role="alert" style={{ color: "var(--bad)" }}>
              {attachmentError}
            </p>
          )}

          {attachments.length > 0 && (
            <div style={{ display: "grid", gap: 6 }}>
              {attachments.map((att) => (
                <div
                  key={att.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 8,
                    padding: "8px 10px",
                    border: `1px solid ${
                      att.status === "unsupported" ? "var(--bad)" : "var(--line)"
                    }`,
                    background:
                      att.status === "unsupported" ? "var(--bad-bg)" : "var(--soft)",
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div className="mono" style={{ overflowWrap: "anywhere" }}>
                      {att.name} ({Math.max(1, Math.ceil(att.size / 1024))} KB) &middot;{" "}
                      {att.status === "processed"
                        ? "extracted"
                        : att.status === "context_only"
                        ? "context only"
                        : "unsupported"}
                    </div>
                    {att.statusMessage && (
                      <div className="mono mut" style={{ fontSize: 11 }}>
                        {att.statusMessage}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    className="btn s"
                    aria-label={`Remove ${att.name}`}
                    onClick={() => handleRemoveAttachment(att.id)}
                    disabled={isLoading}
                  >
                    &times;
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="fld">
            <label htmlFor="ws-model">Model</label>
            <select
              id="ws-model"
              value={selectedModelId}
              onChange={(e) => setSelectedModelId(e.target.value)}
              disabled={isLoading}
            >
              {MANUALLY_SELECTABLE_MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.displayName}
                </option>
              ))}
            </select>
          </div>

          <p className="mono mut">
            {currentModel.description} ({currentModel.statusLabel})
          </p>

          {validationError && (
            <p
              role="alert"
              className="mono"
              style={{ color: "var(--bad)" }}
            >
              {validationError}
            </p>
          )}

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn"
              style={{ flex: 1 }}
              onClick={() => runReconcile()}
              disabled={isLoading || isInspectingFile}
            >
              {isLoading ? "Reconciling…" : "Reconcile"}
            </button>
            <button
              type="button"
              className="btn g"
              onClick={handleReset}
            >
              Reset
            </button>
          </div>
        </div>

        {/* Right Output Panel */}
        <div className="ws-out" aria-live="polite">
          {isLoading ? (
            <div>
              <img
                src="/brand/reconciler-logo.png"
                alt=""
                width={44}
                height={34}
                style={{ marginBottom: 12 }}
              />
              <h3 className="reconciler-h3">
                {currentRequestContext?.taskDescription.headline || "Reconciling…"}
              </h3>
              <div className="ind" />
              <ul className="stg">
                {stageItems.map((label, i) => (
                  <li
                    key={label}
                    className={i < stageIndex ? "d" : i === stageIndex ? "a" : ""}
                  >
                    <i aria-hidden="true" />
                    <span>{label}</span>
                  </li>
                ))}
              </ul>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginTop: 12,
                  gap: 12,
                  flexWrap: "wrap",
                }}
              >
                <span className="mono mut">
                  {lastMeta?.fallbackUsed && lastMeta.modelUsed
                    ? `Failover active: ${lastMeta.modelUsed}`
                    : `Requested model: ${currentModel.displayName}`}
                </span>
                <button type="button" className="btn s" onClick={handleCancel}>
                  Cancel
                </button>
              </div>
            </div>
          ) : error ? (
            <div className="err" role="alert">
              <h3 className="reconciler-h3">
                {lifecycleStatus === "cancelled" ? "Analysis cancelled" : "Analysis failed"}
              </h3>
              <p style={{ margin: "8px 0" }}>{error}</p>
              <p className="mono mut" style={{ marginBottom: 12 }}>
                Your feedback is preserved in the editor. You can retry or select another model.
              </p>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="btn s"
                  onClick={() => runReconcile()}
                >
                  Retry
                </button>
                <button
                  type="button"
                  className="btn s"
                  onClick={() => setError(null)}
                >
                  Dismiss
                </button>
              </div>
            </div>
          ) : reconciliation ? (
            <WorkspaceResults
              reconciliation={reconciliation}
              rawFeedback={rawFeedback}
              projectContext={projectContext}
              attachments={attachments}
              analysisDuration={analysisDuration}
              meta={lastMeta}
              initialTab={initialTab}
              onOpenAgent={() => setIsAgentOpen(true)}
            />
          ) : (
            <div className="empty">
              <h3 className="reconciler-h3">No analysis yet</h3>
              <p style={{ margin: "8px auto 0" }}>
                Paste feedback or choose a fixture, then run Reconcile.
              </p>
            </div>
          )}
        </div>
      </div>

      <ReconcileAgent
        reconciliation={reconciliation}
        rawFeedback={rawFeedback}
        projectContext={projectContext}
        isOpen={isAgentOpen}
        onToggle={() => setIsAgentOpen((v) => !v)}
        onClose={() => setIsAgentOpen(false)}
      />
    </>
  );
};
