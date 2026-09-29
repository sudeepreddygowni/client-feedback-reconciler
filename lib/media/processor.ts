import { AttachmentItem, AttachmentKind, AttachmentProcessingStatus } from "./types";

export interface AttachmentClassificationInput {
  name: string;
  size: number;
  type?: string;
  contentSnippet?: string;
}

const MAX_ATTACHMENT_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB ceiling

/**
 * Classifies an incoming attachment honestly based on extension, MIME type, and size.
 * Never claims content was analyzed by AI if it was only stored as a reference.
 */
export function classifyAttachment(
  input: AttachmentClassificationInput
): {
  kind: AttachmentKind;
  status: AttachmentProcessingStatus;
  statusMessage: string;
} {
  const { name, size, type = "" } = input;
  const lowerName = name.toLowerCase();

  // 1. Size sanity check
  if (size > MAX_ATTACHMENT_SIZE_BYTES) {
    return {
      kind: "other",
      status: "unsupported",
      statusMessage: "File exceeds 25 MB limit.",
    };
  }

  // 2. Text documents (genuinely readable and extractable into reconciliation payload)
  if (
    lowerName.endsWith(".txt") ||
    lowerName.endsWith(".md") ||
    lowerName.endsWith(".json") ||
    lowerName.endsWith(".csv") ||
    type.startsWith("text/")
  ) {
    return {
      kind: "text",
      status: "processed",
      statusMessage: "Text extracted into reconciliation payload.",
    };
  }

  // 3. Audio files (probed for technical duration/channels/codec; audio transcription requires Whisper/STT)
  if (
    lowerName.endsWith(".mp3") ||
    lowerName.endsWith(".wav") ||
    lowerName.endsWith(".m4a") ||
    lowerName.endsWith(".ogg") ||
    lowerName.endsWith(".aac") ||
    lowerName.endsWith(".flac") ||
    type.startsWith("audio/")
  ) {
    return {
      kind: "audio",
      status: "context_only",
      statusMessage: "Audio reference preserved. Metadata extracted; speech transcription not applied.",
    };
  }

  // 4. Video files
  if (
    lowerName.endsWith(".mp4") ||
    lowerName.endsWith(".mov") ||
    lowerName.endsWith(".webm") ||
    type.startsWith("video/")
  ) {
    return {
      kind: "video",
      status: "context_only",
      statusMessage: "Video reference preserved for human review.",
    };
  }

  // 5. Image files (context only; model pipeline is text-based)
  if (
    lowerName.endsWith(".png") ||
    lowerName.endsWith(".jpg") ||
    lowerName.endsWith(".jpeg") ||
    lowerName.endsWith(".webp") ||
    type.startsWith("image/")
  ) {
    return {
      kind: "image",
      status: "context_only",
      statusMessage: "Visual reference preserved for review (computer vision not applied).",
    };
  }

  // 6. PDF documents
  if (lowerName.endsWith(".pdf") || type === "application/pdf") {
    return {
      kind: "document",
      status: "context_only",
      statusMessage: "PDF document attached as contextual project brief.",
    };
  }

  // 7. Fallback / unsupported
  return {
    kind: "other",
    status: "unsupported",
    statusMessage: "Unsupported file format.",
  };
}
