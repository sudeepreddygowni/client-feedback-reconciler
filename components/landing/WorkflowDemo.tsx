"use client";

import React, { useState, useEffect, useRef } from "react";

const SAMPLE_MSG_6 = "Remove the pricing table entirely from the home page.";

const STAGES = [
  {
    title: "Collect",
    description: "Paste raw messages from any channel, up to 25,000 characters.",
  },
  {
    title: "Normalize",
    description: "Each message becomes atomic instructions with a category and a verbatim quote.",
  },
  {
    title: "Reconcile",
    description: "Instructions are related: duplicates, contradictions, supersessions, tensions.",
  },
  {
    title: "Ground",
    description: "Every finding is checked against the client’s exact words.",
  },
  {
    title: "Act",
    description: "You review, ask the client, and export the brief.",
  },
];

export const WorkflowDemo: React.FC = () => {
  const [stageIndex, setStageIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [inView, setInView] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [typedChars, setTypedChars] = useState(0);

  const flowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const el = flowRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        setInView(entries.some((entry) => entry.isIntersecting));
      },
      { threshold: 0.15 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Typewriter for stage 0
  useEffect(() => {
    if (stageIndex !== 0) return;
    if (reducedMotion) {
      setTypedChars(SAMPLE_MSG_6.length);
      return;
    }
    setTypedChars(0);
    let k = 0;
    const iv = window.setInterval(() => {
      k += 1;
      setTypedChars(k);
      if (k >= SAMPLE_MSG_6.length) {
        window.clearInterval(iv);
      }
    }, 45);
    return () => window.clearInterval(iv);
  }, [stageIndex, reducedMotion]);

  const isAutoPaused = paused || !inView || reducedMotion;

  return (
    <section className="sec" id="how">
      <div className="wrap">
        <div className="hd">
          <h2 className="reconciler-h2">Five stages, one brief.</h2>
          <p>Watch one fictional message travel through.</p>
        </div>

        <div
          ref={flowRef}
          className={`flow${isAutoPaused ? " paused" : ""}`}
          onPointerEnter={() => setPaused(true)}
          onPointerLeave={() => setPaused(false)}
          onFocusCapture={() => setPaused(true)}
          onBlurCapture={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
              setPaused(false);
            }
          }}
        >
          <div role="tablist" aria-label="Reconciliation stages">
            {STAGES.map((stage, idx) => {
              const selected = stageIndex === idx;
              return (
                <button
                  key={stage.title}
                  type="button"
                  className="fs"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setStageIndex(idx)}
                >
                  {selected && !reducedMotion && (
                    <span
                      key={`pg-${stageIndex}`}
                      className="pg"
                      onAnimationEnd={() => {
                        if (!isAutoPaused) {
                          setStageIndex((prev) => (prev + 1) % STAGES.length);
                        }
                      }}
                    />
                  )}
                  <span className="t">
                    <em>{idx + 1}</em>
                    {stage.title}
                  </span>
                  <div className="fd">
                    <div>
                      <p>{stage.description}</p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="stage">
            <div className="win">
              <div className="bar" aria-hidden="true">
                <i />
                <i />
                <i />
              </div>
              <div className="bd" aria-live="polite">
                {stageIndex === 0 && (
                  <div>
                    <p className="mono mut">Message 6</p>
                    <p className="inp">
                      <span>{SAMPLE_MSG_6.slice(0, typedChars)}</span>
                      <span className="car" aria-hidden="true" />
                    </p>
                  </div>
                )}

                {stageIndex === 1 && (
                  <div>
                    <p className="mono mut">Extracted instruction</p>
                    <div className="box2 pop">
                      <span className="tag t-ok">requirement</span>
                      <h3 className="reconciler-h3" style={{ margin: "8px 0" }}>
                        Remove pricing table from home page
                      </h3>
                      <p className="mut" style={{ fontSize: 15 }}>
                        Category: Layout &amp; Structure &middot; msg 6
                      </p>
                    </div>
                  </div>
                )}

                {stageIndex === 2 && (
                  <div>
                    <div className="box2 pop">
                      <span className="qs mono mut">MSG 6</span>
                      Remove the pricing table entirely.
                    </div>
                    <div className="box2 pop" style={{ "--pd": ".25s" } as React.CSSProperties}>
                      <span className="qs mono mut">MSG 7</span>
                      Keep pricing, only 2 tiers.
                    </div>
                    <div className="pop" style={{ "--pd": ".5s", marginTop: 14 } as React.CSSProperties}>
                      <span className="tag t-con">contradiction &middot; unresolved</span>
                    </div>
                  </div>
                )}

                {stageIndex === 3 && (
                  <div>
                    <div className="box2 pop">
                      <span className="qs mono mut">VERBATIM &middot; MSG 6</span>
                      &ldquo;Remove the pricing table entirely from the home page.&rdquo;
                    </div>
                    <div className="box2 pop" style={{ "--pd": ".25s" } as React.CSSProperties}>
                      <span className="qs mono mut">VERBATIM &middot; MSG 7</span>
                      &ldquo;keep pricing but make it smaller with only 2 tiers instead of 4&rdquo;
                    </div>
                  </div>
                )}

                {stageIndex === 4 && (
                  <div>
                    <div className="box2 bad pop">
                      <span className="qs mono">NEEDS CLIENT DECISION</span>
                      Should the pricing table be removed, or kept as a compact two-tier version?
                    </div>
                    <div className="box2 ok pop" style={{ "--pd": ".3s" } as React.CSSProperties}>
                      <span className="qs mono mut">REVISION BRIEF</span>
                      Markdown ready to copy or download.
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
