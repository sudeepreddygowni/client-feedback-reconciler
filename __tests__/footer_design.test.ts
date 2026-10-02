import { test, describe } from "node:test";
import assert from "node:assert";

// Mock CSS imports for Node environment
if (typeof require !== "undefined" && require.extensions) {
  require.extensions[".css"] = () => {};
}

import React from "react";
import ReactDOMServer from "react-dom/server";
import { Footer } from "../components/Footer";

describe("Client Feedback Reconciler - Redesigned Footer Component", () => {
  test("renders valid semantic <footer role='contentinfo' aria-label='Site Footer'> landmark", () => {
    const html = ReactDOMServer.renderToStaticMarkup(React.createElement(Footer));

    assert.ok(html.includes("<footer"), "Root element must render semantic <footer>");
    assert.ok(html.includes('role="contentinfo"'), "Must declare role='contentinfo'");
    assert.ok(html.includes('aria-label="Site Footer"'), "Must declare accessible aria-label");
  });

  test("renders atmospheric backdrop with specular rim and micro-mesh grid texture", () => {
    const html = ReactDOMServer.renderToStaticMarkup(React.createElement(Footer));

    // Atmospheric layers (translated from Framer reference)
    assert.ok(
      html.includes("bg-gradient-to-r from-transparent via-white/[0.18] to-transparent"),
      "Must render top specular rim gradient line"
    );
    assert.ok(
      html.includes("bg-[radial-gradient(rgba(255,255,255,0.08)_1px,transparent_1px)]"),
      "Must render technical micro-mesh texture"
    );
    assert.ok(
      html.includes("bg-emerald-600/[0.04]") || html.includes("from-emerald-500/[0.07]"),
      "Must render subtle emerald ambient aurora bloom"
    );
  });

  test("renders official brand logo lockup and contest edition badges", () => {
    const html = ReactDOMServer.renderToStaticMarkup(React.createElement(Footer));

    assert.ok(
      html.includes('src="/brand/project-logo.png"'),
      "Must embed official brand logo lockup image"
    );
    assert.ok(
      html.includes('alt="Client Feedback Reconciler - Organize • Analyze • Clarify"'),
      "Logo image must include descriptive alt text"
    );
    assert.ok(
      html.includes("YIIC 8.0 Scaler Track"),
      "Must display contest track edition badge"
    );
    assert.ok(
      html.includes("Supervisory Revision Engine"),
      "Must display technical role designation"
    );
  });

  test("renders core manifesto principle and grounded target audience context", () => {
    const html = ReactDOMServer.renderToStaticMarkup(React.createElement(Footer));

    assert.ok(
      html.includes("The system doesn&#x27;t decide what the client meant. It makes uncertainty visible so the freelancer can decide.") ||
      html.includes("The system doesn't decide what the client meant. It makes uncertainty visible so the freelancer can decide."),
      "Must render editorial core principle"
    );
    assert.ok(
      html.includes("freelance designers, developers, and agency leads"),
      "Must describe real target audience without generic buzzwords"
    );
  });

  test("renders monumental fluid display wordmark derived from product identity", () => {
    const html = ReactDOMServer.renderToStaticMarkup(React.createElement(Footer));

    assert.ok(
      html.includes("CLIENT FEEDBACK RECONCILER"),
      "Must render oversized display wordmark"
    );
    assert.ok(
      html.includes("text-[clamp(2.35rem,8.3vw,9.5rem)]"),
      "Wordmark must use fluid typography clamp to prevent mobile overflow"
    );
    assert.ok(
      html.includes("Uncertainty Made Visible"),
      "Must include precision sub-label"
    );
    assert.ok(
      html.includes("Organize &bull; Analyze &bull; Clarify") ||
      html.includes("Organize • Analyze • Clarify"),
      "Must include official 3-pillar brand tagline"
    );
  });

  test("renders comprehensive multi-column navigation matrix", () => {
    const html = ReactDOMServer.renderToStaticMarkup(React.createElement(Footer));

    // Column 1: Landing page section links
    assert.ok(html.includes("Landing Sections"), "Must render Landing Sections category");
    assert.ok(html.includes('href="#prologue"') || html.includes('href="/#prologue"'), "Must link to #prologue");
    assert.ok(html.includes('href="#problem"') || html.includes('href="/#problem"'), "Must link to #problem");
    assert.ok(html.includes('href="#philosophy"') || html.includes('href="/#philosophy"'), "Must link to #philosophy");
    assert.ok(html.includes('href="#system"') || html.includes('href="/#system"'), "Must link to #system");
    assert.ok(html.includes('href="#workspace"') || html.includes('href="/#workspace"'), "Must link to #workspace");

    // Column 2: Informational documentation links
    assert.ok(html.includes("Documentation"), "Must render Documentation category");
    assert.ok(html.includes('href="/brief"'), "Must link to /brief");
    assert.ok(html.includes('href="/why"'), "Must link to /why");
    assert.ok(html.includes('href="/how-it-works"'), "Must link to /how-it-works");
    assert.ok(html.includes('href="/faq"'), "Must link to /faq");
    assert.ok(html.includes('href="/limitations"'), "Must link to /limitations");

    // Column 3: Architecture & Privacy
    assert.ok(html.includes("Architecture"), "Must render Architecture category");
    assert.ok(html.includes("Zero Server Storage"), "Must state Zero Server Storage");
    assert.ok(html.includes("Gemini 2.5 Flash / Pro"), "Must state supported AI models");
    assert.ok(html.includes("Human-in-the-Loop Core"), "Must state Human-in-the-Loop Core");

    // Column 4: Contest Edition & Action
    assert.ok(html.includes("Contest &amp; Stack") || html.includes("Contest & Stack"), "Must render Contest category");
    assert.ok(html.includes("YIIC 8.0 Scaler Track"), "Must state contest track");
  });

  test("renders functional interactive controls: Launch Workspace and Return to Top", () => {
    const html = ReactDOMServer.renderToStaticMarkup(React.createElement(Footer));

    assert.ok(
      html.includes("Launch Workspace"),
      "Must render direct jump CTA to workspace"
    );
    assert.ok(
      html.includes('aria-label="Return to top of page"'),
      "Must render accessible Return to Top button"
    );
  });

  test("renders bottom legal, contest attribution, and verified tech stack row", () => {
    const html = ReactDOMServer.renderToStaticMarkup(React.createElement(Footer));

    const currentYear = new Date().getFullYear().toString();
    assert.ok(html.includes(currentYear), "Must render current copyright year");
    assert.ok(html.includes("Built for YIIC 8.0 Scaler Track"), "Must render contest attribution");

    assert.ok(html.includes("Next.js 15"), "Must list Next.js 15");
    assert.ok(html.includes("TypeScript"), "Must list TypeScript");
    assert.ok(html.includes("Tailwind CSS"), "Must list Tailwind CSS");
    assert.ok(html.includes("React Bits"), "Must list React Bits");
    assert.ok(html.includes("Gemini 2.5"), "Must list Gemini 2.5");
  });
});
