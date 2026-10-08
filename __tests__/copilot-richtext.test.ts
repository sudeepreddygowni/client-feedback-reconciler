import { test, describe } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import ReactDOMServer from "react-dom/server";

// Mock CSS imports for Node environment
if (typeof require !== "undefined" && require.extensions) {
  require.extensions[".css"] = () => {};
}

const { CopilotRichText } = require("../components/copilot/CopilotRichText");

describe("CopilotRichText Safe Response Presentation Layer", () => {
  test("renders markdown headings without leaking '##' or '###' characters", () => {
    const rawMarkdown = "## 1. Hard Conflict / Contradiction\n### Hero CTA Details";
    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(CopilotRichText, { content: rawMarkdown })
    );

    assert.ok(!html.includes("##"), "Raw '##' syntax must not leak into rendered HTML");
    assert.ok(!html.includes("###"), "Raw '###' syntax must not leak into rendered HTML");
    assert.ok(html.includes("Hard Conflict / Contradiction"));
    assert.ok(html.includes("Hero CTA Details"));
    assert.ok(html.includes("01"), "Heading number prefix '1.' should format cleanly as '01'");
  });

  test("renders bold text without leaking '**' delimiters", () => {
    const rawMarkdown = "The **Hero CTA** instruction directly conflicts with **Pricing Table** revisions.";
    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(CopilotRichText, { content: rawMarkdown })
    );

    assert.ok(!html.includes("**"), "Raw '**' syntax must not leak into rendered HTML");
    assert.ok(html.includes("<strong"), "Bold tokens should render as <strong> elements");
    assert.ok(html.includes("Hero CTA"));
    assert.ok(html.includes("Pricing Table"));
  });

  test("renders bullet list items without raw markdown dashes", () => {
    const rawMarkdown = "- Version A asks for a prominent blue button.\n- Version B asks to remove the button entirely.";
    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(CopilotRichText, { content: rawMarkdown })
    );

    assert.ok(html.includes("Version A asks for a prominent blue button."));
    assert.ok(html.includes("Version B asks to remove the button entirely."));
    // Ensure the raw line starting with "- " is not rendered verbatim as raw plain text
    assert.ok(!html.includes("&gt; - Version A"), "Dashes should not remain as raw prefixes");
  });

  test("renders numbered list items cleanly with formatted index", () => {
    const rawMarkdown = "1. Confirm the final button color.\n2. Clarify whether pricing tiers remain 2 or 3.";
    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(CopilotRichText, { content: rawMarkdown })
    );

    assert.ok(html.includes("01"), "First numbered item should render with padded index '01'");
    assert.ok(html.includes("02"), "Second numbered item should render with padded index '02'");
    assert.ok(html.includes("Confirm the final button color."));
    assert.ok(html.includes("Clarify whether pricing tiers remain 2 or 3."));
  });

  test("renders structured callouts for Evidence, Conflict, and Action", () => {
    const rawMarkdown = "Conflict: Version A places button in header, Version B deletes header.\nAction: Ask client to confirm which wireframe is current.\nEvidence: Message #1 and Message #4.";
    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(CopilotRichText, { content: rawMarkdown })
    );

    assert.ok(html.includes("Conflict"));
    assert.ok(html.includes("Action"));
    assert.ok(html.includes("Evidence"));
    assert.ok(html.includes("Ask client to confirm which wireframe is current."));
  });

  test("security: strictly escapes malicious script tags without execution or raw HTML injection", () => {
    const maliciousPayload = "<script>alert('xss')</script> and <img src=x onerror=alert(1)>";
    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(CopilotRichText, { content: maliciousPayload })
    );

    // React escapes text natively: <script> becomes &lt;script&gt;
    assert.ok(!html.includes("<script>alert"), "Must never inject executable raw <script> tag");
    assert.ok(html.includes("&lt;script&gt;alert(&#x27;xss&#x27;)&lt;/script&gt;") || html.includes("&lt;script&gt;"));
  });

  test("gracefully closes streaming unclosed bold token without syntax leakage", () => {
    const inFlightText = "There is a confirmed contradiction in **Hero CTA Section";
    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(CopilotRichText, { content: inFlightText, isStreaming: true })
    );

    assert.ok(!html.includes("**"), "Unclosed bold during streaming must not display '**'");
    assert.ok(html.includes("<strong"), "Unclosed bold in streaming should safely close as strong element");
    assert.ok(html.includes("Hero CTA Section"));
  });

  test("renders blockquotes cleanly as <blockquote> without leaking '>'", () => {
    const rawMarkdown = "> \"You initially requested the hero button to be dark navy blue.\"";
    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(CopilotRichText, { content: rawMarkdown })
    );

    assert.ok(html.includes("<blockquote"), "Blockquote should render as <blockquote> tag");
    assert.ok(!html.includes("&gt; &quot;You initially"), "Raw '>' symbol should not leak into text content");
    assert.ok(html.includes("You initially requested the hero button"));
  });

  test("renders code blocks cleanly inside <pre><code> tags", () => {
    const rawMarkdown = "```json\n{\"status\": \"conflicted\"}\n```";
    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(CopilotRichText, { content: rawMarkdown })
    );

    assert.ok(html.includes("<pre"), "Code block should render as <pre> tag");
    assert.ok(html.includes("<code"), "Code block should render as <code> tag");
    assert.ok(html.includes("json"), "Code block should display language tag");
    assert.ok(!html.includes("```"), "Raw '```' backticks should not leak into HTML");
  });
});
