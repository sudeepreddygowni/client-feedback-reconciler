"use client";

import React, { useState, useEffect, useRef } from "react";
import { Header } from "@/components/Header";
import { FeedbackInput } from "@/components/FeedbackInput";
import { AnalysisProgress } from "@/components/AnalysisProgress";
import { ErrorBanner } from "@/components/ErrorBanner";
import { ResultsContainer } from "@/components/results/ResultsContainer";
import { StaggeredMenu } from "@/components/StaggeredMenu";
import { Footer } from "@/components/Footer";
import { INFORMATIONAL_NAV_ITEMS, STAGGERED_SOCIAL_ITEMS } from "@/lib/navigation";
import { ScrollReveal } from "@/components/ScrollReveal";
import { ReconciledFeedback } from "@/lib/schemas/reconciliation";
import { ReconciliationLifecycleStatus } from "@/lib/reconciliationTrace";
import { storage } from "@/lib/storage/localStorageAdapter";
import { AttachmentItem } from "@/lib/media/types";
import { DEFAULT_MODEL_ID } from "@/lib/models";
import { createRequestContext, RequestContext } from "@/lib/requestContext";
import { ArrowLeft, RotateCcw, CheckCircle2 } from "lucide-react";
import { useToast } from "@/lib/toastContext";
import { ReconcileAgentLauncher } from "@/components/copilot/ReconcileAgentLauncher";
import { CopilotPanel } from "@/components/copilot/CopilotPanel";

