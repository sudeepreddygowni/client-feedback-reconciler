"use client";

import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { animate, useMotionValue, useMotionValueEvent, useReducedMotion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowDown01Icon,
  Attachment01Icon,
  Cancel01Icon,
  File02Icon,
  Mic01Icon,
  Tick02Icon,
  SparklesIcon,
} from "@hugeicons/core-free-icons";
import {
  Volume2,
  VolumeX,
  ShieldCheck,
  Info,
  Clock,
  Zap,
  Activity,
  Command,
  AlignLeft,
  ListOrdered,
  AlertCircle,
  ExternalLink,
  X,
  Check,
} from "lucide-react";
import {
  SUPPORTED_MODELS,
  ALLOWED_MODEL_IDS,
  AllowedModelId,
  ReconciliationModel,
  DEFAULT_MODEL_ID,
  getModelById,
} from "@/lib/models";
import { AttachmentItem } from "@/lib/media/types";
import { MAX_ATTACHMENT_COUNT, MAX_AGGREGATE_ATTACHMENT_BYTES } from "@/lib/schemas/reconciliation";
import { useToast } from "@/lib/toastContext";
import { ReconciliationLifecycleStatus } from "@/lib/reconciliationTrace";
import "./reactbits/PromptBar.css";

// Vector paths for SendGlyph morph animation
const ARROW_UP = [12, 4.5, 18.5, 11, 14.25, 11, 14.25, 19.5, 9.75, 19.5, 9.75, 11, 5.5, 11];
const SQUARE = [12, 6, 18, 6, 18, 12, 18, 18, 6, 18, 6, 12, 6, 6];
const EASE_IN_OUT = [0.77, 0, 0.175, 1] as const;
const LINE_HEIGHT_PX = 22;

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const pathAt = (a: number[], b: number[], t: number) => {
  let d = "";
  for (let i = 0; i < a.length; i += 2) {
    d += `${i ? "L" : "M"}${mix(a[i], b[i], t).toFixed(2)} ${mix(a[i + 1], b[i + 1], t).toFixed(2)}`;
  }
  return `${d}Z`;
};

export interface ReconciliationWorkspaceBarProps {
  rawFeedback: string;
  onFeedbackChange: (val: string) => void;
  onSubmit: () => void;
  onClear?: () => void;
  isLoading?: boolean;
  lifecycleStatus?: ReconciliationLifecycleStatus;
  lastAnalysisDuration?: number | null;
  selectedModelId?: string;
  onModelChange?: (modelId: string) => void;
  attachments?: AttachmentItem[];
  onAttachmentsChange?: (attachments: AttachmentItem[]) => void;
  lastMeta?: {
    modelRequested?: string;
    modelUsed?: string;
    fallbackUsed?: boolean;
    durationMs?: number;
    inputChars?: number;
    outputChars?: number;
    requestId?: string;
    rateLimit?: {
      remaining: number;
      limit: number;
      windowMs: number;
    };
    tokens?: {
      promptTokens?: number;
      candidateTokens?: number;
      totalTokens?: number;
    };
    attachmentsProcessed?: number;
    attachmentsContext?: number;
  } | null;
  sessionUsage?: {
    requestCount: number;
    totalCharsProcessed: number;
    totalAttachments: number;
  };
  minChars?: number;
  maxChars?: number;
  placeholder?: string;
  id?: string;
  className?: string;
}

/**
 * SendGlyph: React Bits fluid vector morph between send arrow and stop square.
 */
function SendGlyph({
  busy,
  morphDuration = 240,
  squash = 0.12,
  tilt = 8,
}: {
  busy: boolean;
  morphDuration?: number;
  squash?: number;
  tilt?: number;
}) {
  const reduce = useReducedMotion();
  const svgRef = useRef<SVGSVGElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const dir = useRef(busy ? 1 : -1);
  const t = useMotionValue(busy ? 1 : 0);

  useEffect(() => {
    const target = busy ? 1 : 0;
    dir.current = busy ? 1 : -1;
    if (t.get() === target) return undefined;
    const controls = animate(
      t,
      target,
      reduce ? { duration: 0 } : { duration: morphDuration / 1000, ease: EASE_IN_OUT }
    );
    return () => controls.stop();
  }, [busy, morphDuration, reduce, t]);

  useMotionValueEvent(t, "change", (v: number) => {
    pathRef.current?.setAttribute("d", pathAt(ARROW_UP, SQUARE, v));
    const goo = reduce ? 0 : Math.sin(v * Math.PI);
    const sx = 1 - squash * goo;
    if (svgRef.current) {
      svgRef.current.style.transform = goo
        ? `rotate(${dir.current * tilt * goo}deg) scale(${sx}, ${1 / sx})`
        : "";
    }
  });

  return (
    <svg
      ref={svgRef}
      className="prompt-bar__glyph"
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="currentColor"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
    >
      <path ref={pathRef} d={pathAt(ARROW_UP, SQUARE, t.get())} />
    </svg>
  );
}

/**
 * ReconciliationWorkspaceBar
 * 
 * Focused, high-craft AI workspace interaction hub for the Client Feedback Reconciler.
 * 
 * Capabilities:
 * - Multiline feedback editor with character bounds & segmentation stream
 * - Native SpeechRecognition dictation with real equalizer
 * - Native SpeechSynthesis playback ("Let me hear what the client said")
 * - Multimodal file attachment workflow connected to /api/media/inspect & FFmpeg probe
 * - Real model selector connected to backend with failover tracking
 * - Real usage popover exposing session stats, rate limits, and actual Gemini token metrics
 * - Command palette (⌘+K)
 */
