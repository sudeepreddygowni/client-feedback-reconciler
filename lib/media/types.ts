export type AttachmentProcessingStatus = "processed" | "context_only" | "unsupported";

export type AttachmentKind = "text" | "image" | "audio" | "video" | "document" | "other";

export interface MediaProbeMetadata {
  durationSeconds?: number;
  format?: string;
  codec?: string;
  channels?: number;
  sampleRate?: number;
  bitrate?: number;
  width?: number;
  height?: number;
  ffmpegAvailable?: boolean;
}

export interface AttachmentItem {
  id: string;
  name: string;
  size: number;
  type: string;
  kind: AttachmentKind;
  status: AttachmentProcessingStatus;
  statusMessage?: string;
  extractedContent?: string;
  mediaMetadata?: MediaProbeMetadata;
}

export interface MediaProcessingResult {
  attachment: AttachmentItem;
  usableText?: string;
}
