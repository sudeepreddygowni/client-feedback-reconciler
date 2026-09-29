import { test, describe } from "node:test";
import assert from "node:assert";
import {
  countCharacters,
  countWords,
  segmentFeedbackMessages,
  classifyInputSize,
  summarizeAttachments,
  createRequestContext,
} from "../lib/requestContext";
import { AttachmentItem } from "../lib/media/types";

describe("Request Context Model & Input Statistics", () => {
  test("countCharacters: counts ASCII and Unicode code points accurately", () => {
    assert.strictEqual(countCharacters(""), 0);
    assert.strictEqual(countCharacters("hello"), 5);
    // Emojis (each emoji is 1 Unicode code point, but 2 UTF-16 code units)
    assert.strictEqual(countCharacters("🚀✨"), 2);
    assert.strictEqual(countCharacters("Client feedback 🎨"), 17);
    // Accented Unicode characters
    assert.strictEqual(countCharacters("résumé"), 6);
  });

  test("countWords: tokenizes words across spaces, tabs, and newlines", () => {
    assert.strictEqual(countWords(""), 0);
    assert.strictEqual(countWords("   "), 0);
    assert.strictEqual(countWords("\n\t  \n"), 0);
    assert.strictEqual(countWords("one"), 1);
    assert.strictEqual(countWords("one two three"), 3);
    assert.strictEqual(countWords("one   two\t\tthree\n\nfour"), 4);
    assert.strictEqual(countWords("  trimmed   words  "), 2);
  });

  test("segmentFeedbackMessages: identifies discrete messages by double newlines or speaker markers", () => {
    // Single block
    const single = segmentFeedbackMessages("Please make the primary button green.");
    assert.strictEqual(single.length, 1);
    assert.strictEqual(single[0].index, 1);
    assert.strictEqual(single[0].speaker, undefined);

    // Multi-message separated by double newlines
    const multi = segmentFeedbackMessages(
      "Message 1: Header needs more padding.\n\nMessage 2: Footer text is too small."
    );
    assert.strictEqual(multi.length, 2);
    assert.strictEqual(multi[0].index, 1);
    assert.strictEqual(multi[1].index, 2);

    // Speaker prefixes
    const speakers = segmentFeedbackMessages(
      "Sarah (Client): Change hero image.\n\nDave (PM): Also update pricing table."
    );
    assert.strictEqual(speakers.length, 2);
    assert.strictEqual(speakers[0].speaker, "Sarah (Client)");
    assert.strictEqual(speakers[1].speaker, "Dave (PM)");

    // Empty input
    assert.strictEqual(segmentFeedbackMessages("").length, 0);
    assert.strictEqual(segmentFeedbackMessages("   \n\n   ").length, 0);
  });

  test("classifyInputSize: transparently categorizes input into documented tiers", () => {
    // Short: < 250 chars and < 40 words
    const shortInfo = classifyInputSize(120, 20);
    assert.strictEqual(shortInfo.category, "short");
    assert.strictEqual(shortInfo.label, "Short feedback");

    // Moderate: 250 - 2,500 chars
    const modInfo = classifyInputSize(850, 140);
    assert.strictEqual(modInfo.category, "moderate");
    assert.strictEqual(modInfo.label, "Moderate feedback");

    // Large: > 2,500 chars
    const largeInfo = classifyInputSize(4500, 720);
    assert.strictEqual(largeInfo.category, "large");
    assert.strictEqual(largeInfo.label, "Large feedback batch");
  });

  test("summarizeAttachments: correctly aggregates counts, kinds, and formats without fabricating extracted content", () => {
    // No attachments
    const emptySummary = summarizeAttachments([]);
    assert.strictEqual(emptySummary.count, 0);
    assert.strictEqual(emptySummary.summaryLabel, "No attachments");

    // Multiple attachments
    const mockAttachments: AttachmentItem[] = [
      {
        id: "att-1",
        name: "design_system.json",
        size: 1024,
        type: "application/json",
        kind: "text",
        status: "processed",
      },
      {
        id: "att-2",
        name: "hero_mockup.png",
        size: 204800,
        type: "image/png",
        kind: "image",
        status: "context_only",
      },
    ];

    const summary = summarizeAttachments(mockAttachments);
    assert.strictEqual(summary.count, 2);
    assert.strictEqual(summary.fileNames.length, 2);
    assert.ok(summary.summaryLabel.includes("2 attachments"));
    assert.ok(summary.kinds.includes("text"));
    assert.ok(summary.kinds.includes("image"));
  });

  test("createRequestContext: produces an immutable, comprehensive context snapshot", () => {
    const rawFeedback = "Client: Change the button color to emerald.\n\nClient: Also reduce banner height.";
    const context = createRequestContext({
      rawFeedback,
      projectContext: "Website Redesign v2",
      selectedModelId: "gemini-flash-lite-latest",
    });

    assert.ok(context.requestId.startsWith("req_"));
    assert.ok(context.submittedAt > 0);
    assert.strictEqual(context.characterCount, rawFeedback.length);
    assert.strictEqual(context.wordCount, 12);
    assert.strictEqual(context.messageCount, 2);
    assert.strictEqual(context.hasDistinctMessages, true);
    assert.strictEqual(context.inputSize.category, "short");
    assert.strictEqual(context.selectedModelId, "gemini-flash-lite-latest");
    assert.strictEqual(context.selectedModelLabel, "Gemini Flash-Lite (Default)");
  });

  test("Request isolation: successive createRequestContext calls generate unique request IDs", () => {
    const ctx1 = createRequestContext({ rawFeedback: "First batch of client feedback" });
    const ctx2 = createRequestContext({ rawFeedback: "Second batch of client feedback" });
    assert.notStrictEqual(ctx1.requestId, ctx2.requestId);
  });
});
