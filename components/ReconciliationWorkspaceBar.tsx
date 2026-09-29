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
  SparklesIcon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import { Volume2, VolumeX, ShieldCheck, Info } from "lucide-react";
import {
  CONFIGURED_RECONCILIATION_MODELS,
  ReconciliationModelOption,
} from "@/lib/models";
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

export interface WorkspaceAttachment {
  id: string;
  name: string;
  size: number;
  type: string;
  kind: "text" | "media";
  status: "extracted" | "contextual_reference";
  extractedChars?: number;
}

export interface ReconciliationWorkspaceBarProps {
  rawFeedback: string;
  onFeedbackChange: (val: string) => void;
  onSubmit: () => void;
  onClear?: () => void;
  isLoading?: boolean;
  lifecycleStatus?: ReconciliationLifecycleStatus;
  lastAnalysisDuration?: number | null;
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
 * Focused, polished React component providing the complete AI reconciliation workspace experience:
 * 1. Multiline feedback receiving, parsing, and real-time editing
 * 2. Voice interaction: Speech recognition dictation into draft
 * 3. Voice playback: Native SpeechSynthesis to review messy client feedback audibly
 * 4. Contextual file attachments: Text extraction vs honest media reference preservation
 * 5. Configured AI model information surfacing real Gemini 2.5 Flash / failover candidate pool
 * 6. Real usage metrics: characters, words, live in-flight elapsed timer, last run duration
 * 7. Truthful lifecycle progress without fabricated stages or token counts
 */
export function ReconciliationWorkspaceBar({
  rawFeedback,
  onFeedbackChange,
  onSubmit,
  onClear,
  isLoading = false,
  lifecycleStatus = "idle",
  lastAnalysisDuration = null,
  minChars = 10,
  maxChars = 25000,
  placeholder = "Paste client feedback…",
  id = "rawFeedbackInput",
  className = "",
}: ReconciliationWorkspaceBarProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);

  // Model & Tool states
  const [selectedModel, setSelectedModel] = useState<ReconciliationModelOption>(
    CONFIGURED_RECONCILIATION_MODELS[0]
  );
  const [modelMenuOpen, setModelMenuOpen] = useState(false);
  const [attachments, setAttachments] = useState<WorkspaceAttachment[]>([]);
  const [isListening, setIsListening] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const [pressed, setPressed] = useState(false);
  const [elapsed, setElapsed] = useState(0.0);

  // Derived metrics from real user draft
  const charCount = rawFeedback.length;
  const wordCount = useMemo(() => {
    const trimmed = rawFeedback.trim();
    if (!trimmed) return 0;
    return trimmed.split(/\s+/).length;
  }, [rawFeedback]);

  const isMinMet = charCount >= minChars;
  const isMaxExceeded = charCount > maxChars;
  const canSubmit = isMinMet && !isMaxExceeded && !isLoading;
  const armed = isLoading || canSubmit;

  // Real in-flight elapsed timer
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

  // Click outside to dismiss menus
  useEffect(() => {
    if (!modelMenuOpen) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) {
        setModelMenuOpen(false);
      }
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [modelMenuOpen]);

