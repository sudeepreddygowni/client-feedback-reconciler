import { NextRequest, NextResponse } from "next/server";
import { classifyAttachment } from "@/lib/media/processor";
import { probeMediaFile } from "@/lib/media/metadata";
import { detectFFmpegCapabilities } from "@/lib/media/detect";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "No file provided in request." },
        { status: 400 }
      );
    }

    if (typeof file.size !== "number" || isNaN(file.size) || file.size < 0) {
      return NextResponse.json(
        { error: "Invalid file payload size." },
        { status: 400 }
      );
    }

    if (file.size > 25 * 1024 * 1024) {
      return NextResponse.json(
        { error: "File exceeds maximum size limit of 25 MB." },
        { status: 400 }
      );
    }

    const classification = classifyAttachment({
      name: file.name,
      size: file.size,
      type: file.type,
    });

    if (classification.status === "unsupported") {
      return NextResponse.json({
        attachment: {
          id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          name: file.name,
          size: file.size,
          type: file.type || "application/octet-stream",
          kind: classification.kind,
          status: "unsupported",
          statusMessage: classification.statusMessage,
        },
      });
    }

    // 1. Text extraction if text-based file
    if (classification.kind === "text") {
      const textBuffer = await file.arrayBuffer();
      const textContent = Buffer.from(textBuffer).toString("utf-8");
      const safeSnippet = textContent.slice(0, 10000); // cap text extraction safely

      return NextResponse.json({
        attachment: {
          id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          name: file.name,
          size: file.size,
          type: file.type || "text/plain",
          kind: "text",
          status: "processed",
          statusMessage: "Text extracted into reconciliation payload.",
          extractedContent: safeSnippet,
        },
        usableText: safeSnippet,
      });
    }

    // 2. Audio probe with FFmpeg if audio file
    if (classification.kind === "audio" || classification.kind === "video") {
      let probeResult = undefined;
      const ffmpegCaps = await detectFFmpegCapabilities();

      if (ffmpegCaps.ffprobeAvailable) {
        const tempDir = os.tmpdir();
        const tempFile = path.join(tempDir, `probe_${Date.now()}_${path.basename(file.name)}`);
        try {
          const buffer = Buffer.from(await file.arrayBuffer());
          await fs.writeFile(tempFile, buffer);
          probeResult = await probeMediaFile(tempFile);
        } catch (err) {
          console.warn("[media] temp file probe error:", err);
        } finally {
          await fs.unlink(tempFile).catch(() => {});
        }
      }

      return NextResponse.json({
        attachment: {
          id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          name: file.name,
          size: file.size,
          type: file.type || "audio/mpeg",
          kind: classification.kind,
          status: "context_only",
          statusMessage: ffmpegCaps.ffprobeAvailable && probeResult?.durationSeconds
            ? `Audio inspected via FFmpeg (${probeResult.durationSeconds.toFixed(1)}s, ${probeResult.codec || "audio"}). Speech transcription not applied.`
            : "Audio reference preserved. Speech transcription not applied.",
          mediaMetadata: probeResult,
        },
      });
    }

    // 3. Image or PDF reference
    return NextResponse.json({
      attachment: {
        id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: file.name,
        size: file.size,
        type: file.type || "application/octet-stream",
        kind: classification.kind,
        status: "context_only",
        statusMessage: classification.statusMessage,
      },
    });
  } catch (err) {
    console.error("[media/inspect] Inspection error:", err);
    return NextResponse.json(
      { error: "Failed to inspect media file." },
      { status: 500 }
    );
  }
}
