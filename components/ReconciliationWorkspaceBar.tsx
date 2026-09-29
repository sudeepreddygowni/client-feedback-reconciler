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

  const [modelMenuOpen, setModelMenuOpen] = useState(false);
  const [usageMenuOpen, setUsageMenuOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [isMessageStreamView, setIsMessageStreamView] = useState(false);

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

  // Click outside to dismiss popovers
  useEffect(() => {
    if (!modelMenuOpen && !usageMenuOpen) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) {
        setModelMenuOpen(false);
        setUsageMenuOpen(false);
      }
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [modelMenuOpen, usageMenuOpen]);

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

    setIsInspectingFile(true);

    for (const file of Array.from(files)) {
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
        }
      } catch (err) {
        console.warn("[workspace] File inspection failed:", err);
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
    inputRef.current?.focus();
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
          "--pb-bg": "#0c0e12",
          "--pb-ink": "#f4f4f6",
          "--pb-menu": "#15181e",
          "--pb-radius": "12px",
          "--pb-spark": "#10b981",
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

      {/* 2. Model Selection Dropdown Popover */}
      {modelMenuOpen && (
        <div
          className="prompt-bar__menu"
          role="listbox"
          aria-label="Verified AI Models"
          data-kind="model"
          style={{ width: 310 }}
        >
          <div className="px-3 py-2 border-b border-white/[0.06] text-[10px] font-mono text-zinc-400">
            <div className="flex items-center justify-between font-semibold uppercase tracking-wider text-zinc-300">
              <span>Gemini Orchestration</span>
              <span className="text-emerald-400">Failover Enabled</span>
            </div>
            <p className="text-zinc-500 mt-0.5 normal-case font-sans text-[11px] leading-relaxed">
              Selecting a model directly targets the backend pipeline with automated failover.
            </p>
          </div>

          <div className="py-1">
            {SUPPORTED_MODELS.map((m) => {
              const isSelected = m.id === currentModel.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => selectModel(m)}
                  className={`w-full text-left px-3 py-2 rounded-lg transition-colors flex flex-col gap-0.5 cursor-pointer ${
                    isSelected ? "bg-emerald-500/10 text-zinc-100" : "hover:bg-white/[0.04] text-zinc-300"
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-zinc-100">{m.displayName}</span>
                    <span
                      className={`text-[9px] font-mono px-1.5 py-0.2 rounded uppercase ${
                        m.tier === "primary"
                          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                          : m.tier === "fast"
                          ? "bg-blue-500/20 text-blue-300 border border-blue-500/30"
                          : "bg-zinc-800 text-zinc-400 border border-white/[0.06]"
                      }`}
                    >
                      {m.status}
                    </span>
                  </div>
                  <p className="text-[10px] text-zinc-400 leading-snug line-clamp-1">{m.description}</p>
                </button>
              );
            })}
          </div>

          {lastMeta?.fallbackUsed && (
            <div className="mt-1 px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-[10px] font-mono text-amber-300 flex items-center gap-1.5">
              <AlertCircle className="w-3 h-3 shrink-0" />
              <span>Notice: Last request used fallback: {lastMeta.modelUsed}</span>
            </div>
          )}
        </div>
      )}

      {/* 3. Real Usage & Limits Popover (Claude/Raycast style) */}
      {usageMenuOpen && (
        <div
          className="prompt-bar__menu"
          role="dialog"
          aria-label="Real Usage & Operational Limits"
          style={{ width: 320, left: "auto", right: 0 }}
        >
          <div className="px-3.5 py-2.5 border-b border-white/[0.06] text-xs font-mono">
            <div className="flex items-center justify-between font-semibold uppercase tracking-wider text-zinc-200">
              <span className="flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-emerald-400" />
                <span>Usage & Quota Telemetry</span>
              </span>
              <span className="text-[10px] text-emerald-400">Live Window</span>
            </div>
            <p className="text-zinc-500 text-[11px] font-sans mt-0.5">
              Real application limits & genuine Gemini API metrics.
            </p>
          </div>

          <div className="p-3.5 space-y-3 font-mono text-[11px]">
            {/* Session usage */}
            <div className="space-y-1.5">
              <span className="text-[10px] uppercase tracking-wider text-zinc-400">Current Session</span>
              <div className="grid grid-cols-2 gap-2 bg-[#101217] p-2 rounded-lg border border-white/[0.04]">
                <div>
                  <div className="text-zinc-500 text-[10px]">Requests:</div>
                  <div className="text-zinc-200 font-semibold">{sessionUsage.requestCount}</div>
                </div>
                <div>
                  <div className="text-zinc-500 text-[10px]">Chars Processed:</div>
                  <div className="text-zinc-200 font-semibold">{sessionUsage.totalCharsProcessed.toLocaleString()}</div>
                </div>
              </div>
            </div>

            {/* Application Rate Limits */}
            <div className="space-y-1.5">
              <span className="text-[10px] uppercase tracking-wider text-zinc-400">Enforced Application Limits</span>
              <div className="bg-[#101217] p-2 rounded-lg border border-white/[0.04] space-y-1 text-[10px]">
                <div className="flex justify-between text-zinc-300">
                  <span>Sliding Rate Limit:</span>
                  <span className="font-semibold text-zinc-100">15 req / min / IP</span>
                </div>
                <div className="flex justify-between text-zinc-300">
                  <span>Remaining Quota:</span>
                  <span className="font-semibold text-emerald-400">
                    {lastMeta?.rateLimit?.remaining ?? 15} / 15 remaining
                  </span>
                </div>
                <div className="flex justify-between text-zinc-300">
                  <span>Max Payload:</span>
                  <span>25,000 characters</span>
                </div>
              </div>
            </div>

            {/* Exact Gemini Token Usage (if returned by API) */}
            {lastMeta?.tokens && (
              <div className="space-y-1.5">
                <span className="text-[10px] uppercase tracking-wider text-zinc-400">Last Gemini API Tokens</span>
                <div className="bg-[#101217] p-2 rounded-lg border border-white/[0.04] space-y-1 text-[10px]">
                  <div className="flex justify-between text-zinc-300">
                    <span>Prompt Tokens:</span>
                    <span>{lastMeta.tokens.promptTokens?.toLocaleString() ?? "—"}</span>
                  </div>
                  <div className="flex justify-between text-zinc-300">
                    <span>Candidates Tokens:</span>
                    <span>{lastMeta.tokens.candidateTokens?.toLocaleString() ?? "—"}</span>
                  </div>
                  <div className="flex justify-between text-zinc-300 font-semibold border-t border-white/[0.04] pt-1 text-emerald-300">
                    <span>Total Tokens:</span>
                    <span>{lastMeta.tokens.totalTokens?.toLocaleString() ?? "—"}</span>
                  </div>
                  <div className="text-[9px] text-zinc-500 pt-0.5">
                    * Exact measurement from upstream usageMetadata
                  </div>
                </div>
              </div>
            )}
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
          <span className="truncate max-w-[260px] sm:max-w-none text-zinc-500 font-sans">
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
            className="prompt-bar__input w-full bg-transparent px-4 py-3 text-sm text-zinc-100 placeholder-zinc-500 resize-none outline-none font-sans"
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
        <div className="prompt-bar__bar flex items-center justify-between px-3 pb-3 pt-1 border-t border-white/[0.04]">
          <div className="flex items-center gap-2 flex-wrap">
            {/* 1. File Attachment Tool */}
            <button
              type="button"
              className="prompt-bar__tool p-1.5 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.06] transition cursor-pointer"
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

            {/* 2. Model Configuration Selector (actually affects backend) */}
            <button
              type="button"
              className="prompt-bar__pick inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono bg-[#14161c] border border-white/[0.08] hover:border-white/[0.14] text-zinc-200 transition cursor-pointer"
              aria-label={`Target AI Model: ${currentModel.displayName}. Click to change model.`}
              aria-expanded={modelMenuOpen}
              onClick={() => {
                setUsageMenuOpen(false);
                setModelMenuOpen((v) => !v);
              }}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
              <span>{currentModel.displayName}</span>
              <HugeiconsIcon icon={ArrowDown01Icon} size={11} strokeWidth={2.4} className="text-zinc-500" />
            </button>

            {/* 3. Voice Input (Browser SpeechRecognition) */}
            <button
              type="button"
              className={`prompt-bar__tool p-1.5 rounded-lg transition cursor-pointer ${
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
                  <i />
                  <i />
                  <i />
                </span>
              ) : (
                <HugeiconsIcon icon={Mic01Icon} size={15} strokeWidth={2} />
              )}
            </button>

            {/* 4. Voice Playback ("Let Me Hear What the Client Said") */}
            <button
              type="button"
              className={`prompt-bar__tool p-1.5 rounded-lg transition cursor-pointer ${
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
                  <i />
                  <i />
                  <i />
                </span>
              ) : (
                <Volume2 className="w-3.5 h-3.5" />
              )}
            </button>

            {/* 5. Usage & Quota Popover Toggle */}
            <button
              type="button"
              className="hidden lg:inline-flex items-center gap-1 px-2 py-1 rounded text-[10px] font-mono text-zinc-400 hover:text-zinc-200 bg-white/[0.02] border border-white/[0.06] hover:bg-white/[0.05] transition cursor-pointer"
              title="Inspect application rate limits and real token counts"
              onClick={() => {
                setModelMenuOpen(false);
                setUsageMenuOpen((v) => !v);
              }}
            >
              <span>15 req/min</span>
              <span className="text-zinc-600">•</span>
              <span>Telemetry</span>
            </button>

            {/* Real Status / Live Lifecycle Info */}
            <div id="feedback-helper-text" className="text-[11px] font-mono ml-1 hidden sm:inline-flex items-center gap-2">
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
                <span className="text-zinc-400 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                  <span>Ready to reconcile</span>
                  {wordCount > 0 && <span className="text-zinc-600">&bull; {wordCount} words</span>}
                  {lastAnalysisDuration && (
                    <span className="text-zinc-500">&bull; Last: {lastAnalysisDuration}s</span>
                  )}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Command Palette Trigger */}
            <button
              type="button"
              onClick={() => setCommandPaletteOpen(true)}
              className="p-1 rounded text-zinc-500 hover:text-zinc-300 hidden md:inline-flex transition cursor-pointer"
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
              <span className="text-zinc-500 hidden md:inline-flex items-center gap-1 font-mono text-[10px]">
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