export default function Home() {
  const { showToast } = useToast();
  const [isAgentOpen, setIsAgentOpen] = useState(false);
  const [rawFeedback, setRawFeedback] = useState("");
  const [projectContext, setProjectContext] = useState("");
  const [selectedModelId, setSelectedModelId] = useState<string>(DEFAULT_MODEL_ID);
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [currentRequestContext, setCurrentRequestContext] = useState<RequestContext | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const activeRequestIdRef = useRef<string | null>(null);
  const [lastMeta, setLastMeta] = useState<any>(null);
  const [sessionUsage, setSessionUsage] = useState({
    requestCount: 0,
    totalCharsProcessed: 0,
    totalAttachments: 0,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reconciliation, setReconciliation] = useState<ReconciledFeedback | null>(null);
  const [analysisDuration, setAnalysisDuration] = useState<number | null>(null);
  const [lifecycleStatus, setLifecycleStatus] = useState<ReconciliationLifecycleStatus>("idle");
  const [errorCategory, setErrorCategory] = useState<"client_interrupted" | "server_error" | "validation_error" | null>(null);
  const [streamChars, setStreamChars] = useState(0);
  const [streamChunks, setStreamChunks] = useState(0);

  // Load draft or existing session from storage adapter on initial mount
  useEffect(() => {
    async function loadInitial() {
      try {
        const draft = await storage.getDraft();
        if (draft && draft.rawFeedback) {
          setRawFeedback(draft.rawFeedback);
          if (draft.projectContext) setProjectContext(draft.projectContext);
        }
      } catch (err) {
        console.warn("Storage draft load skipped:", err);
      }
    }
    loadInitial();
  }, []);

  // Save draft whenever user types
  const handleFeedbackChange = (val: string) => {
    setRawFeedback(val);
    setError(null);
    storage.saveDraft(val, projectContext).catch(() => {});
  };

  const handleContextChange = (val: string) => {
    setProjectContext(val);
    storage.saveDraft(rawFeedback, val).catch(() => {});
  };

  const handleClear = async () => {
    const prevFeedback = rawFeedback;
    const prevContext = projectContext;
    setRawFeedback("");
    setProjectContext("");
    setError(null);
    setCurrentRequestContext(null);
    setAnalysisDuration(null);
    setLifecycleStatus("idle");
    setStreamChars(0);
    setStreamChunks(0);
    await storage.clearDraft();

    if (prevFeedback.trim().length > 0) {
      showToast({
        title: "Feedback cleared",
        description: "Workspace draft cleared.",
        actionLabel: "Undo",
        duration: 5000,
        onAction: () => {
          setRawFeedback(prevFeedback);
          setProjectContext(prevContext);
          storage.saveDraft(prevFeedback, prevContext).catch(() => {});
          showToast({
            title: "Feedback restored",
            description: "Previous input and project context have been restored.",
            variant: "success",
            icon: <RotateCcw className="w-4 h-4 text-emerald-400" />,
          });
        },
      });
    }
  };

  const handleReset = async () => {
    setReconciliation(null);
    setError(null);
    setErrorCategory(null);
    setCurrentRequestContext(null);
    setAnalysisDuration(null);
    setLifecycleStatus("idle");
    setStreamChars(0);
    setStreamChunks(0);
  };

  const handleEditFeedback = () => {
    setReconciliation(null);
    setError(null);
    setErrorCategory(null);
    setCurrentRequestContext(null);
    setAnalysisDuration(null);
    setLifecycleStatus("idle");
    setStreamChars(0);
    setStreamChunks(0);
    setTimeout(() => {
      document.getElementById("workspace")?.scrollIntoView({ behavior: "smooth" });
    }, 60);
  };

  const handleSubmit = async () => {
    if (!rawFeedback || rawFeedback.trim().length < 10) {
      setError("Please provide at least 10 characters of feedback to reconcile.");
      document.getElementById("workspace-error")?.scrollIntoView({ behavior: "smooth" });
      return;
    }

    const reqContext = createRequestContext({
      rawFeedback,
      projectContext,
      selectedModelId,
      attachments,
    });
    activeRequestIdRef.current = reqContext.requestId;
    setCurrentRequestContext(reqContext);

    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    setIsLoading(true);
    setLifecycleStatus("request_started");
    setError(null);
    const startTime = performance.now();

    // Keep viewport anchored to workspace during processing
    document.getElementById("workspace")?.scrollIntoView({ behavior: "smooth" });

    try {
      // Real frontend lifecycle event: request dispatched over network
      setLifecycleStatus("request_in_flight");

      const response = await fetch("/api/reconcile", {
        method: "POST",
        signal: abortController.signal,
        headers: {
          "Content-Type": "application/json",
          Accept: "text/event-stream",
        },
        body: JSON.stringify({
          rawFeedback: rawFeedback.trim(),
          projectContext: projectContext.trim() || undefined,
          model: selectedModelId,
          attachments: attachments.length > 0 ? attachments : undefined,
          stream: true,
        }),
      });

      // Ignore if a newer request superseded this one
      if (activeRequestIdRef.current !== reqContext.requestId) return;

      const contentType = response.headers.get("content-type") || "";

      if (!response.ok) {
        let errorMsg = `Server returned status ${response.status}`;
        try {
          const errData = await response.json();
          if (errData && errData.error) errorMsg = errData.error;
        } catch {}
        throw new Error(errorMsg);
      }

      if (contentType.includes("text/event-stream") && response.body) {
        // Genuine SSE Streaming Path
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let receivedComplete = false;
        let finalData: ReconciledFeedback | null = null;
        let finalMetaPayload: any = null;

        try {
          while (!receivedComplete) {
            const { done, value } = await reader.read();
            if (done) break;
            if (activeRequestIdRef.current !== reqContext.requestId) {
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
                const trimmedLine = line.trim();
                if (trimmedLine.startsWith("event:")) {
                  eventType = trimmedLine.slice(6).trim();
                } else if (trimmedLine.startsWith("data:")) {
                  dataStr += (dataStr ? "\n" : "") + trimmedLine.slice(5).trim();
                }
              }

              if (!dataStr) continue;

              let eventPayload: any;
              try {
                eventPayload = JSON.parse(dataStr);
              } catch {
                continue;
              }

              if (eventType === "start") {
                if (eventPayload.modelUsed) {
                  setLastMeta((prev: any) => ({
                    ...(prev || {}),
                    modelRequested: eventPayload.modelRequested,
                    modelUsed: eventPayload.modelUsed,
                    fallbackUsed: eventPayload.fallbackUsed,
                  }));
                }
              } else if (eventType === "chunk") {
                // Real observable event: first chunk & progressive streaming output
                setLifecycleStatus("response_received");
                setStreamChars(eventPayload.totalChars || 0);
                setStreamChunks(eventPayload.chunkIndex || 0);
              } else if (eventType === "validating") {
                // Real observable event: model finished generating, server is parsing & validating schema
                setLifecycleStatus("preparing_results");
                if (eventPayload.totalChars) {
                  setStreamChars(eventPayload.totalChars);
                }
              } else if (eventType === "complete") {
                receivedComplete = true;
                finalData = eventPayload.result;
                finalMetaPayload = eventPayload.meta;
                if (finalMetaPayload) {
                  setLastMeta(finalMetaPayload);
                }
                // State transition: Server complete -> Client finalizing
                setLifecycleStatus("server_complete");
                // Terminal event received; cancel reader and break out of read loop immediately
                try { reader.cancel().catch(() => {}); } catch {}
                break;
              } else if (eventType === "error") {
                const streamErr = new Error(eventPayload.error || "Reconciliation error occurred during stream.");
                (streamErr as any).category = eventPayload.category || "server_error";
                throw streamErr;
              }
            }
          }
        } catch (streamReadErr) {
          // If we ALREADY received the complete terminal payload, do not let socket teardown/network reset fail the job!
          if (!receivedComplete || !finalData) {
            const isConnectionInterrupted =
              streamReadErr instanceof TypeError ||
              (streamReadErr instanceof Error &&
                (streamReadErr.name === "AbortError" ||
                  streamReadErr.message.toLowerCase().includes("network") ||
                  streamReadErr.message.toLowerCase().includes("failed to fetch") ||
                  streamReadErr.message.toLowerCase().includes("connection") ||
                  streamReadErr.message.toLowerCase().includes("interrupted")));

            if (isConnectionInterrupted) {
              const err = new Error("Client connection interrupted before stream completed. Please check your network and retry.");
              (err as any).category = "client_interrupted";
              throw err;
            }
            throw streamReadErr;
          }
        }

        if (activeRequestIdRef.current !== reqContext.requestId) return;

        if (!receivedComplete || !finalData) {
          const err = new Error("Client connection interrupted before reconciliation completed. Please retry.");
          (err as any).category = "client_interrupted";
          throw err;
        }

        // State transition: Client Finalizing
        setLifecycleStatus("client_finalizing");

        const duration = +((performance.now() - startTime) / 1000).toFixed(1);
        setAnalysisDuration(duration);
        setReconciliation(finalData);
        setSessionUsage((prev) => ({
          requestCount: prev.requestCount + 1,
          totalCharsProcessed: prev.totalCharsProcessed + rawFeedback.length,
          totalAttachments: prev.totalAttachments + attachments.length,
        }));
        setLifecycleStatus("success");
        window.scrollTo({ top: 0, behavior: "smooth" });

        showToast({
          title: "Reconciliation complete",
          description: `${finalData.summary.requirementCount} requirement${finalData.summary.requirementCount === 1 ? "" : "s"} and ${finalData.summary.conflictCount} conflict${finalData.summary.conflictCount === 1 ? "" : "s"} surfaced.`,
          variant: "success",
          icon: <CheckCircle2 className="w-4 h-4 text-emerald-400" />,
        });

        await storage.saveSession({
          id: `session_${Date.now()}`,
          createdAt: new Date().toISOString(),
          title: projectContext || "Client Feedback Batch",
          rawFeedback,
          projectContext,
          result: finalData,
        });
      } else {
        // Fallback Non-Streaming JSON Path (Backwards Compatibility)
        setLifecycleStatus("response_received");

        let data;
        const text = await response.text();
        try {
          data = JSON.parse(text);
        } catch {
          throw new Error(
            response.status === 413
              ? "Feedback payload exceeds the server size limit."
              : `Server returned unexpected response format (Status ${response.status}).`
          );
        }

        if (activeRequestIdRef.current !== reqContext.requestId) return;

        setLifecycleStatus("preparing_results");

        const duration = +((performance.now() - startTime) / 1000).toFixed(1);
        setAnalysisDuration(duration);
        setReconciliation(data);
        if (data.meta) {
          setLastMeta(data.meta);
        }
        setSessionUsage((prev) => ({
          requestCount: prev.requestCount + 1,
          totalCharsProcessed: prev.totalCharsProcessed + rawFeedback.length,
          totalAttachments: prev.totalAttachments + attachments.length,
        }));
        setLifecycleStatus("success");
        window.scrollTo({ top: 0, behavior: "smooth" });

        showToast({
          title: "Reconciliation complete",
          description: `${data.summary.requirementCount} requirement${data.summary.requirementCount === 1 ? "" : "s"} and ${data.summary.conflictCount} conflict${data.summary.conflictCount === 1 ? "" : "s"} surfaced.`,
          variant: "success",
          icon: <CheckCircle2 className="w-4 h-4 text-emerald-400" />,
        });

        // Persist session through storage adapter
        await storage.saveSession({
          id: `session_${Date.now()}`,
          createdAt: new Date().toISOString(),
          title: projectContext || "Client Feedback Batch",
          rawFeedback,
          projectContext,
          result: data,
        });
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name === "AbortError") {
        if (activeRequestIdRef.current === reqContext.requestId) {
          console.log("Reconciliation request cancelled by user.");
          setLifecycleStatus("cancelled");
          setError("Reconciliation cancelled by user. No workspace changes applied.");
        }
        return;
      }

      if (activeRequestIdRef.current === reqContext.requestId) {
        console.error("Reconciliation execution error:", err);
        const duration = +((performance.now() - startTime) / 1000).toFixed(1);
        setAnalysisDuration(duration);
        setLifecycleStatus("error");

        let category: "client_interrupted" | "server_error" | "validation_error" = "server_error";
        const msg =
          err instanceof Error
            ? err.message
            : "An unexpected error occurred while analyzing the feedback. Please try again.";

        if (
          (err as any)?.category === "client_interrupted" ||
          msg.toLowerCase().includes("connection interrupted") ||
          msg.toLowerCase().includes("network error") ||
          msg.toLowerCase().includes("failed to fetch") ||
          msg.toLowerCase().includes("network")
        ) {
          category = "client_interrupted";
        } else if (
          (err as any)?.category === "validation_error" ||
          msg.toLowerCase().includes("schema") ||
          msg.toLowerCase().includes("validation") ||
          msg.toLowerCase().includes("non-json")
        ) {
          category = "validation_error";
        }

        setErrorCategory(category);
        setError(msg);
        setTimeout(() => {
          document.getElementById("workspace-error")?.scrollIntoView({ behavior: "smooth" });
        }, 60);
      }
    } finally {
      if (activeRequestIdRef.current === reqContext.requestId) {
        setIsLoading(false);
        abortControllerRef.current = null;
      }
    }
  };

  const handleCancelAnalysis = () => {
    setLifecycleStatus("cancelling");
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  };

  const navigateToSection = (sectionId: string) => {
    if (reconciliation) {
      setReconciliation(null);
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth" });
      }, 60);
    } else {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth" });
    }
  };

  const scrollToWorkspace = () => {
    navigateToSection("workspace");
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#090a0d] text-zinc-100 selection:bg-emerald-500/20 selection:text-emerald-300">
      <Header
        hasResults={Boolean(reconciliation)}
        onReset={handleReset}
        onNavigate={navigateToSection}
      />

      <StaggeredMenu
        position="right"
        isFixed={true}
        items={INFORMATIONAL_NAV_ITEMS}
        socialItems={STAGGERED_SOCIAL_ITEMS}
        displaySocials={true}
        displayItemNumbering={true}
        menuButtonColor="#f4f4f6"
        openMenuButtonColor="#10b981"
        changeMenuColorOnOpen={true}
        colors={['#14161d', '#10b981']}
        accentColor="#10b981"
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-3.5 sm:px-6 lg:px-8 pt-3 pb-8 sm:py-6 space-y-10 sm:space-y-16">
        {/* Results View (when reconciliation is active) */}
        {reconciliation ? (
          <div id="results-view" className="space-y-6 pt-2">
            {/* Top Results Navigation Bar (Tablet md+ and Desktop lg+) */}
            <div className="hidden md:flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#0f1115] border border-white/[0.08] rounded-xl px-4 sm:px-5 py-3 shadow-md no-print">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleEditFeedback}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-zinc-300 bg-[#15181e] hover:bg-[#1f232b] border border-white/[0.08] hover:border-white/[0.16] transition-colors cursor-pointer focus-ring"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Edit Raw Feedback</span>
                </button>
                <span className="text-zinc-600 hidden sm:inline" aria-hidden="true">&bull;</span>
                <span className="text-xs font-mono text-zinc-400 truncate max-w-xs">
                  {projectContext || "Feedback Batch Analysis"}
                </span>
                {lastMeta?.modelUsed && (
                  <>
                    <span className="text-zinc-600 hidden md:inline" aria-hidden="true">&bull;</span>
                    <span className="text-xs font-mono text-emerald-400 hidden md:inline">
                      Model: {lastMeta.modelUsed}
                      {lastMeta.fallbackUsed && (
                        <span className="text-amber-400 ml-1.5">(Fallback from {lastMeta.modelRequested})</span>
                      )}
                    </span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-zinc-400 hover:text-zinc-200 bg-transparent hover:bg-zinc-800/60 border border-white/[0.06] transition-colors cursor-pointer focus-ring"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Start New Batch</span>
                </button>
              </div>
            </div>

            {/* Preserved Completed Pipeline Progress (Tablet md+ and Desktop lg+) */}
            <div className="hidden md:block">
              <AnalysisProgress
                status={lifecycleStatus}
                context={currentRequestContext}
                selectedModelId={selectedModelId}
                modelUsed={lastMeta?.modelUsed}
                fallbackUsed={lastMeta?.fallbackUsed}
                summary={reconciliation.summary}
                analysisDuration={analysisDuration}
                charCount={rawFeedback.length}
                attachmentCount={attachments.length}
                streamChars={streamChars}
                streamChunks={streamChunks}
              />
            </div>

            {/* Mobile Completed Status Banner (< 768px) */}
            <div className="md:hidden flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#0f1115] border border-white/[0.08] text-xs font-mono shadow-sm">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400" aria-hidden="true" />
                <span className="text-zinc-200 font-medium">Reconciled</span>
                {analysisDuration != null && (
                  <span className="text-zinc-500">({analysisDuration}s)</span>
                )}
              </div>
              <span className="text-[10px] text-emerald-400 font-medium bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                Stage 5/5 Complete
              </span>
            </div>

            <ResultsContainer
              reconciliation={reconciliation}
              rawFeedback={rawFeedback}
              projectContext={projectContext}
              onEditFeedback={handleEditFeedback}
              onReset={handleReset}
              analysisDuration={analysisDuration}
              isAgentOpen={isAgentOpen}
              onOpenAgent={() => setIsAgentOpen((prev) => !prev)}
            />
          </div>
        ) : (
          <>
            {/* ======================================================== */}
            {/* SECTION 01 — OPENING ATMOSPHERE                          */}
            {/* ======================================================== */}
            <section id="prologue" className="pt-4 sm:pt-8 pb-16 sm:pb-24 border-b border-white/[0.06] scroll-mt-24">
              <div className="flex flex-col space-y-8 sm:space-y-12">
                <div className="flex flex-wrap items-center justify-between gap-4 font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                  <span className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                    <span>01 / Prologue</span>
                  </span>
                  <span>Authentic Client Threads &bull; Temporal Directives</span>
                </div>

                <div className="max-w-4xl space-y-4">
                  <h1 className="text-3xl sm:text-5xl lg:text-6xl font-medium tracking-tight text-zinc-100 leading-[1.08] font-sans">
                    Client feedback is rarely a single instruction.
                  </h1>
                  <p className="text-sm sm:text-base text-zinc-400 max-w-2xl font-normal leading-relaxed">
                    It arrives across fragmented channels at all hours. Unorganized, overlapping, and constantly revising itself.
                  </p>
                </div>

                {/* Static Fine-Art Opening Visual */}
                <div className="relative rounded-xl overflow-hidden border border-white/[0.08] bg-[#0f1115] shadow-2xl aspect-[16/9] max-h-[520px]">
                  <img
                    src="/images/opening_atmosphere.jpg"
                    alt="Architectural still life of scattered revision notes, drafts, and typography studies"
                    className="w-full h-full object-cover object-center filter brightness-[0.92] contrast-[1.05]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#090a0d] via-transparent to-transparent opacity-80" />
                  <div className="absolute bottom-4 left-4 sm:bottom-6 sm:left-6 flex items-center gap-3 font-mono text-[10px] sm:text-xs text-zinc-300 tracking-wider">
                    <span className="px-2 py-0.5 rounded bg-black/70 backdrop-blur-md border border-white/10">
                      FIG. 01 — UNSTRUCTURED DIRECTIVES IN FLUX
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 text-xs font-mono text-zinc-400">
                  <span>EXPLORE THE ANATOMY OF FEEDBACK BREAKDOWN</span>
                  <a
                    href="#problem"
                    className="inline-flex items-center gap-1.5 text-emerald-400 hover:text-emerald-300 transition-colors focus-ring rounded"
                  >
                    <span>Read the thesis</span>
                    <span aria-hidden="true">&darr;</span>
                  </a>
                </div>
              </div>
            </section>

            {/* ======================================================== */}
            {/* SECTION 02 — THE PROBLEM                                 */}
            {/* ======================================================== */}
            <section id="problem" className="py-16 sm:py-24 border-b border-white/[0.06] scroll-mt-24">
              <div className="space-y-10 sm:space-y-14">
                <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                  <span>02 / The Problem</span>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
                  <div className="lg:col-span-6 space-y-6">
                    <h2 className="text-2xl sm:text-4xl lg:text-5xl font-medium tracking-tight text-zinc-100 leading-tight">
                      Feedback doesn&rsquo;t arrive as a specification.
                    </h2>
                    <div className="space-y-4 text-sm sm:text-base text-zinc-400 leading-relaxed font-normal">
                      <p>
                        It arrives as quick messages. Corrections sent at midnight. Annotated screenshots. Follow-ups that contradict earlier emails. Changes of mind.
                      </p>
                      <p>
                        A client doesn&rsquo;t maintain a changelog. They think out loud in the communication channel closest at hand.
                      </p>
                    </div>
                  </div>

                  {/* Composition of Authentic Feedback Snippets */}
                  <div className="lg:col-span-6 space-y-3">
                    <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 mb-2">
                      Typical client thread &bull; 72 hours of revisions
                    </div>

                    <div className="space-y-2.5 font-mono text-xs">
                      <div className="bg-[#121418] border border-white/[0.07] rounded-lg p-3 sm:p-4 text-zinc-200 flex flex-col gap-1">
                        <div className="flex items-center justify-between text-[10px] text-zinc-400">
                          <span>SLACK #GENERAL &bull; SENDER: SARAH (CLIENT)</span>
                          <span>MON 10:14 AM</span>
                        </div>
                        <p className="text-zinc-200 font-sans text-sm">&ldquo;Make the hero section bigger and minimal.&rdquo;</p>
                      </div>

                      <div className="bg-[#121418] border border-white/[0.07] rounded-lg p-3 sm:p-4 text-zinc-200 flex flex-col gap-1">
                        <div className="flex items-center justify-between text-[10px] text-zinc-400">
                          <span>EMAIL THREAD &bull; SENDER: MARK (STAKEHOLDER)</span>
                          <span>MON 11:20 AM</span>
                        </div>
                        <p className="text-zinc-200 font-sans text-sm">&ldquo;Use the old navy blue for the CTA.&rdquo;</p>
                      </div>

                      <div className="bg-[#14161b] border border-amber-500/20 rounded-lg p-3 sm:p-4 text-zinc-200 flex flex-col gap-1">
                        <div className="flex items-center justify-between text-[10px] text-amber-300">
                          <span>WHATSAPP VOICE NOTE &bull; SENDER: SARAH</span>
                          <span>TUE 02:45 PM &bull; CONTRADICTION</span>
                        </div>
                        <p className="text-zinc-200 font-sans text-sm">&ldquo;Actually wait, the new electric green CTA looks much punchier. Let&rsquo;s stick with that.&rdquo;</p>
                      </div>

                      <div className="bg-[#14161b] border border-rose-500/20 rounded-lg p-3 sm:p-4 text-zinc-200 flex flex-col gap-1">
                        <div className="flex items-center justify-between text-[10px] text-rose-300">
                          <span>SLACK DM &bull; SENDER: FOUNDER</span>
                          <span>WED 09:12 AM &bull; PARADOX</span>
                        </div>
                        <p className="text-zinc-200 font-sans text-sm">&ldquo;Move the button below the hero — wait, don&rsquo;t change the hero at all.&rdquo;</p>
                      </div>

                      <div className="bg-[#121418] border border-white/[0.07] rounded-lg p-3 sm:p-4 text-zinc-200 flex flex-col gap-1">
                        <div className="flex items-center justify-between text-[10px] text-zinc-400">
                          <span>EMAIL THREAD &bull; SENDER: SARAH</span>
                          <span>WED 05:30 PM</span>
                        </div>
                        <p className="text-zinc-200 font-sans text-sm">&ldquo;Remove the pricing table, wait scratch that, keep it compact with 2 tiers.&rdquo;</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* ======================================================== */}
            {/* SECTION 03 — THE TENSION                                 */}
            {/* ======================================================== */}
            <section id="tension" className="py-16 sm:py-24 border-b border-white/[0.06] scroll-mt-24">
              <div className="space-y-12 sm:space-y-16">
                <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                  <span>03 / The Tension</span>
                </div>

                <div className="max-w-3xl space-y-6">
                  <h2 className="text-3xl sm:text-5xl lg:text-6xl font-medium tracking-tight text-zinc-100 leading-[1.08]">
                    Volume isn&rsquo;t the problem.
                    <br />
                    <span className="text-zinc-400">Uncertainty is.</span>
                  </h2>
                  <p className="text-sm sm:text-base text-zinc-400 leading-relaxed font-normal">
                    One message is easy. Twenty messages crossing over WhatsApp, Slack, and email threads are not. When feedback diverges, the cost of guessing wrong is hours of unbillable rework.
                  </p>
                </div>

                {/* Technical Converging Lines Visual */}
                <div className="relative rounded-xl overflow-hidden border border-white/[0.08] bg-[#0f1115] shadow-2xl aspect-[16/9] max-h-[460px]">
                  <img
                    src="/images/converging_systems.jpg"
                    alt="Technical schematic illustrating intersecting feedback coordinate vectors"
                    className="w-full h-full object-cover object-center filter brightness-[0.88] contrast-[1.05]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#090a0d] via-transparent to-transparent opacity-70" />
                  <div className="absolute bottom-4 left-4 sm:bottom-6 sm:left-6 flex items-center gap-3 font-mono text-[10px] sm:text-xs text-zinc-300 tracking-wider">
                    <span className="px-2 py-0.5 rounded bg-black/70 backdrop-blur-md border border-white/10">
                      FIG. 02 — VECTOR INTERSECTION & CONFLICT RESOLUTION
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {/* ======================================================== */}
            {/* SECTION 04 — THE BREAKDOWN                               */}
            {/* ======================================================== */}
            <section id="breakdown" className="py-16 sm:py-24 border-b border-white/[0.06] scroll-mt-24">
              <div className="space-y-12 sm:space-y-16">
                <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                  <span>04 / The Breakdown</span>
                </div>

                <div className="max-w-3xl space-y-4">
                  <h2 className="text-2xl sm:text-4xl lg:text-5xl font-medium tracking-tight text-zinc-100 leading-tight">
                    When instructions change, the latest message isn&rsquo;t always the clearest one.
                  </h2>
                  <p className="text-sm sm:text-base text-zinc-400 leading-relaxed font-normal">
                    Repeated requests look like new work. Old instructions stay mixed with fresh ones. Two valid messages point in opposite directions. And subjective traps hide inside otherwise simple sentences.
                  </p>
                </div>

                {/* Pure HTML/CSS Relational Diagram */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-[#0f1115] border border-white/[0.08] rounded-xl p-5 flex flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400">
                        <span>RELATION 01</span>
                        <span className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 border border-white/[0.08]">REPEATS</span>
                      </div>
                      <h4 className="text-sm font-semibold text-zinc-100">Semantic Duplication</h4>
                      <p className="text-xs text-zinc-400 leading-relaxed font-mono">
                        MSG 01 &rarr; &ldquo;Keep layout clean&rdquo;<br />
                        MSG 04 &rarr; &ldquo;Don&rsquo;t clutter page&rdquo;
                      </p>
                    </div>
                    <div className="text-[11px] text-zinc-400 border-t border-white/[0.06] pt-3">
                      Collapsed into 1 requirement with multi-source citation.
                    </div>
                  </div>

                  <div className="bg-[#0f1115] border border-amber-500/25 rounded-xl p-5 flex flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400">
                        <span>RELATION 02</span>
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/25">CONTRADICTS</span>
                      </div>
                      <h4 className="text-sm font-semibold text-zinc-100">Hard Contradiction</h4>
                      <p className="text-xs text-zinc-400 leading-relaxed font-mono">
                        MSG 02 &rarr; &ldquo;Use classic navy blue&rdquo;<br />
                        MSG 05 &rarr; &ldquo;Electric green looks better&rdquo;
                      </p>
                    </div>
                    <div className="text-[11px] text-zinc-400 border-t border-white/[0.06] pt-3">
                      Flagged as unresolved. Requires human confirmation before code changes.
                    </div>
                  </div>

                  <div className="bg-[#0f1115] border border-white/[0.08] rounded-xl p-5 flex flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400">
                        <span>RELATION 03</span>
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/25">SUPERSEDES</span>
                      </div>
                      <h4 className="text-sm font-semibold text-zinc-100">Temporal Supersession</h4>
                      <p className="text-xs text-zinc-400 leading-relaxed font-mono">
                        MSG 06 &rarr; &ldquo;Remove pricing table&rdquo;<br />
                        MSG 07 &rarr; &ldquo;Scratch that, keep 2 tiers&rdquo;
                      </p>
                    </div>
                    <div className="text-[11px] text-zinc-400 border-t border-white/[0.06] pt-3">
                      Earlier directive invalidated by explicit subsequent correction.
                    </div>
                  </div>

                  <div className="bg-[#0f1115] border border-sky-500/25 rounded-xl p-5 flex flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400">
                        <span>RELATION 04</span>
                        <span className="px-1.5 py-0.5 rounded bg-sky-500/10 text-sky-300 border border-sky-500/25">AMBIGUOUS</span>
                      </div>
                      <h4 className="text-sm font-semibold text-zinc-100">Subjective Buzzword</h4>
                      <p className="text-xs text-zinc-400 leading-relaxed font-mono">
                        MSG 08 &rarr; &ldquo;Make it pop&rdquo;<br />
                        MSG 09 &rarr; &ldquo;Feel more corporate&rdquo;
                      </p>
                    </div>
                    <div className="text-[11px] text-zinc-400 border-t border-white/[0.06] pt-3">
                      Identified as ungrounded aesthetic intent. Formulates clarification prompt.
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* ======================================================== */}
            {/* SECTION 05 — THE INSIGHT                                 */}
            {/* ======================================================== */}
            <section id="philosophy" className="py-20 sm:py-32 border-b border-white/[0.06] scroll-mt-24">
              <div className="max-w-4xl space-y-8 sm:space-y-12">
                <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-emerald-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                  <span>05 / The Insight</span>
                </div>

                <div className="space-y-4 sm:space-y-6">
                  <ScrollReveal
                    as="h2"
                    baseOpacity={0.25}
                    baseRotation={1.5}
                    enableBlur={false}
                    containerClassName="max-w-4xl"
                    textClassName="text-3xl sm:text-5xl lg:text-6xl font-medium tracking-tight text-zinc-100 leading-[1.08]"
                  >
                    Don’t make the AI decide.
                    <br />
                    <span className="text-emerald-400">Make the uncertainty visible.</span>
                  </ScrollReveal>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4 border-t border-white/[0.08] text-sm sm:text-base text-zinc-400 leading-relaxed font-normal">
                  <div className="space-y-4">
                    <p className="text-zinc-100 font-medium text-lg">
                      Standard generative AI silently hallucinates a choice.
                    </p>
                    <p>
                      When given two conflicting instructions, standard chatbots pick one without telling you, invent an ungrounded middle ground, or guess client intent. That results in wasted engineering hours and awkward client reviews.
                    </p>
                  </div>

                  <div className="space-y-4">
                    <p className="text-zinc-100 font-medium text-lg">
                      Client Feedback Reconciler isolates opposing statements for human review.
                    </p>
                    <p>
                      The model extracts atomic requirements, maps temporal relationships, and produces verbatim quotation citations. It flags unresolved conflicts so the freelancer can confirm intent with the client before rework begins.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* ======================================================== */}
            {/* SECTION 06 — THE PRODUCT & 5-STAGE PIPELINE              */}
            {/* ======================================================== */}
            <section id="system" className="py-16 sm:py-24 border-b border-white/[0.06] scroll-mt-24">
              <div className="space-y-12 sm:space-y-16">
                <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                  <span>06 / The System</span>
                </div>

                <div className="max-w-3xl space-y-4">
                  <h2 className="text-2xl sm:text-4xl lg:text-5xl font-medium tracking-tight text-zinc-100 leading-tight">
                    Turn messy feedback into a revision brief you can actually use.
                  </h2>
                  <p className="text-sm sm:text-base text-zinc-400 leading-relaxed font-normal">
                    Client Feedback Reconciler brings scattered instructions together, identifies relationships between them, and surfaces what needs your attention.
                  </p>
                </div>

                {/* 5-Stage Pipeline */}
                <div className="grid grid-cols-1 md:grid-cols-5 gap-3 border-t border-b border-white/[0.08] py-8">
                  <div className="space-y-2 p-3">
                    <span className="text-[10px] font-mono text-zinc-400 uppercase">Stage 01</span>
                    <h4 className="text-base font-semibold text-zinc-100">Collect</h4>
                    <p className="text-xs text-zinc-400 leading-relaxed">
                      Ingests raw unstructured text from emails, WhatsApp notes, or Slack transcripts.
                    </p>
                  </div>

                  <div className="space-y-2 p-3 border-t md:border-t-0 md:border-l border-white/[0.06]">
                    <span className="text-[10px] font-mono text-zinc-400 uppercase">Stage 02</span>
                    <h4 className="text-base font-semibold text-zinc-100">Normalize</h4>
                    <p className="text-xs text-zinc-400 leading-relaxed">
                      Extracts atomic directives into clean, numbered statements with exact source quotes.
                    </p>
                  </div>

                  <div className="space-y-2 p-3 border-t md:border-t-0 md:border-l border-white/[0.06]">
                    <span className="text-[10px] font-mono text-zinc-400 uppercase">Stage 03</span>
                    <h4 className="text-base font-semibold text-zinc-100">Reconcile</h4>
                    <p className="text-xs text-zinc-400 leading-relaxed">
                      Detects direct contradictions, temporal supersessions, and repeated requests.
                    </p>
                  </div>

                  <div className="space-y-2 p-3 border-t md:border-t-0 md:border-l border-white/[0.06]">
                    <span className="text-[10px] font-mono text-zinc-400 uppercase">Stage 04</span>
                    <h4 className="text-base font-semibold text-zinc-100">Ground</h4>
                    <p className="text-xs text-zinc-400 leading-relaxed">
                      Identifies subjective traps and formulates grounded client clarification options.
                    </p>
                  </div>

                  <div className="space-y-2 p-3 border-t md:border-t-0 md:border-l border-white/[0.06]">
                    <span className="text-[10px] font-mono text-zinc-400 uppercase">Stage 05</span>
                    <h4 className="text-base font-semibold text-zinc-100">Act</h4>
                    <p className="text-xs text-zinc-400 leading-relaxed">
                      Exports a decision-ready revision brief ready to paste into task trackers or client emails.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* ======================================================== */}
            {/* SECTION 07 — THE DUALITY                                 */}
            {/* ======================================================== */}
            <section id="architecture" className="py-16 sm:py-24 border-b border-white/[0.06] scroll-mt-24">
              <div className="space-y-12 sm:space-y-16">
                <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                  <span>07 / System Duality</span>
                </div>

                <div className="max-w-3xl space-y-4">
                  <h2 className="text-2xl sm:text-4xl lg:text-5xl font-medium tracking-tight text-zinc-100 leading-tight">
                    AI organizes the uncertainty.
                    <br />
                    <span className="text-zinc-400">You make the decision.</span>
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {/* Column 1: What System Finds */}
                  <div className="bg-[#0f1115] border border-white/[0.08] rounded-xl p-6 sm:p-8 space-y-6">
                    <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
                      <span className="text-xs font-mono uppercase tracking-wider text-zinc-400">PIPELINE ANALYSIS</span>
                      <span className="text-xs font-semibold text-zinc-200">What The System Finds</span>
                    </div>
                    <ul className="space-y-4 text-xs sm:text-sm text-zinc-400 font-mono">
                      <li className="flex items-start gap-3">
                        <span className="text-emerald-400 mt-0.5" aria-hidden="true">&bull;</span>
                        <div>
                          <strong className="text-zinc-100 font-sans block text-sm">Atomic Requirements</strong>
                          Normalized actionable directives stripped of conversation noise.
                        </div>
                      </li>
                      <li className="flex items-start gap-3">
                        <span className="text-zinc-300 mt-0.5" aria-hidden="true">&bull;</span>
                        <div>
                          <strong className="text-zinc-100 font-sans block text-sm">Semantic Duplicates</strong>
                          Instructions repeated across different messages collapsed into single points.
                        </div>
                      </li>
                      <li className="flex items-start gap-3">
                        <span className="text-amber-400 mt-0.5" aria-hidden="true">&bull;</span>
                        <div>
                          <strong className="text-zinc-100 font-sans block text-sm">Hard Contradictions</strong>
                          Opposing client statements that cannot both be satisfied simultaneously.
                        </div>
                      </li>
                      <li className="flex items-start gap-3">
                        <span className="text-emerald-400 mt-0.5" aria-hidden="true">&bull;</span>
                        <div>
                          <strong className="text-zinc-100 font-sans block text-sm">Temporal Supersessions</strong>
                          Earlier instructions explicitly overridden by subsequent client corrections.
                        </div>
                      </li>
                      <li className="flex items-start gap-3">
                        <span className="text-sky-400 mt-0.5" aria-hidden="true">&bull;</span>
                        <div>
                          <strong className="text-zinc-100 font-sans block text-sm">Subjective Ambiguities</strong>
                          Vague aesthetic requests flagged for client clarification before rework.
                        </div>
                      </li>
                    </ul>
                  </div>

                  {/* Column 2: What You Decide */}
                  <div className="bg-[#0f1115] border border-white/[0.08] rounded-xl p-6 sm:p-8 space-y-6">
                    <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
                      <span className="text-xs font-mono uppercase tracking-wider text-emerald-400">HUMAN CONTROL</span>
                      <span className="text-xs font-semibold text-zinc-200">What You Decide</span>
                    </div>
                    <ul className="space-y-4 text-xs sm:text-sm text-zinc-400 font-mono">
                      <li className="flex items-start gap-3">
                        <span className="text-emerald-400 mt-0.5" aria-hidden="true">&rarr;</span>
                        <div>
                          <strong className="text-zinc-100 font-sans block text-sm">Which Instruction is Current</strong>
                          Confirm whether temporal supersession applies or if previous version was intentional.
                        </div>
                      </li>
                      <li className="flex items-start gap-3">
                        <span className="text-emerald-400 mt-0.5" aria-hidden="true">&rarr;</span>
                        <div>
                          <strong className="text-zinc-100 font-sans block text-sm">Which Conflict to Resolve</strong>
                          Select the preferred path or prompt the client for final sign-off.
                        </div>
                      </li>
                      <li className="flex items-start gap-3">
                        <span className="text-emerald-400 mt-0.5" aria-hidden="true">&rarr;</span>
                        <div>
                          <strong className="text-zinc-100 font-sans block text-sm">What Needs Clarification</strong>
                          Send back grounded, multi-choice questions instead of guessing intent.
                        </div>
                      </li>
                      <li className="flex items-start gap-3">
                        <span className="text-emerald-400 mt-0.5" aria-hidden="true">&rarr;</span>
                        <div>
                          <strong className="text-zinc-100 font-sans block text-sm">Final Scope of Work</strong>
                          Approve the synthesized revision brief before starting design or code revisions.
                        </div>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </section>

            {/* ======================================================== */}
            {/* SECTION 08 — TRACEABILITY                                */}
            {/* ======================================================== */}
            <section id="evidence" className="py-16 sm:py-24 border-b border-white/[0.06] scroll-mt-24">
              <div className="space-y-12 sm:space-y-16">
                <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                  <span>08 / Evidence</span>
                </div>

                <div className="max-w-3xl space-y-4">
                  <h2 className="text-2xl sm:text-4xl lg:text-5xl font-medium tracking-tight text-zinc-100 leading-tight">
                    Don’t just show the answer.
                    <br />
                    <span className="text-zinc-400">Show where it came from.</span>
                  </h2>
                  <p className="text-sm sm:text-base text-zinc-400 leading-relaxed font-normal">
                    Every reconciled item is backed by verbatim source citations. When a client asks why something was changed, you don’t point to an AI summary — you cite their exact words.
                  </p>
                </div>

                {/* Traceability Flow */}
                <div className="bg-[#0f1115] border border-white/[0.08] rounded-xl p-6 sm:p-8 space-y-6">
                  <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 font-medium">
                    VERIFIABLE CITATION CHAIN EXAMPLE
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                    <div className="bg-[#14161a] border border-white/[0.07] rounded-lg p-4 space-y-1">
                      <span className="text-[10px] font-mono text-zinc-400 block">01 / ATOMIC DIRECTIVE</span>
                      <p className="text-xs text-zinc-200 font-medium">Revert CTA button to primary navy blue</p>
                    </div>

                    <div className="flex items-center justify-center font-mono text-zinc-400 text-xs py-2 md:py-0" aria-hidden="true">
                      <span className="md:hidden">&darr; CITED FROM &darr;</span>
                      <span className="hidden md:inline">&rarr; CITED FROM &rarr;</span>
                    </div>

                    <div className="bg-[#14161a] border border-white/[0.07] rounded-lg p-4 space-y-1">
                      <span className="text-[10px] font-mono text-emerald-400 block">02 / VERBATIM QUOTATION</span>
                      <p className="text-xs text-zinc-300 italic">&ldquo;Can we use the old navy blue for the buttons?&rdquo;</p>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* ======================================================== */}
            {/* SECTION 09 & 10 — CALL TO ACTION                         */}
            {/* ======================================================== */}
            <section id="try" className="py-20 sm:py-28 text-center space-y-8 border-b border-white/[0.06] scroll-mt-24">
              <div className="max-w-3xl mx-auto space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0f1115] border border-white/[0.08] text-[11px] font-mono text-zinc-300 shadow-sm">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                  <span>Ready To Reconcile</span>
                </div>
                <h2 className="text-3xl sm:text-5xl font-medium tracking-tight text-zinc-100 leading-tight">
                  Ready to reconcile the mess?
                </h2>
                <p className="text-sm sm:text-base text-zinc-400 max-w-xl mx-auto leading-relaxed">
                  Test authentic feedback batches or paste your client thread directly into the reconciliation engine below.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={scrollToWorkspace}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg text-sm font-semibold text-zinc-950 bg-emerald-400 hover:bg-emerald-300 transition-all cursor-pointer shadow-lg active:scale-[0.98] focus-ring"
                >
                  <span>Try the Reconciler</span>
                  <span aria-hidden="true">&darr;</span>
                </button>
                <a
                  href="#workspace"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg text-sm font-medium text-zinc-300 bg-[#15181e] hover:bg-[#1f232b] border border-white/[0.08] hover:border-white/[0.16] transition-all cursor-pointer focus-ring"
                >
                  <span>Explore Fixtures</span>
                </a>
              </div>
            </section>

            {/* ======================================================== */}
            {/* SECTION 11 — THE RECONCILER WORKSPACE                    */}
            {/* ======================================================== */}
            <section id="workspace" className="pt-4 pb-12 space-y-8 scroll-mt-24">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-white/[0.04] border border-white/[0.08] text-[10px] font-mono uppercase tracking-widest text-zinc-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                  <span>Working Tool &bull; Local Workspace</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-semibold tracking-tight text-zinc-100">
                  Reconciliation Workspace
                </h3>
                <p className="text-xs sm:text-sm text-zinc-400 max-w-2xl">
                  Load a pre-configured adversarial test fixture or paste raw messages to run the reconciliation engine.
                </p>
              </div>

              {/* In-Context Error Notification */}
              {error && (
                <div id="workspace-error">
                  <ErrorBanner
                    message={error}
                    category={errorCategory}
                    onRetry={handleSubmit}
                    onDismiss={() => setError(null)}
                    analysisDuration={analysisDuration}
                  />
                </div>
              )}

              {/* In-Context Active Pipeline Progress */}
              {isLoading && (
                <div id="workspace-loading">
                  <AnalysisProgress
                    status={lifecycleStatus}
                    context={currentRequestContext}
                    selectedModelId={selectedModelId}
                    modelUsed={lastMeta?.modelUsed}
                    fallbackUsed={lastMeta?.fallbackUsed}
                    charCount={rawFeedback.length}
                    attachmentCount={attachments.length}
                    streamChars={streamChars}
                    streamChunks={streamChunks}
                    onCancel={handleCancelAnalysis}
                  />
                </div>
              )}

              <FeedbackInput
                rawFeedback={rawFeedback}
                projectContext={projectContext}
                isLoading={isLoading}
                lifecycleStatus={lifecycleStatus}
                lastAnalysisDuration={analysisDuration}
                selectedModelId={selectedModelId}
                onModelChange={setSelectedModelId}
                attachments={attachments}
                onAttachmentsChange={setAttachments}
                lastMeta={lastMeta}
                sessionUsage={sessionUsage}
                onFeedbackChange={handleFeedbackChange}
                onContextChange={handleContextChange}
                onSubmit={handleSubmit}
                onClear={handleClear}
              />
            </section>
          </>
        )}
      </main>

      {/* Footer */}
      <Footer />

      {/* Persistent Global Reconcile Agent */}
      <ReconcileAgentLauncher
        isOpen={isAgentOpen}
        onClick={() => setIsAgentOpen(true)}
        hasUnresolved={Boolean(reconciliation && reconciliation.conflicts && reconciliation.conflicts.length > 0)}
        hasReconciliation={Boolean(reconciliation)}
      />

      <CopilotPanel
        isOpen={isAgentOpen}
        onClose={() => setIsAgentOpen(false)}
        reconciliation={reconciliation}
        rawFeedback={rawFeedback}
        projectContext={projectContext}
      />
    </div>
  );
}
