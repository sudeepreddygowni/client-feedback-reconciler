/**
 * Gmail Compose URL Construction & Validation
 *
 * Provides a lightweight, zero-authentication client handoff to Gmail web compose.
 * Conforms to Human-in-the-Loop product principles:
 * - Never prefills recipient (to= is intentionally omitted so user decides recipient)
 * - Never sends automatically
 * - Never requires OAuth credentials or Gmail APIs
 * - Strictly encodes parameters using encodeURIComponent
 * - Guards against URL length overflows to prevent silent truncation / 414 errors
 */

export const DEFAULT_GMAIL_SUBJECT = "Clarification Needed — Revision Feedback";

/**
 * Conservative ceiling for mail.google.com GET URLs (2,000 characters)
 * to prevent HTTP 414 (URI Too Long) errors across reverse proxies,
 * corporate firewalls, and browser navigation limits.
 */
export const MAX_GMAIL_URL_LENGTH = 2000;

export interface BuildGmailComposeOptions {
  subject?: string | null;
  body: string;
  projectContext?: string | null;
  maxLength?: number;
}

export type BuildGmailComposeResult =
  | {
      ok: true;
      url: string;
      subject: string;
    }
  | {
      ok: false;
      reason: "empty_body" | "too_long";
      message: string;
    };

/**
 * Derives a deterministic subject line locally without invoking AI generation.
 */
export function deriveDeterministicSubject(
  customSubject?: string | null,
  projectContext?: string | null
): string {
  if (customSubject && customSubject.trim()) {
    return customSubject.trim();
  }

  if (projectContext && projectContext.trim()) {
    const trimmed = projectContext.trim();
    // Use project context if it is a single concise line (<= 40 chars)
    if (!trimmed.includes("\n") && trimmed.length <= 40) {
      const cleaned = trimmed
        .replace(/^(project\s*(name)?|client\s*(name)?)\s*[:\-]\s*/i, "")
        .trim();
      if (cleaned.length > 0 && cleaned.length <= 35) {
        return `Clarification Needed — ${cleaned}`;
      }
    }
  }

  return DEFAULT_GMAIL_SUBJECT;
}

/**
 * Constructs a safe mail.google.com compose URL with prefilled subject and body.
 * Intentionally omits recipient (to=) so the human remains in control.
 */
export function buildGmailComposeUrl(
  options: BuildGmailComposeOptions
): BuildGmailComposeResult {
  const { subject, body, projectContext, maxLength = MAX_GMAIL_URL_LENGTH } = options;

  if (!body || !body.trim()) {
    return {
      ok: false,
      reason: "empty_body",
      message: "Cannot open Gmail with an empty email draft.",
    };
  }

  const finalSubject = deriveDeterministicSubject(subject, projectContext);

  // Encode parameters independently to preserve line breaks, quotes, Unicode, emojis
  const encodedSubject = encodeURIComponent(finalSubject);
  const encodedBody = encodeURIComponent(body);

  // Use Gmail Web Compose format:
  // https://mail.google.com/mail/?view=cm&fs=1&tf=1&su=SUBJECT&body=BODY
  // NOTE: 'to' is intentionally omitted per Human-in-the-Loop specification.
  const url = `https://mail.google.com/mail/?view=cm&fs=1&tf=1&su=${encodedSubject}&body=${encodedBody}`;

  if (url.length > maxLength) {
    return {
      ok: false,
      reason: "too_long",
      message:
        "This draft is too long for a reliable Gmail handoff. Use Copy Content to paste it into Gmail.",
    };
  }

  return {
    ok: true,
    url,
    subject: finalSubject,
  };
}

/**
 * Helper to safely trigger the browser navigation to the Gmail compose URL in a new tab.
 * Handles pop-up blockers and returns status for user notification.
 */
export interface OpenGmailPopupResult {
  success: boolean;
  blocked: boolean;
  message: string;
}

export function openGmailComposeTab(url: string): OpenGmailPopupResult {
  if (typeof window === "undefined") {
    return {
      success: false,
      blocked: false,
      message: "Browser window is not available.",
    };
  }

  try {
    const popup = window.open(url, "_blank", "noopener,noreferrer");
    if (!popup || popup.closed || typeof popup.closed === "undefined") {
      return {
        success: false,
        blocked: true,
        message: "Couldn't open Gmail automatically. Use Copy Content instead.",
      };
    }

    return {
      success: true,
      blocked: false,
      message: "Draft opened in Gmail. Review the recipient and message before sending.",
    };
  } catch {
    return {
      success: false,
      blocked: true,
      message: "Couldn't open Gmail automatically. Use Copy Content instead.",
    };
  }
}
