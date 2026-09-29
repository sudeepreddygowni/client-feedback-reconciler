import { test, describe } from "node:test";
import assert from "node:assert";

// Mock CSS imports for Node environment
if (typeof require !== "undefined" && require.extensions) {
  require.extensions[".css"] = () => {};
}

import React from "react";
import ReactDOMServer from "react-dom/server";

// Import WebPreload after CSS mock is active
const { WebPreload } = require("../components/WebPreload");

describe("Framer WebPreload Visual Refinement Integration", () => {
  test("renders full-screen overlay with solid near-black background and accessible status attributes", () => {
    const html = ReactDOMServer.renderToStaticMarkup(React.createElement(WebPreload));

    assert.ok(html.includes('data-testid="web-preload-overlay"'), "Should contain web-preload-overlay test ID");
    assert.ok(html.includes('role="status"'), "Should declare role='status' for screen readers");
    assert.ok(html.includes('aria-live="polite"'), "Should declare aria-live='polite'");
    assert.ok(html.includes("fixed inset-0 z-[100]"), "Should cover viewport with top-level z-index 100");
    assert.ok(html.includes("bg-[#08090B]"), "Should use solid near-black background #08090B");
    assert.ok(
      html.includes("Loading Client Feedback Reconciler..."),
      "Should provide accessible loading announcement for assistive technology"
    );
  });

  test("does NOT render cyan and lime radial glow elements", () => {
    const html = ReactDOMServer.renderToStaticMarkup(React.createElement(WebPreload));

    assert.ok(!html.includes('data-testid="radial-cyan"'), "Cyan radial blur glow must be removed");
    assert.ok(!html.includes('data-testid="radial-lime"'), "Lime radial blur glow must be removed");
    assert.ok(!html.includes("bg-cyan-400"), "Cyan accent must not be present in decorative gradients");
    assert.ok(!html.includes("bg-lime-400"), "Lime accent must not be present in decorative gradients");
    assert.ok(!html.includes("blur-[57px]"), "Oversized 57px blur elements must be removed");
  });

  test("renders restrained mint-green accent consistent with landing page", () => {
    const html = ReactDOMServer.renderToStaticMarkup(React.createElement(WebPreload));

    assert.ok(html.includes('data-testid="mint-accent"'), "Should contain restrained mint accent");
    assert.ok(html.includes("bg-emerald-400"), "Should use emerald-400 for green status dot");
    assert.ok(html.includes("w-1.5 h-1.5 rounded-full"), "Should match landing page 1.5x1.5 rounded status indicator");
  });

  test("renders character-tokenized brand heading with off-white text and no SYLVEN placeholder", () => {
    const html = ReactDOMServer.renderToStaticMarkup(React.createElement(WebPreload));

    // Verify SYLVEN placeholder is absent
    assert.ok(!html.includes("SYLVEN"), "Should not contain the unbranded SYLVEN placeholder");

    // Verify letters of default product name are rendered as spans
    assert.ok(html.includes(">C</span>"), "Should contain letter C");
    assert.ok(html.includes(">L</span>"), "Should contain letter L");
    assert.ok(html.includes(">I</span>"), "Should contain letter I");
    assert.ok(html.includes(">E</span>"), "Should contain letter E");
    assert.ok(html.includes(">N</span>"), "Should contain letter N");
    assert.ok(html.includes(">T</span>"), "Should contain letter T");
    assert.ok(html.includes("text-zinc-100"), "Should use off-white text for primary heading");
  });

  test("renders primary tagline 'Make uncertainty visible.' as initial message", () => {
    const html = ReactDOMServer.renderToStaticMarkup(React.createElement(WebPreload));

    assert.ok(html.includes("Make uncertainty visible."), "Should render primary tagline");
    assert.ok(html.includes("text-zinc-400"), "Should render secondary text in muted neutral gray");
  });

  test("supports custom brandName and custom taglines", () => {
    const customBrand = "AUDIT BRIEF";
    const customTaglines = ["Detect ambiguities directly", "Trace source evidence"];

    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(WebPreload, {
        brandName: customBrand,
        taglines: customTaglines,
      })
    );

    // Verify custom brand letters
    assert.ok(html.includes(">A</span>") && html.includes(">U</span>") && html.includes(">D</span>"), "Should render custom brand characters");
    // Verify custom tagline
    assert.ok(html.includes("Detect ambiguities directly"), "Should render custom tagline");
  });

  test("accepts duration and interval customization props without runtime error", () => {
    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(WebPreload, {
        desktopDurationMs: 2500,
        mobileDurationMs: 2800,
        sloganIntervalMs: 1500,
      })
    );

    assert.ok(html.includes('data-testid="web-preload-overlay"'), "Should render configured component safely");
  });
});
