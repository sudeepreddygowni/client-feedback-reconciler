import { test, describe } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import ReactDOMServer from "react-dom/server";

// Mock CSS imports for Node environment
if (typeof require !== "undefined" && require.extensions) {
  require.extensions[".css"] = () => {};
}

const { ExportBriefModal } = require("../components/results/ExportBriefModal");

const mockReconciliation = {
  summary: {
    overallTone: "Constructive",
    keyTakeaway: "Client requested hero color update and modern card styling.",
    totalMessagesAnalyzed: 3,
    conflictCount: 1,
    ambiguityCount: 1,
    requirementCount: 2,
    tensionCount: 0,
    duplicateCount: 0,
  },
  instructions: [],
  relationships: [],
  requirements: [
    {
      id: "req-1",
      title: "Hero Button Color",
      description: "Finalize hero button color between navy and red.",
      category: "Color & Branding",
      priority: "high",
      status: "active",
      confidenceScore: 0.95,
      sourceInstructionIds: ["ins-1"],
      evidence: [{ messageIndex: 1, quote: "Please change the hero button to dark navy blue." }],
      temporalOrder: 1,
    },
  ],
  conflicts: [
    {
      id: "cnf-1",
      topic: "Hero Button Color",
      earlierInstruction: {
        quote: "Please change the hero button to dark navy blue.",
        sourceIndex: 1,
        instructionId: "ins-1",
      },
      laterInstruction: {
        quote: "Actually on second thought, make the hero button bright red.",
        sourceIndex: 3,
        instructionId: "ins-2",
      },
      natureOfConflict: "Direct color contradiction across messages",
      riskLevel: "high",
      recommendedQuestion: "Which color should we finalize for the hero button?",
    },
  ],
  tensions: [],
  duplicates: [],
  changedInstructions: [],
  ambiguities: [
    {
      id: "amb-1",
      vaguePhrase: "clean and modern",
      messageIndex: 2,
      quote: "Make sure the cards look clean and modern.",
      riskExplanation: "Subjective interpretation could lead to revisions.",
      strategy: "OPEN_ENDED",
      suggestedOptions: ["Subtle border with low shadow", "Minimal borderless flat design"],
      clarificationQuestion: "Do you prefer a subtle border or flat borderless cards?",
    },
  ],
  clarifications: [],
  clientRevisionBriefMarkdown: "# Revision Brief\n\n- Hero button color needs final decision.",
};

describe("ExportBriefModal — Open in Gmail Workflow Integration", () => {
  test("Full Revision Brief tab does NOT render Open in Gmail action", () => {
    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(ExportBriefModal, {
        reconciliation: mockReconciliation as any,
        isOpen: true,
        onClose: () => {},
      })
    );

    // Initial tab is markdown/Revision Brief
    assert.ok(html.includes("Full Revision Brief"));
    assert.ok(html.includes("Download"));
    assert.ok(html.includes("Copy Content"));
    assert.ok(!html.includes("Open in Gmail"), "Open in Gmail must NOT appear on Full Revision Brief tab");
  });

  test("action buttons maintain accessibility touch targets (min-h-[40px])", () => {
    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(ExportBriefModal, {
        reconciliation: mockReconciliation as any,
        isOpen: true,
        onClose: () => {},
      })
    );

    assert.ok(html.includes("min-h-[40px]"), "Action buttons must meet mobile touch target standards");
    assert.ok(html.includes("focus-ring"), "Action buttons must include keyboard focus indicator");
  });

  test("dialog structure provides accessible modal markup", () => {
    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(ExportBriefModal, {
        reconciliation: mockReconciliation as any,
        isOpen: true,
        onClose: () => {},
      })
    );

    assert.ok(html.includes('role="dialog"'));
    assert.ok(html.includes('aria-modal="true"'));
    assert.ok(html.includes('aria-labelledby="export-modal-title"'));
  });

  test("returns null when isOpen is false", () => {
    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(ExportBriefModal, {
        reconciliation: mockReconciliation as any,
        isOpen: false,
        onClose: () => {},
      })
    );

    assert.equal(html, "");
  });
});
