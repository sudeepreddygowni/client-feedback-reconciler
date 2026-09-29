import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { CONFIGURED_RECONCILIATION_MODELS } from "../lib/models";

describe("Reconciliation Workspace AI Models & Truthfulness", () => {
  it("surfaces valid production candidate models matching lib/gemini.ts", () => {
    assert.ok(CONFIGURED_RECONCILIATION_MODELS.length >= 3);

    const primary = CONFIGURED_RECONCILIATION_MODELS[0];
    assert.equal(primary.key, "gemini-2.5-flash");
    assert.equal(primary.tag, "Primary");
    assert.equal(primary.role, "Primary Inference Target");

    const fallbacks = CONFIGURED_RECONCILIATION_MODELS.slice(1);
    fallbacks.forEach((m) => {
      assert.equal(m.tag, "Candidate");
      assert.ok(m.role.includes("Failover Candidate"));
      assert.ok(m.description.length > 10);
    });
  });

  it("verifies unique model keys without synthetic duplicates", () => {
    const keys = CONFIGURED_RECONCILIATION_MODELS.map((m) => m.key);
    const uniqueKeys = new Set(keys);
    assert.equal(keys.length, uniqueKeys.size);
  });
});

describe("Reconciliation Workspace Character & Word Metrics", () => {
  const calculateWordCount = (rawFeedback: string) => {
    const trimmed = rawFeedback.trim();
    if (!trimmed) return 0;
    return trimmed.split(/\s+/).length;
  };

  const isCanSubmit = (rawFeedback: string, isLoading: boolean) => {
    const charCount = rawFeedback.length;
    const isMinMet = charCount >= 10;
    const isMaxExceeded = charCount > 25000;
    return isMinMet && !isMaxExceeded && !isLoading;
  };

  it("computes word count accurately across spaces, tabs, and newlines", () => {
    assert.equal(calculateWordCount(""), 0);
    assert.equal(calculateWordCount("   "), 0);
    assert.equal(calculateWordCount("Change the button color"), 4);
    assert.equal(calculateWordCount("Line 1\nLine 2\tLine 3"), 6);
  });

  it("enforces strict character limits: min 10, max 25,000", () => {
    assert.equal(isCanSubmit("Too short", false), false); // 9 chars
    assert.equal(isCanSubmit("Ten chars!", false), true); // 10 chars
    assert.equal(isCanSubmit("Ten chars!", true), false); // busy
    assert.equal(isCanSubmit("a".repeat(25001), false), false); // exceeds max
    assert.equal(isCanSubmit("a".repeat(25000), false), true); // valid at limit
  });
});

describe("Attachment Context Truthfulness Rules", () => {
  const classifyAttachment = (fileName: string, mimeType: string) => {
    const isText =
      mimeType.startsWith("text/") ||
      fileName.endsWith(".txt") ||
      fileName.endsWith(".md") ||
      fileName.endsWith(".json") ||
      fileName.endsWith(".csv");

    if (isText) {
      return {
        kind: "text" as const,
        status: "extracted" as const,
        description: "Text Extracted: Contents appended into reconciliation input.",
      };
    }
    return {
      kind: "media" as const,
      status: "contextual_reference" as const,
      description: "Contextual Reference: Preserved for human review; text directives are reconciled by Gemini.",
    };
  };

  it("classifies text files as extracted into the reconciliation input", () => {
    const txt = classifyAttachment("notes.txt", "text/plain");
    assert.equal(txt.kind, "text");
    assert.equal(txt.status, "extracted");

    const md = classifyAttachment("spec.md", "");
    assert.equal(md.kind, "text");
    assert.equal(md.status, "extracted");

    const json = classifyAttachment("data.json", "application/json");
    assert.equal(json.kind, "text");
    assert.equal(json.status, "extracted");
  });

  it("classifies media files as contextual references without claiming vision analysis", () => {
    const png = classifyAttachment("screenshot.png", "image/png");
    assert.equal(png.kind, "media");
    assert.equal(png.status, "contextual_reference");
    assert.ok(png.description.includes("Preserved for human review"));
    assert.ok(png.description.includes("text directives are reconciled by Gemini"));

    const pdf = classifyAttachment("brief.pdf", "application/pdf");
    assert.equal(pdf.kind, "media");
    assert.equal(pdf.status, "contextual_reference");
  });
});
