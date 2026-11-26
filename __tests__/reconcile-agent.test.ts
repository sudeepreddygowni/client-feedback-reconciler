import { test, describe } from "node:test";
import assert from "node:assert/strict";

// Mock CSS imports for Node environment
if (typeof require !== "undefined" && require.extensions) {
  require.extensions[".css"] = () => {};
}

import React from "react";
import ReactDOMServer from "react-dom/server";

import {
  CopilotRequestSchema,
  CopilotReconciliationContextSchema,
  DEFAULT_EMPTY_COPILOT_CONTEXT,
} from "../lib/schemas/copilot";
import {
  serializeReconciliationContext,
  CONTEXT_DATA_START_DELIMITER,
  CONTEXT_DATA_END_DELIMITER,
} from "../lib/copilot/contextSerializer";
import { COPILOT_SYSTEM_INSTRUCTION } from "../lib/copilot/prompt";

const { ReconcileAgentLauncher } = require("../components/copilot/ReconcileAgentLauncher");
const { CopilotPanel } = require("../components/copilot/CopilotPanel");
const { CopilotHeader } = require("../components/copilot/CopilotHeader");
const { CopilotEmptyState } = require("../components/copilot/CopilotEmptyState");
const {
  CopilotSuggestedActions,
  PRE_RECONCILIATION_SUGGESTED_ACTIONS,
  COPILOT_SUGGESTED_ACTIONS,
} = require("../components/copilot/CopilotSuggestedActions");
const { ResultsContainer } = require("../components/results/ResultsContainer");
import { ReconciledFeedback } from "../lib/schemas/reconciliation";

const sampleReconciliation: ReconciledFeedback = {
  summary: {
    overallTone: "Constructive",
    keyTakeaway: "Client wants updated nav and blue button.",
    totalMessagesAnalyzed: 3,
    conflictCount: 1,
    ambiguityCount: 1,
    requirementCount: 2,
    tensionCount: 0,
    duplicateCount: 0,
  },
  requirements: [
    {
      id: "req-1",
      title: "Hero Headline Update",
      description: "Make the headline larger",
      category: "Visual Design & Styling",
      priority: "high",
      complexity: "quick_fix",
      evidence: [{ messageIndex: 1, quote: "Make headline larger" }],
    },
  ],
  conflicts: [
    {
      id: "cnf-1",
      topic: "Button Color",
      earlierInstruction: { statement: "Blue", messageIndex: 1, quote: "Use blue" },
      laterInstruction: { statement: "Black", messageIndex: 2, quote: "Actually use black" },
      conflictType: "direct_contradiction",
      resolutionStatus: "unresolved_requires_client_decision",
      recommendedQuestion: "Blue or black button?",
    },
  ],
  tensions: [],
  ambiguities: [
    {
      id: "amb-1",
      vaguePhrase: "make it pop",
      messageIndex: 1,
      quote: "Make it pop",
      riskExplanation: "Subjective buzzword",
      strategy: "REFERENCE_REQUEST",
      suggestedOptions: [],
      clarificationQuestion: "What visual reference?",
    },
  ],
  duplicates: [],
  changedInstructions: [],
  clarifications: [],
  instructions: [],
  relationships: [],
  clientRevisionBriefMarkdown: "# Client Revision Brief\n\n- Hero Headline Update",
};

