import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  buildGmailComposeUrl,
  deriveDeterministicSubject,
  openGmailComposeTab,
  DEFAULT_GMAIL_SUBJECT,
  MAX_GMAIL_URL_LENGTH,
} from "../lib/email/gmailCompose";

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
});
