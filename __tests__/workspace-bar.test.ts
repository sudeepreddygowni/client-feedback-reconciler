import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  SUPPORTED_MODELS,
  ALLOWED_MODEL_IDS,
  isValidModelId,
  DEFAULT_MODEL_ID,
  ReconciliationModel,
} from "../lib/models";
import { classifyAttachment } from "../lib/media/processor";
import { detectFFmpegCapabilities } from "../lib/media/detect";
import { probeMediaFile } from "../lib/media/metadata";
import { ReconcileRequestSchema } from "../lib/schemas/reconciliation";

describe("Reconciliation Workspace AI Models & Truthfulness", () => {
  it("surfaces valid production candidate models matching lib/gemini.ts and .env.local", () => {
    assert.ok(SUPPORTED_MODELS.length >= 3);

    const primary = SUPPORTED_MODELS[0];
    assert.equal(primary.id, "gemini-flash-lite-latest");
    assert.equal(primary.tier, "primary");
    assert.equal(primary.status, "verified");

    const fallbacks = SUPPORTED_MODELS.slice(1);
    fallbacks.forEach((m: ReconciliationModel) => {
      assert.ok(["fast", "failover"].includes(m.tier));
      assert.ok(["verified", "available", "fallback"].includes(m.status));
      assert.ok(m.description.length > 10);
    });
  });

  it("verifies unique model IDs without synthetic duplicates", () => {
    const ids = SUPPORTED_MODELS.map((m: ReconciliationModel) => m.id);
    const uniqueIds = new Set(ids);
    assert.equal(ids.length, uniqueIds.size);
  });

  it("enforces model allowlist validation", () => {
    assert.equal(isValidModelId("gemini-flash-lite-latest"), true);
    assert.equal(isValidModelId("gemini-3.1-flash-lite"), true);
    assert.equal(isValidModelId("gemini-3.6-flash"), true);
    assert.equal(isValidModelId("gemini-flash-latest"), true);
    assert.equal(isValidModelId("arbitrary-fake-model"), false);
    assert.equal(isValidModelId("gpt-4o"), false);
    assert.equal(DEFAULT_MODEL_ID, "gemini-flash-lite-latest");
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
  it("classifies text files as extracted into the reconciliation input", () => {
    const txt = classifyAttachment({ name: "notes.txt", size: 1024, type: "text/plain" });
    assert.equal(txt.kind, "text");
    assert.equal(txt.status, "processed");

    const md = classifyAttachment({ name: "spec.md", size: 2048 });
    assert.equal(md.kind, "text");
    assert.equal(md.status, "processed");

    const json = classifyAttachment({ name: "data.json", size: 512, type: "application/json" });
    assert.equal(json.kind, "text");
    assert.equal(json.status, "processed");
  });

  it("classifies media files as contextual references without claiming vision analysis", () => {
    const png = classifyAttachment({ name: "screenshot.png", size: 840000, type: "image/png" });
    assert.equal(png.kind, "image");
    assert.equal(png.status, "context_only");
    assert.ok(png.statusMessage.includes("computer vision not applied"));

    const pdf = classifyAttachment({ name: "brief.pdf", size: 1500000, type: "application/pdf" });
    assert.equal(pdf.kind, "document");
    assert.equal(pdf.status, "context_only");
  });

  it("classifies audio files honestly with metadata notice", () => {
    const mp3 = classifyAttachment({ name: "feedback.mp3", size: 450000, type: "audio/mpeg" });
    assert.equal(mp3.kind, "audio");
    assert.equal(mp3.status, "context_only");
    assert.ok(mp3.statusMessage.includes("Audio reference"));
  });

  it("rejects files exceeding 25 MB ceiling", () => {
    const oversized = classifyAttachment({ name: "huge.mp4", size: 30 * 1024 * 1024 });
    assert.equal(oversized.status, "unsupported");
    assert.ok(oversized.statusMessage.includes("25 MB limit"));
  });
});

describe("FFmpeg Environment Detection & Media Probe Fallback", () => {
  it("detects system capabilities or falls back safely without unhandled errors", async () => {
    const capabilities = await detectFFmpegCapabilities();
    assert.equal(typeof capabilities.available, "boolean");
    assert.equal(typeof capabilities.ffprobeAvailable, "boolean");

    // If ffmpeg is present on this host machine, verify version string is populated
    if (capabilities.available) {
      assert.ok(typeof capabilities.version === "string" && capabilities.version.length > 0);
    }
  });

  it("probes nonexistent file safely without crashing, returning structured metadata", async () => {
    const meta = await probeMediaFile("/path/to/nonexistent/media.mp3");
    assert.equal(typeof meta, "object");
    assert.ok("ffmpegAvailable" in meta);
  });
});

describe("Reconcile Request Schema with Model & Attachments", () => {
  it("validates request with optional model and structured attachments", () => {
    const payload = {
      rawFeedback: "The header font is too small and the CTA button should be navy blue.",
      projectContext: "Landing page redesign",
      model: "gemini-flash-lite-latest",
      attachments: [
        {
          id: "att-1",
          name: "feedback.txt",
          size: 1024,
          type: "text/plain",
          status: "processed" as const,
          kind: "text" as const,
          extractedContent: "The header font is too small",
        },
        {
          id: "att-2",
          name: "mockup.png",
          size: 204800,
          type: "image/png",
          status: "context_only" as const,
          kind: "image" as const,
          statusMessage: "Visual reference preserved for human review",
        },
      ],
    };

    const parsed = ReconcileRequestSchema.safeParse(payload);
    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.equal(parsed.data.model, "gemini-flash-lite-latest");
      assert.equal(parsed.data.attachments?.length, 2);
    }
  });

  it("rejects payload exceeding attachment ceiling of 10 items", () => {
    const fakeAttachments = Array.from({ length: 11 }, (_, i) => ({
      id: `att-${i}`,
      name: `file-${i}.txt`,
      size: 100,
      type: "text/plain",
      status: "processed" as const,
      kind: "text" as const,
    }));

    const parsed = ReconcileRequestSchema.safeParse({
      rawFeedback: "This feedback has too many attached files attached.",
      attachments: fakeAttachments,
    });

    assert.equal(parsed.success, false);
  });

  it("rejects payload with invalid attachment status", () => {
    const parsed = ReconcileRequestSchema.safeParse({
      rawFeedback: "Valid feedback length for testing schema.",
      attachments: [
        {
          id: "att-bad",
          name: "bad.txt",
          size: 100,
          type: "text/plain",
          status: "invalid_status",
          kind: "text",
        },
      ],
    });

    assert.equal(parsed.success, false);
  });
});

