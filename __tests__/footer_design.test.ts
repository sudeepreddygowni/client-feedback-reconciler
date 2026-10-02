import { test, describe } from "node:test";
import assert from "node:assert";

// Mock CSS imports for Node environment
if (typeof require !== "undefined" && require.extensions) {
  require.extensions[".css"] = () => {};
}

import React from "react";
import ReactDOMServer from "react-dom/server";
import { Footer } from "../components/Footer";

describe("Client Feedback Reconciler - Compact Editorial Footer Component", () => {
  test("renders valid semantic <footer role='contentinfo' aria-label='Site Footer'> landmark", () => {
    const html = ReactDOMServer.renderToStaticMarkup(React.createElement(Footer));

    assert.ok(html.includes("<footer"), "Root element must render semantic <footer>");
    assert.ok(html.includes('role="contentinfo"'), "Must declare role='contentinfo'");
    assert.ok(html.includes('aria-label="Site Footer"'), "Must declare accessible aria-label");
  });

  test("renders atmospheric backdrop with specular rim line and technical texture", () => {
    const html = ReactDOMServer.renderToStaticMarkup(React.createElement(Footer));

    assert.ok(
      html.includes("bg-gradient-to-r from-transparent via-white/[0.18] to-transparent"),
      "Must render top specular rim gradient line"
    );
    assert.ok(
      html.includes("bg-[radial-gradient(rgba(255,255,255,0.08)_1px,transparent_1px)]"),
      "Must render technical micro-mesh texture"
    );
    assert.ok(
      html.includes("bg-emerald-600/[0.04]"),
      "Must render subtle emerald ambient bloom"
    );
  });

  test("does NOT render oversized logo image or giant clamp display typography", () => {
    const html = ReactDOMServer.renderToStaticMarkup(React.createElement(Footer));

    // Specifically verify removal of the previous large logo and oversized banner
    assert.strictEqual(
      html.includes('src="/brand/project-logo.png"'),
      false,
      "Must NOT embed oversized brand logo image in footer"
    );
    assert.strictEqual(
      html.includes("text-[clamp(2.35rem,8.3vw,9.5rem)]"),
      false,
      "Must NOT render giant fluid clamp typography in footer"
    );
  });

  test("renders compact editorial brand name, strapline, and core principle", () => {
    const html = ReactDOMServer.renderToStaticMarkup(React.createElement(Footer));

    assert.ok(
      html.includes("Client Feedback Reconciler"),
      "Must render brand name"
    );
    assert.ok(
      html.includes("Turn messy client feedback into an evidence-backed revision brief."),
      "Must render concise strapline"
    );
    assert.ok(
      html.includes("The system doesn&#x27;t decide what the client meant. It makes uncertainty visible so the freelancer can decide.") ||
      html.includes("The system doesn't decide what the client meant. It makes uncertainty visible so the freelancer can decide."),
      "Must render core editorial principle"
    );
  });

  test("renders all 5 informational documentation routes and workspace link", () => {
    const html = ReactDOMServer.renderToStaticMarkup(React.createElement(Footer));

    assert.ok(html.includes('href="/brief"'), "Must link to /brief");
    assert.ok(html.includes('href="/why"'), "Must link to /why");
    assert.ok(html.includes('href="/how-it-works"'), "Must link to /how-it-works");
    assert.ok(html.includes('href="/faq"'), "Must link to /faq");
    assert.ok(html.includes('href="/limitations"'), "Must link to /limitations");
    assert.ok(html.includes('href="/#workspace"'), "Must link to /#workspace");
  });

  test("renders contest edition attribution, human-in-the-loop guarantee, and copyright", () => {
    const html = ReactDOMServer.renderToStaticMarkup(React.createElement(Footer));

    assert.ok(html.includes("Built for YIIC 8.0 Scaler Track"), "Must state contest track");
    assert.ok(html.includes("Human-reviewed by design"), "Must state Human-reviewed by design");

    const currentYear = new Date().getFullYear().toString();
    assert.ok(html.includes(currentYear), "Must include current copyright year");
    assert.ok(html.includes('aria-label="Scroll to top of page"'), "Must provide scroll to top action");
  });
});
