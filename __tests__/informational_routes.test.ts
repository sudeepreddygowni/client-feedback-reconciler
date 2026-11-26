import { test, describe } from "node:test";
import assert from "node:assert";

// Mock CSS imports for Node test environment
if (typeof require !== "undefined" && require.extensions) {
  require.extensions[".css"] = () => {};
}

import React from "react";
import ReactDOMServer from "react-dom/server";

import { INFORMATIONAL_NAV_ITEMS, STAGGERED_SOCIAL_ITEMS } from "../lib/navigation";
import { Footer } from "../components/Footer";

// Require the informational pages
const BriefPage = require("../app/brief/page").default;
const WhyPage = require("../app/why/page").default;
const HowItWorksPage = require("../app/how-it-works/page").default;
const FAQPage = require("../app/faq/page").default;
const LimitationsPage = require("../app/limitations/page").default;

describe("Informational Routes & Navigation Architecture", () => {
  test("INFORMATIONAL_NAV_ITEMS defines exactly 5 dedicated routes in order", () => {
    assert.strictEqual(
      INFORMATIONAL_NAV_ITEMS.length,
      5,
      "Must have exactly 5 informational routes"
    );

    const routes = INFORMATIONAL_NAV_ITEMS.map((item) => item.link);
    assert.deepStrictEqual(
      routes,
      ["/brief", "/why", "/how-it-works", "/faq", "/limitations"],
      "Route paths must match specification"
    );

    const labels = INFORMATIONAL_NAV_ITEMS.map((item) => item.label);
    assert.deepStrictEqual(
      labels,
      ["Brief", "Why It Exists", "How It Works", "FAQ", "Limitations"],
      "Labels must be clear and user-friendly"
    );
  });

  test("STAGGERED_SOCIAL_ITEMS contains YIIC 8.0 Scaler Track attribution", () => {
    const hasScalerTrack = STAGGERED_SOCIAL_ITEMS.some((s) =>
      s.label.includes("Scaler Track")
    );
    assert.ok(hasScalerTrack, "Social items must include Scaler Track attribution");
  });

  test("Footer component renders brand, core principle, and all 5 informational links", () => {
    const html = ReactDOMServer.renderToStaticMarkup(React.createElement(Footer));

    assert.ok(html.includes("Client Feedback Reconciler"), "Must render brand name");
    assert.ok(html.includes("YIIC 8.0 Scaler Track"), "Must include contest attribution");
    assert.ok(
      html.includes("The system doesn&#x27;t decide what the client meant") ||
      html.includes("The system doesn't decide what the client meant"),
      "Must display core principle in footer"
    );

    // Links to all 5 informational pages
    assert.ok(html.includes('href="/brief"'), "Footer must link to /brief");
    assert.ok(html.includes('href="/why"'), "Footer must link to /why");
    assert.ok(html.includes('href="/how-it-works"'), "Footer must link to /how-it-works");
    assert.ok(html.includes('href="/faq"'), "Footer must link to /faq");
    assert.ok(html.includes('href="/limitations"'), "Footer must link to /limitations");
    assert.ok(
      html.includes('href="/workspace"') || html.includes('href="/#workspace"'),
      "Footer must link to /workspace"
    );
  });

  test("BriefPage (/brief) renders target audience, 5 feedback toxins, and MVP scope", () => {
    const html = ReactDOMServer.renderToStaticMarkup(React.createElement(BriefPage));

    assert.ok(html.includes("Client Feedback Reconciler: Product Brief"), "Must render page title");
    assert.ok(html.includes("Target Audience"), "Must render Target Audience section");
    assert.ok(html.includes("Solo Contractors"), "Must detail freelancers target");
    assert.ok(html.includes("5 Feedback Toxins"), "Must explain 5 Feedback Toxins");
    assert.ok(html.includes("CONTRADICTIONS"), "Must cover contradictions");
    assert.ok(html.includes("DUPLICATES"), "Must cover duplicates");
    assert.ok(html.includes("SUPERSEDED"), "Must cover superseded");
    assert.ok(html.includes("AMBIGUITIES"), "Must cover ambiguities");
    assert.ok(html.includes("What the System Does NOT Do"), "Must define MVP boundaries");
  });

  test("WhyPage (/why) renders fragmentation trap, chatbot flaws, and grounded evidence", () => {
    const html = ReactDOMServer.renderToStaticMarkup(React.createElement(WhyPage));

    assert.ok(html.includes("Why Client Feedback Reconciler Exists"), "Must render page title");
    assert.ok(html.includes("The Fragmentation Trap"), "Must explain the fragmentation trap");
    assert.ok(html.includes("Why Generic Chat AI Fails"), "Must explain generic chat AI failures");
    assert.ok(html.includes("Synthetic Compromise"), "Must highlight chatbot compromise failure");
    assert.ok(
      html.includes("The system doesn&#x27;t decide what the client meant") ||
      html.includes("The system doesn't decide what the client meant"),
      "Must render the core axiom"
    );
    assert.ok(html.includes("Grounded Evidence Protects Scope"), "Must explain grounded evidence");
  });

  test("HowItWorksPage (/how-it-works) renders the 5-stage pipeline and multi-model failover", () => {
    const html = ReactDOMServer.renderToStaticMarkup(React.createElement(HowItWorksPage));

    assert.ok(html.includes("How the Reconciliation Engine Works"), "Must render page title");
    assert.ok(html.includes("The 5-Stage Lifecycle"), "Must render 5-Stage Lifecycle heading");

    // All 5 stages
    assert.ok(html.includes("Collect"), "Must render Stage 1 Collect");
    assert.ok(html.includes("Understand"), "Must render Stage 2 Understand");
    assert.ok(html.includes("Reconcile"), "Must render Stage 3 Reconcile");
    assert.ok(html.includes("Review"), "Must render Stage 4 Review");
    assert.ok(html.includes("Act"), "Must render Stage 5 Act");

    // Multi-model resilience
    assert.ok(html.includes("Multi-Model Resilience Architecture"), "Must describe model resilience");
    assert.ok(html.includes("Gemini Flash-Lite"), "Must detail Flash-Lite");
    assert.ok(html.includes("Gemini 3.1 Flash-Lite"), "Must detail 3.1 Flash-Lite");
    assert.ok(html.includes("Gemini Flash"), "Must detail Flash");
  });

  test("FAQPage (/faq) renders factual answers regarding database, code editing, and limits", () => {
    const html = ReactDOMServer.renderToStaticMarkup(React.createElement(FAQPage));

    assert.ok(html.includes("Frequently Asked Questions"), "Must render page title");
    assert.ok(
      html.includes("Does this tool store my client&#x27;s confidential messages in an external database?") ||
      html.includes("Does this tool store my client's confidential messages in an external database?"),
      "Must ask storage question"
    );
    assert.ok(html.includes("zero external databases"), "Must affirm zero external databases");
    assert.ok(html.includes("25,000 characters"), "Must mention 25,000 character limit");
    assert.ok(html.includes("Copy Markdown"), "Must describe export options");
  });

  test("LimitationsPage (/limitations) renders human review requirements and MVP boundaries", () => {
    const html = ReactDOMServer.renderToStaticMarkup(React.createElement(LimitationsPage));

    assert.ok(html.includes("Limitations &amp; Principles") || html.includes("Limitations & Principles"), "Must render page title");
    assert.ok(html.includes("The Non-Negotiable Human Review Principle"), "Must state human review principle");
    assert.ok(html.includes("Supervisory Guardrail"), "Must state supervisory guardrail");
    assert.ok(html.includes("Detected Conflicts vs. Confirmed Intent"), "Must contrast detected vs confirmed");
    assert.ok(html.includes("25,000 Character Input Limit"), "Must cite character limit");
  });
});
