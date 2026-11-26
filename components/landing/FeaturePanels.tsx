"use client";

import React, { useState, useRef } from "react";

const PANELS = [
  {
    tag: "A vs not A",
    title: "Contradictions",
    summary: "Mutually exclusive instructions that cannot both be satisfied.",
    bullets: [
      "“Remove the pricing table” vs “keep pricing”",
      "Shown side by side with exact quotes",
      "Never resolved automatically",
    ],
  },
  {
    tag: "Duplicates",
    title: "Duplicates",
    summary: "The same request repeated across messages, collapsed into one requirement.",
    bullets: [
      "CTA visibility asked in messages 2 and 9",
      "Every occurrence stays linked",
    ],
  },
  {
    tag: "Superseded",
    title: "Superseded",
    summary: "Later instructions that replace earlier ones.",
    bullets: [
      "Navy buttons, then electric blue",
      "Marked as changed by the client",
    ],
  },
  {
    tag: "Ambiguities",
    title: "Ambiguities",
    summary: "Subjective phrases that invite rework.",
    bullets: [
      "“More visual punch”",
      "Comes with a targeted question",
    ],
  },
];

export const FeaturePanels: React.FC = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    const dir =
      e.key === "ArrowRight" || e.key === "ArrowDown"
        ? 1
        : e.key === "ArrowLeft" || e.key === "ArrowUp"
        ? -1
        : 0;
    if (!dir) return;
    e.preventDefault();
    const next = (idx + dir + PANELS.length) % PANELS.length;
    setActiveIndex(next);
    buttonRefs.current[next]?.focus();
  };

  return (
    <section className="sec band" id="what">
      <div className="wrap">
        <div className="hd">
          <h2 className="reconciler-h2">What it finds.</h2>
          <p>Hover, focus or tap a panel to open it.</p>
        </div>

        <div className="panels">
          {PANELS.map((panel, idx) => {
            const isOpen = activeIndex === idx;
            return (
              <button
                key={panel.title}
                ref={(el) => {
                  buttonRefs.current[idx] = el;
                }}
                type="button"
                className={`pn${isOpen ? " on" : ""}`}
                aria-expanded={isOpen}
                onClick={() => setActiveIndex(idx)}
                onFocus={() => setActiveIndex(idx)}
                onPointerEnter={(e) => {
                  if (e.pointerType === "mouse" && typeof window !== "undefined" && window.innerWidth > 760) {
                    setActiveIndex(idx);
                  }
                }}
                onKeyDown={(e) => handleKeyDown(e, idx)}
              >
                <span className="n">{panel.tag}</span>
                <div>
                  <h3>{panel.title}</h3>
                  <div className="d">
                    <p style={{ marginTop: 8 }}>{panel.summary}</p>
                    <ul style={{ padding: 0 }}>
                      {panel.bullets.map((b, bIdx) => (
                        <li key={bIdx}>{b}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
