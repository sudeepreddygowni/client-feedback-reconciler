import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import {
  ReconcileRequestSchema,
  AttachmentItemSchema,
  MAX_ATTACHMENT_COUNT,
  MAX_INDIVIDUAL_ATTACHMENT_BYTES,
  MAX_AGGREGATE_ATTACHMENT_BYTES,
} from "../lib/schemas/reconciliation";

describe("Attachment Size & Aggregate Boundary Enforcement", () => {
  test("exports expected limit constants", () => {
    assert.strictEqual(MAX_ATTACHMENT_COUNT, 10);
    assert.strictEqual(MAX_INDIVIDUAL_ATTACHMENT_BYTES, 25 * 1024 * 1024);
    assert.strictEqual(MAX_AGGREGATE_ATTACHMENT_BYTES, 25 * 1024 * 1024);
  });

  test("accepts request with no attachments", () => {
    const payload = {
      rawFeedback: "The hero typography needs to be 24px and centered on mobile.",
    };
    const result = ReconcileRequestSchema.safeParse(payload);
    assert.strictEqual(result.success, true);
  });

  test("accepts request with empty attachments array", () => {
    const payload = {
      rawFeedback: "The hero typography needs to be 24px and centered on mobile.",
      attachments: [],
    };
    const result = ReconcileRequestSchema.safeParse(payload);
    assert.strictEqual(result.success, true);
  });

  test("accepts attachments within individual and aggregate byte limits", () => {
    const payload = {
      rawFeedback: "The hero typography needs to be 24px and centered on mobile.",
      attachments: [
        {
          id: "att-1",
          name: "notes.txt",
          size: 5 * 1024 * 1024, // 5 MB
          type: "text/plain",
          status: "processed" as const,
          kind: "text" as const,
        },
        {
          id: "att-2",
          name: "design.png",
          size: 15 * 1024 * 1024, // 15 MB -> Total = 20 MB <= 25 MB
          type: "image/png",
          status: "context_only" as const,
          kind: "image" as const,
        },
      ],
    };
    const result = ReconcileRequestSchema.safeParse(payload);
    assert.strictEqual(result.success, true);
  });

  test("accepts attachment exactly at the 25 MB ceiling", () => {
    const payload = {
      rawFeedback: "The hero typography needs to be 24px and centered on mobile.",
      attachments: [
        {
          id: "att-exact",
          name: "large.pdf",
          size: 25 * 1024 * 1024, // Exactly 25 MB
          type: "application/pdf",
          status: "context_only" as const,
          kind: "document" as const,
        },
      ],
    };
    const result = ReconcileRequestSchema.safeParse(payload);
    assert.strictEqual(result.success, true);
  });

  test("rejects individual attachment exceeding 25 MB ceiling", () => {
    const singleAttachment = {
      id: "att-too-big",
      name: "massive-video.mp4",
      size: 25 * 1024 * 1024 + 1, // 25 MB + 1 byte
      type: "video/mp4",
      status: "context_only" as const,
      kind: "video" as const,
    };

    const individualResult = AttachmentItemSchema.safeParse(singleAttachment);
    assert.strictEqual(individualResult.success, false);
    if (!individualResult.success) {
      assert.match(
        individualResult.error.errors[0].message,
        /Individual attachment size must not exceed 25 MB/
      );
    }
  });

  test("rejects multiple attachments exceeding aggregate 25 MB limit even if individuals are smaller", () => {
    const payload = {
      rawFeedback: "The hero typography needs to be 24px and centered on mobile.",
      attachments: [
        {
          id: "att-1",
          name: "part1.txt",
          size: 10 * 1024 * 1024, // 10 MB
          type: "text/plain",
          status: "processed" as const,
          kind: "text" as const,
        },
        {
          id: "att-2",
          name: "part2.txt",
          size: 10 * 1024 * 1024, // 10 MB
          type: "text/plain",
          status: "processed" as const,
          kind: "text" as const,
        },
        {
          id: "att-3",
          name: "part3.txt",
          size: 6 * 1024 * 1024, // 6 MB -> Total = 26 MB > 25 MB
          type: "text/plain",
          status: "processed" as const,
          kind: "text" as const,
        },
      ],
    };

    const result = ReconcileRequestSchema.safeParse(payload);
    assert.strictEqual(result.success, false);
    if (!result.success) {
      const aggregateError = result.error.errors.find((e) =>
        e.message.includes("Total aggregate attachment size must not exceed 25 MB")
      );
      assert.ok(aggregateError, "Should return aggregate size limit error");
      assert.deepStrictEqual(aggregateError.path, ["attachments"]);
    }
  });

  test("rejects negative attachment size", () => {
    const result = AttachmentItemSchema.safeParse({
      id: "att-neg",
      name: "corrupted.txt",
      size: -100,
      type: "text/plain",
      status: "processed",
      kind: "text",
    });
    assert.strictEqual(result.success, false);
  });

  test("rejects exceeding maximum count of 10 attachments", () => {
    const elevenAttachments = Array.from({ length: 11 }, (_, i) => ({
      id: `att-${i}`,
      name: `file-${i}.txt`,
      size: 100,
      type: "text/plain",
      status: "processed" as const,
      kind: "text" as const,
    }));

    const result = ReconcileRequestSchema.safeParse({
      rawFeedback: "The hero typography needs to be 24px and centered on mobile.",
      attachments: elevenAttachments,
    });
    assert.strictEqual(result.success, false);
    if (!result.success) {
      assert.match(result.error.errors[0].message, /Maximum of 10 attachments allowed/);
    }
  });

  test("media inspect route rejects request with missing file payload", async () => {
    const { POST } = await import("../app/api/media/inspect/route");
    const req = new NextRequest("http://localhost:3000/api/media/inspect", {
      method: "POST",
      body: new FormData(),
    });
    const res = await POST(req);
    assert.strictEqual(res.status, 400);
    const json = await res.json();
    assert.strictEqual(json.error, "No file provided in request.");
  });

  test("media inspect route rejects raw file payload exceeding 25 MB", async () => {
    const { POST } = await import("../app/api/media/inspect/route");
    const formData = new FormData();
    const largeBuffer = new Uint8Array(26 * 1024 * 1024);
    const mockFile = new File([largeBuffer], "oversized.zip", { type: "application/zip" });

    formData.append("file", mockFile);
    const req = new NextRequest("http://localhost:3000/api/media/inspect", {
      method: "POST",
      body: formData,
    });
    const res = await POST(req);
    assert.strictEqual(res.status, 400);
    const json = await res.json();
    assert.match(json.error, /exceeds maximum size limit of 25 MB/);
  });
});
