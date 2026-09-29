import { AttachmentItem } from "./media/types";
import { getModelById, DEFAULT_MODEL_ID } from "./models";
import { TaskDescription, deriveTaskDescription } from "./taskDescription";

export type { TaskDescription };

export type InputSizeCategory = "short" | "moderate" | "large";

export interface InputSizeInfo {
  category: InputSizeCategory;
  label: string;
  description: string;
}

export interface SegmentedMessage {
  index: number;
  speaker?: string;
  preview: string;
  characterCount: number;
}

export interface AttachmentSummary {
  count: number;
  kinds: string[];
  summaryLabel: string;
  fileNames: string[];
}

export interface RequestContext {
  requestId: string;
  submittedAt: number;
  rawFeedback: string;
  projectContext?: string;
  characterCount: number;
  wordCount: number;
  messageCount: number;
  hasDistinctMessages: boolean;
  segmentedMessages: SegmentedMessage[];
  attachmentCount: number;
  attachmentSummary: AttachmentSummary;
  inputSize: InputSizeInfo;
  selectedModelId: string;
  selectedModelLabel: string;
  taskDescription: TaskDescription;
}

/**
 * Counts characters accurately including Unicode code points (e.g., emojis, multi-byte characters).
 */
export function countCharacters(text: string): number {
  if (!text) return 0;
  return Array.from(text).length;
}

/**
 * Counts words by splitting across one or more whitespace characters.
 * Returns 0 for empty or whitespace-only strings.
 */
export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

/**
 * Segments raw feedback into discrete message blocks when structured by:
 * 1. Double newlines (paragraphs / message gaps)
 * 2. Speaker prefixes (e.g. "Client:", "Sarah:", "Slack #feedback:")
 */
export function segmentFeedbackMessages(rawFeedback: string): SegmentedMessage[] {
  const trimmed = rawFeedback.trim();
  if (!trimmed) return [];

  const blocks = trimmed
    .split(/\n\s*\n+/)
    .map((b) => b.trim())
    .filter((b) => b.length > 0);

  return blocks.map((block, idx) => {
    const speakerMatch = block.match(/^([A-Za-z0-9_\-#@() ]{2,40}):\s*([\s\S]+)$/);
    const speaker = speakerMatch ? speakerMatch[1].trim() : undefined;
    const body = speakerMatch ? speakerMatch[2].trim() : block;
    const preview = body.length > 80 ? `${body.slice(0, 77)}…` : body;

    return {
      index: idx + 1,
      speaker,
      preview,
      characterCount: Array.from(block).length,
    };
  });
}

/**
 * Classifies input size into documented, transparent operational tiers.
 * - Short: < 250 characters or < 40 words
 * - Moderate: 250 - 2,500 characters
 * - Large: > 2,500 characters (up to the 25,000 char validation ceiling)
 */
export function classifyInputSize(characterCount: number, wordCount: number): InputSizeInfo {
  if (characterCount < 250 && wordCount < 40) {
    return {
      category: "short",
      label: "Short feedback",
      description: "Compact submission with focused scope",
    };
  }

  if (characterCount <= 2500) {
    return {
      category: "moderate",
      label: "Moderate feedback",
      description: "Standard multi-point feedback batch",
    };
  }

  return {
    category: "large",
    label: "Large feedback batch",
    description: "Extensive feedback collection across multiple topics",
  };
}

/**
 * Summarizes attached files without claiming unextracted content has been parsed.
 */
export function summarizeAttachments(attachments: AttachmentItem[] = []): AttachmentSummary {
  if (!attachments || attachments.length === 0) {
    return {
      count: 0,
      kinds: [],
      summaryLabel: "No attachments",
      fileNames: [],
    };
  }

  const fileNames = attachments.map((a) => a.name);
  const kinds = Array.from(new Set(attachments.map((a) => a.kind || "document")));
  const count = attachments.length;

  const summaryLabel = `${count} attachment${count === 1 ? "" : "s"} (${kinds.join(", ")})`;

  return {
    count,
    kinds,
    summaryLabel,
    fileNames,
  };
}

/**
 * Factory that constructs an authoritative, immutable RequestContext from user submission inputs.
 */
export function createRequestContext(params: {
  rawFeedback: string;
  projectContext?: string;
  selectedModelId?: string;
  attachments?: AttachmentItem[];
  requestId?: string;
  submittedAt?: number;
}): RequestContext {
  const rawFeedback = params.rawFeedback || "";
  const characterCount = countCharacters(rawFeedback);
  const wordCount = countWords(rawFeedback);
  const segmentedMessages = segmentFeedbackMessages(rawFeedback);
  const messageCount = segmentedMessages.length;
  const hasDistinctMessages = messageCount > 1;
  const inputSize = classifyInputSize(characterCount, wordCount);
  const attachmentSummary = summarizeAttachments(params.attachments);

  const selectedModelId = params.selectedModelId || DEFAULT_MODEL_ID;
  const model = getModelById(selectedModelId);

  const requestId =
    params.requestId || `req_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const submittedAt = params.submittedAt || Date.now();

  const taskDescription = deriveTaskDescription({
    rawFeedback,
    projectContext: params.projectContext?.trim(),
    modelLabel: model.displayName,
    characterCount,
    wordCount,
    messageCount,
    attachmentCount: attachmentSummary.count,
    attachmentSummaryLabel: attachmentSummary.summaryLabel,
  });

  return {
    requestId,
    submittedAt,
    rawFeedback,
    projectContext: params.projectContext?.trim() || undefined,
    characterCount,
    wordCount,
    messageCount,
    hasDistinctMessages,
    segmentedMessages,
    attachmentCount: attachmentSummary.count,
    attachmentSummary,
    inputSize,
    selectedModelId,
    selectedModelLabel: model.displayName,
    taskDescription,
  };
}
