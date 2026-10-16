"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { StaggeredMenu, StaggeredMenuItem } from "@/components/reactbits/StaggeredMenu";
import { gsap } from "gsap";
import { FeedbackInput } from "@/components/FeedbackInput";
import { AnalysisProgress } from "@/components/AnalysisProgress";
import { ErrorBanner } from "@/components/ErrorBanner";
import { ResultsContainer } from "@/components/results/ResultsContainer";
import { Footer } from "@/components/Footer";
import { DEMO_PRESETS } from "@/lib/presets";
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
import { ThemeSwitcher } from "@/components/ThemeSwitcher";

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
                // Terminal event received; break loop cleanly without premature cancel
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
        } finally {
          // Gracefully release reader lock to avoid WebKit stream abort races
          try {
            reader.releaseLock();
          } catch {}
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

  const [activeSection, setActiveSection] = useState("prologue");
  const [isScrolled, setIsScrolled] = useState(false);

  // Track active section and scroll state on scroll
  useEffect(() => {
    if (typeof window === "undefined") return;
    const sectionIds = ["prologue", "problem", "how-it-works", "workspace", "philosophy", "limitations"];
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 40);
      const scrollPos = window.scrollY + 200;
      for (let i = sectionIds.length - 1; i >= 0; i--) {
        const el = document.getElementById(sectionIds[i]);
        if (el && el.offsetTop <= scrollPos) {
          setActiveSection(sectionIds[i]);
          break;
        }
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // GSAP hero headline and cards entrance animation
  useEffect(() => {
    if (typeof window === "undefined") return;
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".hero-meta",
        { opacity: 0, y: 15 },
        { opacity: 1, y: 0, duration: 0.65, ease: "power2.out" }
      );
      gsap.fromTo(
        ".hero-headline-1",
        { opacity: 0, y: 35 },
        { opacity: 1, y: 0, duration: 0.85, delay: 0.1, ease: "power3.out" }
      );
      gsap.fromTo(
        ".hero-headline-2",
        { opacity: 0, y: 35 },
        { opacity: 1, y: 0, duration: 0.85, delay: 0.22, ease: "power3.out" }
      );
      gsap.fromTo(
        ".hero-cobalt-block",
        { opacity: 0, y: 25, scale: 0.98 },
        { opacity: 1, y: 0, scale: 1, duration: 0.85, delay: 0.35, ease: "power2.out" }
      );
    });
    return () => ctx.revert();
  }, [reconciliation]);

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

  const menuItems: StaggeredMenuItem[] = [
    {
      label: "Overview",
      ariaLabel: "Overview - Landing page introduction",
      link: "#prologue",
      isActive: activeSection === "prologue",
      onClick: (e) => {
        e.preventDefault();
        navigateToSection("prologue");
      },
    },
    {
      label: "The Problem",
      ariaLabel: "The Problem - Why fragmented feedback creates confusion",
      link: "#problem",
      isActive: activeSection === "problem",
      onClick: (e) => {
        e.preventDefault();
        navigateToSection("problem");
      },
    },
    {
      label: "How It Works",
      ariaLabel: "How It Works - The 5-stage reconciliation pipeline",
      link: "#how-it-works",
      isActive: activeSection === "how-it-works",
      onClick: (e) => {
        e.preventDefault();
        navigateToSection("how-it-works");
      },
    },
    {
      label: "Workspace",
      ariaLabel: "Workspace - Jump directly to the functional reconciliation interface",
      link: "#workspace",
      isActive: activeSection === "workspace",
      isPrimary: true,
      badge: "Tool",
      onClick: (e) => {
        e.preventDefault();
        scrollToWorkspace();
      },
    },
    {
      label: "Why This Exists",
      ariaLabel: "Why This Exists - Human-in-the-loop philosophy",
      link: "#philosophy",
      isActive: activeSection === "philosophy",
      onClick: (e) => {
        e.preventDefault();
        navigateToSection("philosophy");
      },
    },
    {
      label: "Limitations",
      ariaLabel: "Limitations - What the system can and cannot determine",
      link: "#limitations",
      isActive: activeSection === "limitations",
      onClick: (e) => {
        e.preventDefault();
        navigateToSection("limitations");
      },
    },
  ];

  const socialItems = [
    { label: "Project Brief (/brief)", link: "/brief" },
    { label: "FAQ (/faq)", link: "/faq" },
    { label: "YIIC 8.0 Scaler Track", link: "https://scaler.com" },
    { label: "Google Gemini API", link: "https://ai.google.dev" },
  ];

  const brandElement = (
    <a
      href="#prologue"
      onClick={(e) => {
        e.preventDefault();
        navigateToSection("prologue");
      }}
      className={`inline-flex items-center gap-2.5 transition-all duration-200 focus-ring group ${
        isScrolled
          ? "px-3.5 py-1.5 rounded-full bg-white/90 dark:bg-[#1B1B19]/90 backdrop-blur-md border border-[#E5E3DC] dark:border-white/[0.08] text-[#101C3B] dark:text-[#F2F0EA] shadow-sm"
          : "px-1 py-1 text-[#101C3B] dark:text-[#F2F0EA]"
      }`}
      aria-label="Client Feedback Reconciler - return to overview"
    >
      <img
        src="/brand/fluid-symbol-transparent.png"
        alt="Client Feedback Reconciler brand symbol"
        className="w-6 h-6 object-contain group-hover:scale-105 transition-transform"
      />
      <span className="text-xs sm:text-sm font-display font-bold tracking-tight uppercase text-[#101C3B] dark:text-[#F2F0EA]">
        Client Feedback Reconciler
      </span>
    </a>
  );

  const headerActions = (
    <div className="flex items-center gap-2 sm:gap-2.5">
      <ThemeSwitcher variant="compact" />
      <button
        type="button"
        onClick={scrollToWorkspace}
        className={`hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all shadow-sm cursor-pointer focus-ring ${
          isScrolled
            ? "text-white bg-[#2146E8] hover:bg-[#1A38BF]"
            : "text-[#101C3B] bg-[#C8F44D] hover:bg-[#B6E838]"
        }`}
        aria-label="Jump directly to reconciliation workspace"
      >
        <span>Reconcile</span>
        <span aria-hidden="true">&rarr;</span>
      </button>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F6F2] dark:bg-[#111110] text-[#101C3B] dark:text-[#F2F0EA] selection:bg-[#2146E8]/15 selection:text-[#2146E8] transition-colors duration-200">
      <StaggeredMenu
        position="right"
        isFixed={true}
        displaySocials={true}
        displayItemNumbering={true}
        accentColor="#2146E8"
        colors={["#101C3B", "#2146E8"]}
        brandNode={brandElement}
        headerActions={headerActions}
        items={menuItems}
        socialItems={socialItems}
      />

      <main className="flex-1 w-full flex flex-col">
        {/* Results View (when reconciliation is active) */}
        {reconciliation ? (
          <div id="results-view" className="max-w-6xl w-full mx-auto px-3.5 sm:px-6 lg:px-8 pt-24 pb-8 sm:py-24 space-y-6">
            {/* Top Results Navigation Bar (Tablet md+ and Desktop lg+) */}
            <div className="hidden md:flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] rounded-xl px-4 sm:px-5 py-3 shadow-sm no-print">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleEditFeedback}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[#101C3B] dark:text-[#F2F0EA] bg-[#F7F6F2] dark:bg-[#252522] hover:bg-[#EBE8DF] dark:hover:bg-[#2C2C28] border border-[#E5E3DC] dark:border-white/[0.08] transition-colors cursor-pointer focus-ring"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Edit Raw Feedback</span>
                </button>
                <span className="text-[#94A3B8] dark:text-zinc-600 hidden sm:inline" aria-hidden="true">&bull;</span>
                <span className="text-xs font-mono text-[#5A6578] dark:text-[#A7A49C] truncate max-w-xs">
                  {projectContext || "Feedback Batch Analysis"}
                </span>
                {lastMeta?.modelUsed && (
                  <>
                    <span className="text-[#94A3B8] dark:text-zinc-600 hidden md:inline" aria-hidden="true">&bull;</span>
                    <span className="text-xs font-mono text-[#2146E8] dark:text-[#3B62FF] hidden md:inline">
                      Model: {lastMeta.modelUsed}
                      {lastMeta.fallbackUsed && (
                        <span className="text-[#E7A53D] dark:text-[#F59E0B] ml-1.5">(Fallback from {lastMeta.modelRequested})</span>
                      )}
                    </span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[#5A6578] dark:text-[#A7A49C] hover:text-[#101C3B] dark:hover:text-[#F2F0EA] bg-transparent hover:bg-[#F7F6F2] dark:hover:bg-white/5 border border-[#E5E3DC] dark:border-white/[0.08] transition-colors cursor-pointer focus-ring"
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
            <div className="md:hidden flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] text-xs font-mono shadow-sm">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#159B76]" aria-hidden="true" />
                <span className="text-[#101C3B] dark:text-[#F2F0EA] font-medium">Reconciled</span>
                {analysisDuration != null && (
                  <span className="text-[#5A6578] dark:text-[#A7A49C]">({analysisDuration}s)</span>
                )}
              </div>
              <span className="text-[10px] text-[#159B76] font-medium bg-[#E8F7F2] dark:bg-[#159B76]/15 px-2 py-0.5 rounded border border-[#159B76]/30">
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
          <div className="w-full flex flex-col">
            {/* ======================================================== */}
            {/* 00 / HERO — NATURE × EDITORIAL × GRAPHIC CONFIDENCE      */}
            {/* ======================================================== */}
            <section
              id="prologue"
              className="relative w-full min-h-[96vh] lg:min-h-screen flex flex-col justify-between overflow-hidden bg-[#F7F6F2] dark:bg-[#111110] text-[#101C3B] dark:text-[#F2F0EA] pt-28 sm:pt-36 pb-16 sm:pb-20 px-4 sm:px-8 lg:px-14 scroll-mt-0 transition-colors duration-200"
            >
              {/* Full-bleed Alpine Dawn Landscape with Natural Color Grading */}
              <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
                <img
                  src="/images/hero-alpine-dawn.jpg"
                  alt="Alpine dawn mountain landscape"
                  className="hero-landscape-img w-full h-full object-cover object-[center_62%] sm:object-[center_60%] lg:object-[center_55%] scale-100 transition-all duration-300"
                />
                {/* Intentional sky exposure: subtle, transparent top breathing gradient for immaculate legibility */}
                <div className="absolute inset-0 bg-gradient-to-b from-[#F7F6F2]/30 dark:from-[#111110]/40 via-transparent to-transparent pointer-events-none" />
                {/* Seamless subtle lower seam feathering into section background */}
                <div className="absolute bottom-0 inset-x-0 h-10 sm:h-14 bg-gradient-to-t from-[#F7F6F2] dark:from-[#111110] to-transparent pointer-events-none" />
              </div>

              {/* Asymmetric Editorial Header Structure */}
              <div className="relative z-10 max-w-7xl w-full mx-auto flex-1 flex flex-col justify-between">
                
                {/* Top Discipline Tag / Chapter Indicator */}
                <div className="hero-meta flex items-center justify-between text-xs font-mono text-[#101C3B]/80 dark:text-[#A7A49C] pt-2 pb-6">
                  <div className="inline-flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#2146E8] dark:bg-[#3B62FF]" aria-hidden="true" />
                    <span className="uppercase font-semibold tracking-widest text-[#101C3B] dark:text-white">
                      01 // Editorial Reconciliation System
                    </span>
                  </div>
                  <span className="hidden sm:inline font-mono text-[11px] text-[#101C3B]/60 dark:text-[#A7A49C] tracking-wider">
                    HUMAN-IN-THE-LOOP &bull; ZOD SCHEMA GUARANTEE
                  </span>
                </div>

                {/* Monumental Asymmetric Editorial Typography */}
                <div className="my-auto py-6 sm:py-8 lg:py-12 flex flex-col items-start text-left">
                  <h1 className="hero-headline select-none">
                    <span className="hero-headline-1 block font-display font-extrabold text-4xl sm:text-6xl md:text-7xl lg:text-[5.5rem] xl:text-[6.75rem] leading-[0.92] tracking-[-0.03em] uppercase text-[#101C3B] dark:text-[#F2F0EA]">
                      Too Many Words.
                    </span>
                    <span className="hero-headline-2 block mt-2 sm:mt-3 md:mt-4">
                      <span className="font-display font-extrabold text-4xl sm:text-6xl md:text-7xl lg:text-[5.5rem] xl:text-[6.75rem] leading-[0.92] tracking-[-0.03em] uppercase text-[#101C3B] dark:text-[#F2F0EA]">
                        One Clear{" "}
                      </span>
                      <span className="font-editorial italic font-normal text-5xl sm:text-7xl md:text-8xl lg:text-[6.5rem] xl:text-[8rem] leading-[0.88] text-[#2146E8] dark:text-[#3B62FF] align-baseline">
                        Brief.
                      </span>
                    </span>
                  </h1>
                </div>

                {/* Bottom Asymmetric Composition: Cobalt Structural Block (Graphic Confidence) + Scenic Horizon */}
                <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-end pt-4 sm:pt-8">
                  {/* Left Column: Bold Cobalt Structural Anchor */}
                  <div className="lg:col-span-7 xl:col-span-6 hero-cobalt-block">
                    <div className="bg-[#2146E8] text-white p-6 sm:p-7 md:p-8 rounded-2xl shadow-2xl shadow-[#101C3B]/25 border border-white/20 backdrop-blur-md">
                      <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-[#C8F44D] mb-3">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#C8F44D] animate-pulse" />
                        <span>Contradiction Detection &bull; Audit Trail</span>
                      </div>

                      <p className="text-sm sm:text-base font-sans text-white/95 leading-relaxed font-normal mb-6">
                        Paste scattered feedback across WhatsApp, email, and docs. Surface direct contradictions, trace exact source evidence, and prepare human-in-the-loop revision briefs before you touch the code.
                      </p>

                      <div className="flex flex-wrap items-center gap-4">
                        <button
                          type="button"
                          onClick={scrollToWorkspace}
                          className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full text-sm sm:text-base font-bold text-[#101C3B] bg-[#C8F44D] hover:bg-[#B6E838] transition-all cursor-pointer shadow-lg hover:shadow-xl hover:scale-[1.02] active:scale-95 focus-ring"
                        >
                          <span>Start Reconciling</span>
                          <span aria-hidden="true">&rarr;</span>
                        </button>

                        <a
                          href="#problem"
                          onClick={(e) => {
                            e.preventDefault();
                            navigateToSection("problem");
                          }}
                          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-white/80 hover:text-white transition-colors underline-offset-4 hover:underline py-2"
                        >
                          <span>Explore the Problem</span>
                          <span aria-hidden="true">&darr;</span>
                        </a>
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Natural Expanse (Empty on desktop to let alpine peaks and lake breathe) */}
                  <div className="lg:col-span-5 xl:col-span-6 hidden lg:block" aria-hidden="true" />
                </div>

              </div>
            </section>

            {/* Container for Narrative Sections & Real Workbench */}
            <div className="max-w-7xl w-full mx-auto px-4 sm:px-8 lg:px-12 py-12 sm:py-20 space-y-24 sm:space-y-36">
              {/* ======================================================== */}
              {/* SECTION 01 — THE PROBLEM                                 */}
              {/* ======================================================== */}
              <section id="problem" className="pt-4 pb-12 sm:pb-16 border-b border-[#E5E3DC] dark:border-white/[0.08] scroll-mt-24 space-y-10 sm:space-y-14">
                <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-[#2146E8] dark:text-[#3B62FF]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#2146E8] dark:bg-[#3B62FF]" aria-hidden="true" />
                  <span>01 / The Problem</span>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
                  <div className="lg:col-span-6 space-y-6">
                    <h2 className="text-3xl sm:text-5xl lg:text-6xl font-display font-bold tracking-tight text-[#101C3B] dark:text-[#F2F0EA] leading-[1.05]">
                      Feedback doesn&rsquo;t arrive as a{" "}
                      <span className="font-editorial italic font-normal text-[#2146E8] dark:text-[#3B62FF]">
                        specification.
                      </span>
                    </h2>
                    <div className="space-y-4 text-base sm:text-lg text-[#475467] dark:text-[#A7A49C] leading-relaxed font-normal">
                      <p>
                        It arrives as quick messages. Corrections sent at midnight. Annotated screenshots. Follow-ups that contradict earlier emails. Changes of mind.
                      </p>
                      <p>
                        A client doesn&rsquo;t maintain a changelog. They think out loud in the communication channel closest at hand.
                      </p>
                    </div>
                  </div>

                  {/* Multi-Channel Message Stream */}
                  <div className="lg:col-span-6 space-y-3">
                    <div className="text-[11px] font-mono uppercase tracking-wider text-[#5A6578] dark:text-[#A7A49C] mb-2 font-semibold flex items-center justify-between">
                      <span>Authentic client thread &bull; 72 hours of revisions</span>
                      <span className="text-[10px] text-[#E7A53D] dark:text-[#F59E0B]">4 Sources Detected</span>
                    </div>

                    <div className="space-y-3 font-mono text-xs">
                      <div className="bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] rounded-2xl p-4 sm:p-5 text-[#101C3B] dark:text-[#F2F0EA] flex flex-col gap-1.5 shadow-sm">
                        <div className="flex items-center justify-between text-[10px] text-[#5A6578] dark:text-[#A7A49C]">
                          <span className="font-semibold text-[#2146E8] dark:text-[#3B62FF]">SLACK #GENERAL &bull; SENDER: SARAH (CLIENT)</span>
                          <span>MON 10:14 AM</span>
                        </div>
                        <p className="text-[#101C3B] dark:text-[#F2F0EA] font-sans text-sm sm:text-base">&ldquo;Make the hero section bigger and minimal.&rdquo;</p>
                      </div>

                      <div className="bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] rounded-2xl p-4 sm:p-5 text-[#101C3B] dark:text-[#F2F0EA] flex flex-col gap-1.5 shadow-sm">
                        <div className="flex items-center justify-between text-[10px] text-[#5A6578] dark:text-[#A7A49C]">
                          <span className="font-semibold text-[#101C3B] dark:text-white">EMAIL THREAD &bull; SENDER: MARK (STAKEHOLDER)</span>
                          <span>MON 11:20 AM</span>
                        </div>
                        <p className="text-[#101C3B] dark:text-[#F2F0EA] font-sans text-sm sm:text-base">&ldquo;Use the old navy blue for the CTA.&rdquo;</p>
                      </div>

                      <div className="bg-[#FEF7EB] dark:bg-[#F59E0B]/10 border border-[#E7A53D]/40 dark:border-[#F59E0B]/30 rounded-2xl p-4 sm:p-5 text-[#101C3B] dark:text-[#F2F0EA] flex flex-col gap-1.5 shadow-sm">
                        <div className="flex items-center justify-between text-[10px] text-[#B45309] dark:text-[#F59E0B]">
                          <span className="font-semibold">WHATSAPP NOTE &bull; SENDER: SARAH</span>
                          <span className="font-bold">TUE 02:45 PM &bull; CONTRADICTION</span>
                        </div>
                        <p className="text-[#101C3B] dark:text-[#F2F0EA] font-sans text-sm sm:text-base font-medium">&ldquo;Actually wait, the new electric green CTA looks much punchier. Let&rsquo;s stick with that.&rdquo;</p>
                      </div>

                      <div className="bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] rounded-2xl p-4 sm:p-5 text-[#101C3B] dark:text-[#F2F0EA] flex flex-col gap-1.5 shadow-sm">
                        <div className="flex items-center justify-between text-[10px] text-[#5A6578] dark:text-[#A7A49C]">
                          <span className="font-semibold text-[#101C3B] dark:text-white">SLACK DM &bull; SENDER: FOUNDER</span>
                          <span>WED 09:12 AM</span>
                        </div>
                        <p className="text-[#101C3B] dark:text-[#F2F0EA] font-sans text-sm sm:text-base">&ldquo;Move the button below the hero — wait, don&rsquo;t change the hero at all.&rdquo;</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* ======================================================== */}
                {/* SECTION 02 — THE CONTRADICTION (TANGIBLE BREAKDOWN)      */}
                {/* ======================================================== */}
                <div id="contradiction" className="pt-10 border-t border-[#E5E3DC] dark:border-white/[0.08] space-y-8">
                  <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-[#B45309] dark:text-[#F59E0B]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#E7A53D] dark:bg-[#F59E0B]" aria-hidden="true" />
                    <span>02 / The Contradiction &bull; Opposing Directives</span>
                  </div>

                  <h3 className="text-2xl sm:text-4xl font-display font-bold tracking-tight text-[#101C3B] dark:text-[#F2F0EA]">
                    Opposing directives cannot both be built.
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] rounded-2xl p-6 space-y-4 shadow-sm">
                      <div className="flex items-center justify-between text-[11px] font-mono text-[#5A6578] dark:text-[#A7A49C]">
                        <span>EMAIL THREAD &bull; MON 11:20 AM</span>
                        <span className="px-2.5 py-1 rounded bg-[#F0EEF9] dark:bg-[#2146E8]/20 text-[#2146E8] dark:text-[#3B62FF] font-bold">DIRECTIVE A</span>
                      </div>
                      <p className="font-mono text-sm sm:text-base text-[#101C3B] dark:text-[#F2F0EA]">&ldquo;Keep the original navy CTA for consistency with brand.&rdquo;</p>
                      <div className="text-xs text-[#5A6578] dark:text-[#A7A49C] pt-3 border-t border-[#E5E3DC] dark:border-white/[0.08]">
                        Requirement: Maintain established brand design system tokens.
                      </div>
                    </div>

                    <div className="bg-[#FEF7EB] dark:bg-[#F59E0B]/10 border border-[#E7A53D]/40 dark:border-[#F59E0B]/30 rounded-2xl p-6 space-y-4 shadow-sm">
                      <div className="flex items-center justify-between text-[11px] font-mono text-[#B45309] dark:text-[#F59E0B]">
                        <span>WHATSAPP NOTE &bull; TUE 02:45 PM</span>
                        <span className="px-2.5 py-1 rounded bg-[#E7A53D]/25 dark:bg-[#F59E0B]/25 text-[#B45309] dark:text-[#F59E0B] font-bold">DIRECTIVE B (CLASH)</span>
                      </div>
                      <p className="font-mono text-sm sm:text-base text-[#101C3B] dark:text-[#F2F0EA]">&ldquo;The new electric green CTA looks much punchier. Stick with that.&rdquo;</p>
                      <div className="text-xs text-[#B45309] dark:text-[#F59E0B] pt-3 border-t border-[#E7A53D]/20 dark:border-[#F59E0B]/20">
                        Conflict: Direct contradiction of Directive A received 27 hours later.
                      </div>
                    </div>
                  </div>

                  <div className="bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 text-xs font-mono shadow-sm">
                    <div className="space-y-1.5 max-w-2xl">
                      <span className="text-[#B45309] dark:text-[#F59E0B] font-semibold block uppercase">The Freelancer Trap</span>
                      <p className="text-[#475467] dark:text-[#A7A49C] font-sans text-sm sm:text-base leading-relaxed">
                        If you guess, you risk rebuilding it for free. If a standard chatbot answers, it picks one silently. Client Feedback Reconciler flags the friction for human review before you code.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={scrollToWorkspace}
                      className="shrink-0 px-5 py-2.5 rounded-full bg-[#2146E8] hover:bg-[#1A38BF] dark:bg-[#3B62FF] dark:hover:bg-[#2A4FE8] text-white font-semibold transition-all cursor-pointer shadow-md focus-ring"
                    >
                      <span>Try with real input &rarr;</span>
                    </button>
                  </div>
                </div>
              </section>

              {/* ======================================================== */}
              {/* SECTION 03 — HOW IT WORKS (5-STAGE PIPELINE)             */}
              {/* ======================================================== */}
              <section id="how-it-works" className="pt-4 pb-12 sm:pb-16 border-b border-[#E5E3DC] dark:border-white/[0.08] scroll-mt-24 space-y-10 sm:space-y-14">
                <div id="system" className="relative -top-24 pointer-events-none" />
                <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-[#2146E8] dark:text-[#3B62FF]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#2146E8] dark:bg-[#3B62FF]" aria-hidden="true" />
                  <span>03 / How It Works &bull; The 5-Stage System</span>
                </div>

                <div className="max-w-4xl space-y-4">
                  <h2 className="text-3xl sm:text-5xl lg:text-6xl font-display font-bold tracking-tight text-[#101C3B] dark:text-[#F2F0EA] leading-[1.05]">
                    Clarity emerging from{" "}
                    <span className="font-editorial italic font-normal text-[#2146E8] dark:text-[#3B62FF]">
                      complexity.
                    </span>
                  </h2>
                  <p className="text-base sm:text-lg text-[#475467] dark:text-[#A7A49C] leading-relaxed font-normal">
                    Turn scattered, multi-channel feedback into an actionable revision brief through an auditable five-stage reconciliation pipeline.
                  </p>
                </div>

                {/* 5-Stage Pipeline */}
                <div className="grid grid-cols-1 md:grid-cols-5 gap-4 border-t border-b border-[#E5E3DC] dark:border-white/[0.08] py-8">
                  <div className="space-y-2.5 p-4 sm:p-5 bg-white dark:bg-[#1B1B19] rounded-2xl border border-[#E5E3DC] dark:border-white/[0.08] shadow-sm transition-all hover:border-[#2146E8]/40 dark:hover:border-[#3B62FF]/40">
                    <span className="text-[10px] font-mono text-[#2146E8] dark:text-[#3B62FF] uppercase font-bold tracking-wider">Stage 01</span>
                    <h4 className="text-base sm:text-lg font-display font-bold text-[#101C3B] dark:text-[#F2F0EA]">Collect</h4>
                    <p className="text-xs sm:text-sm text-[#5A6578] dark:text-[#A7A49C] leading-relaxed font-sans">
                      Ingests raw unstructured text from emails, WhatsApp notes, or Slack transcripts.
                    </p>
                  </div>

                  <div className="space-y-2.5 p-4 sm:p-5 bg-white dark:bg-[#1B1B19] rounded-2xl border border-[#E5E3DC] dark:border-white/[0.08] shadow-sm transition-all hover:border-[#2146E8]/40 dark:hover:border-[#3B62FF]/40">
                    <span className="text-[10px] font-mono text-[#2146E8] dark:text-[#3B62FF] uppercase font-bold tracking-wider">Stage 02</span>
                    <h4 className="text-base sm:text-lg font-display font-bold text-[#101C3B] dark:text-[#F2F0EA]">Normalize</h4>
                    <p className="text-xs sm:text-sm text-[#5A6578] dark:text-[#A7A49C] leading-relaxed font-sans">
                      Extracts atomic directives into clean, numbered statements with exact source quotes.
                    </p>
                  </div>

                  <div className="space-y-2.5 p-4 sm:p-5 bg-white dark:bg-[#1B1B19] rounded-2xl border border-[#E5E3DC] dark:border-white/[0.08] shadow-sm transition-all hover:border-[#2146E8]/40 dark:hover:border-[#3B62FF]/40">
                    <span className="text-[10px] font-mono text-[#2146E8] dark:text-[#3B62FF] uppercase font-bold tracking-wider">Stage 03</span>
                    <h4 className="text-base sm:text-lg font-display font-bold text-[#101C3B] dark:text-[#F2F0EA]">Reconcile</h4>
                    <p className="text-xs sm:text-sm text-[#5A6578] dark:text-[#A7A49C] leading-relaxed font-sans">
                      Detects direct contradictions, temporal supersessions, and repeated requests.
                    </p>
                  </div>

                  <div className="space-y-2.5 p-4 sm:p-5 bg-white dark:bg-[#1B1B19] rounded-2xl border border-[#E5E3DC] dark:border-white/[0.08] shadow-sm transition-all hover:border-[#2146E8]/40 dark:hover:border-[#3B62FF]/40">
                    <span className="text-[10px] font-mono text-[#2146E8] dark:text-[#3B62FF] uppercase font-bold tracking-wider">Stage 04</span>
                    <h4 className="text-base sm:text-lg font-display font-bold text-[#101C3B] dark:text-[#F2F0EA]">Ground</h4>
                    <p className="text-xs sm:text-sm text-[#5A6578] dark:text-[#A7A49C] leading-relaxed font-sans">
                      Identifies subjective traps and formulates grounded client clarification options.
                    </p>
                  </div>

                  <div className="space-y-2.5 p-4 sm:p-5 bg-white dark:bg-[#1B1B19] rounded-2xl border border-[#E5E3DC] dark:border-white/[0.08] shadow-sm transition-all hover:border-[#2146E8]/40 dark:hover:border-[#3B62FF]/40">
                    <span className="text-[10px] font-mono text-[#2146E8] dark:text-[#3B62FF] uppercase font-bold tracking-wider">Stage 05</span>
                    <h4 className="text-base sm:text-lg font-display font-bold text-[#101C3B] dark:text-[#F2F0EA]">Act</h4>
                    <p className="text-xs sm:text-sm text-[#5A6578] dark:text-[#A7A49C] leading-relaxed font-sans">
                      Exports a decision-ready revision brief ready to paste into task trackers or Gmail compose.
                    </p>
                  </div>
                </div>
              </section>

              {/* ======================================================== */}
              {/* SECTION 04 — THE WORKING WORKBENCH                        */}
              {/* ======================================================== */}
              <section id="workspace" className="pt-4 pb-12 sm:pb-16 border-b border-[#E5E3DC] dark:border-white/[0.08] space-y-6 sm:space-y-8 scroll-mt-24">
                <div className="space-y-3">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] text-[10px] font-mono uppercase tracking-widest text-[#5A6578] dark:text-[#A7A49C] shadow-sm">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#2146E8] dark:bg-[#3B62FF]" aria-hidden="true" />
                    <span>04 / The Workspace &bull; Reconciliation Instrument</span>
                  </div>
                  <h2 className="text-3xl sm:text-5xl lg:text-6xl font-display font-bold tracking-tight text-[#101C3B] dark:text-[#F2F0EA]">
                    Reconciliation Workbench
                  </h2>
                  <p className="text-base sm:text-lg text-[#475467] dark:text-[#A7A49C] max-w-3xl font-normal leading-relaxed">
                    Test authentic feedback evaluation fixtures below or paste real client feedback to run the reconciliation pipeline.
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

              {/* ======================================================== */}
              {/* SECTION 05 — WHY THIS EXISTS (HUMAN JUDGMENT)            */}
              {/* ======================================================== */}
              <section id="philosophy" className="pt-4 pb-12 sm:pb-16 border-b border-[#E5E3DC] dark:border-white/[0.08] scroll-mt-24 space-y-10 sm:space-y-14">
                <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-[#2146E8] dark:text-[#3B62FF]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#2146E8] dark:bg-[#3B62FF]" aria-hidden="true" />
                  <span>05 / Why This Exists &bull; Human Judgment</span>
                </div>

                <div className="max-w-4xl space-y-6">
                  <h2 className="text-3xl sm:text-5xl lg:text-6xl font-display font-bold tracking-tight text-[#101C3B] dark:text-[#F2F0EA] leading-[1.08]">
                    The system doesn&rsquo;t decide what the client meant.
                    <br />
                    <span className="font-editorial italic font-normal text-[#2146E8] dark:text-[#3B62FF]">
                      It makes uncertainty visible
                    </span>{" "}
                    so the freelancer can decide.
                  </h2>
                  <p className="text-base sm:text-lg text-[#475467] dark:text-[#A7A49C] leading-relaxed font-normal max-w-3xl">
                    Standard chatbots silently guess or fabricate compromise. Client Feedback Reconciler isolates opposing directives, provides verbatim source quotes, and empowers you to confirm client intent before rework begins.
                  </p>
                </div>

                {/* Duality: System Analysis vs Human Decision */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] rounded-2xl p-6 sm:p-8 space-y-6 shadow-sm">
                    <div className="flex items-center justify-between border-b border-[#E5E3DC] dark:border-white/[0.08] pb-4">
                      <span className="text-xs font-mono uppercase tracking-wider text-[#5A6578] dark:text-[#A7A49C] font-semibold">PIPELINE ANALYSIS</span>
                      <span className="text-xs font-bold text-[#101C3B] dark:text-[#F2F0EA]">What The System Finds</span>
                    </div>
                    <ul className="space-y-4 text-xs sm:text-sm text-[#475467] dark:text-[#A7A49C] font-mono">
                      <li className="flex items-start gap-3">
                        <span className="text-[#2146E8] dark:text-[#3B62FF] mt-0.5" aria-hidden="true">&bull;</span>
                        <div>
                          <strong className="text-[#101C3B] dark:text-white font-sans block text-sm sm:text-base">Atomic Requirements</strong>
                          Normalized actionable directives stripped of conversational noise.
                        </div>
                      </li>
                      <li className="flex items-start gap-3">
                        <span className="text-[#2146E8] dark:text-[#3B62FF] mt-0.5" aria-hidden="true">&bull;</span>
                        <div>
                          <strong className="text-[#101C3B] dark:text-white font-sans block text-sm sm:text-base">Semantic Duplicates</strong>
                          Instructions repeated across different messages collapsed into single points.
                        </div>
                      </li>
                      <li className="flex items-start gap-3">
                        <span className="text-[#E7A53D] dark:text-[#F59E0B] mt-0.5" aria-hidden="true">&bull;</span>
                        <div>
                          <strong className="text-[#101C3B] dark:text-white font-sans block text-sm sm:text-base">Hard Contradictions</strong>
                          Opposing client statements that cannot both be satisfied simultaneously.
                        </div>
                      </li>
                      <li className="flex items-start gap-3">
                        <span className="text-[#2146E8] dark:text-[#3B62FF] mt-0.5" aria-hidden="true">&bull;</span>
                        <div>
                          <strong className="text-[#101C3B] dark:text-white font-sans block text-sm sm:text-base">Temporal Supersessions</strong>
                          Earlier instructions explicitly overridden by subsequent client corrections.
                        </div>
                      </li>
                    </ul>
                  </div>

                  <div className="bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] rounded-2xl p-6 sm:p-8 space-y-6 shadow-sm">
                    <div className="flex items-center justify-between border-b border-[#E5E3DC] dark:border-white/[0.08] pb-4">
                      <span className="text-xs font-mono uppercase tracking-wider text-[#2146E8] dark:text-[#3B62FF] font-semibold">HUMAN CONTROL</span>
                      <span className="text-xs font-bold text-[#101C3B] dark:text-[#F2F0EA]">What You Decide</span>
                    </div>
                    <ul className="space-y-4 text-xs sm:text-sm text-[#475467] dark:text-[#A7A49C] font-mono">
                      <li className="flex items-start gap-3">
                        <span className="text-[#2146E8] dark:text-[#3B62FF] mt-0.5" aria-hidden="true">&rarr;</span>
                        <div>
                          <strong className="text-[#101C3B] dark:text-white font-sans block text-sm sm:text-base">Which Instruction is Current</strong>
                          Confirm whether temporal supersession applies or if previous version was intentional.
                        </div>
                      </li>
                      <li className="flex items-start gap-3">
                        <span className="text-[#2146E8] dark:text-[#3B62FF] mt-0.5" aria-hidden="true">&rarr;</span>
                        <div>
                          <strong className="text-[#101C3B] dark:text-white font-sans block text-sm sm:text-base">Which Conflict to Resolve</strong>
                          Select the preferred path or prompt the client for final sign-off.
                        </div>
                      </li>
                      <li className="flex items-start gap-3">
                        <span className="text-[#2146E8] dark:text-[#3B62FF] mt-0.5" aria-hidden="true">&rarr;</span>
                        <div>
                          <strong className="text-[#101C3B] dark:text-white font-sans block text-sm sm:text-base">What Needs Clarification</strong>
                          Send back grounded, multi-choice questions instead of guessing intent.
                        </div>
                      </li>
                      <li className="flex items-start gap-3">
                        <span className="text-[#2146E8] dark:text-[#3B62FF] mt-0.5" aria-hidden="true">&rarr;</span>
                        <div>
                          <strong className="text-[#101C3B] dark:text-white font-sans block text-sm sm:text-base">Final Scope of Work</strong>
                          Approve the synthesized revision brief before starting design or code revisions.
                        </div>
                      </li>
                    </ul>
                  </div>
                </div>

                {/* Verifiable Citation Chain */}
                <div className="bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] rounded-2xl p-6 sm:p-8 space-y-6 shadow-sm">
                  <div className="text-[11px] font-mono uppercase tracking-wider text-[#5A6578] dark:text-[#A7A49C] font-bold">
                    VERIFIABLE CITATION CHAIN DEMONSTRATION
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                    <div className="bg-[#F7F6F2] dark:bg-[#111110] border border-[#E5E3DC] dark:border-white/[0.08] rounded-xl p-4 space-y-1.5">
                      <span className="text-[10px] font-mono text-[#5A6578] dark:text-[#A7A49C] block font-semibold">01 / ATOMIC DIRECTIVE</span>
                      <p className="text-xs sm:text-sm text-[#101C3B] dark:text-[#F2F0EA] font-medium">Revert CTA button to primary navy blue</p>
                    </div>

                    <div className="flex items-center justify-center font-mono text-[#5A6578] dark:text-[#A7A49C] text-xs py-2 md:py-0" aria-hidden="true">
                      <span className="md:hidden">&darr; CITED FROM &darr;</span>
                      <span className="hidden md:inline">&rarr; CITED FROM &rarr;</span>
                    </div>

                    <div className="bg-[#F7F6F2] dark:bg-[#111110] border border-[#E5E3DC] dark:border-white/[0.08] rounded-xl p-4 space-y-1.5">
                      <span className="text-[10px] font-mono text-[#2146E8] dark:text-[#3B62FF] block font-semibold">02 / VERBATIM QUOTATION</span>
                      <p className="text-xs sm:text-sm text-[#475467] dark:text-[#A7A49C] italic">&ldquo;Can we use the old navy blue for the buttons?&rdquo;</p>
                    </div>
                  </div>
                </div>
              </section>

              {/* ======================================================== */}
              {/* SECTION 06 — LIMITATIONS & BOUNDARIES                     */}
              {/* ======================================================== */}
              <section id="limitations" className="pt-4 pb-12 sm:pb-16 border-b border-[#E5E3DC] dark:border-white/[0.08] scroll-mt-24 space-y-10 sm:space-y-14">
                <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-[#2146E8] dark:text-[#3B62FF]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#2146E8] dark:bg-[#3B62FF]" aria-hidden="true" />
                  <span>06 / Limitations &bull; Architectural Boundaries</span>
                </div>

                <div className="max-w-4xl space-y-4">
                  <h2 className="text-3xl sm:text-5xl lg:text-6xl font-display font-bold tracking-tight text-[#101C3B] dark:text-[#F2F0EA] leading-tight">
                    Honest boundaries by design.
                  </h2>
                  <p className="text-base sm:text-lg text-[#475467] dark:text-[#A7A49C] leading-relaxed font-normal">
                    AI models are probabilistic inference tools, not telepathic arbiters. Client Feedback Reconciler enforces explicit boundaries to prevent silent hallucinations and safeguard your professional agency.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] rounded-2xl p-6 space-y-3.5 shadow-sm">
                    <div className="flex items-center justify-between text-xs font-mono text-[#5A6578] dark:text-[#A7A49C] border-b border-[#E5E3DC] dark:border-white/[0.08] pb-3">
                      <span className="text-[#2146E8] dark:text-[#3B62FF] font-bold">01 &bull; UNCERTAINTY EXPOSURE</span>
                      <span>INFERENCE</span>
                    </div>
                    <h3 className="text-lg font-display font-bold text-[#101C3B] dark:text-white">
                      Surfaces Friction, Never Chooses Silently
                    </h3>
                    <p className="text-xs sm:text-sm text-[#475467] dark:text-[#A7A49C] leading-relaxed font-sans">
                      When directives clash across channels, the engine flags the friction and cites exact quotes. It will never guess which client directive to prioritize behind your back.
                    </p>
                  </div>

                  <div className="bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] rounded-2xl p-6 space-y-3.5 shadow-sm">
                    <div className="flex items-center justify-between text-xs font-mono text-[#5A6578] dark:text-[#A7A49C] border-b border-[#E5E3DC] dark:border-white/[0.08] pb-3">
                      <span className="text-[#E7A53D] dark:text-[#F59E0B] font-bold">02 &bull; SUBJECTIVE GROUNDING</span>
                      <span>CLARIFICATION</span>
                    </div>
                    <h3 className="text-lg font-display font-bold text-[#101C3B] dark:text-white">
                      Questions Instead of Guesses
                    </h3>
                    <p className="text-xs sm:text-sm text-[#475467] dark:text-[#A7A49C] leading-relaxed font-sans">
                      Subjective phrases like &ldquo;make it punchier&rdquo; or &ldquo;modernize the vibe&rdquo; generate multiple-choice clarification questions to establish concrete deliverables.
                    </p>
                  </div>

                  <div className="bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] rounded-2xl p-6 space-y-3.5 shadow-sm">
                    <div className="flex items-center justify-between text-xs font-mono text-[#5A6578] dark:text-[#A7A49C] border-b border-[#E5E3DC] dark:border-white/[0.08] pb-3">
                      <span className="text-[#2146E8] dark:text-[#3B62FF] font-bold">03 &bull; HUMAN SUPERVISION</span>
                      <span>ZERO AUTONOMY</span>
                    </div>
                    <h3 className="text-lg font-display font-bold text-[#101C3B] dark:text-white">
                      No Auto-Dispatch or Tool Mutation
                    </h3>
                    <p className="text-xs sm:text-sm text-[#475467] dark:text-[#A7A49C] leading-relaxed font-sans">
                      The system does not send emails, update Jira tickets, or mutate code automatically. Every brief and clarification draft is held for human inspection before export.
                    </p>
                  </div>

                  <div className="bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] rounded-2xl p-6 space-y-3.5 shadow-sm">
                    <div className="flex items-center justify-between text-xs font-mono text-[#5A6578] dark:text-[#A7A49C] border-b border-[#E5E3DC] dark:border-white/[0.08] pb-3">
                      <span className="text-[#101C3B] dark:text-[#F2F0EA] font-bold">04 &bull; CLIENT PRIVACY</span>
                      <span>SESSION BOUNDS</span>
                    </div>
                    <h3 className="text-lg font-display font-bold text-[#101C3B] dark:text-white">
                      Client-First Ephemeral Storage
                    </h3>
                    <p className="text-xs sm:text-sm text-[#475467] dark:text-[#A7A49C] leading-relaxed font-sans">
                      No external databases or user tracking. Data stays in your browser session, with explicit Markdown export for permanent client documentation and handoffs.
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <Link
                    href="/limitations"
                    className="inline-flex items-center gap-2 text-xs sm:text-sm font-mono text-[#2146E8] dark:text-[#3B62FF] hover:underline font-semibold"
                  >
                    <span>Read full architectural boundaries documentation &rarr;</span>
                  </Link>
                </div>
              </section>

              {/* ======================================================== */}
              {/* SECTION 07 — FINAL CTA                                   */}
              {/* ======================================================== */}
              <section id="try" className="py-16 sm:py-24 text-center space-y-8 scroll-mt-24">
                <div className="max-w-3xl mx-auto space-y-4">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] text-[11px] font-mono text-[#101C3B] dark:text-[#F2F0EA] shadow-sm font-semibold">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#2146E8] dark:bg-[#3B62FF]" aria-hidden="true" />
                    <span>07 / Begin Reconciliation</span>
                  </div>
                  <h2 className="text-3xl sm:text-5xl lg:text-6xl font-display font-bold tracking-tight text-[#101C3B] dark:text-[#F2F0EA] leading-tight">
                    Ready to turn chaos into clarity?
                  </h2>
                  <p className="text-base sm:text-lg text-[#475467] dark:text-[#A7A49C] max-w-xl mx-auto leading-relaxed">
                    Test authentic feedback batches or paste your client thread directly into the reconciliation engine.
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
                  <button
                    type="button"
                    onClick={scrollToWorkspace}
                    className="inline-flex items-center gap-2 px-8 py-4 rounded-full text-sm sm:text-base font-bold text-[#101C3B] bg-[#C8F44D] hover:bg-[#B6E838] transition-all cursor-pointer shadow-xl hover:scale-105 active:scale-95 focus-ring"
                  >
                    <span>Reconcile Feedback</span>
                    <span aria-hidden="true">&uarr;</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const preset = DEMO_PRESETS[0];
                      if (preset) {
                        setRawFeedback(preset.rawFeedback);
                        setProjectContext(preset.projectContext);
                        storage.saveDraft(preset.rawFeedback, preset.projectContext).catch(() => {});
                        scrollToWorkspace();
                      }
                    }}
                    className="inline-flex items-center gap-2 px-6 py-4 rounded-full text-sm sm:text-base font-medium text-[#101C3B] dark:text-[#F2F0EA] bg-white dark:bg-[#1B1B19] hover:bg-[#FAF9F5] dark:hover:bg-[#252522] border border-[#E5E3DC] dark:border-white/[0.08] hover:border-[#2146E8]/30 dark:hover:border-[#3B62FF]/30 shadow-sm transition-all cursor-pointer focus-ring"
                  >
                    <span>Load Website Launch Fixture</span>
                  </button>
                </div>
              </section>
            </div>
          </div>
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