  // Clean up speech synthesis on unmount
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
      setVoiceNotice("Speech recognition is not supported in this browser.");
      setTimeout(() => setVoiceNotice(null), 4000);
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
        console.warn("Speech recognition error:", event.error);
        setIsListening(false);
        if (event.error === "not-allowed") {
          setVoiceNotice("Microphone access denied. Enable permissions to dictate.");
          setTimeout(() => setVoiceNotice(null), 4000);
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.start();
    } catch (err) {
      console.warn("Speech recognition initialization failed:", err);
      setIsListening(false);
    }
  }, [isListening, rawFeedback, onFeedbackChange]);

  // Voice Playback (SpeechSynthesis / Read Aloud)
  const toggleSpeechPlayback = useCallback(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setVoiceNotice("Speech synthesis is not supported in this browser.");
      setTimeout(() => setVoiceNotice(null), 4000);
      return;
    }

    if (isPlayingAudio) {
      window.speechSynthesis.cancel();
      setIsPlayingAudio(false);
      return;
    }

    if (!rawFeedback.trim()) {
      setVoiceNotice("Provide client feedback to listen to it read aloud.");
      setTimeout(() => setVoiceNotice(null), 3000);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(rawFeedback);
    utterance.rate = 0.96; // slightly deliberate editorial cadence
    utterance.pitch = 1.0;

    utterance.onstart = () => setIsPlayingAudio(true);
    utterance.onend = () => setIsPlayingAudio(false);
    utterance.onerror = () => setIsPlayingAudio(false);

    window.speechSynthesis.speak(utterance);
  }, [isPlayingAudio, rawFeedback]);

  // File Attachments Handler
  const handleFileAttach = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      const isText =
        file.type.startsWith("text/") ||
        file.name.endsWith(".txt") ||
        file.name.endsWith(".md") ||
        file.name.endsWith(".json") ||
        file.name.endsWith(".csv");

      if (isText) {
        const reader = new FileReader();
        reader.onload = (event) => {
          const content = event.target?.result;
          if (typeof content === "string" && content.trim()) {
            const separator = `\n\n--- [Attachment: ${file.name}] ---\n`;
            onFeedbackChange(
              rawFeedback.trim()
                ? `${rawFeedback.trimEnd()}${separator}${content.trim()}`
                : content.trim()
            );

            setAttachments((prev) => [
              ...prev,
              {
                id: `${file.name}-${Date.now()}`,
                name: file.name,
                size: file.size,
                type: file.type || "text/plain",
                kind: "text",
                status: "extracted",
                extractedChars: content.length,
              },
            ]);
          }
        };
        reader.readAsText(file);
      } else {
        // Preserved as contextual reference
        setAttachments((prev) => [
          ...prev,
          {
            id: `${file.name}-${Date.now()}`,
            name: file.name,
            size: file.size,
            type: file.type || "application/octet-stream",
            kind: "media",
            status: "contextual_reference",
          },
        ]);
      }
    });

    // Reset input value to allow re-selecting the same file if needed
    e.target.value = "";
  };

  const removeAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  // Keyboard Navigation: Cmd+Enter or Ctrl+Enter submits
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (modelMenuOpen && e.key === "Escape") {
      e.preventDefault();
      setModelMenuOpen(false);
      return;
    }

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
      {/* Hidden file input for native attachment handling */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".txt,.md,.json,.csv,.pdf,.png,.jpg,.jpeg,.webp"
        onChange={handleFileAttach}
        className="hidden"
        aria-hidden="true"
      />

      {/* Model Selection Dropdown Popover */}
      {modelMenuOpen && (
        <div
          className="prompt-bar__menu"
          role="listbox"
          aria-label="Gemini Model Candidates"
          data-kind="model"
          style={{ width: 280 }}
        >
          <div className="px-3 py-2 border-b border-white/[0.06] text-[10px] font-mono text-zinc-400">
            <div className="flex items-center justify-between font-semibold uppercase tracking-wider text-zinc-300">
              <span>Failover Pipeline</span>
              <span className="text-emerald-400">26.5s Budget</span>
            </div>
            <p className="text-zinc-500 mt-0.5 normal-case font-sans text-[11px]">
              High availability pipeline with automatic timeout failover.
            </p>
          </div>

          <div className="py-1">
            {CONFIGURED_RECONCILIATION_MODELS.map((m) => {
              const isSelected = m.key === selectedModel.key;
              return (
                <button
                  key={m.key}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    setSelectedModel(m);
                    setModelMenuOpen(false);
                    inputRef.current?.focus();
                  }}
                  className={`w-full text-left px-3 py-2 rounded-lg transition-colors flex flex-col gap-0.5 cursor-pointer ${
                    isSelected ? "bg-emerald-500/10 text-zinc-100" : "hover:bg-white/[0.04] text-zinc-300"
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-zinc-100">{m.name}</span>
                    <span
                      className={`text-[9px] font-mono px-1.5 py-0.2 rounded uppercase ${
                        m.tag === "Primary"
                          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                          : "bg-zinc-800 text-zinc-400 border border-white/[0.06]"
                      }`}
                    >
                      {m.tag}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-zinc-400">
                    <span>{m.role}</span>
                    {isSelected && (
                      <HugeiconsIcon icon={Tick02Icon} size={12} className="text-emerald-400" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Field Container */}
      <div
        className="prompt-bar__field bg-[#0c0e12] border border-white/[0.08] focus-within:border-emerald-500/50 rounded-xl transition-all shadow-inner"
        role="presentation"
        onClick={() => inputRef.current?.focus()}
      >
        {/* Attachment Chips Header (if files are attached) */}
        {attachments.length > 0 && (
          <div className="prompt-bar__chips px-3 pt-3 flex flex-wrap gap-2">
            {attachments.map((file) => (
              <span
                key={file.id}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono bg-[#16181e] border border-white/[0.08] text-zinc-300"
              >
                <HugeiconsIcon icon={File02Icon} size={12} className="text-zinc-400 shrink-0" />
                <span className="truncate max-w-[150px] font-medium">{file.name}</span>
                <span className="text-[10px] text-zinc-500">({formatFileSize(file.size)})</span>

                {file.status === "contextual_reference" ? (
                  <span
                    className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20 uppercase"
                    title="Contextual Reference: Preserved for human review; text directives are reconciled by Gemini."
                  >
                    Contextual Ref
                  </span>
                ) : (
                  <span
                    className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 uppercase"
                    title="Text Extracted: Contents appended into reconciliation input."
                  >
                    Extracted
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

        {/* Textarea Input */}
        <textarea
          ref={inputRef}
          id={id}
          className="prompt-bar__input w-full bg-transparent px-4 py-3 text-sm text-zinc-100 placeholder-zinc-500 resize-none outline-none font-sans"
          rows={5}
          value={rawFeedback}
          disabled={isLoading}
          placeholder={isListening ? "Listening to voice input… speak now" : placeholder}
          aria-label="Raw Client Feedback Input"
          aria-describedby="feedback-helper-text feedback-char-counter"
          aria-required={true}
          aria-invalid={!isMinMet && charCount > 0}
          onChange={(e) => onFeedbackChange(e.target.value)}
          onKeyDown={handleKeyDown}
        />

        {/* Voice Feedback Notification Toast */}
        {voiceNotice && (
          <div
            role="status"
            aria-live="polite"
            className="mx-4 mb-2 p-2 rounded-lg bg-zinc-900/90 border border-amber-500/30 text-amber-300 text-xs flex items-center gap-2"
          >
            <Info className="w-3.5 h-3.5 shrink-0" />
            <span>{voiceNotice}</span>
          </div>
        )}

        {/* Interactive Toolbar */}
        <div className="prompt-bar__bar flex items-center justify-between px-3 pb-3 pt-1 border-t border-white/[0.04]">
          <div className="flex items-center gap-2 flex-wrap">
            {/* 1. File Attachment Tool */}
            <button
              type="button"
              className="prompt-bar__tool p-1.5 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.06] transition cursor-pointer"
              aria-label="Attach files and client media references"
              title="Attach text notes (.txt, .md, .json) or client screenshots (.png, .jpg, .pdf)"
              onClick={() => fileInputRef.current?.click()}
            >
              <HugeiconsIcon icon={Attachment01Icon} size={16} strokeWidth={2} />
            </button>

            {/* 2. Model Configuration Picker */}
            <button
              type="button"
              className="prompt-bar__pick inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono bg-[#14161c] border border-white/[0.08] hover:border-white/[0.14] text-zinc-200 transition cursor-pointer"
              aria-label="Current AI Model Candidate: click to inspect failover pipeline"
              aria-expanded={modelMenuOpen}
              onClick={() => setModelMenuOpen((v) => !v)}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
              <span>{selectedModel.name}</span>
              <HugeiconsIcon icon={ArrowDown01Icon} size={11} strokeWidth={2.4} className="text-zinc-500" />
            </button>

            {/* 3. Voice Dictation (SpeechRecognition) */}
            <button
              type="button"
              className={`prompt-bar__tool p-1.5 rounded-lg transition cursor-pointer ${
                isListening
                  ? "bg-rose-500/20 text-rose-300 border border-rose-500/30"
                  : "text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.06]"
              }`}
              aria-label={isListening ? "Stop voice dictation" : "Dictate feedback via microphone"}
              aria-pressed={isListening}
              title={isListening ? "Recording voice... click to stop" : "Dictate client feedback"}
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

            {/* 4. Voice Playback (SpeechSynthesis / Read Aloud) */}
            <button
              type="button"
              className={`prompt-bar__tool p-1.5 rounded-lg transition cursor-pointer ${
                isPlayingAudio
                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                  : "text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.06]"
              }`}
              aria-label={isPlayingAudio ? "Stop reading feedback aloud" : "Read feedback aloud for auditory review"}
              aria-pressed={isPlayingAudio}
              title={isPlayingAudio ? "Playing feedback... click to stop" : "Read feedback aloud"}
              disabled={charCount === 0}
              onClick={toggleSpeechPlayback}
            >
              {isPlayingAudio ? (
                <span className="prompt-bar__eq" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
              ) : (
                <Volume2 className="w-3.5 h-3.5" />
              )}
            </button>

            {/* Real-time Status / Live Lifecycle Info */}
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
                  <span className="text-zinc-500">({elapsed.toFixed(1)}s)</span>
                </span>
              ) : charCount === 0 ? (
                <span className="text-zinc-500">Separate distinct messages with newlines</span>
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

          <div className="flex items-center gap-3">
            {/* Keyboard shortcut hint */}
            {canSubmit && (
              <span className="text-zinc-500 hidden md:inline-flex items-center gap-1 font-mono text-[10px]">
                <span>Press</span>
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