export function ReconciliationWorkspaceBar({
  rawFeedback,
  onFeedbackChange,
  onSubmit,
  onClear,
  isLoading = false,
  lifecycleStatus = "idle",
  lastAnalysisDuration = null,
  selectedModelId = DEFAULT_MODEL_ID,
  onModelChange,
  attachments: externalAttachments,
  onAttachmentsChange,
  lastMeta = null,
  sessionUsage = { requestCount: 0, totalCharsProcessed: 0, totalAttachments: 0 },
  minChars = 10,
  maxChars = 25000,
  placeholder = "Paste client conversation or upload supporting material…",
  id = "rawFeedbackInput",
  className = "",
}: ReconciliationWorkspaceBarProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);

  // Model & Tool states
  const [internalModelId, setInternalModelId] = useState<string>(selectedModelId);
  const activeModelId = onModelChange ? selectedModelId : internalModelId;
  const currentModel = getModelById(activeModelId);

  // Model menu anchoring, navigation & placement
  const modelContainerRef = useRef<HTMLDivElement>(null);
  const modelTriggerRef = useRef<HTMLButtonElement>(null);
  const [modelMenuOpen, setModelMenuOpen] = useState(false);
  const [modelMenuPlacement, setModelMenuPlacement] = useState<"top" | "bottom">("top");
  const [activeModelIndex, setActiveModelIndex] = useState<number>(0);

  // Telemetry popover anchoring & placement
  const usageContainerRef = useRef<HTMLDivElement>(null);
  const usageTriggerRef = useRef<HTMLButtonElement>(null);
  const [usageMenuOpen, setUsageMenuOpen] = useState(false);
  const [usageMenuPlacement, setUsageMenuPlacement] = useState<"top" | "bottom">("top");

  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [isMessageStreamView, setIsMessageStreamView] = useState(false);

  // Toast notification dispatcher for user feedback
  const { showToast } = useToast();

  // Local attachment state if not provided externally
  const [internalAttachments, setInternalAttachments] = useState<AttachmentItem[]>([]);
  const attachments = externalAttachments ?? internalAttachments;
  const updateAttachments = useCallback(
    (updater: (prev: AttachmentItem[]) => AttachmentItem[]) => {
      if (onAttachmentsChange) {
        onAttachmentsChange(updater(attachments));
      } else {
        setInternalAttachments((prev) => updater(prev));
      }
    },
    [attachments, onAttachmentsChange]
  );

  // Voice & Media states
  const [isListening, setIsListening] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [playingMessageIndex, setPlayingMessageIndex] = useState<number | null>(null);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const [isInspectingFile, setIsInspectingFile] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [elapsed, setElapsed] = useState(0.0);

  // Derived metrics from real user draft
  const charCount = rawFeedback.length;
  const wordCount = useMemo(() => {
    const trimmed = rawFeedback.trim();
    if (!trimmed) return 0;
    return trimmed.split(/\s+/).length;
  }, [rawFeedback]);

  // Segment raw feedback into discrete messages for client voice evidence
  const segmentedMessages = useMemo(() => {
    if (!rawFeedback.trim()) return [];
    // Split by double newlines or numbered lines
    const lines = rawFeedback
      .split(/\n\s*\n+/)
      .map((block) => block.trim())
      .filter((block) => block.length > 0);

    return lines.map((text, idx) => {
      // Check if speaker prefix exists (e.g. "Client:", "Sarah:", "Slack #general:")
      const speakerMatch = text.match(/^([A-Za-z0-9_\-# ]+):\s*([\s\S]+)$/);
      return {
        index: idx + 1,
        speaker: speakerMatch ? speakerMatch[1].trim() : `MESSAGE 0${idx + 1}`,
        body: speakerMatch ? speakerMatch[2].trim() : text,
        raw: text,
      };
    });
  }, [rawFeedback]);

  const isMinMet = charCount >= minChars;
  const isMaxExceeded = charCount > maxChars;
  const canSubmit = isMinMet && !isMaxExceeded && !isLoading;
  const armed = isLoading || canSubmit;

  // Real in-flight elapsed timer based on performance.now()
  useEffect(() => {
    if (!isLoading) {
      setElapsed(0.0);
      return;
    }
    const start = performance.now();
    const interval = setInterval(() => {
      const now = performance.now();
      setElapsed(+((now - start) / 1000).toFixed(1));
    }, 100);

    return () => clearInterval(interval);
  }, [isLoading]);

  // Auto-expand textarea between min 5 and max 14 lines
  useLayoutEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "0px";
    const minH = LINE_HEIGHT_PX * 5;
    const maxH = LINE_HEIGHT_PX * 14;
    const scrollH = el.scrollHeight;
    el.style.height = `${Math.max(minH, Math.min(scrollH, maxH))}px`;
    el.style.overflowY = scrollH > maxH ? "auto" : "hidden";
  }, [rawFeedback]);

  // Global Keyboard shortcuts: ⌘+K (command palette), Esc (dismiss popovers)
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setModelMenuOpen(false);
        setUsageMenuOpen(false);
        setCommandPaletteOpen(false);
      }
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, []);

  // Dedicated click-outside and Escape dismiss listener for model & telemetry popovers
  useEffect(() => {
    if (!modelMenuOpen && !usageMenuOpen) return;

    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node;
      if (
        modelMenuOpen &&
        modelContainerRef.current &&
        !modelContainerRef.current.contains(target)
      ) {
        setModelMenuOpen(false);
      }
      if (
        usageMenuOpen &&
        usageContainerRef.current &&
        !usageContainerRef.current.contains(target)
      ) {
        setUsageMenuOpen(false);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (modelMenuOpen) {
          setModelMenuOpen(false);
          modelTriggerRef.current?.focus();
        }
        if (usageMenuOpen) {
          setUsageMenuOpen(false);
          usageTriggerRef.current?.focus();
        }
      }
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [modelMenuOpen, usageMenuOpen]);

  // Lock body scroll on mobile viewports when model registry or telemetry modal is open
  useEffect(() => {
    if (!modelMenuOpen && !usageMenuOpen) return;
    if (typeof window === "undefined") return;
    const isMobile = window.innerWidth < 768;
    if (isMobile) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [modelMenuOpen, usageMenuOpen]);

  const openModelMenu = () => {
    setUsageMenuOpen(false);
    if (!modelMenuOpen) {
      if (modelTriggerRef.current) {
        const rect = modelTriggerRef.current.getBoundingClientRect();
        const spaceBelow = window.innerHeight - rect.bottom;
        if (spaceBelow < 340 && rect.top > 250) {
          setModelMenuPlacement("top");
        } else {
          setModelMenuPlacement("bottom");
        }
      }
      const idx = SUPPORTED_MODELS.findIndex((m) => m.id === currentModel.id);
      setActiveModelIndex(idx >= 0 ? idx : 0);
      setModelMenuOpen(true);
    } else {
      setModelMenuOpen(false);
    }
  };

  const openUsageMenu = () => {
    setModelMenuOpen(false);
    if (!usageMenuOpen) {
      if (usageTriggerRef.current) {
        const rect = usageTriggerRef.current.getBoundingClientRect();
        const spaceBelow = window.innerHeight - rect.bottom;
        if (spaceBelow < 380 && rect.top > 250) {
          setUsageMenuPlacement("top");
        } else {
          setUsageMenuPlacement("bottom");
        }
      }
      setUsageMenuOpen(true);
    } else {
      setUsageMenuOpen(false);
    }
  };

  const handleModelKeyDown = (e: React.KeyboardEvent) => {
    if (!modelMenuOpen) {
      if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openModelMenu();
      }
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveModelIndex((prev) => (prev + 1) % SUPPORTED_MODELS.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveModelIndex((prev) => (prev - 1 + SUPPORTED_MODELS.length) % SUPPORTED_MODELS.length);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      const selected = SUPPORTED_MODELS[activeModelIndex];
      if (selected) {
        selectModel(selected);
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      setModelMenuOpen(false);
      modelTriggerRef.current?.focus();
    } else if (e.key === "Tab") {
      setModelMenuOpen(false);
    }
  };

  // Speech cleanup on unmount
  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {}
      }
    };
  }, []);

  // Voice Dictation (SpeechRecognition)
  const toggleListening = useCallback(() => {
    if (typeof window === "undefined") return;

    if (isListening) {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
      }
      setIsListening(false);
      return;
    }

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setVoiceNotice("Browser voice input (SpeechRecognition) is not supported in this browser.");
      setTimeout(() => setVoiceNotice(null), 5000);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognitionRef.current = recognition;
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = "en-US";

      recognition.onstart = () => {
        setIsListening(true);
        setVoiceNotice(null);
      };

      recognition.onresult = (event: any) => {
        const transcript = event.results?.[0]?.[0]?.transcript;
        if (transcript) {
          const next = rawFeedback.trim()
            ? `${rawFeedback.trimEnd()}\n${transcript}`
            : transcript;
          onFeedbackChange(next);
        }
      };

      recognition.onerror = (event: any) => {
        setIsListening(false);
        if (event.error === "not-allowed") {
          setVoiceNotice("Microphone permission denied. Enable microphone access in browser settings.");
          setTimeout(() => setVoiceNotice(null), 5000);
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.start();
    } catch (err) {
      setIsListening(false);
    }
  }, [isListening, rawFeedback, onFeedbackChange]);

  // Voice Playback (SpeechSynthesis / Read Aloud)
  const toggleSpeechPlayback = useCallback(
    (textToRead?: string, messageIdx?: number) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        setVoiceNotice("Speech synthesis is not supported in this browser.");
        setTimeout(() => setVoiceNotice(null), 4000);
        return;
      }

      if (isPlayingAudio) {
        window.speechSynthesis.cancel();
        setIsPlayingAudio(false);
        setPlayingMessageIndex(null);
        return;
      }

      const target = textToRead || rawFeedback;
      if (!target.trim()) {
        setVoiceNotice("Provide client feedback to listen to it read aloud.");
        setTimeout(() => setVoiceNotice(null), 3000);
        return;
      }

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(target);
      utterance.rate = 0.95; // deliberate editorial cadence
      utterance.pitch = 1.0;

      utterance.onstart = () => {
        setIsPlayingAudio(true);
        setPlayingMessageIndex(messageIdx ?? null);
      };
      utterance.onend = () => {
        setIsPlayingAudio(false);
        setPlayingMessageIndex(null);
      };
      utterance.onerror = () => {
        setIsPlayingAudio(false);
        setPlayingMessageIndex(null);
      };

      window.speechSynthesis.speak(utterance);
    },
    [isPlayingAudio, rawFeedback]
  );

  // File Attachments with Backend Server Inspection (/api/media/inspect)
  const handleFileAttach = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    if (attachments.length + files.length > MAX_ATTACHMENT_COUNT) {
      console.warn(`[workspace] Maximum ${MAX_ATTACHMENT_COUNT} attachments allowed.`);
      showToast({
        title: "Attachment Limit Exceeded",
        description: `Maximum ${MAX_ATTACHMENT_COUNT} attachments allowed per reconciliation run.`,
        variant: "warning",
      });
      e.target.value = "";
      return;
    }

    const currentBytes = attachments.reduce((sum, a) => sum + (a.size || 0), 0);
    const newBytes = Array.from(files).reduce((sum, f) => sum + f.size, 0);
    if (currentBytes + newBytes > MAX_AGGREGATE_ATTACHMENT_BYTES) {
      console.warn("[workspace] Total attachments exceed 25 MB aggregate limit.");
      showToast({
        title: "Attachment Size Limit Exceeded",
        description: "Total attachments must not exceed 25 MB aggregate limit.",
        variant: "warning",
      });
      e.target.value = "";
      return;
    }

    setIsInspectingFile(true);

    for (const file of Array.from(files)) {
      if (file.size > 25 * 1024 * 1024) {
        showToast({
          title: "File Too Large",
          description: `"${file.name}" exceeds the 25 MB individual limit.`,
          variant: "warning",
        });
        continue;
      }

      try {
        const formData = new FormData();
        formData.append("file", file);

        const res = await fetch("/api/media/inspect", {
          method: "POST",
          body: formData,
        });

        if (res.ok) {
          const data = await res.json();
          if (data.attachment) {
            updateAttachments((prev) => [...prev, data.attachment]);

            // If usable text was extracted (e.g. from .txt or .md), append into feedback draft
            if (data.usableText && data.usableText.trim()) {
              const separator = `\n\n--- [Attachment: ${file.name}] ---\n`;
              onFeedbackChange(
                rawFeedback.trim()
                  ? `${rawFeedback.trimEnd()}${separator}${data.usableText.trim()}`
                  : data.usableText.trim()
              );
            }
          }
        } else {
          const errData = await res.json().catch(() => ({}));
          showToast({
            title: "Upload Rejected",
            description: errData.error || `Could not inspect "${file.name}".`,
            variant: "error",
          });
        }
      } catch (err) {
        console.warn("[workspace] File inspection failed:", err);
        showToast({
          title: "Inspection Failed",
          description: `Network error inspecting "${file.name}".`,
          variant: "error",
        });
      }
    }

    setIsInspectingFile(false);
    e.target.value = "";
  };

  const removeAttachment = (id: string) => {
    updateAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  const selectModel = (model: ReconciliationModel) => {
    if (onModelChange) {
      onModelChange(model.id);
    } else {
      setInternalModelId(model.id);
    }
    setModelMenuOpen(false);
    modelTriggerRef.current?.focus();
  };

  // Keyboard shortcut within textarea: Cmd+Enter submits
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (canSubmit) onSubmit();
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div
      ref={rootRef}
      className={`prompt-bar relative w-full transition-all ${className}`}
      data-busy={isLoading ? "" : undefined}
      style={
        {
          "--pb-radius": "12px",
        } as React.CSSProperties
      }
    >
      {/* Hidden file input for attachment upload */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".txt,.md,.json,.csv,.pdf,.png,.jpg,.jpeg,.webp,.mp3,.wav,.m4a"
        onChange={handleFileAttach}
        className="hidden"
        aria-hidden="true"
      />

      {/* 1. Command Palette Modal (⌘+K) */}
      {commandPaletteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-24 px-4 bg-black/60 backdrop-blur-sm animate-fadeIn"
          onClick={() => setCommandPaletteOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-[#12141a] border border-white/[0.1] rounded-xl shadow-2xl overflow-hidden text-xs font-mono"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Workspace Command Palette"
          >
            <div className="p-3 border-b border-white/[0.08] flex items-center justify-between text-zinc-400">
              <span className="flex items-center gap-1.5 font-semibold text-zinc-200">
                <Command className="w-3.5 h-3.5 text-emerald-400" />
                <span>WORKSPACE ACTIONS</span>
              </span>
              <kbd className="px-1.5 py-0.5 rounded bg-zinc-800 text-[10px] text-zinc-400 border border-white/[0.06]">
                Esc
              </kbd>
            </div>
            <div className="p-2 space-y-1">
              <button
                type="button"
                disabled={!canSubmit}
                onClick={() => {
                  setCommandPaletteOpen(false);
                  if (canSubmit) onSubmit();
                }}
                className="w-full text-left px-3 py-2 rounded-lg hover:bg-white/[0.06] text-zinc-200 flex items-center justify-between disabled:opacity-40 cursor-pointer"
              >
                <span>Reconcile Feedback</span>
                <kbd className="text-[10px] text-zinc-500">⌘+Enter</kbd>
              </button>
              <button
                type="button"
                onClick={() => {
                  setCommandPaletteOpen(false);
                  toggleListening();
                }}
                className="w-full text-left px-3 py-2 rounded-lg hover:bg-white/[0.06] text-zinc-200 flex items-center justify-between cursor-pointer"
              >
                <span>Toggle Voice Dictation</span>
                <span className="text-[10px] text-zinc-500">{isListening ? "Stop" : "Mic"}</span>
              </button>
              <button
                type="button"
                disabled={charCount === 0}
                onClick={() => {
                  setCommandPaletteOpen(false);
                  toggleSpeechPlayback();
                }}
                className="w-full text-left px-3 py-2 rounded-lg hover:bg-white/[0.06] text-zinc-200 flex items-center justify-between disabled:opacity-40 cursor-pointer"
              >
                <span>Read Feedback Aloud</span>
                <span className="text-[10px] text-zinc-500">{isPlayingAudio ? "Stop" : "Play"}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setCommandPaletteOpen(false);
                  fileInputRef.current?.click();
                }}
                className="w-full text-left px-3 py-2 rounded-lg hover:bg-white/[0.06] text-zinc-200 flex items-center justify-between cursor-pointer"
              >
                <span>Attach Files & References</span>
                <span className="text-[10px] text-zinc-500">Upload</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setCommandPaletteOpen(false);
                  setIsMessageStreamView((v) => !v);
                }}
                className="w-full text-left px-3 py-2 rounded-lg hover:bg-white/[0.06] text-zinc-200 flex items-center justify-between cursor-pointer"
              >
                <span>Toggle Message Stream View</span>
                <span className="text-[10px] text-zinc-500">{isMessageStreamView ? "Raw" : "Stream"}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setCommandPaletteOpen(false);
                  setUsageMenuOpen(true);
                }}
                className="w-full text-left px-3 py-2 rounded-lg hover:bg-white/[0.06] text-zinc-200 flex items-center justify-between cursor-pointer"
              >
                <span>View Real Usage & Rate Limits</span>
                <span className="text-[10px] text-zinc-500">Telemetry</span>
              </button>
              {onClear && charCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setCommandPaletteOpen(false);
                    onClear();
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-rose-500/10 text-rose-300 flex items-center justify-between cursor-pointer"
                >
                  <span>Clear Raw Feedback</span>
                  <span className="text-[10px] text-rose-400">Reset</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Field Container */}
      <div
        className="prompt-bar__field bg-[#0c0e12] border border-white/[0.08] focus-within:border-emerald-500/50 rounded-xl transition-all shadow-inner"
        role="presentation"
        onClick={() => inputRef.current?.focus()}
      >
        {/* Workspace Mode Bar (Raw vs Message Stream Toggle + Prompt guidance) */}
        <div className="flex items-center justify-between px-3.5 py-2 border-b border-white/[0.05] text-[11px] font-mono text-zinc-400">
          <span className="hidden sm:inline truncate max-w-[260px] sm:max-w-none text-zinc-500 font-sans">
            Paste client conversation or upload supporting material.
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsMessageStreamView(false);
              }}
              className={`px-2 py-0.5 rounded text-[10px] transition-colors cursor-pointer ${
                !isMessageStreamView
                  ? "bg-[#181a20] text-zinc-100 border border-white/[0.08]"
                  : "text-zinc-500 hover:text-zinc-300"
              }`}
              title="Standard unstructured editor"
            >
              Raw Editor
            </button>
            <button
              type="button"
              disabled={segmentedMessages.length === 0}
              onClick={(e) => {
                e.stopPropagation();
                setIsMessageStreamView(true);
              }}
              className={`px-2 py-0.5 rounded text-[10px] transition-colors cursor-pointer flex items-center gap-1 ${
                isMessageStreamView
                  ? "bg-[#181a20] text-emerald-300 border border-emerald-500/30"
                  : "text-zinc-500 hover:text-zinc-300 disabled:opacity-40"
              }`}
              title="View discrete client messages"
            >
              <ListOrdered className="w-3 h-3" />
              <span>Message Stream ({segmentedMessages.length})</span>
            </button>
          </div>
        </div>

        {/* Attachment Chips Header */}
        {attachments.length > 0 && (
          <div className="prompt-bar__chips px-3 pt-2.5 flex flex-wrap gap-2">
            {attachments.map((file) => (
              <span
                key={file.id}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono bg-[#16181e] border border-white/[0.08] text-zinc-300"
              >
                <HugeiconsIcon icon={File02Icon} size={12} className="text-zinc-400 shrink-0" />
                <span className="truncate max-w-[150px] font-medium">{file.name}</span>
                <span className="text-[10px] text-zinc-500">({formatFileSize(file.size)})</span>

                {file.status === "processed" ? (
                  <span
                    className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 uppercase"
                    title={file.statusMessage || "Processed: Extracted into reconciliation payload"}
                  >
                    ✓ Processed
                  </span>
                ) : file.status === "context_only" ? (
                  <span
                    className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20 uppercase"
                    title={file.statusMessage || "Context only: Preserved for human review; AI vision not applied"}
                  >
                    ○ Context Only
                  </span>
                ) : (
                  <span
                    className="text-[9px] px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-300 border border-rose-500/20 uppercase"
                    title={file.statusMessage || "Unsupported file format"}
                  >
                    ✕ Unsupported
                  </span>
                )}

                <button
                  type="button"
                  aria-label={`Remove ${file.name}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    removeAttachment(file.id);
                  }}
                  className="hover:text-rose-400 text-zinc-500 ml-0.5 cursor-pointer"
                >
                  <HugeiconsIcon icon={Cancel01Icon} size={10} />
                </button>
              </span>
            ))}
          </div>
        )}

        {/* Message Stream Preview View vs Raw Textarea Editor */}
        {isMessageStreamView ? (
          <div className="px-4 py-3 max-h-[320px] overflow-y-auto space-y-2.5">
            {segmentedMessages.map((msg) => (
              <div
                key={msg.index}
                className="bg-[#101217] border border-white/[0.06] rounded-lg p-3 text-xs space-y-1.5"
              >
                <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400">
                  <span className="text-emerald-400 font-semibold uppercase">{msg.speaker}</span>
                  <button
                    type="button"
                    onClick={() => toggleSpeechPlayback(msg.body, msg.index)}
                    className="hover:text-zinc-200 text-zinc-400 flex items-center gap-1 cursor-pointer"
                    title="Listen to this message"
                  >
                    {isPlayingAudio && playingMessageIndex === msg.index ? (
                      <VolumeX className="w-3 h-3 text-emerald-400" />
                    ) : (
                      <Volume2 className="w-3 h-3" />
                    )}
                    <span>{isPlayingAudio && playingMessageIndex === msg.index ? "Stop" : "Listen"}</span>
                  </button>
                </div>
                <p className="text-zinc-200 font-sans leading-relaxed whitespace-pre-wrap">{msg.body}</p>
              </div>
            ))}
          </div>
        ) : (
          <textarea
            ref={inputRef}
            id={id}
            className="prompt-bar__input w-full bg-transparent px-4 py-3 text-sm text-[#101C3B] placeholder-[#94A3B8] resize-none outline-none font-sans"
            rows={5}
            value={rawFeedback}
            disabled={isLoading}
            placeholder={isListening ? "Browser voice input active… speak client directives now" : placeholder}
            aria-label="Raw Client Feedback Input"
            aria-describedby="feedback-helper-text"
            aria-required={true}
            aria-invalid={!isMinMet && charCount > 0}
            onChange={(e) => onFeedbackChange(e.target.value)}
            onKeyDown={handleKeyDown}
          />
        )}

        {/* Inline Feedback Notification Banner */}
        {voiceNotice && (
          <div
            role="status"
            aria-live="polite"
            className="mx-4 mb-2 p-2 rounded-lg bg-zinc-900/95 border border-amber-500/30 text-amber-300 text-xs flex items-center gap-2 font-mono"
          >
            <Info className="w-3.5 h-3.5 shrink-0" />
            <span>{voiceNotice}</span>
          </div>
        )}

        {/* Interactive Bottom Toolbar */}
        <div className="prompt-bar__bar flex flex-col md:flex-row md:items-center justify-between px-3 pb-3 pt-1 border-t border-white/[0.04] gap-2.5">
          {/* Mobile Row 1 & Desktop Left Group (Model Selector & Mobile Send) */}
          <div className="flex items-center justify-between gap-2 w-full md:w-auto">
            {/* Group 1: Model Configuration Selector (anchored to trigger, targets backend) */}
            <div className="relative flex-1 md:flex-none" ref={modelContainerRef}>
              <button
                ref={modelTriggerRef}
                type="button"
                id="model-selector-trigger"
                aria-haspopup="listbox"
                aria-expanded={modelMenuOpen}
                aria-controls="model-selector-listbox"
                aria-label={`Target AI Model: ${currentModel.displayName}. Status: ${currentModel.statusLabel}. Click or press Enter to change.`}
                onClick={openModelMenu}
                onKeyDown={handleModelKeyDown}
                className="prompt-bar__pick w-full md:w-auto min-h-[44px] md:min-h-0 inline-flex items-center justify-between md:justify-start gap-2 px-3 py-2 md:px-2.5 md:py-1 rounded-lg text-xs font-mono bg-[#14161c] border border-white/[0.08] hover:border-white/[0.14] text-zinc-200 transition cursor-pointer focus:outline-none focus:ring-1 focus:ring-emerald-500/50"
              >
                <span className="flex items-center gap-2 min-w-0 truncate">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      currentModel.status === "verified" ? "bg-emerald-400" : "bg-amber-400"
                    }`}
                    aria-hidden="true"
                  />
                  <span className="truncate">{currentModel.displayName}</span>
                </span>
                <HugeiconsIcon
                  icon={ArrowDown01Icon}
                  size={12}
                  strokeWidth={2.4}
                  className={`text-zinc-500 shrink-0 transition-transform duration-150 ${modelMenuOpen ? "rotate-180" : ""}`}
                />
              </button>

              {/* Anchored Model Selection Dropdown on desktop / Dedicated Modal Sheet on mobile */}
              {modelMenuOpen && (
                <>
                  {/* Backdrop on mobile */}
                  <div
                    className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs sm:hidden"
                    onClick={() => setModelMenuOpen(false)}
                    aria-hidden="true"
                  />
                  <div
                    id="model-selector-listbox"
                    role="listbox"
                    aria-label="Authoritative Gemini Models"
                    aria-activedescendant={`model-opt-${SUPPORTED_MODELS[activeModelIndex]?.id}`}
                    tabIndex={-1}
                    className={`fixed inset-x-3 bottom-3 top-auto z-50 sm:fixed-none sm:absolute ${
                      modelMenuPlacement === "bottom" ? "sm:top-full sm:mt-2" : "sm:bottom-full sm:mb-2"
                    } sm:left-0 sm:inset-auto w-auto sm:w-[360px] max-w-[calc(100vw-24px)] bg-[#12141a] border border-white/[0.14] rounded-2xl sm:rounded-xl shadow-2xl overflow-hidden font-mono text-xs max-h-[85dvh] sm:max-h-[460px] flex flex-col`}
                  >
                    <div className="px-3.5 py-2.5 border-b border-white/[0.08] bg-[#0f1115] text-[10px] text-zinc-400 flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 font-semibold uppercase tracking-wider text-zinc-200">
                          <span>Gemini Model Registry</span>
                          <span className="text-emerald-400 text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20">
                            Failover Active
                          </span>
                        </div>
                        <p className="text-zinc-400 mt-1 font-sans text-[11px] leading-relaxed">
                          Authoritative server registry. Manual selection targets Attempt #1 with automated failover.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setModelMenuOpen(false)}
                        className="p-1 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.08] transition shrink-0 min-h-[36px] min-w-[36px] flex items-center justify-center cursor-pointer"
                        aria-label="Close Gemini Model Registry"
                      >
                        <X className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="p-2 overflow-y-auto overscroll-contain flex-1 space-y-2 max-h-[calc(85dvh-120px)] sm:max-h-[340px]">
                      {SUPPORTED_MODELS.map((m, idx) => {
                        const isSelected = m.id === currentModel.id;
                        const isFocused = idx === activeModelIndex;
                        return (
                          <button
                            key={m.id}
                            id={`model-opt-${m.id}`}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            onClick={() => selectModel(m)}
                            onMouseEnter={() => setActiveModelIndex(idx)}
                            className={`w-full text-left p-3 rounded-xl transition-colors flex flex-col gap-1.5 cursor-pointer focus:outline-none min-h-[44px] ${
                              isSelected
                                ? "bg-emerald-500/15 text-zinc-100 border border-emerald-500/35 shadow-sm"
                                : isFocused
                                ? "bg-white/[0.06] text-zinc-200 border border-white/[0.1]"
                                : "hover:bg-white/[0.04] text-zinc-300 border border-transparent"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-zinc-100 text-xs sm:text-[13px] flex items-center gap-1.5 flex-wrap">
                                <span>{m.displayName}</span>
                                {m.id === DEFAULT_MODEL_ID && (
                                  <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-zinc-800 text-zinc-300 border border-white/[0.08]">
                                    Default
                                  </span>
                                )}
                              </span>
                              {isSelected && (
                                <span className="text-emerald-400 shrink-0">
                                  <Check className="w-4 h-4" aria-hidden="true" />
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span
                                className={`text-[9px] font-mono px-2 py-0.5 rounded uppercase tracking-wider font-medium ${
                                  m.status === "verified"
                                    ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/25"
                                    : "bg-amber-500/15 text-amber-300 border border-amber-500/25"
                                }`}
                              >
                                {m.statusLabel}
                              </span>
                            </div>
                            <div className="text-[10px] text-zinc-400 font-mono break-all bg-black/40 px-2 py-1 rounded border border-white/[0.05]">
                              ID: {m.id}
                            </div>
                            <p className="text-[11px] text-zinc-300 font-sans leading-relaxed break-words">
                              {m.description}
                            </p>
                            <div className="text-[10px] text-zinc-500 font-sans italic border-t border-white/[0.04] pt-1.5 leading-snug break-words">
                              {m.verificationEvidence}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {lastMeta?.fallbackUsed && (
                      <div className="px-3 py-2 bg-amber-500/10 border-t border-amber-500/20 text-[10px] font-mono text-amber-300 flex items-start gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-400" />
                        <span>
                          Notice: Previous request requested <strong className="text-zinc-200">{lastMeta.modelRequested}</strong> but completed via fallback candidate <strong className="text-emerald-300">{lastMeta.modelUsed}</strong>.
                        </span>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Mobile Primary Action Button (< 768px) */}
            <div className="flex md:hidden items-center shrink-0">
              <button
                type="button"
                className="prompt-bar__send min-h-[44px] min-w-[44px]"
                disabled={!armed}
                aria-label={isLoading ? "Reconciliation in flight" : "Reconcile feedback"}
                data-armed={armed ? "" : undefined}
                data-pressed={pressed ? "" : undefined}
                onPointerDown={() => setPressed(true)}
                onPointerUp={() => setPressed(false)}
                onPointerCancel={() => setPressed(false)}
                onClick={() => {
                  if (canSubmit) onSubmit();
                }}
              >
                <SendGlyph busy={isLoading} morphDuration={240} squash={0.12} tilt={8} />
              </button>
            </div>
          </div>

          {/* Mobile Row 2 / Desktop Center Tools: Group 2 (Input/Media) + Group 3 (Telemetry) */}
          <div className="flex items-center justify-between gap-2 w-full md:w-auto">
            {/* Group 2: Media & Voice Input Tools */}
            <div className="flex items-center gap-1.5 md:gap-2">
              {/* 1. File Attachment Tool */}
              <button
                type="button"
                className="prompt-bar__tool min-h-[40px] min-w-[40px] md:min-h-0 md:min-w-0 p-2 md:p-1.5 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.06] transition cursor-pointer flex items-center justify-center"
                aria-label="Attach supporting file or media"
                title="Attach text file (.txt, .md, .json) or client reference (.png, .jpg, .pdf, .mp3)"
                disabled={isInspectingFile}
                onClick={() => fileInputRef.current?.click()}
              >
                {isInspectingFile ? (
                  <div className="w-3.5 h-3.5 border-2 border-zinc-400 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <HugeiconsIcon icon={Attachment01Icon} size={16} strokeWidth={2} />
                )}
              </button>

              {/* 2. Voice Input (Browser SpeechRecognition) */}
              <button
                type="button"
                className={`prompt-bar__tool min-h-[40px] min-w-[40px] md:min-h-0 md:min-w-0 p-2 md:p-1.5 rounded-lg transition cursor-pointer flex items-center justify-center ${
                  isListening
                    ? "bg-rose-500/20 text-rose-300 border border-rose-500/30"
                    : "text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.06]"
                }`}
                aria-label={isListening ? "Stop browser voice input" : "Start browser voice input"}
                aria-pressed={isListening}
                title={isListening ? "Browser voice input active... click to stop" : "Browser voice input (SpeechRecognition)"}
                onClick={toggleListening}
              >
                {isListening ? (
                  <span className="prompt-bar__eq" aria-hidden="true">
                    <i /><i /><i />
                  </span>
                ) : (
                  <HugeiconsIcon icon={Mic01Icon} size={15} strokeWidth={2} />
                )}
              </button>

              {/* 3. Voice Playback ("Let Me Hear What the Client Said") */}
              <button
                type="button"
                className={`prompt-bar__tool min-h-[40px] min-w-[40px] md:min-h-0 md:min-w-0 p-2 md:p-1.5 rounded-lg transition cursor-pointer flex items-center justify-center ${
                  isPlayingAudio && playingMessageIndex === null
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                    : "text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.06]"
                }`}
                aria-label={isPlayingAudio ? "Stop reading feedback aloud" : "Read feedback aloud for auditory review"}
                aria-pressed={isPlayingAudio}
                title={isPlayingAudio ? "Reading aloud... click to stop" : "Read feedback aloud (SpeechSynthesis)"}
                disabled={charCount === 0}
                onClick={() => toggleSpeechPlayback()}
              >
                {isPlayingAudio && playingMessageIndex === null ? (
                  <span className="prompt-bar__eq" aria-hidden="true">
                    <i /><i /><i />
                  </span>
                ) : (
                  <Volume2 className="w-3.5 h-3.5" />
                )}
              </button>
            </div>

            {/* Group 3: Usage & Quota Popover Toggle */}
            <div className="relative inline-block" ref={usageContainerRef}>
              <button
                ref={usageTriggerRef}
                type="button"
                id="telemetry-trigger"
                aria-haspopup="dialog"
                aria-expanded={usageMenuOpen}
                aria-controls="telemetry-popover"
                aria-label={`Application limits and runtime telemetry. Remaining: ${
                  lastMeta?.rateLimit ? lastMeta.rateLimit.remaining : 15
                } of 15 requests per minute.`}
                onClick={openUsageMenu}
                className="min-h-[40px] md:min-h-0 inline-flex items-center gap-1.5 px-3 py-1.5 md:px-2 md:py-1 rounded-lg text-xs md:text-[10px] font-mono text-zinc-300 hover:text-zinc-100 bg-[#14161c] border border-white/[0.08] hover:border-white/[0.14] transition cursor-pointer focus:outline-none focus:ring-1 focus:ring-emerald-500/50"
                title="Inspect rate limits, live token usage, and session totals"
              >
                <Activity className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="hidden xs:inline sm:inline">
                  {lastMeta?.rateLimit ? `${lastMeta.rateLimit.remaining}/15 req/min` : "15 req/min"}
                </span>
                <span className="text-zinc-500 hidden xs:inline sm:inline">•</span>
                <span>Telemetry</span>
              </button>

              {/* Anchored Telemetry Dialog on desktop / Bottom Sheet on mobile */}
              {usageMenuOpen && (
                <>
                  {/* Backdrop on mobile */}
                  <div
                    className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs sm:hidden"
                    onClick={() => setUsageMenuOpen(false)}
                    aria-hidden="true"
                  />
                  <div
                    id="telemetry-popover"
                    role="dialog"
                    aria-label="Operational Limits and Telemetry"
                    aria-modal="false"
                    className={`fixed inset-x-3 bottom-3 top-auto z-50 sm:fixed-none sm:absolute ${
                      usageMenuPlacement === "bottom" ? "sm:top-full sm:mt-2" : "sm:bottom-full sm:mb-2"
                    } sm:inset-auto sm:right-0 w-auto sm:w-[380px] max-w-[calc(100vw-24px)] bg-[#12141a] border border-white/[0.14] rounded-2xl sm:rounded-xl shadow-2xl overflow-hidden font-mono text-xs max-h-[85dvh] sm:max-h-[500px] overflow-y-auto flex flex-col`}
                  >
                    {/* Header */}
                    <div className="px-3.5 py-2.5 border-b border-white/[0.08] bg-[#0f1115] flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-1.5 font-semibold uppercase tracking-wider text-zinc-200 text-xs">
                          <Zap className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Operational Telemetry</span>
                        </div>
                        <p className="text-zinc-500 text-[10px] font-sans mt-0.5">
                          Truthful server boundaries & live request metrics
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setUsageMenuOpen(false)}
                        className="text-zinc-400 hover:text-zinc-200 p-1.5 rounded-lg hover:bg-white/[0.06] cursor-pointer min-h-[36px] min-w-[36px] flex items-center justify-center"
                        aria-label="Close telemetry dialog"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="p-3.5 space-y-3 font-mono text-[11px] overflow-y-auto flex-1">
                      {/* Section 1: Server-side Rate Limit */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-zinc-400 font-semibold">
                          <span>Rate Limiting (Sliding Window)</span>
                          <span className="text-emerald-400 font-normal text-[9px] px-1.5 py-0.2 rounded bg-emerald-500/10 border border-emerald-500/20">
                            Server Process
                          </span>
                        </div>
                        <div className="bg-[#101217] p-2.5 rounded-lg border border-white/[0.05] space-y-1.5 text-[10px]">
                          <div className="flex justify-between items-center text-zinc-300">
                            <span className="text-zinc-400">Enforced Ceiling:</span>
                            <span className="font-semibold text-zinc-200">15 req / min / IP</span>
                          </div>
                          <div className="flex justify-between items-center text-zinc-300">
                            <span className="text-zinc-400">Remaining Quota:</span>
                            <span className="font-semibold text-emerald-400">
                              {lastMeta?.rateLimit ? `${lastMeta.rateLimit.remaining} / 15 remaining` : "15 / 15 remaining (clean window)"}
                            </span>
                          </div>
                          <div className="flex justify-between items-center text-zinc-300">
                            <span className="text-zinc-400">Window Type:</span>
                            <span className="text-zinc-300">60-second sliding window</span>
                          </div>
                          <p className="text-[9px] text-zinc-500 font-sans pt-1 border-t border-white/[0.04] leading-relaxed">
                            Enforced per client IP by an in-memory sliding-window limiter on the server instance. Quota restores automatically 60s after each call.
                          </p>
                        </div>
                      </div>

                      {/* Section 2: Browser Session Totals */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-zinc-400 font-semibold">
                          <span>Browser Session Totals</span>
                          <span className="text-zinc-500 font-normal text-[9px]">Local Lifetime</span>
                        </div>
                        <div className="grid grid-cols-3 gap-2 bg-[#101217] p-2.5 rounded-lg border border-white/[0.05]">
                          <div>
                            <div className="text-zinc-500 text-[9px] uppercase">Requests</div>
                            <div className="text-zinc-100 font-semibold text-xs mt-0.5">{sessionUsage.requestCount}</div>
                          </div>
                          <div>
                            <div className="text-zinc-500 text-[9px] uppercase">Chars In</div>
                            <div className="text-zinc-100 font-semibold text-xs mt-0.5">{sessionUsage.totalCharsProcessed.toLocaleString()}</div>
                          </div>
                          <div>
                            <div className="text-zinc-500 text-[9px] uppercase">Files</div>
                            <div className="text-zinc-100 font-semibold text-xs mt-0.5">{sessionUsage.totalAttachments}</div>
                          </div>
                        </div>
                      </div>

                      {/* Section 3: Last Request Inference Telemetry */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-zinc-400 font-semibold">
                          <span>Last Reconciliation Inference</span>
                          <span className="text-zinc-500 font-normal text-[9px]">Real Telemetry</span>
                        </div>
                        <div className="bg-[#101217] p-2.5 rounded-lg border border-white/[0.05] space-y-1.5 text-[10px]">
                          <div className="flex justify-between items-center text-zinc-300">
                            <span className="text-zinc-400">Requested Model:</span>
                            <span className="text-zinc-200">{lastMeta?.modelRequested ?? "—"}</span>
                          </div>
                          <div className="flex justify-between items-center text-zinc-300">
                            <span className="text-zinc-400">Model Answered:</span>
                            <span className="text-emerald-300 font-medium">{lastMeta?.modelUsed ?? "—"}</span>
                          </div>
                          <div className="flex justify-between items-center text-zinc-300">
                            <span className="text-zinc-400">Failover Occurred:</span>
                            <span className={lastMeta?.fallbackUsed ? "text-amber-400 font-semibold" : "text-zinc-300"}>
                              {lastMeta?.fallbackUsed ? "Yes (Fallback Candidate)" : lastMeta?.modelUsed ? "No (Primary Succeeded)" : "—"}
                            </span>
                          </div>
                          <div className="flex justify-between items-center text-zinc-300">
                            <span className="text-zinc-400">Total Latency:</span>
                            <span className="text-zinc-200">{lastMeta?.durationMs !== undefined ? `${lastMeta.durationMs}ms` : "—"}</span>
                          </div>

                          {/* Token counts */}
                          <div className="border-t border-white/[0.04] pt-1.5 space-y-1">
                            <div className="flex justify-between items-center text-zinc-300">
                              <span className="text-zinc-400">Prompt Tokens:</span>
                              <span className="text-zinc-200">
                                {lastMeta?.tokens?.promptTokens !== undefined ? lastMeta.tokens.promptTokens.toLocaleString() : "Not available"}
                              </span>
                            </div>
                            <div className="flex justify-between items-center text-zinc-300">
                              <span className="text-zinc-400">Candidate Tokens:</span>
                              <span className="text-zinc-200">
                                {lastMeta?.tokens?.candidateTokens !== undefined ? lastMeta.tokens.candidateTokens.toLocaleString() : "Not available"}
                              </span>
                            </div>
                            <div className="flex justify-between items-center text-zinc-300 font-semibold text-emerald-300 pt-0.5">
                              <span>Total Tokens:</span>
                              <span>
                                {lastMeta?.tokens?.totalTokens !== undefined ? lastMeta.tokens.totalTokens.toLocaleString() : "Not available"}
                              </span>
                            </div>
                          </div>
                          <p className="text-[9px] text-zinc-500 font-sans pt-1 leading-relaxed">
                            * Exact token counts from Google Gemini usageMetadata. Not estimated.
                          </p>
                        </div>
                      </div>

                      {/* Section 4: System Constraints */}
                      <div className="space-y-1.5">
                        <span className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold">Operational Guardrails</span>
                        <div className="bg-[#101217] p-2 rounded-lg border border-white/[0.05] grid grid-cols-2 gap-2 text-[10px] text-zinc-400">
                          <div>Max Payload: <span className="text-zinc-200">25,000 chars</span></div>
                          <div>Max Attachments: <span className="text-zinc-200">10 files (25 MB)</span></div>
                          <div>Primary Budget: <span className="text-zinc-200">14,000ms</span></div>
                          <div>Total Budget: <span className="text-zinc-200">26,500ms</span></div>
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Real Status / Live Lifecycle Info (Wrapped cleanly below toolbar rows on mobile, inline on desktop) */}
          <div id="feedback-helper-text" className="text-[11px] font-mono text-zinc-400 w-full md:w-auto flex items-center gap-2 flex-wrap pt-0.5">
            {isLoading ? (
              <span className="text-emerald-400 font-medium flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" aria-hidden="true" />
                <span>
                  {lifecycleStatus === "analyzing"
                    ? "Analyzing client feedback…"
                    : lifecycleStatus === "processing"
                    ? "Processing response payload…"
                    : "Preparing revision brief…"}
                </span>
                <span className="text-zinc-500 font-semibold">({elapsed.toFixed(1)}s)</span>
              </span>
            ) : charCount === 0 ? (
              <span className="text-zinc-500">Separate distinct client messages with newlines</span>
            ) : !isMinMet ? (
              <span className="text-amber-400">Min 10 chars ({charCount}/10)</span>
            ) : isMaxExceeded ? (
              <span className="text-rose-400">Exceeds 25,000 char limit</span>
            ) : (
              <span className="text-zinc-400 flex items-center gap-1.5 flex-wrap">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" aria-hidden="true" />
                <span>Ready to reconcile</span>
                {wordCount > 0 && <span className="text-zinc-600">&bull; {wordCount} words</span>}
                {lastAnalysisDuration && (
                  <span className="text-zinc-500">&bull; Last: {lastAnalysisDuration}s</span>
                )}
              </span>
            )}
          </div>

          {/* Desktop Right Action Group (⌘K, shortcut hint, Send Button) */}
          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            {/* Command Palette Trigger */}
            <button
              type="button"
              onClick={() => setCommandPaletteOpen(true)}
              className="p-1 rounded text-zinc-500 hover:text-zinc-300 inline-flex transition cursor-pointer"
              title="Open Command Palette (⌘+K)"
              aria-label="Open Command Palette"
            >
              <kbd className="px-1.5 py-0.5 rounded bg-zinc-800 text-[10px] text-zinc-400 border border-white/[0.08] flex items-center gap-0.5">
                <Command className="w-2.5 h-2.5" />
                <span>K</span>
              </kbd>
            </button>

            {/* Keyboard shortcut hint */}
            {canSubmit && (
              <span className="text-zinc-500 inline-flex items-center gap-1 font-mono text-[10px]">
                <kbd className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 border border-white/[0.08]">
                  ⌘+Enter
                </kbd>
              </span>
            )}

            {/* Send / Stop Glyph Action Button */}
            <button
              type="button"
              className="prompt-bar__send"
              disabled={!armed}
              aria-label={isLoading ? "Reconciliation in flight" : "Reconcile feedback"}
              data-armed={armed ? "" : undefined}
              data-pressed={pressed ? "" : undefined}
              onPointerDown={() => setPressed(true)}
              onPointerUp={() => setPressed(false)}
              onPointerCancel={() => setPressed(false)}
              onClick={() => {
                if (canSubmit) onSubmit();
              }}
            >
              <SendGlyph busy={isLoading} morphDuration={240} squash={0.12} tilt={8} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ReconciliationWorkspaceBar;
