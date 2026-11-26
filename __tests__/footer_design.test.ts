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

  test("renders approved structural footer grid without decorative blurs or giant branding", () => {
    const html = ReactDOMServer.renderToStaticMarkup(React.createElement(Footer));

    assert.ok(html.includes("site-footer"), "Must render site-footer container");
    assert.ok(html.includes('src="/brand/reconciler-logo.png"'), "Must render approved compact brand mark");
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
      html.includes("Human-reviewed revision briefs from messy client feedback."),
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
    assert.ok(html.includes('href="/workspace"'), "Must link to /workspace");
  });

  test("renders contest edition attribution and human-in-the-loop guarantee", () => {
    const html = ReactDOMServer.renderToStaticMarkup(React.createElement(Footer));

    assert.ok(html.includes("Built for YIIC 8.0 Scaler Track"), "Must state contest track");
    assert.ok(html.includes("Human-reviewed by design"), "Must state Human-reviewed by design");
  });
});
