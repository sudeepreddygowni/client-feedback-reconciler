import { test, describe } from "node:test";
import assert from "node:assert";

// Mock CSS imports for Node environment
if (typeof require !== "undefined" && require.extensions) {
  require.extensions[".css"] = () => {};
}

import React from "react";
import ReactDOMServer from "react-dom/server";

const { LiquidGlassNavbar } = require("../components/LiquidGlassNavbar");
const { FeedbackInput } = require("../components/FeedbackInput");
const { ExportBriefModal } = require("../components/results/ExportBriefModal");
const { EvidenceModal } = require("../components/results/EvidenceModal");

describe("Mobile UX Stabilization & Responsive Architecture Hardening", () => {
  describe("1. LiquidGlassNavbar Mobile Constraints", () => {
    test("navbar header includes safe mobile horizontal padding to prevent collision with floating menu trigger", () => {
      const html = ReactDOMServer.renderToStaticMarkup(
        React.createElement(LiquidGlassNavbar, { hasResults: false })
      );

      // Header container has symmetric safe padding on mobile viewports
      assert.ok(
        html.includes("px-3") && html.includes("sm:px-4"),
        "Navbar must have safe mobile horizontal padding preventing collision with menu trigger"
      );
    });

    test("brand link enforces min-h touch target and responsive typography", () => {
      const html = ReactDOMServer.renderToStaticMarkup(
        React.createElement(LiquidGlassNavbar, { hasResults: false })
      );

      assert.ok(
        html.includes("min-h-[44px]") || html.includes("min-h-"),
        "Brand link must have touch target sizing"
      );
      assert.ok(
        html.includes("text-[9px]") && html.includes("sm:text-xs"),
        "Brand text must scale down gracefully on 360px viewports"
      );
    });
  });

  describe("2. Workspace Header & Action Controls", () => {
    test("FeedbackInput header uses flex-wrap and touch-friendly Clear button", () => {
      const html = ReactDOMServer.renderToStaticMarkup(
        React.createElement(FeedbackInput, {
          rawFeedback: "This is test feedback for the reconciler",
          projectContext: "",
          isLoading: false,
          onFeedbackChange: () => {},
          onContextChange: () => {},
          onSubmit: () => {},
          onClear: () => {},
        })
      );

      // Workspace editor header flex-wrap
      assert.ok(
        html.includes("flex-wrap"),
        "FeedbackInput header must allow flex-wrap on narrow screens"
      );

      // Clear button touch target
      assert.ok(
        html.includes("min-h-[36px]"),
        "Clear button must provide accessible touch target on mobile"
      );
    });
  });

  describe("3. ExportBriefModal & EvidenceModal Responsive Design", () => {
    const mockReconciliation = {
      summary: {
        keyTakeaway: "Test summary takeaway",
        conflictCount: 1,
        tensionCount: 0,
        ambiguityCount: 1,
        duplicateCount: 0,
        requirementCount: 2,
      },
      conflicts: [
        {
          id: "conf-1",
          topic: "CTA Color",
          conflictType: "direct_contradiction",
          earlierInstruction: { messageIndex: 1, statement: "Use navy blue", quote: "use navy blue" },
          laterInstruction: { messageIndex: 2, statement: "Use electric green", quote: "use electric green" },
          recommendedQuestion: "Which color should we use?",
        },
      ],
      tensions: [],
      ambiguities: [
        {
          id: "amb-1",
          vaguePhrase: "Make it modern",
          clarificationQuestion: "What visual style is preferred?",
          suggestedOptions: ["Clean minimalism", "Bold brutalism"],
          strategy: "GROUNDED_CHOICE",
        },
      ],
      duplicates: [],
      requirements: [
        {
          id: "req-1",
          title: "Update CTA button",
          description: "Update the button design",
          priority: "high",
          category: "ui",
          evidence: ["use navy blue"],
        },
      ],
    };

    test("ExportBriefModal renders responsive grid tabs on mobile", () => {
      const html = ReactDOMServer.renderToStaticMarkup(
        React.createElement(ExportBriefModal, {
          reconciliation: mockReconciliation as any,
          isOpen: true,
          onClose: () => {},
        })
      );

      assert.ok(
        html.includes("grid-cols-1 sm:grid-cols-2"),
        "ExportBriefModal tab container must stack on mobile and span 2 columns on desktop"
      );
      assert.ok(
        html.includes("min-h-[40px]"),
        "Action buttons in ExportBriefModal must meet touch target standards"
      );
    });
  });
});
