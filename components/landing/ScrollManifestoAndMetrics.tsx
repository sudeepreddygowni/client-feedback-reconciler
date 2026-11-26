"use client";

import React, { useEffect, useRef, useState } from "react";

const MANIFESTO_WORDS =
  "Clients rarely send perfect briefs. They send scattered messages, conflicting opinions and changing requirements. We turn that uncertainty into a clear revision workflow without guessing what the client meant.".split(
    " "
  );

const METRICS = [
  {
    target: 5,
    description: "Reconciliation stages: collect, normalize, reconcile, ground, act.",
  },
  {
    target: 25000,
    description: "Characters of feedback accepted per run.",
  },
  {
    target: 0,
    description: "Contradictions the tool decides for you. Every one goes to a human.",
  },
];

export const ScrollManifestoAndMetrics: React.FC = () => {
  const mfRef = useRef<HTMLParagraphElement>(null);
  const statsRef = useRef<HTMLDivElement>(null);

  const [wordOpacities, setWordOpacities] = useState<number[]>(() =>
    MANIFESTO_WORDS.map(() => 1)
  );
  const [counts, setCounts] = useState<number[]>(() => METRICS.map((m) => m.target));

  // Scroll-scrubbed word illumination
  useEffect(() => {
    const el = mfRef.current;
    if (!el) return;

    const rm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (rm) {
      setWordOpacities(MANIFESTO_WORDS.map(() => 1));
      return;
    }

    let rafId = 0;

    const updateWords = () => {
      rafId = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      const p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (vh * 0.55 + r.height)));
      const next = MANIFESTO_WORDS.map((_, i) => {
        const t = (p * 1.15 * MANIFESTO_WORDS.length - i) / 4;
        return Number((0.16 + 0.84 * Math.min(1, Math.max(0, t))).toFixed(2));
      });
      setWordOpacities(next);
    };

    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(updateWords);
    };

    updateWords();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  // 1.2s ease-out count-up when metrics enter viewport
  useEffect(() => {
    const el = statsRef.current;
    if (!el) return;

    const rm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (rm) {
      setCounts(METRICS.map((m) => m.target));
      return;
    }

    // Start from 0 before intersecting, then animate to target
    setCounts(METRICS.map(() => 0));
    let rafId = 0;
    let triggered = false;

    const io = new IntersectionObserver(
      (entries) => {
        if (triggered || !entries.some((e) => e.isIntersecting)) return;
        triggered = true;
        io.disconnect();

        const t0 = performance.now();
        const step = (now: number) => {
          const k = Math.min(1, (now - t0) / 1200);
          const eased = 1 - Math.pow(1 - k, 3);
          setCounts(METRICS.map((m) => Math.round(m.target * eased)));
          if (k < 1) {
            rafId = requestAnimationFrame(step);
          }
        };
        rafId = requestAnimationFrame(step);
      },
      { threshold: 0.4 }
    );

    io.observe(el);
    return () => {
      io.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <section className="sec">
      <div className="wrap">
        <p className="mf" ref={mfRef}>
          {MANIFESTO_WORDS.map((word, idx) => (
            <React.Fragment key={idx}>
              <span className="w" style={{ opacity: wordOpacities[idx] }}>
                {word}
              </span>
              {idx < MANIFESTO_WORDS.length - 1 ? " " : ""}
            </React.Fragment>
          ))}
        </p>

        <div className="stats" ref={statsRef}>
          {METRICS.map((metric, idx) => (
            <div key={idx}>
              <div className="big">{counts[idx].toLocaleString()}</div>
              <p>{metric.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