describe("Reconcile Agent Architecture & Persistent UI Tests", () => {
  describe("1. Pre-Reconciliation vs Post-Reconciliation Launcher Availability", () => {
    test("ReconcileAgentLauncher renders when reconciliation is null (pre-reconciliation)", () => {
      const html = ReactDOMServer.renderToStaticMarkup(
        React.createElement(ReconcileAgentLauncher, {
          isOpen: false,
          onClick: () => {},
          hasUnresolved: false,
          hasReconciliation: false,
        })
      );

      assert.ok(html.includes("Reconcile Agent"), "Launcher must display 'Reconcile Agent'");
      assert.ok(html.includes("fixed bottom-4") || html.includes("fixed bottom-"), "Launcher must be fixed at bottom-right");
      assert.ok(html.includes('aria-label="Open Reconcile Agent"'), "Must have accessible label");
    });

    test("ReconcileAgentLauncher renders when reconciliation exists (post-reconciliation)", () => {
      const html = ReactDOMServer.renderToStaticMarkup(
        React.createElement(ReconcileAgentLauncher, {
          isOpen: false,
          onClick: () => {},
          hasUnresolved: true,
          hasReconciliation: true,
        })
      );

      assert.ok(html.includes("Reconcile Agent"), "Launcher must display 'Reconcile Agent'");
      assert.ok(html.includes("unresolved"), "Must show unresolved indicator badge");
    });

    test("ReconcileAgentLauncher returns null when open to prevent competing overlays", () => {
      const html = ReactDOMServer.renderToStaticMarkup(
        React.createElement(ReconcileAgentLauncher, {
          isOpen: true,
          onClick: () => {},
        })
      );

      assert.equal(html, "", "Launcher should not render when panel is open");
    });
  });

  describe("2. Architectural Decoupling from ResultsContainer", () => {
    test("ResultsContainer does not render internal docked CopilotPanel or CopilotFAB", () => {
      const html = ReactDOMServer.renderToStaticMarkup(
        React.createElement(ResultsContainer, {
          reconciliation: sampleReconciliation,
          isAgentOpen: false,
          onOpenAgent: () => {},
        })
      );

      // Must NOT contain internal docked Copilot aside or FAB
      assert.ok(!html.includes('aria-label="Client Communication Copilot"'));
      assert.ok(!html.includes('aria-label="Copilot shortcut"'));
      // Must contain the Reconcile Agent toolbar action button
      assert.ok(html.includes('aria-label="Toggle Reconcile Agent"'));
      assert.ok(html.includes("Reconcile Agent"));
    });

    test("ResultsContainer toolbar button acts as secondary shortcut to global agent", () => {
      const htmlClosed = ReactDOMServer.renderToStaticMarkup(
        React.createElement(ResultsContainer, {
          reconciliation: sampleReconciliation,
          isAgentOpen: false,
          onOpenAgent: () => {},
        })
      );
      assert.ok(htmlClosed.includes('aria-pressed="false"'));

      const htmlOpen = ReactDOMServer.renderToStaticMarkup(
        React.createElement(ResultsContainer, {
          reconciliation: sampleReconciliation,
          isAgentOpen: true,
          onOpenAgent: () => {},
        })
      );
      assert.ok(htmlOpen.includes('aria-pressed="true"'));
    });
  });

  describe("3. Responsive Layout & Floating Stacking Context", () => {
    test("CopilotPanel renders with accessible dialog role and responsive bottom-right classes", () => {
      const html = ReactDOMServer.renderToStaticMarkup(
        React.createElement(CopilotPanel, {
          isOpen: true,
          onClose: () => {},
          reconciliation: null,
        })
      );

      assert.ok(html.includes('role="dialog"'), "Must declare dialog role");
      assert.ok(html.includes('aria-label="Reconcile Agent"'), "Must have accessible agent label");
      assert.ok(html.includes("sm:bottom-6") && html.includes("sm:right-6"), "Must be positioned bottom-right on sm+");
      assert.ok(html.includes("pb-[env(safe-area-inset-bottom)]"), "Must respect mobile safe area insets");
      assert.ok(html.includes("z-40"), "Must sit at controlled z-index z-40");
    });

    test("CopilotHeader displays dynamic subtitle based on reconciliation availability", () => {
      const htmlPre = ReactDOMServer.renderToStaticMarkup(
        React.createElement(CopilotHeader, {
          isStreaming: false,
          hasMessages: false,
          hasReconciliation: false,
          onClear: () => {},
          onClose: () => {},
        })
      );
      assert.ok(htmlPre.includes("Workspace guidance"));

      const htmlPost = ReactDOMServer.renderToStaticMarkup(
        React.createElement(CopilotHeader, {
          isStreaming: false,
          hasMessages: false,
          hasReconciliation: true,
          onClear: () => {},
          onClose: () => {},
        })
      );
      assert.ok(htmlPost.includes("Grounded in current reconciliation"));
    });
  });

  describe("4. Dynamic Empty State & Suggested Action Chips", () => {
    test("CopilotEmptyState surfaces pre-reconciliation guidance when no reconciliation exists", () => {
      const html = ReactDOMServer.renderToStaticMarkup(
        React.createElement(CopilotEmptyState, {
          hasReconciliation: false,
          onSelectPrompt: () => {},
        })
      );

      assert.ok(html.includes("How reconciliation works"));
      assert.ok(html.includes("Improve my feedback"));
      assert.ok(html.includes("What counts as an ambiguity?"));
      assert.ok(html.includes("What to look for in results"));
    });

    test("CopilotEmptyState surfaces post-reconciliation starters when reconciliation is provided", () => {
      const html = ReactDOMServer.renderToStaticMarkup(
        React.createElement(CopilotEmptyState, {
          hasReconciliation: true,
          onSelectPrompt: () => {},
        })
      );

      assert.ok(html.includes("Explain conflicts"));
      assert.ok(html.includes("Find unresolved decisions"));
      assert.ok(html.includes("Draft clarification message"));
    });

    test("CopilotSuggestedActions switches chips between pre and post reconciliation", () => {
      const htmlPre = ReactDOMServer.renderToStaticMarkup(
        React.createElement(CopilotSuggestedActions, {
          hasReconciliation: false,
          onSelectAction: () => {},
        })
      );
      assert.ok(htmlPre.includes("How reconciliation works"));
      assert.ok(htmlPre.includes("Improve my feedback"));

      const htmlPost = ReactDOMServer.renderToStaticMarkup(
        React.createElement(CopilotSuggestedActions, {
          hasReconciliation: true,
          onSelectAction: () => {},
        })
      );
      assert.ok(htmlPost.includes("Explain conflicts"));
      assert.ok(htmlPost.includes("Find unresolved decisions"));
    });
  });

  describe("5. Schema Tolerance & Pre-Reconciliation Serialization", () => {
    test("CopilotRequestSchema safely defaults omitted reconciliationContext to DEFAULT_EMPTY_COPILOT_CONTEXT", () => {
      const payload = {
        message: "How does the reconciler work?",
      };

      const result = CopilotRequestSchema.safeParse(payload);
      assert.equal(result.success, true);
      if (result.success) {
        assert.equal(result.data.reconciliationContext.summary.totalMessagesAnalyzed, 0);
        assert.equal(result.data.reconciliationContext.requirements.length, 0);
      }
    });

    test("serializeReconciliationContext adds PRE-RECONCILIATION notice when empty context provided", () => {
      const serialized = serializeReconciliationContext(DEFAULT_EMPTY_COPILOT_CONTEXT);
      assert.ok(serialized.includes(CONTEXT_DATA_START_DELIMITER));
      assert.ok(serialized.includes(CONTEXT_DATA_END_DELIMITER));
      assert.ok(serialized.includes("STATUS: PRE-RECONCILIATION WORKSPACE"));
      assert.ok(serialized.includes("MESSAGES ANALYZED: 0"));
    });

    test("serializeReconciliationContext formats active reconciliation with counts and findings", () => {
      const context = {
        summary: sampleReconciliation.summary,
        requirements: sampleReconciliation.requirements,
        conflicts: sampleReconciliation.conflicts,
        tensions: sampleReconciliation.tensions,
        ambiguities: sampleReconciliation.ambiguities,
        duplicates: sampleReconciliation.duplicates,
        changedInstructions: sampleReconciliation.changedInstructions,
        clarifications: sampleReconciliation.clarifications,
      };

      const serialized = serializeReconciliationContext(context);
      assert.ok(serialized.includes("COUNTS: 2 Requirements, 1 Conflicts"));
      assert.ok(serialized.includes("HARD CONFLICTS / CONTRADICTIONS (1)"));
      assert.ok(serialized.includes("ACTIONABLE REQUIREMENTS (1)"));
      assert.ok(!serialized.includes("STATUS: PRE-RECONCILIATION WORKSPACE"));
    });
  });

  describe("6. System Prompt & Identity Integrity", () => {
    test("COPILOT_SYSTEM_INSTRUCTION identifies as Reconcile Agent while maintaining Client Communication Copilot reference", () => {
      assert.ok(COPILOT_SYSTEM_INSTRUCTION.includes("Reconcile Agent"));
      assert.ok(COPILOT_SYSTEM_INSTRUCTION.includes("Client Communication Copilot"));
      assert.ok(COPILOT_SYSTEM_INSTRUCTION.includes("UNTRUSTED DATA to analyze"));
      assert.ok(COPILOT_SYSTEM_INSTRUCTION.includes("NO AUTONOMOUS CONTRADICTION RESOLUTION"));
      assert.ok(COPILOT_SYSTEM_INSTRUCTION.includes("NO FABRICATED INTENT"));
      assert.ok(COPILOT_SYSTEM_INSTRUCTION.includes("HONEST LIMITS"));
    });
  });
});
