import { ReconciledFeedback } from "@/lib/schemas/reconciliation";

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

export interface BuildGmailHandoffDraftOptions {
  reconciliation: ReconciledFeedback;
  rawFeedback?: string | null;
  projectContext?: string | null;
  existingDraft?: string | null;
}

/**
 * Strips outer quotes and collapses internal whitespace while preserving verbatim content.
 */
function cleanQuoteText(quote: string): string {
  if (!quote) return "";
  let trimmed = quote.trim().replace(/\s+/g, " ");
  // Strip outer quotes if enclosed in matching double or single quotes
  if (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length > 2) {
    trimmed = trimmed.slice(1, -1).trim();
  } else if (trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length > 2) {
    trimmed = trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

/**
 * Formats question string cleanly with an ending question mark.
 */
function cleanQuestionText(question: string): string {
  if (!question) return "";
  let trimmed = question.trim().replace(/\s+/g, " ");
  if (trimmed.length > 0 && !trimmed.endsWith("?")) {
    trimmed += "?";
  }
  return trimmed;
}

/**
 * Builds a deterministic, compact clarification draft specifically tailored for
 * Gmail web URL handoff.
 *
 * Characteristics:
 * - Substantially shorter than the full revision brief email
 * - Prioritizes hard contradictions and unresolved client decisions
 * - Excludes ASCII decorative banners, implementation essays, and evidence dumps
 * - Preserves source-grounded client quotes and question text without hallucination
 * - Fits reliably within the conservative 2,000 character URL ceiling
 */
export function buildGmailHandoffDraft(
  options: BuildGmailHandoffDraftOptions
): string {
  const { reconciliation } = options;
  const conflicts = reconciliation.conflicts || [];
  const ambiguities = reconciliation.ambiguities || [];
  const tensions = reconciliation.tensions || [];

  let draft = "Hi Team,\n\n";

  if (conflicts.length > 0) {
    draft +=
      "Thanks for sending over the revision feedback. Before we begin implementation, we'd like to clarify a few points where feedback instructions need confirmation:\n\n";

    conflicts.forEach((c, idx) => {
      const topic = c.topic.trim();
      const earlier = cleanQuoteText(c.earlierInstruction?.quote || "");
      const later = cleanQuoteText(c.laterInstruction?.quote || "");
      const question = cleanQuestionText(
        c.recommendedQuestion || "Could you confirm which direction you'd like us to use?"
      );

      draft += `${idx + 1}. ${topic}\n`;
      if (earlier) {
        draft += `- Earlier: "${earlier}"\n`;
      }
      if (later) {
        draft += `- Later: "${later}"\n`;
      }
      draft += `- Question: ${question}\n\n`;
    });

    if (tensions.length > 0 || ambiguities.length > 0) {
      let extraIndex = conflicts.length + 1;
      const extraLines: string[] = [];
      tensions.forEach((t) => {
        const q = cleanQuestionText(t.clientQuestion || "");
        if (q) {
          extraLines.push(`${extraIndex++}. ${t.topic.trim()}: ${q}`);
        }
      });
      ambiguities.forEach((a) => {
        const q = cleanQuestionText(a.clarificationQuestion || "");
        if (q) {
          extraLines.push(`${extraIndex++}. Regarding "${cleanQuoteText(a.vaguePhrase || "")}": ${q}`);
        }
      });
      const candidateAddition =
        extraLines.length > 0
          ? `Additional clarifications:\n${extraLines.join("\n")}\n\n`
          : "";
      // Preserve compact URL budget (< 2,000 chars) if candidateAddition fits cleanly
      if (candidateAddition && encodeURIComponent(draft + candidateAddition).length < 1500) {
        draft += candidateAddition;
      }
    }
  } else if (ambiguities.length > 0 || tensions.length > 0) {
    if (ambiguities.length > 0 && tensions.length === 0) {
      draft +=
        "Thanks for sending over the revision feedback. Before we begin implementation, we'd like to clarify a few specific preferences:\n\n";
    } else if (tensions.length > 0 && ambiguities.length === 0) {
      draft +=
        "Thanks for sending over the revision feedback. Before we begin implementation, we'd like to calibrate a few stylistic preferences:\n\n";
    } else {
      draft +=
        "Thanks for sending over the revision feedback. Before we begin implementation, we'd like to clarify a few points and design preferences:\n\n";
    }

    let itemIndex = 1;
    tensions.forEach((t) => {
      const topic = t.topic.trim();
      const question = cleanQuestionText(
        t.clientQuestion || "Could you confirm your preference?"
      );
      const balance = t.competingPreferences
        ? t.competingPreferences.map((p) => cleanQuoteText(p.aspect)).join(" vs ")
        : "";

      draft += `${itemIndex++}. ${topic}\n`;
      if (balance) {
        draft += `- Balance: ${balance}\n`;
      }
      draft += `- Question: ${question}\n\n`;
    });

    ambiguities.forEach((a) => {
      const phrase = cleanQuoteText(a.vaguePhrase || "");
      const question = cleanQuestionText(
        a.clarificationQuestion || "Could you provide additional details on this request?"
      );
      const options =
        a.suggestedOptions && a.suggestedOptions.length > 0
          ? `\n  - Options: ${a.suggestedOptions.join(" or ")}`
          : "";

      draft += `${itemIndex++}. Regarding "${phrase}"\n- Question: ${question}${options}\n\n`;
    });
  } else {
    draft +=
      "Thanks for sending over the revision feedback. We have reviewed all requests and confirmed them into our implementation plan. If you have any further updates, please let us know!\n\nThanks,\nYour Creative Partner";
    return draft;
  }

  draft +=
    "Once we have these decisions confirmed, we'll proceed with the revisions.\n\nThanks,\nYour Creative Partner";

  return draft;
}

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
