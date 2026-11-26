"use client";

import React, { useEffect, useRef } from "react";

export const ScannerShowcase: React.FC = () => {
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = gridRef.current;
    if (!el) return;

    const updateSize = () => {
      el.style.setProperty("--bw", `${el.clientWidth}px`);
      el.style.setProperty("--bh", `${el.clientHeight}px`);
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <section className="scan" aria-label="Visual demonstration">
      <div className="wrap">
        <div className="scg" ref={gridRef}>
          <div className="bm" aria-hidden="true" />

          <div className="sc">
            <h3>Incoming client feedback</h3>
            <p className="sc-q">
              &ldquo;Remove the pricing table entirely from the home page.&rdquo;
              <br />
              &ldquo;Wait, scratch that, keep pricing but make it smaller…&rdquo;
            </p>
            <div className="pr">
              <i style={{ "--d": "0s" } as React.CSSProperties} />
            </div>
            <div className="stt">
              <span className="a" style={{ "--d": "0s" } as React.CSSProperties}>
                Feedback received
              </span>
              <span className="b" style={{ "--d": "0s" } as React.CSSProperties}>
                Analyzing requirements
              </span>
            </div>
          </div>

          <div className="sc">
            <h3>Detected conflict</h3>
            <p className="sc-q">
              Pricing table: remove (msg 6) vs keep, two tiers (msg 7).
            </p>
            <div className="pr">
              <i style={{ "--d": ".8s" } as React.CSSProperties} />
            </div>
            <div className="stt">
              <span className="a" style={{ "--d": ".8s" } as React.CSSProperties}>
                Analyzing requirements
              </span>
              <span className="b" style={{ "--d": ".8s" } as React.CSSProperties}>
                Conflict detected
              </span>
            </div>
          </div>

          <div className="sc">
            <h3>Structured requirement</h3>
            <p className="sc-q">
              Pricing visibility: unresolved. Ask the client before editing.
            </p>
            <div className="pr">
              <i style={{ "--d": "1.6s" } as React.CSSProperties} />
            </div>
            <div className="stt">
              <span className="a" style={{ "--d": "1.6s" } as React.CSSProperties}>
                Analyzing requirements
              </span>
              <span className="b" style={{ "--d": "1.6s" } as React.CSSProperties}>
                Ready for human review
              </span>
            </div>
          </div>
        </div>

        <p className="scan-note">
          Visual demonstration with fictional sample data. Not live processing.
        </p>
      </div>
    </section>
  );
};
