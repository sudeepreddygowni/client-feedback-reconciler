import { test, describe } from "node:test";
import assert from "node:assert";
import {
  deriveTaskDescription,
  classifyDomain,
  extractTopics,
  formatTopicsSupportingLine,
} from "../lib/taskDescription";

describe("Content-Aware Task Description Extraction", () => {
  // Test 1: Website feedback
  test("Example A — Website feedback: correctly derives domain, topics, and supporting line", () => {
    const input = "Change the hero heading to Build Better. Move the CTA underneath the heading. Keep the existing dark background.";
    const result = deriveTaskDescription({
      rawFeedback: input,
      modelLabel: "Gemini 3.1 Flash Lite",
      characterCount: 674,
      wordCount: 117,
      messageCount: 2,
    });

    assert.strictEqual(result.category, "website");
    assert.strictEqual(result.headline, "Reviewing website revision feedback");
    assert.strictEqual(
      result.supportingLine,
      "Your feedback covers the hero heading, CTA placement, and existing dark background."
    );
    assert.strictEqual(
      result.statusLine,
      "Waiting for Gemini 3.1 Flash Lite to return the structured analysis."
    );
    assert.strictEqual(result.metadataLine, "674 characters · 117 words · 2 messages");
    assert.strictEqual(result.stepDescriptions.received, "Received the current website revision feedback.");
    assert.ok(result.stepDescriptions.awaitingModel.includes("hero heading"));
    assert.ok(result.stepDescriptions.awaitingModel.includes("CTA placement"));
  });

  // Test 2: Mobile application feedback
  test("Example B — Mobile application feedback: correctly derives domain and topics", () => {
    const input = "Move the save button to the bottom. Increase the spacing on the settings screen. Keep the current navigation.";
    const result = deriveTaskDescription({
      rawFeedback: input,
      modelLabel: "Gemini 3.1 Flash Lite",
      characterCount: 109,
      wordCount: 17,
      messageCount: 1,
    });

    assert.strictEqual(result.category, "mobile");
    assert.strictEqual(result.headline, "Reviewing mobile app revisions");
    assert.strictEqual(
      result.supportingLine,
      "Your feedback covers save-button placement, settings-screen spacing, and navigation."
    );
    assert.strictEqual(result.stepDescriptions.received, "Received the current mobile app revision feedback.");
    assert.ok(result.stepDescriptions.awaitingModel.includes("save-button placement"));
  });

  // Test 3: Brand feedback
  test("Example C — Brand feedback: correctly derives domain and topics", () => {
    const input = "Use the revised wordmark. Reduce the icon size. Keep the existing monochrome palette.";
    const result = deriveTaskDescription({
      rawFeedback: input,
      modelLabel: "Gemini 3.1 Flash Lite",
      characterCount: 86,
      wordCount: 13,
      messageCount: 1,
    });

    assert.strictEqual(result.category, "brand");
    assert.strictEqual(result.headline, "Reviewing brand revision feedback");
    assert.strictEqual(
      result.supportingLine,
      "Your feedback covers the wordmark, icon sizing, and monochrome palette."
    );
    assert.strictEqual(result.stepDescriptions.received, "Received the current brand revision feedback.");
    assert.ok(result.stepDescriptions.awaitingModel.includes("wordmark"));
  });

  // Test 4: General or unclassifiable feedback
  test("Example D — General / unclassifiable feedback: falls back gracefully without fabricating findings", () => {
    const input = "Please review the latest changes and let me know what needs to be updated.";
    const result = deriveTaskDescription({
      rawFeedback: input,
      modelLabel: "Gemini 3.1 Flash Lite",
    });

    assert.strictEqual(result.category, "general");
    assert.strictEqual(result.headline, "Reviewing your feedback");
    assert.strictEqual(result.supportingLine, "Your submission is ready for reconciliation.");
    assert.strictEqual(result.hasTopics, false);
    assert.strictEqual(result.stepDescriptions.received, "Received your submitted feedback.");
  });

  // Test 5: Two entirely different submissions in succession (Purity / State Isolation)
  test("State Isolation: successive calls for different inputs produce independent, untainted results", () => {
    const websiteInput = "Change the hero heading to Build Better. Move the CTA underneath the heading. Keep the existing dark background.";
    const mobileInput = "Move the save button to the bottom. Increase the spacing on the settings screen. Keep the current navigation.";

    const res1 = deriveTaskDescription({ rawFeedback: websiteInput });
    const res2 = deriveTaskDescription({ rawFeedback: mobileInput });

    assert.strictEqual(res1.category, "website");
    assert.strictEqual(res2.category, "mobile");
    assert.notStrictEqual(res1.headline, res2.headline);
    assert.notStrictEqual(res1.supportingLine, res2.supportingLine);
    assert.ok(!res1.supportingLine.includes("save-button"));
    assert.ok(!res2.supportingLine.includes("hero heading"));
  });

  // Test 6: Preserving negations and constraints
  test("Negations & Constraints: preserves negative instructions and constraints without inverting", () => {
    const input = "Do not change the background color. Keep the current font. Don't remove the footer.";
    const result = deriveTaskDescription({ rawFeedback: input });

    assert.ok(result.extractedTopics.some(t => t.includes("background color constraint")));
    assert.ok(result.extractedTopics.some(t => t.includes("current font")));
    assert.ok(result.extractedTopics.some(t => t.includes("retaining the footer")));
    // Must NOT invert negation to "change the background"
    assert.ok(!result.supportingLine.includes("change the background"));
  });

  // Test 7: Empty or whitespace input
  test("Empty Input: safely handles empty and whitespace strings", () => {
    const empty1 = deriveTaskDescription({ rawFeedback: "" });
    assert.strictEqual(empty1.headline, "Reviewing your feedback");
    assert.strictEqual(empty1.supportingLine, "Your submission is ready for reconciliation.");

    const empty2 = deriveTaskDescription({ rawFeedback: "   \n\t  " });
    assert.strictEqual(empty2.headline, "Reviewing your feedback");
    assert.strictEqual(empty2.supportingLine, "Your submission is ready for reconciliation.");
  });

  // Test 8: Unicode and multiline feedback
  test("Unicode & Multiline: parses emoji and multiline feedback accurately", () => {
    const input = "Header: 🚀 Change the hero heading to Build Fast.\n\nFooter: Keep the existing dark background ✨.";
    const result = deriveTaskDescription({
      rawFeedback: input,
      modelLabel: "Gemini 3.1 Flash Lite",
      messageCount: 2,
    });

    assert.strictEqual(result.category, "website");
    assert.strictEqual(result.headline, "Reviewing website revision feedback");
    assert.ok(result.supportingLine.includes("hero heading"));
    assert.ok(result.supportingLine.includes("existing dark background"));
  });

  // Test 9: Long feedback batch
  test("Long Feedback: handles extensive multiline text without awkward truncation", () => {
    const longInput = `
      Client Session Notes:
      1. On the homepage, change the hero heading to something bolder and move the CTA button to the right.
      2. The dark background is great, keep the existing dark background for all hero sections.
      3. Also on mobile, move the save button to the bottom of the screen.
      4. Ensure all pricing tables show monthly vs annual toggles.
    `;
    const result = deriveTaskDescription({
      rawFeedback: longInput,
      characterCount: longInput.length,
      wordCount: 75,
      messageCount: 4,
    });

    assert.ok(result.extractedTopics.length > 0);
    assert.ok(result.extractedTopics.length <= 4);
    assert.ok(result.supportingLine.startsWith("Your feedback covers"));
    assert.ok(result.headline.startsWith("Reviewing"));
  });

  // Test 10: Project context reinforcement
  test("Project Context: incorporates project context when provided", () => {
    const input = "Please make the updates discussed in our call.";
    const result = deriveTaskDescription({
      rawFeedback: input,
      projectContext: "Client Portal v2",
    });

    assert.strictEqual(result.headline, "Reviewing feedback for Client Portal v2");
    assert.strictEqual(result.supportingLine, "Your submission is ready for reconciliation.");
  });
});
