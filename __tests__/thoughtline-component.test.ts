import { test, describe } from "node:test";
import assert from "node:assert";

// Mock CSS imports for Node environment
if (typeof require !== "undefined" && require.extensions) {
  require.extensions[".css"] = () => {};
}

import React from "react";
import ReactDOMServer from "react-dom/server";
import { createRequestContext } from "../lib/requestContext";

// Dynamically require components after CSS extension handler is active
const { ReconciliationThoughtLine } = require("../components/ReconciliationThoughtLine");
const { AnalysisProgress } = require("../components/AnalysisProgress");

describe("ReconciliationThoughtLine & AnalysisProgress Component Integration", () => {
  test("Renders content-aware website task headline, supporting line, and steps in ThoughtLine", () => {
    const context = createRequestContext({
      rawFeedback: "Change the hero heading to Build Better. Move the CTA underneath the heading. Keep the existing dark background.",
      selectedModelId: "gemini-flash-lite-latest",
    });

    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(ReconciliationThoughtLine, {
        status: "request_in_flight",
        context,
      })
    );

    // Primary animated label must be the content-aware task headline
    assert.ok(
      html.includes("Reviewing website revision feedback"),
      "Should render website task headline in ThoughtLine"
    );

    // Supporting line must describe the exact extracted topics
    assert.ok(
      html.includes("Your feedback covers the hero heading, CTA placement, and existing dark background."),
      "Should render contextual supporting line"
    );

    // Status line must mention the requested model
    assert.ok(
      html.includes("Waiting for Gemini Flash-Lite (Default) to return the structured analysis."),
      "Should render status line with model"
    );

    // Checklist steps must contain the contextual stage description
    assert.ok(
      html.includes("Received the current website revision feedback."),
      "Stage 1 step should be contextual"
    );
    assert.ok(
      html.includes("Waiting for analysis of the submitted hero heading, CTA placement, and dark background feedback."),
      "Stage 2 step should be contextual"
    );

    // Must NOT contain generic fallback or fabricated findings
    assert.ok(!html.includes("Awaiting upstream model analysis…"));
    assert.ok(!html.includes("conflicts surfaced"));
  });

  test("Renders content-aware mobile app revisions in ThoughtLine", () => {
    const context = createRequestContext({
      rawFeedback: "Move the save button to the bottom. Increase the spacing on the settings screen. Keep the current navigation.",
      selectedModelId: "gemini-flash-lite-latest",
    });

    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(ReconciliationThoughtLine, {
        status: "request_in_flight",
        context,
      })
    );

    assert.ok(
      html.includes("Reviewing mobile app revisions"),
      "Should render mobile task headline in ThoughtLine"
    );
    assert.ok(
      html.includes("Your feedback covers save-button placement, settings-screen spacing, and navigation."),
      "Should render mobile supporting line"
    );
    assert.ok(
      html.includes("Received the current mobile app revision feedback."),
      "Stage 1 step should be mobile specific"
    );
  });

  test("AnalysisProgress header and ThoughtLine change meaningfully between two different submissions", () => {
    const websiteCtx = createRequestContext({
      rawFeedback: "Change the hero heading to Build Better. Move the CTA underneath the heading. Keep the existing dark background.",
    });

    const mobileCtx = createRequestContext({
      rawFeedback: "Move the save button to the bottom. Increase the spacing on the settings screen. Keep the current navigation.",
    });

    const websiteHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(AnalysisProgress, {
        status: "request_in_flight",
        context: websiteCtx,
      })
    );

    const mobileHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(AnalysisProgress, {
        status: "request_in_flight",
        context: mobileCtx,
      })
    );

    // Assert website elements
    assert.ok(websiteHtml.includes("Reviewing website revision feedback"));
    assert.ok(websiteHtml.includes("hero heading, CTA placement, and existing dark background"));
    assert.ok(!websiteHtml.includes("save-button"));

    // Assert mobile elements
    assert.ok(mobileHtml.includes("Reviewing mobile app revisions"));
    assert.ok(mobileHtml.includes("save-button placement, settings-screen spacing, and navigation"));
    assert.ok(!mobileHtml.includes("hero heading"));
  });

  test("Success state renders real grounded summary findings and keyTakeaway", () => {
    const summary = {
      keyTakeaway: "Client confirmed heading change but requested retaining dark background.",
      overallTone: "Constructive",
      requirementCount: 3,
      conflictCount: 1,
      tensionCount: 1,
      duplicateCount: 0,
      ambiguityCount: 1,
      totalMessagesAnalyzed: 2,
    };

    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(ReconciliationThoughtLine, {
        status: "success",
        summary,
      })
    );

    assert.ok(html.includes("Reconciliation complete"));
    assert.ok(html.includes("3 requirements identified"));
    assert.ok(html.includes("1 conflict surfaced"));
    assert.ok(html.includes("1 stylistic tension identified"));
    assert.ok(html.includes("1 ambiguity flagged"));
    assert.ok(!html.includes("duplicate")); // 0 count omitted
    assert.ok(html.includes("Client confirmed heading change but requested retaining dark background."));
  });

  test("Cancelled and error states render honest feedback without retaining waiting state", () => {
    const cancelHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(ReconciliationThoughtLine, {
        status: "cancelled",
      })
    );
    assert.ok(cancelHtml.includes("Analysis cancelled"));
    assert.ok(cancelHtml.includes("Request aborted by user — no workspace changes applied."));
    assert.ok(!cancelHtml.includes("Waiting for"));

    const errorHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(ReconciliationThoughtLine, {
        status: "error",
        errorMessage: "Network connection lost",
      })
    );
    assert.ok(errorHtml.includes("Reconciliation interrupted"));
    assert.ok(errorHtml.includes("Error: Network connection lost"));
  });

  test("AnalysisProgress completed state preserves 5-stage timeline with checkmarks, grounded ThoughtLine findings, and solid completion bar", () => {
    const context = createRequestContext({
      rawFeedback: "Change the hero heading to Build Better. Move the CTA underneath the heading. Keep the existing dark background.",
      selectedModelId: "gemini-flash-lite-latest",
    });

    const summary = {
      keyTakeaway: "Client confirmed heading change but requested retaining dark background.",
      overallTone: "Constructive",
      requirementCount: 3,
      conflictCount: 1,
      tensionCount: 1,
      duplicateCount: 0,
      ambiguityCount: 1,
      totalMessagesAnalyzed: 2,
    };

    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(AnalysisProgress, {
        status: "success",
        context,
        summary,
        analysisDuration: 2.4,
      })
    );

    // 1. Badge must reflect Stage 5 Results Ready
    assert.ok(html.includes("STAGE 5/5 • RESULTS READY"), "Should show Stage 5 Results Ready badge");

    // 2. Elapsed time must display the passed analysisDuration
    assert.ok(html.includes("2.4s"), "Should display real analysisDuration");

    // 3. Cancel button must NOT be present
    assert.ok(!html.includes("Cancel active reconciliation"), "Cancel button should be hidden in completed state");

    // 4. Solid completed progress bar instead of indeterminate sweep
    assert.ok(html.includes("bg-emerald-500 rounded-full shadow-"), "Should render solid complete bar");
    assert.ok(!html.includes("animate-indeterminate"), "Should not show animate-indeterminate in completed state");

    // 5. ThoughtLine grounded findings rendered from summary
    assert.ok(html.includes("Reconciliation complete"), "ThoughtLine should be marked complete");
    assert.ok(html.includes("3 requirements identified"), "Should include grounded requirement count");
    assert.ok(html.includes("1 conflict surfaced"), "Should include grounded conflict count");
    assert.ok(html.includes("Client confirmed heading change but requested retaining dark background."), "Should include keyTakeaway");

    // 6. Stepper: all 5 stages should have checkmark icon (not numbers 1..5)
    assert.ok(!html.includes("<span>1</span>"), "Stage 1 should render checkmark, not number");
    assert.ok(!html.includes("<span>2</span>"), "Stage 2 should render checkmark, not number");
    assert.ok(!html.includes("<span>3</span>"), "Stage 3 should render checkmark, not number");
    assert.ok(!html.includes("<span>4</span>"), "Stage 4 should render checkmark, not number");
    assert.ok(!html.includes("<span>5</span>"), "Stage 5 should render checkmark, not number");
  });
});
