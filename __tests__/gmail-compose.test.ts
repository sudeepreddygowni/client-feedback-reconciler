import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  buildGmailComposeUrl,
  buildGmailHandoffDraft,
  deriveDeterministicSubject,
  openGmailComposeTab,
  DEFAULT_GMAIL_SUBJECT,
  MAX_GMAIL_URL_LENGTH,
} from "../lib/email/gmailCompose";
import { ReconciledFeedback } from "../lib/schemas/reconciliation";

describe("Gmail Compose Handoff Architecture (Human-in-the-Loop)", () => {
  describe("1. Basic Subject & Body Construction", () => {
    test("constructs valid mail.google.com URL with independently encoded parameters", () => {
      const subject = "Clarification Needed";
      const body = "Hello team,\n\nCould you confirm this?";
      const result = buildGmailComposeUrl({ subject, body });

      assert.equal(result.ok, true);
      if (!result.ok) return;

      assert.ok(result.url.startsWith("https://mail.google.com/mail/?view=cm&fs=1&tf=1"));
      assert.ok(result.url.includes(`su=${encodeURIComponent(subject)}`));
      assert.ok(result.url.includes(`body=${encodeURIComponent(body)}`));
    });

    test("CRITICAL HUMAN-IN-THE-LOOP: never prefills recipient (to= parameter is completely omitted)", () => {
      const result = buildGmailComposeUrl({
        subject: "Project Clarification",
        body: "Reviewing feedback points.",
      });

      assert.equal(result.ok, true);
      if (!result.ok) return;

      const urlObj = new URL(result.url);
      assert.equal(urlObj.searchParams.get("to"), null, "Recipient 'to' parameter must NEVER be present");
      assert.ok(!result.url.includes("to="), "URL string must never contain 'to='");
    });
  });

  describe("2. Unicode & Emoji Integrity", () => {
    test("handles UTF-8 and emojis safely without string corruption", () => {
      const body = "Please confirm the café navigation behavior 🚀 and façade accent 🎨";
      const result = buildGmailComposeUrl({ body });

      assert.equal(result.ok, true);
      if (!result.ok) return;

      const urlObj = new URL(result.url);
      const decodedBody = urlObj.searchParams.get("body");
      assert.equal(decodedBody, body);
    });
  });

  describe("3. Special Characters & URL Delimiters", () => {
    test("encodes URL-sensitive characters safely without corrupting query structure", () => {
      const body = "Special symbols check: & ? # % + = / @ : ;";
      const result = buildGmailComposeUrl({ body });

      assert.equal(result.ok, true);
      if (!result.ok) return;

      const urlObj = new URL(result.url);
      const decodedBody = urlObj.searchParams.get("body");
      assert.equal(decodedBody, body);
    });
  });

  describe("4. Quotes & Apostrophes", () => {
    test("preserves double and single quotes from verbatim feedback quotes", () => {
      const body = 'Client said: "make it darker" and \'less aggressive\'.';
      const result = buildGmailComposeUrl({ body });

      assert.equal(result.ok, true);
      if (!result.ok) return;

      const urlObj = new URL(result.url);
      const decodedBody = urlObj.searchParams.get("body");
      assert.equal(decodedBody, body);
    });
  });

  describe("5. Multiline Formatting & Line Breaks", () => {
    test("preserves paragraph structure and line breaks (%0A)", () => {
      const body = "Point 1: Hero button\n\nPoint 2: Pricing table\n\n- Option A\n- Option B";
      const result = buildGmailComposeUrl({ body });

      assert.equal(result.ok, true);
      if (!result.ok) return;

      assert.ok(result.url.includes("%0A%0A"));
      const urlObj = new URL(result.url);
      assert.equal(urlObj.searchParams.get("body"), body);
    });
  });

  describe("6. Long Content URL Ceiling Guard", () => {
    test("rejects drafts that exceed safe threshold rather than silently truncating", () => {
      const longBody = "A".repeat(MAX_GMAIL_URL_LENGTH + 100);
      const result = buildGmailComposeUrl({ body: longBody });

      assert.equal(result.ok, false);
      if (result.ok) return;

      assert.equal(result.reason, "too_long");
      assert.ok(
        result.message.includes("Use Copy Content to paste it into Gmail"),
        "Controlled fallback message must direct user to Copy Content"
      );
    });

    test("allows drafts within safe threshold", () => {
      const normalBody = "Short clarification draft for review.";
      const result = buildGmailComposeUrl({ body: normalBody, maxLength: 2000 });

      assert.equal(result.ok, true);
    });
  });

  describe("7. Empty Body Validation", () => {
    test("rejects empty or whitespace-only bodies", () => {
      const emptyResult = buildGmailComposeUrl({ body: "" });
      assert.equal(emptyResult.ok, false);
      if (emptyResult.ok) return;
      assert.equal(emptyResult.reason, "empty_body");

      const whitespaceResult = buildGmailComposeUrl({ body: "   \n\t  " });
      assert.equal(whitespaceResult.ok, false);
      if (whitespaceResult.ok) return;
      assert.equal(whitespaceResult.reason, "empty_body");
    });
  });

  describe("8. Deterministic Subject Resolution", () => {
    test("uses provided custom subject when present", () => {
      const custom = "Urgent: Navigation Bar Revision";
      const subject = deriveDeterministicSubject(custom, null);
      assert.equal(subject, custom);
    });

    test("falls back to default subject when subject is omitted or empty", () => {
      const subject = deriveDeterministicSubject(null, null);
      assert.equal(subject, DEFAULT_GMAIL_SUBJECT);

      const subjectEmpty = deriveDeterministicSubject("   ", "");
      assert.equal(subjectEmpty, DEFAULT_GMAIL_SUBJECT);
    });

    test("derives subject from concise single-line project context", () => {
      const subject1 = deriveDeterministicSubject(null, "Acme Mobile App");
      assert.equal(subject1, "Clarification Needed — Acme Mobile App");

      const subject2 = deriveDeterministicSubject(null, "Project: Website Redesign");
      assert.equal(subject2, "Clarification Needed — Website Redesign");
    });

    test("falls back to default subject when project context is multiline or too long", () => {
      const multiline = "Line 1 of feedback\nLine 2 of project details";
      const subject = deriveDeterministicSubject(null, multiline);
      assert.equal(subject, DEFAULT_GMAIL_SUBJECT);

      const overlyLong = "A".repeat(50);
      const subjectLong = deriveDeterministicSubject(null, overlyLong);
      assert.equal(subjectLong, DEFAULT_GMAIL_SUBJECT);
    });
  });

  describe("9. Pop-up Blocker & Browser Navigation Safety", () => {
    test("returns blocked state and fallback instructions when window.open returns null", () => {
      const originalWindow = globalThis.window;
      // Mock window with popup-blocker behavior (null returned)
      (globalThis as any).window = {
        open: () => null,
      };

      try {
        const popupResult = openGmailComposeTab("https://mail.google.com/test");
        assert.equal(popupResult.success, false);
        assert.equal(popupResult.blocked, true);
        assert.ok(popupResult.message.includes("Use Copy Content instead"));
      } finally {
        (globalThis as any).window = originalWindow;
      }
    });

    test("returns success state when window.open succeeds", () => {
      const originalWindow = globalThis.window;
      // Mock window with successful popup
      (globalThis as any).window = {
        open: () => ({ closed: false }),
      };

      try {
        const popupResult = openGmailComposeTab("https://mail.google.com/test");
        assert.equal(popupResult.success, true);
        assert.equal(popupResult.blocked, false);
        assert.ok(popupResult.message.includes("Review the recipient and message before sending"));
        // Confirm confirmation copy NEVER claims message was sent
        assert.ok(!popupResult.message.toLowerCase().includes("sent successfully"));
        assert.ok(!popupResult.message.toLowerCase().includes("client notified"));
      } finally {
        (globalThis as any).window = originalWindow;
      }
    });

    test("handles window.open throwing an exception gracefully without crashing", () => {
      const originalWindow = globalThis.window;
      (globalThis as any).window = {
        open: () => {
          throw new Error("Navigation blocked by browser security policy");
        },
      };

      try {
        const popupResult = openGmailComposeTab("https://mail.google.com/test");
        assert.equal(popupResult.success, false);
        assert.equal(popupResult.blocked, true);
        assert.ok(popupResult.message.includes("Copy Content"));
      } finally {
        (globalThis as any).window = originalWindow;
      }
    });
  });

  describe("10. Compact Gmail Handoff Draft Generation (buildGmailHandoffDraft)", () => {
    const realisticReconciliation: ReconciledFeedback = {
      summary: {
        overallTone: "Constructive",
        keyTakeaway: "Clear design direction once button color and navigation behavior are decided.",
        totalMessagesAnalyzed: 4,
        requirementCount: 5,
        conflictCount: 2,
        ambiguityCount: 1,
        duplicateCount: 0,
        tensionCount: 1,
      },
      requirements: [],
      conflicts: [
        {
          id: "cnf-1",
          topic: "Primary CTA Button Color",
          earlierInstruction: {
            messageIndex: 1,
            statement: "Primary CTA button should be vibrant emerald green",
            quote: "Make sure all primary action buttons use our brand green (#10B981) to stand out.",
          },
          laterInstruction: {
            messageIndex: 3,
            statement: "Primary CTA button should be modern slate dark",
            quote: "Let's change all action buttons to a sleek dark charcoal (#1E293B) instead of green.",
          },
          conflictType: "direct_contradiction",
          resolutionStatus: "unresolved_requires_client_decision",
          recommendedQuestion: "Would you like the primary buttons to remain brand green or switch to dark charcoal?",
        },
        {
          id: "cnf-2",
          topic: "Navigation Bar Layout",
          earlierInstruction: {
            messageIndex: 1,
            statement: "Keep top navbar fixed and persistent on all mobile views",
            quote: "The navigation bar needs to stay fixed at the top of the screen at all times.",
          },
          laterInstruction: {
            messageIndex: 4,
            statement: "Hide top navbar on scroll and use a floating action pill",
            quote: "Actually, hide the navbar when scrolling down to give more reading space, and use a bottom floating pill.",
          },
          conflictType: "direct_contradiction",
          resolutionStatus: "unresolved_requires_client_decision",
          recommendedQuestion: "Should the top navigation remain fixed, or hide on scroll with a bottom floating pill?",
        },
      ],
      tensions: [
        {
          id: "ten-1",
          topic: "Minimalist Aesthetic vs. Information Density",
          competingPreferences: [
            {
              messageIndex: 1,
              quote: "Keep the interface ultra-clean, minimal, and uncluttered with lots of whitespace",
              aspect: "Ultra-clean minimalism",
            },
            {
              messageIndex: 2,
              quote: "Add badge counts, status tags, and quick-action shortcuts directly on every card",
              aspect: "High at-a-glance density",
            },
          ],
          editorialGuidance: "Use subtle hover reveals for secondary metadata.",
          clientQuestion: "Would you prefer secondary metadata visible by default, or revealed on interaction to maintain minimal whitespace?",
        },
      ],
      ambiguities: [
        {
          id: "amb-1",
          vaguePhrase: "more corporate and enterprise-ready",
          messageIndex: 2,
          quote: "The typography should feel more corporate and enterprise-ready.",
          riskExplanation: "Without concrete visual references, typographic tone expectations could diverge.",
          clarificationQuestion: "Could you clarify what styles represent 'corporate' to you?",
          suggestedOptions: ["Inter with subdued neutral colors", "Serif headers with classic editorial spacing"],
          strategy: "GROUNDED_CHOICE",
        },
      ],
      duplicates: [],
      changedInstructions: [],
      clarifications: [],
      instructions: [],
      relationships: [],
      clientRevisionBriefMarkdown: "# Full Revision Brief\n\n- Task 1...",
    };

    // Helper replicating ExportBriefModal full clarification email logic
    function generateFullClarificationEmail(reconciliation: ReconciledFeedback): string {
      const conflicts = reconciliation.conflicts || [];
      const tensions = reconciliation.tensions || [];
      const ambiguities = reconciliation.ambiguities || [];
      const totalClarifications = conflicts.length + tensions.length + ambiguities.length;

      let email = `Hi Team,\n\nThanks for sending over this batch of revision feedback! We've broken down all requests into actionable tasks and are preparing to begin work.\n\nBefore we dive into implementation, there are ${totalClarifications} quick points we want to clarify to make sure we don't build the wrong thing or create unnecessary rework:\n\n`;

      if (conflicts.length > 0) {
        email += `--- CLIENT DECISIONS REQUIRED (CONTRADICTIONS) ---\n`;
        conflicts.forEach((c, idx) => {
          email += `${idx + 1}. Regarding ${c.topic}:\n   - Earlier you mentioned: "${c.earlierInstruction.quote}"\n   - Subsequently you mentioned: "${c.laterInstruction.quote}"\n   - Question: ${c.recommendedQuestion}\n\n`;
        });
      }

      if (tensions.length > 0) {
        email += `--- STYLISTIC CALIBRATION CHECKS ---\n`;
        tensions.forEach((t, idx) => {
          email += `${idx + 1}. Regarding ${t.topic}:\n   - Balance: ${t.competingPreferences.map((p) => `"${p.aspect}"`).join(" vs ")}\n   - Question: ${t.clientQuestion}\n\n`;
        });
      }

      if (ambiguities.length > 0) {
        email += `--- SPECIFIC PREFERENCE CHECKS ---\n`;
        ambiguities.forEach((a, idx) => {
          const optionText = a.suggestedOptions && a.suggestedOptions.length > 0
            ? `Grounded options: ${a.suggestedOptions.join(" OR ")}`
            : `Discovery: Visual reference or examples requested`;
          email += `${idx + 1}. Regarding "${a.vaguePhrase}":\n   - Question: ${a.clarificationQuestion}\n   - ${optionText}\n\n`;
        });
      }

      email += `Once you let us know your preferences on these items, we'll proceed immediately with the rest of the confirmed updates.\n\nBest regards,\nYour Creative Partner`;
      return email;
    }

    test("realistic reconciliation: full draft exceeds URL ceiling while compact draft fits safely under MAX_GMAIL_URL_LENGTH", () => {
      const fullDraft = generateFullClarificationEmail(realisticReconciliation);
      const fullResult = buildGmailComposeUrl({ body: fullDraft });

      // Verify that full draft causes URL overflow
      assert.equal(fullResult.ok, false, "Full draft must trigger URL guard");
      if (!fullResult.ok) {
        assert.equal(fullResult.reason, "too_long");
      }

      // Generate compact handoff draft
      const compactDraft = buildGmailHandoffDraft({
        reconciliation: realisticReconciliation,
        projectContext: "SaaS Mobile Dashboard Revamp",
      });

      const compactResult = buildGmailComposeUrl({
        body: compactDraft,
        projectContext: "SaaS Mobile Dashboard Revamp",
      });

      // Verify that compact draft fits comfortably under URL ceiling
      assert.equal(compactResult.ok, true, "Compact draft must succeed");
      if (compactResult.ok) {
        assert.ok(
          compactResult.url.length <= MAX_GMAIL_URL_LENGTH,
          `Compact URL length (${compactResult.url.length}) must be <= ${MAX_GMAIL_URL_LENGTH}`
        );
        assert.ok(
          compactResult.url.length < 1500,
          `Compact URL length (${compactResult.url.length}) should leave generous margin`
        );
      }
    });

    test("compact draft preserves verbatim earlier and later quotes without mutation", () => {
      const compactDraft = buildGmailHandoffDraft({
        reconciliation: realisticReconciliation,
      });

      // Quotes from conflict 1
      assert.ok(
        compactDraft.includes("Make sure all primary action buttons use our brand green (#10B981) to stand out."),
        "Must preserve exact verbatim earlier quote 1"
      );
      assert.ok(
        compactDraft.includes("Let's change all action buttons to a sleek dark charcoal (#1E293B) instead of green."),
        "Must preserve exact verbatim later quote 1"
      );

      // Quotes from conflict 2
      assert.ok(
        compactDraft.includes("The navigation bar needs to stay fixed at the top of the screen at all times."),
        "Must preserve exact verbatim earlier quote 2"
      );
      assert.ok(
        compactDraft.includes("Actually, hide the navbar when scrolling down to give more reading space, and use a bottom floating pill."),
        "Must preserve exact verbatim later quote 2"
      );

      // Question text
      assert.ok(
        compactDraft.includes("Would you like the primary buttons to remain brand green or switch to dark charcoal?"),
        "Must include recommendation question 1"
      );
    });

    test("compact draft excludes ASCII dividers, implementation essays, and evidence dumps", () => {
      const compactDraft = buildGmailHandoffDraft({
        reconciliation: realisticReconciliation,
      });

      assert.ok(!compactDraft.includes("--- CLIENT DECISIONS REQUIRED"), "Must not contain ASCII headers");
      assert.ok(!compactDraft.includes("--- STYLISTIC CALIBRATION CHECKS"), "Must not contain ASCII headers");
      assert.ok(!compactDraft.includes("--- SPECIFIC PREFERENCE CHECKS"), "Must not contain ASCII headers");
      assert.ok(!compactDraft.includes("Full Revision Brief"), "Must not dump markdown revision brief");
      assert.ok(!compactDraft.includes("totalClarifications"), "Must not include template placeholders");
    });

    test("human-in-the-loop: compact draft URL strictly omits recipient (to= parameter)", () => {
      const compactDraft = buildGmailHandoffDraft({
        reconciliation: realisticReconciliation,
      });

      const result = buildGmailComposeUrl({ body: compactDraft });
      assert.equal(result.ok, true);
      if (result.ok) {
        const urlObj = new URL(result.url);
        assert.equal(urlObj.searchParams.get("to"), null, "Recipient 'to' parameter must NEVER be present");
        assert.ok(!result.url.includes("to="), "URL string must never contain 'to='");
      }
    });

    test("derives clean compact draft for ambiguities when no contradictions exist", () => {
      const ambiguitiesOnly: ReconciledFeedback = {
        ...realisticReconciliation,
        conflicts: [],
        tensions: [],
      };

      const compactDraft = buildGmailHandoffDraft({ reconciliation: ambiguitiesOnly });
      assert.ok(compactDraft.startsWith("Hi Team,\n\n"));
      assert.ok(compactDraft.includes("clarify a few specific preferences"));
      assert.ok(compactDraft.includes('1. Regarding "more corporate and enterprise-ready"'));
      assert.ok(compactDraft.includes("- Question: Could you clarify what styles represent 'corporate' to you?"));
      assert.ok(compactDraft.includes("- Options: Inter with subdued neutral colors or Serif headers with classic editorial spacing"));
      assert.ok(compactDraft.includes("Once we have these decisions confirmed"));
    });

    test("derives clean compact draft for tensions when no contradictions or ambiguities exist", () => {
      const tensionsOnly: ReconciledFeedback = {
        ...realisticReconciliation,
        conflicts: [],
        ambiguities: [],
      };

      const compactDraft = buildGmailHandoffDraft({ reconciliation: tensionsOnly });
      assert.ok(compactDraft.startsWith("Hi Team,\n\n"));
      assert.ok(compactDraft.includes("calibrate a few stylistic preferences"));
      assert.ok(compactDraft.includes("1. Minimalist Aesthetic vs. Information Density"));
      assert.ok(compactDraft.includes("- Balance: Ultra-clean minimalism vs High at-a-glance density"));
      assert.ok(compactDraft.includes("- Question: Would you prefer secondary metadata visible by default, or revealed on interaction to maintain minimal whitespace?"));
      assert.ok(compactDraft.includes("Once we have these decisions confirmed"));
    });

    test("derives polite confirmation draft when no clarifications are needed", () => {
      const cleanReconciliation: ReconciledFeedback = {
        ...realisticReconciliation,
        conflicts: [],
        ambiguities: [],
        tensions: [],
      };

      const compactDraft = buildGmailHandoffDraft({ reconciliation: cleanReconciliation });
      assert.ok(compactDraft.startsWith("Hi Team,\n\n"));
      assert.ok(compactDraft.includes("confirmed them into our implementation plan"));
      assert.ok(compactDraft.includes("Your Creative Partner"));
    });

    test("graceful fallback: if an extreme compact draft exceeds 2000 chars, rejects with too_long warning", () => {
      const extremeConflicts = Array.from({ length: 15 }, (_, i) => ({
        id: `cnf-${i}`,
        topic: `Major Architectural Contradiction #${i + 1} with an extremely lengthy descriptive title`,
        earlierInstruction: {
          messageIndex: 1,
          statement: "Very long earlier statement",
          quote: "A".repeat(120),
        },
        laterInstruction: {
          messageIndex: 2,
          statement: "Very long later statement",
          quote: "B".repeat(120),
        },
        conflictType: "direct_contradiction" as const,
        resolutionStatus: "unresolved_requires_client_decision" as const,
        recommendedQuestion: "Could you please clarify this major contradiction between directive A and directive B?",
      }));

      const extremeReconciliation: ReconciledFeedback = {
        ...realisticReconciliation,
        conflicts: extremeConflicts,
      };

      const extremeDraft = buildGmailHandoffDraft({ reconciliation: extremeReconciliation });
      const result = buildGmailComposeUrl({ body: extremeDraft });

      assert.equal(result.ok, false);
      if (!result.ok) {
        assert.equal(result.reason, "too_long");
        assert.ok(result.message.includes("Use Copy Content to paste it into Gmail"));
      }
    });

    test("deterministic and fast: executes purely locally without network/AI latency", () => {
      const start = Date.now();
      for (let i = 0; i < 100; i++) {
        buildGmailHandoffDraft({ reconciliation: realisticReconciliation });
      }
      const duration = Date.now() - start;
      assert.ok(duration < 100, `100 iterations took ${duration}ms, must be <100ms`);
    });
  });
});
