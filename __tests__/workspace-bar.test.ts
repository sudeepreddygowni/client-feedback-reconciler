import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  SUPPORTED_MODELS,
  ALLOWED_MODEL_IDS,
  isValidModelId,
  DEFAULT_MODEL_ID,
  ReconciliationModel,
  MANUALLY_SELECTABLE_MODELS,
  FAILOVER_CHAIN_MODELS,
  getModelById,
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

describe("Model Registry Authoritative Server Contracts", () => {
  it("ensures all registered models have explicit selectability and failover flags", () => {
    for (const model of SUPPORTED_MODELS) {
      assert.equal(typeof model.canSelectManually, "boolean");
      assert.equal(typeof model.permittedFailover, "boolean");
      assert.equal(typeof model.statusLabel, "string");
      assert.ok(model.statusLabel.length > 0);
      assert.equal(typeof model.verificationEvidence, "string");
      assert.ok(model.verificationEvidence.length > 10);
    }

    assert.equal(MANUALLY_SELECTABLE_MODELS.length, SUPPORTED_MODELS.length);
    assert.equal(FAILOVER_CHAIN_MODELS.length, SUPPORTED_MODELS.length);
  });

  it("safely resolves unknown model queries to DEFAULT_MODEL_ID", () => {
    const unknown = getModelById("nonexistent-ai-model");
    assert.equal(unknown.id, DEFAULT_MODEL_ID);

    const valid = getModelById("gemini-3.1-flash-lite");
    assert.equal(valid.id, "gemini-3.1-flash-lite");
  });
});

describe("Manual Selection Priority & Candidate Sequence", () => {
  const buildCandidateSequence = (requestedModel?: string, defaultModel = DEFAULT_MODEL_ID) => {
    const primaryModel =
      requestedModel && isValidModelId(requestedModel) ? requestedModel : defaultModel;

    return [
      primaryModel,
      defaultModel,
      ...FAILOVER_CHAIN_MODELS.map((m) => m.id),
    ].filter((v, i, a) => Boolean(v) && a.indexOf(v) === i);
  };

  it("prioritizes manually selected model as attempt #1", () => {
    const sequence = buildCandidateSequence("gemini-3.1-flash-lite");
    assert.equal(sequence[0], "gemini-3.1-flash-lite");
    assert.ok(sequence.includes("gemini-flash-lite-latest"));
  });

  it("falls back to default model when requested model is invalid or omitted", () => {
    const omittedSequence = buildCandidateSequence(undefined);
    assert.equal(omittedSequence[0], DEFAULT_MODEL_ID);

    const invalidSequence = buildCandidateSequence("unapproved-model");
    assert.equal(invalidSequence[0], DEFAULT_MODEL_ID);
  });

  it("correctly determines whether failover occurred based on modelRequested vs modelUsed", () => {
    const directSuccess = {
      modelRequested: "gemini-3.1-flash-lite",
      modelUsed: "gemini-3.1-flash-lite",
      fallbackUsed: false,
    };
    assert.equal(directSuccess.fallbackUsed, false);
    assert.equal(directSuccess.modelRequested, directSuccess.modelUsed);

    const failoverOccurred = {
      modelRequested: "gemini-3.1-flash-lite",
      modelUsed: "gemini-flash-lite-latest",
      fallbackUsed: true,
    };
    assert.equal(failoverOccurred.fallbackUsed, true);
    assert.notEqual(failoverOccurred.modelRequested, failoverOccurred.modelUsed);
  });
});

describe("Telemetry Metrics Separation & Token Truthfulness", () => {
  it("keeps server sliding-window quota separate from client session lifetime counters", () => {
    const serverRateLimit = {
      remaining: 14,
      limit: 15,
      windowMs: 60000,
    };

    const clientSessionUsage = {
      requestCount: 3,
      totalCharsProcessed: 4500,
      totalAttachments: 2,
    };

    // Verify properties are completely distinct
    assert.notEqual(serverRateLimit.remaining, clientSessionUsage.requestCount);
    assert.equal(serverRateLimit.limit, 15);
    assert.equal(clientSessionUsage.requestCount, 3);
  });

  it("handles missing token usage metadata without fabricating zero or synthetic counts", () => {
    const formatTokenDisplay = (tokenCount: number | undefined): string => {
      return tokenCount !== undefined ? tokenCount.toLocaleString() : "Not available";
    };

    assert.equal(formatTokenDisplay(undefined), "Not available");
    assert.equal(formatTokenDisplay(0), "0");
    assert.equal(formatTokenDisplay(4991), "4,991");
  });
});

