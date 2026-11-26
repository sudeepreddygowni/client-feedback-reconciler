"use client";

import React from "react";
import Link from "next/link";

export interface SiteFooterProps {
  className?: string;
}

export const SiteFooter: React.FC<SiteFooterProps> = ({ className = "" }) => {
  return (
    <footer
      className={`site-footer no-print ${className}`}
      role="contentinfo"
      aria-label="Site Footer"
    >
      <div className="wrap">
        <div className="cols">
          <div>
            <Link className="logo" href="/" style={{ display: "inline-flex" }}>
              <img
                src="/brand/reconciler-logo.png"
                alt=""
                width={39}
                height={30}
              />
              <span>Reconciler</span>
            </Link>
            <p className="mut" style={{ marginTop: 16 }}>
              Client Feedback Reconciler — Human-reviewed revision briefs from messy client feedback. Built for YIIC 8.0 Scaler Track.
            </p>
          </div>

          <div>
            <b>Product</b>
            <Link href="/workspace">Workspace</Link>
            <Link href="/how-it-works">How it works</Link>
            <Link href="/faq">FAQ</Link>
          </div>

          <div>
            <b>Read</b>
            <Link href="/brief">Project brief</Link>
            <Link href="/why">Why it exists</Link>
            <Link href="/limitations">Limitations</Link>
          </div>

          <div>
            <b>Built with</b>
            <a href="https://ai.google.dev" target="_blank" rel="noopener noreferrer">
              Google Gemini API
            </a>
            <a href="https://reactbits.dev/backgrounds/crt-warp" target="_blank" rel="noopener noreferrer">
              React Bits CRTWarp
            </a>
            <a href="https://fonts.google.com/specimen/Hanken+Grotesk" target="_blank" rel="noopener noreferrer">
              Hanken Grotesk
            </a>
          </div>
        </div>

        <p className="mono mut" style={{ marginTop: 48, maxWidth: "none" }}>
          The system doesn&apos;t decide what the client meant. It makes uncertainty visible so the freelancer can decide. · Drafts stay in your browser. Analysis requests are processed in memory via Google Gemini. Human-reviewed by design.
        </p>
      </div>
    </footer>
  );
};
