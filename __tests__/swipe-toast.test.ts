import { test, describe } from "node:test";
import assert from "node:assert";

// Mock CSS imports for Node environment
if (typeof require !== "undefined" && require.extensions) {
  require.extensions[".css"] = () => {};
}

import React from "react";
import ReactDOMServer from "react-dom/server";

// Dynamically require SwipeToast and ToastProvider after CSS mock is active
const SwipeToast = require("../components/SwipeToast").default;
const { ToastProvider } = require("../lib/toastContext");

describe("React Bits SwipeToast Component Integration", () => {
  test("renders default title and card structure with accessibility attributes", () => {
    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(SwipeToast, {
        title: "Revision brief copied",
        open: true,
      })
    );

    assert.ok(html.includes("swipe-toast"), "Root container should have swipe-toast class");
    assert.ok(html.includes("Revision brief copied"), "Should render title text");
    assert.ok(html.includes('role="status"'), "Card should have role='status' for screen-readers");
    assert.ok(html.includes('aria-live="polite"'), "Card should have aria-live='polite'");
    assert.ok(html.includes('tabindex="0"'), "Card should have tabIndex=0 for keyboard accessibility");
    assert.ok(html.includes('data-inline="false"'), "Default presentation should be fixed (data-inline=false)");
  });

  test("renders optional description, action button, and custom icon", () => {
    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(SwipeToast, {
        title: "Feedback cleared",
        description: "Input and context have been cleared.",
        actionLabel: "Undo",
        icon: React.createElement("span", { className: "custom-icon" }, "✓"),
        open: true,
      })
    );

    assert.ok(html.includes("Feedback cleared"), "Should render title");
    assert.ok(html.includes("Input and context have been cleared."), "Should render description");
    assert.ok(html.includes("custom-icon"), "Should render custom icon container");
    assert.ok(html.includes('class="swipe-toast__action"'), "Should render action button");
    assert.ok(html.includes("Undo"), "Should render action label");
  });

  test("renders close button with accessible label when closeButton={true}", () => {
    const htmlWithClose = ReactDOMServer.renderToStaticMarkup(
      React.createElement(SwipeToast, {
        title: "Test with close",
        closeButton: true,
        open: true,
      })
    );

    assert.ok(htmlWithClose.includes('class="swipe-toast__close"'), "Should render close button");
    assert.ok(htmlWithClose.includes('aria-label="Close notification"'), "Close button must have aria-label");

    const htmlWithoutClose = ReactDOMServer.renderToStaticMarkup(
      React.createElement(SwipeToast, {
        title: "Test without close",
        closeButton: false,
        open: true,
      })
    );

    assert.ok(!htmlWithoutClose.includes('class="swipe-toast__close"'), "Close button should not render when false");
  });

  test("applies custom design system styles and CSS variables", () => {
    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(SwipeToast, {
        title: "Styled Toast",
        background: "#12141a",
        color: "#f4f4f6",
        fuseColor: "#10b981",
        width: 380,
        radius: 12,
        open: true,
      })
    );

    assert.ok(html.includes("--st-bg:#12141a"), "Should apply custom background CSS variable");
    assert.ok(html.includes("--st-ink:#f4f4f6"), "Should apply custom color CSS variable");
    assert.ok(html.includes("--st-fuse:#10b981"), "Should apply custom fuseColor CSS variable");
    assert.ok(html.includes("--st-w:380px"), "Should apply custom width CSS variable");
    assert.ok(html.includes("--st-radius:12px"), "Should apply custom radius CSS variable");
  });

  test("duration={0} disables fuse progress line", () => {
    const htmlZeroDuration = ReactDOMServer.renderToStaticMarkup(
      React.createElement(SwipeToast, {
        title: "Persistent Toast",
        duration: 0,
        open: true,
      })
    );

    assert.ok(htmlZeroDuration.includes('data-fuse="none"'), "Fuse should be disabled when duration is 0");

    const htmlWithDuration = ReactDOMServer.renderToStaticMarkup(
      React.createElement(SwipeToast, {
        title: "Timed Toast",
        duration: 4000,
        fuse: "bottom",
        open: true,
      })
    );

    assert.ok(htmlWithDuration.includes('data-fuse="bottom"'), "Fuse should be bottom when duration > 0");
  });

  test("dismissible={false} sets data-dismissible='false'", () => {
    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(SwipeToast, {
        title: "Non-dismissible",
        dismissible: false,
        open: true,
      })
    );

    assert.ok(html.includes('data-dismissible="false"'), "data-dismissible should be false");
  });

  test("inline={true} sets data-inline='true' for contained layout", () => {
    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(SwipeToast, {
        title: "Inline notification",
        inline: true,
        open: true,
      })
    );

    assert.ok(html.includes('data-inline="true"'), "data-inline should be true");
  });
});

describe("Toast Provider & Stacking Architecture", () => {
  test("ToastProvider renders children without visual interference when empty and uses brand completion styling", () => {
    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(ToastProvider, null, React.createElement("div", { id: "child" }, "Child Content"))
    );

    assert.ok(html.includes("Child Content"), "Should render children cleanly");
    assert.ok(!html.includes("swipe-toast"), "No toasts should be rendered when empty");

    const source = require("node:fs").readFileSync(
      require("node:path").resolve(__dirname, "../lib/toastContext.tsx"),
      "utf-8"
    );
    assert.ok(source.includes("var(--brand-fill"), "Success toast must use brand electric-blue token");
    assert.ok(source.includes('stroke="#ffffff"'), "Success toast must render crisp white outline check icon");
    assert.ok(!source.includes("#0b7a4a"), "Success toast must NOT retain decorative green fill");
  });
});
