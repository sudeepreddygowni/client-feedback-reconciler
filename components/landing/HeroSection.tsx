"use client";

import React, { useState, useRef, useEffect } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { DEMO_PRESETS } from "@/lib/presets";
import { useTheme } from "@/lib/themeContext";
import { useToast } from "@/lib/toastContext";

const CRTWarp = dynamic(() => import("@/components/backgrounds/CRTWarp"), {
  ssr: false,
});

export const HERO_HANDOFF_KEY = "cfr_hero_handoff_v1";
const MIN_CHARS = 10;
const MAX_CHARS = 25000;

export const HeroSection: React.FC = () => {
  const router = useRouter();
  const { resolvedTheme } = useTheme();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<"paste" | "fixtures">("paste");
  const [feedback, setFeedback] = useState("");
  const [projectContext, setProjectContext] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [crtFallback, setCrtFallback] = useState(false);
  const [mounted, setMounted] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleSelectFixture = (presetIndex: number) => {
    const preset = DEMO_PRESETS[presetIndex];
    if (!preset) return;
    setFeedback(preset.rawFeedback);
    setProjectContext(preset.projectContext);
    setValidationError(null);
    setActiveTab("paste");
    setTimeout(() => {
      textareaRef.current?.focus();
    }, 20);
  };

  const handleReconcile = () => {
    if (submitting) return;
    const trimmed = feedback.trim();
    if (trimmed.length < MIN_CHARS) {
      const msg = "Add at least 10 characters of feedback.";
      setValidationError(msg);
      setActiveTab("paste");
      textareaRef.current?.focus();
      showToast({
        title: "Feedback too short",
        description: msg,
        variant: "warning",
      });
      return;
    }
    if (trimmed.length > MAX_CHARS) {
      const msg = "Feedback exceeds maximum character limit of 25,000 characters.";
      setValidationError(msg);
      textareaRef.current?.focus();
      showToast({
        title: "Character limit exceeded",
        description: msg,
        variant: "error",
      });
      return;
    }

    setSubmitting(true);
    setValidationError(null);

    try {
      sessionStorage.setItem(
        HERO_HANDOFF_KEY,
        JSON.stringify({
          rawFeedback: feedback,
          projectContext,
          autoRun: true,
          createdAt: Date.now(),
        })
      );
    } catch {
      // Fallback: if sessionStorage is blocked, navigate to workspace
    }

    router.push("/workspace");
  };

  const isDark = mounted && resolvedTheme === "dark";

  return (
    <section className="hero">
      <div
        className={`hero-bg${crtFallback ? " crt-fb" : ""}`}
        aria-hidden="true"
      >
        {mounted && !crtFallback && (
          <CRTWarp
            color={isDark ? "#2B5BFF" : "#2A4FF0"}
            backgroundColor={isDark ? "#000000" : "#FFFFFF"}
            lightMode={!isDark}
            mask="aperture"
            curvature={0.25}
            persistence={0.4}
            dpr={1.5}
            onWebGLStatus={(status) => {
              if (status === "fallback" || status === "context-lost") {
                setCrtFallback(true);
              } else if (status === "context-restored" || status === "webgl2") {
                setCrtFallback(false);
              }
            }}
          />
        )}
      </div>

      <div className="wrap hero-c">
        <h1 className="reconciler-h1">
          Conflicting feedback.
          <br />
          One clear brief.
        </h1>
        <p className="lead">
          Turn scattered client messages into actionable requirements, detect contradictions, and resolve uncertainty before starting revisions.
        </p>

        <div className="chk">
          <div className="tabs2" role="tablist" aria-label="Feedback entry mode">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "paste"}
              onClick={() => setActiveTab("paste")}
            >
              Paste feedback
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "fixtures"}
              onClick={() => setActiveTab("fixtures")}
            >
              Sample fixtures
            </button>
          </div>

          {activeTab === "paste" ? (
            <div>
              <label
                htmlFor="hero-feedback-input"
                style={{ position: "absolute", left: "-9999px" }}
              >
                Client feedback
              </label>
              <textarea
                id="hero-feedback-input"
                ref={textareaRef}
                value={feedback}
                onChange={(e) => {
                  setFeedback(e.target.value);
                  if (validationError) setValidationError(null);
                }}
                placeholder="Paste client messages here, one per line…"
                maxLength={MAX_CHARS}
              />
              {validationError && (
                <p
                  role="alert"
                  className="mono"
                  style={{
                    color: "var(--bad)",
                    padding: "8px 20px 0",
                    maxWidth: "none",
                  }}
                >
                  {validationError}
                </p>
              )}
              <div className="row">
                <span>
                  {feedback.length.toLocaleString()} / 25,000 &middot; min 10
                </span>
                <button
                  type="button"
                  className="btn"
                  onClick={handleReconcile}
                  disabled={submitting}
                >
                  {submitting ? "Opening…" : "Reconcile"}
                </button>
              </div>
            </div>
          ) : (
            <div className="fxs">
              {DEMO_PRESETS.map((preset, idx) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectFixture(idx)}
                >
                  {preset.name}
                  <small>{preset.projectContext}</small>
                </button>
              ))}
            </div>
          )}
        </div>

        <p className="mono mut" style={{ margin: "16px auto 0", maxWidth: "none" }}>
          Order is read as chronological. Feedback is sent to the API for live reconciliation.
        </p>
      </div>
    </section>
  );
};
