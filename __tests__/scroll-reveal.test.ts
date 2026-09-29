import { test, describe } from "node:test";
import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";

// Mock CSS imports for Node environment
if (typeof require !== "undefined" && require.extensions) {
  require.extensions[".css"] = () => {};
}

import React from "react";
import ReactDOMServer from "react-dom/server";

// Import ScrollReveal after CSS mock is active
const ScrollReveal = require("../components/ScrollReveal").default;

describe("React Bits ScrollReveal Component Integration", () => {
  test("renders valid semantic heading and span structure without invalid <p> in <h2> nesting", () => {
    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(
        ScrollReveal,
        {
          as: "h2",
          containerClassName: "max-w-3xl",
          textClassName: "text-4xl font-semibold",
        },
        "Don't make the AI decide."
      )
    );

    assert.ok(html.startsWith("<h2"), "Root element should be <h2> by default or when configured as h2");
    assert.ok(html.includes('class="scroll-reveal max-w-3xl"'), "Should contain container classes");
    assert.ok(html.includes('class="scroll-reveal-text text-4xl font-semibold"'), "Should contain inner text classes");
    assert.ok(!html.includes("<p"), "Should NOT nest invalid <p> tag inside <h2>");
  });

  test("splits text into individual words wrapped in .scroll-reveal-word while preserving whitespace", () => {
    const text = "Turn messy client feedback into structured briefs";
    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(ScrollReveal, null, text)
    );

    const words = text.split(" ");
    for (const word of words) {
      assert.ok(
        html.includes(`<span class="scroll-reveal-word">${word}</span>`),
        `Should wrap word "${word}" in .scroll-reveal-word span`
      );
    }

    // Verify whitespace is preserved between word spans
    assert.ok(
      html.includes('</span> <span class="scroll-reveal-word">'),
      "Should retain spacing between consecutive word spans"
    );
  });

  test("preserves nested React elements, line breaks, and styling spans", () => {
    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(
        ScrollReveal,
        { as: "h2" },
        "Don't make the AI decide.",
        React.createElement("br", { key: "break" }),
        React.createElement(
          "span",
          { key: "highlight", className: "text-emerald-400 font-bold" },
          "Make the uncertainty visible."
        )
      )
    );

    assert.ok(html.includes("<br/>"), "Should preserve <br/> line break elements");
    assert.ok(html.includes('class="text-emerald-400 font-bold"'), "Should preserve nested styling wrapper");
    assert.ok(
      html.includes('<span class="text-emerald-400 font-bold"><span class="scroll-reveal-word">Make</span>'),
      "Should wrap words inside nested styling span with .scroll-reveal-word"
    );
    assert.ok(
      html.includes('<span class="scroll-reveal-word">visible.</span></span>'),
      "Should retain all nested words in sequence"
    );
  });

  test("supports polymorphic tags via as and textAs props", () => {
    const htmlP = ReactDOMServer.renderToStaticMarkup(
      React.createElement(
        ScrollReveal,
        { as: "p", textAs: "span" },
        "Paragraph variant"
      )
    );
    assert.ok(htmlP.startsWith("<p"), "Should support rendering as <p>");
    assert.ok(htmlP.includes("<span class=\"scroll-reveal-text\">"), "Inner element should render as <span>");

    const htmlDiv = ReactDOMServer.renderToStaticMarkup(
      React.createElement(
        ScrollReveal,
        { as: "div", textAs: "p" },
        "Div with p inner variant"
      )
    );
    assert.ok(htmlDiv.startsWith("<div"), "Should support rendering as <div>");
    assert.ok(htmlDiv.includes("<p class=\"scroll-reveal-text\">"), "Inner element should render as <p>");
  });

  test("gracefully handles numeric and mixed array children", () => {
    const htmlNumber = ReactDOMServer.renderToStaticMarkup(
      React.createElement(ScrollReveal, null, 2026)
    );
    assert.ok(htmlNumber.includes('<span class="scroll-reveal-word">2026</span>'), "Should wrap numeric child in word span");

    const htmlMixed = ReactDOMServer.renderToStaticMarkup(
      React.createElement(
        ScrollReveal,
        null,
        "Version ",
        8,
        " release"
      )
    );
    assert.ok(htmlMixed.includes('<span class="scroll-reveal-word">Version</span>'), "Should wrap string part");
    assert.ok(htmlMixed.includes('<span class="scroll-reveal-word">8</span>'), "Should wrap number part");
    assert.ok(htmlMixed.includes('<span class="scroll-reveal-word">release</span>'), "Should wrap subsequent string part");
  });

  test("accepts animation configuration props without errors", () => {
    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(
        ScrollReveal,
        {
          baseOpacity: 0.25,
          baseRotation: 1.5,
          enableBlur: false,
          blurStrength: 0,
          rotationEnd: "bottom 70%",
          wordAnimationEnd: "bottom 50%",
        },
        "Configured animation text"
      )
    );

    assert.ok(html.includes("Configured"), "Should render word 'Configured'");
    assert.ok(html.includes("animation"), "Should render word 'animation'");
    assert.ok(html.includes("text"), "Should render word 'text'");
  });

  test("verifies ScrollReveal.css contains accessible reduced-motion rules", () => {
    const cssPath = path.resolve(__dirname, "../components/reactbits/ScrollReveal.css");
    const cssContent = fs.readFileSync(cssPath, "utf-8");

    assert.ok(
      cssContent.includes("@media (prefers-reduced-motion: reduce)"),
      "CSS must include prefers-reduced-motion media query"
    );
    assert.ok(
      cssContent.includes("opacity: 1 !important;"),
      "Reduced motion must guarantee full opacity"
    );
    assert.ok(
      cssContent.includes("transform: none !important;"),
      "Reduced motion must eliminate transforms"
    );
    assert.ok(
      cssContent.includes("filter: none !important;"),
      "Reduced motion must eliminate blur filters"
    );
  });
});