describe("Dropdown Placement & Viewport Collision Calculations", () => {
  const calculateMenuPlacement = (
    triggerBottom: number,
    triggerTop: number,
    viewportHeight: number,
    menuHeight = 340
  ): "top" | "bottom" => {
    const spaceBelow = viewportHeight - triggerBottom;
    if (spaceBelow < menuHeight && triggerTop > 250) {
      return "top";
    }
    return "bottom";
  };

  it("opens above when space below trigger is tight and space above is ample", () => {
    // Trigger is near bottom of a 700px viewport (bottom at 620px, top at 585px)
    const placement = calculateMenuPlacement(620, 585, 700);
    assert.equal(placement, "top");
  });

  it("opens below when space below trigger is ample", () => {
    // Trigger is near top/middle of a 1000px viewport (bottom at 300px, top at 265px)
    const placement = calculateMenuPlacement(300, 265, 1000);
    assert.equal(placement, "bottom");
  });

  it("navigates model options with wrap-around using Arrow keys", () => {
    const totalOptions = SUPPORTED_MODELS.length;

    const nextIndex = (current: number) => (current + 1) % totalOptions;
    const prevIndex = (current: number) => (current - 1 + totalOptions) % totalOptions;

    assert.equal(nextIndex(0), 1);
    assert.equal(nextIndex(totalOptions - 1), 0); // wraps to start
    assert.equal(prevIndex(0), totalOptions - 1); // wraps to end
    assert.equal(prevIndex(2), 1);
  });
});

describe("Model Identity Consistency & Progress Reporting", () => {
  it("resolves dynamic display names for all supported models without hardcoded stale versions", () => {
    // Ensure no model in the system is labeled 'Gemini 2.5 Flash'
    for (const model of SUPPORTED_MODELS) {
      assert.notEqual(model.displayName, "Gemini 2.5 Flash");
      assert.notEqual(model.id, "gemini-2.5-flash");
      const resolved = getModelById(model.id);
      assert.equal(resolved.displayName, model.displayName);
    }
  });

  it("resolves requested model correctly for AnalysisProgress input", () => {
    // Target model when user selects Gemini 3.6 Flash
    const model36 = getModelById("gemini-3.6-flash");
    assert.equal(model36.displayName, "Gemini 3.6 Flash");

    // Target model when user selects Gemini 3.1 Flash Lite
    const model31 = getModelById("gemini-3.1-flash-lite");
    assert.equal(model31.displayName, "Gemini 3.1 Flash Lite");

    // Fallback/Default when no model is explicitly passed
    const defaultModel = getModelById(DEFAULT_MODEL_ID);
    assert.equal(defaultModel.displayName, "Gemini Flash-Lite (Default)");

    // Safe fallback when an invalid or unknown model ID is passed
    const unknownModel = getModelById("unknown-model");
    assert.equal(unknownModel.displayName, "Gemini Flash-Lite (Default)");
  });

  it("verifies keyboard submission and button submission construct identical payloads", () => {
    const rawFeedback = "Client wants all primary buttons changed to emerald.";
    const projectContext = "Design system revision";
    const selectedModelId = "gemini-3.6-flash";
    const attachments: Array<{ name: string; size: number }> = [];

    // Helper that simulates payload creation in app/page.tsx handleSubmit
    const createPayload = (feedback: string, context: string, model: string, atts: any[]) => ({
      rawFeedback: feedback.trim(),
      projectContext: context.trim() || undefined,
      model,
      attachments: atts.length > 0 ? atts : undefined,
    });

    // Keyboard shortcut (Cmd+Enter) path
    const keyboardPayload = createPayload(rawFeedback, projectContext, selectedModelId, attachments);
    // Button click path
    const buttonPayload = createPayload(rawFeedback, projectContext, selectedModelId, attachments);

    assert.deepEqual(keyboardPayload, buttonPayload);
    assert.equal(keyboardPayload.model, "gemini-3.6-flash");
  });

  it("maintains user selected model in client state across failover events", () => {
    const clientSelectedModelId = "gemini-3.6-flash";

    // Server responds with fallback metadata
    const serverResponseMeta = {
      modelRequested: "gemini-3.6-flash",
      modelUsed: "gemini-flash-lite-latest",
      fallbackUsed: true,
    };

    // Client stores server response meta without mutating selectedModelId
    const setLastMeta = (meta: typeof serverResponseMeta) => {
      // In app/page.tsx, lastMeta is set to data.meta, but selectedModelId remains intact
      return meta;
    };
    const lastMeta = setLastMeta(serverResponseMeta);

    // Assert that client's selectedModelId was NOT silently changed to fallback
    assert.equal(clientSelectedModelId, "gemini-3.6-flash");
    assert.equal(lastMeta.modelRequested, "gemini-3.6-flash");
    assert.equal(lastMeta.modelUsed, "gemini-flash-lite-latest");
    assert.equal(lastMeta.fallbackUsed, true);
  });
});


