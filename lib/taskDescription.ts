/**
 * Pure, deterministic utility for extracting concise, content-aware task descriptions
 * and topic summaries from user-submitted feedback.
 *
 * Grounded in actual submitted feedback — never fabricates findings or calls models.
 */

export type FeedbackDomainCategory =
  | "website"
  | "mobile"
  | "brand"
  | "content"
  | "technical"
  | "general";

export interface TaskDescription {
  category: FeedbackDomainCategory;
  headline: string;
  supportingLine: string;
  statusLine: string;
  metadataLine: string;
  extractedTopics: string[];
  hasTopics: boolean;
  stepDescriptions: {
    received: string;
    awaitingModel: string;
    responseReceived: string;
    preparingBrief: string;
    resultsReady: string;
  };
}

export interface DeriveTaskDescriptionParams {
  rawFeedback: string;
  projectContext?: string;
  modelLabel?: string;
  characterCount?: number;
  wordCount?: number;
  messageCount?: number;
  attachmentCount?: number;
  attachmentSummaryLabel?: string;
}

interface DomainRule {
  category: FeedbackDomainCategory;
  headline: string;
  keywords: string[];
  weight: number;
}

const DOMAIN_RULES: DomainRule[] = [
  {
    category: "website",
    headline: "Reviewing website revision feedback",
    keywords: [
      "hero heading", "hero section", "hero banner", "hero image", "hero",
      "cta placement", "cta button", "call to action", "cta",
      "dark background", "light background", "background color", "background",
      "landing page", "homepage", "navbar", "header", "footer", "banner",
      "desktop", "breakpoint", "responsive", "page layout", "sidebar",
      "website", "web page", "pricing table",
    ],
    weight: 1,
  },
  {
    category: "mobile",
    headline: "Reviewing mobile app revisions",
    keywords: [
      "save button", "settings screen", "navigation bar", "tab bar",
      "mobile app", "mobile", "ios", "android", "screen spacing",
      "settings-screen", "save-button", "touch", "swipe", "drawer",
      "push notification", "in-app", "app navigation",
    ],
    weight: 1.1,
  },
  {
    category: "brand",
    headline: "Reviewing brand revision feedback",
    keywords: [
      "wordmark", "logo", "icon size", "icon sizing", "iconography",
      "monochrome palette", "color palette", "palette", "typography",
      "typeface", "font", "brand", "branding", "colorway", "word mark",
    ],
    weight: 1.1,
  },
  {
    category: "content",
    headline: "Reviewing content revision feedback",
    keywords: [
      "copy", "tagline", "tone of voice", "wording", "typo",
      "spelling", "grammar", "bio", "paragraph", "proofreading",
      "text revisions",
    ],
    weight: 0.9,
  },
  {
    category: "technical",
    headline: "Reviewing technical revision feedback",
    keywords: [
      "api", "endpoint", "database", "schema", "payload", "auth",
      "token", "backend", "query", "webhook", "graphql", "rest",
    ],
    weight: 1.2,
  },
];

/**
 * Normalizes input text while preserving meaningful spacing and punctuation.
 */
function cleanText(text: string): string {
  return text.replace(/\r\n/g, "\n").trim();
}

/**
 * Classifies the domain category deterministically based on keyword presence.
 */
export function classifyDomain(
  text: string,
  projectContext?: string
): { category: FeedbackDomainCategory; headline: string } {
  const lowerText = text.toLowerCase();
  const lowerContext = projectContext?.toLowerCase() || "";
  const combined = `${lowerText} ${lowerContext}`;

  let bestCategory: FeedbackDomainCategory = "general";
  let maxScore = 0;
  let bestHeadline = projectContext
    ? `Reviewing feedback for ${projectContext}`
    : "Reviewing your feedback";

  for (const rule of DOMAIN_RULES) {
    let score = 0;
    for (const kw of rule.keywords) {
      if (combined.includes(kw)) {
        // Multi-word matches are weighted higher than single generic words
        const kwWords = kw.split(" ").length;
        score += kwWords * rule.weight;
      }
    }

    if (score > maxScore) {
      maxScore = score;
      bestCategory = rule.category;
      bestHeadline = rule.headline;
    }
  }

  // Require a minimum confidence score of 1.0 to classify into a specialized domain
  if (maxScore < 1.0) {
    return {
      category: "general",
      headline: projectContext
        ? `Reviewing feedback for ${projectContext}`
        : "Reviewing your feedback",
    };
  }

  return {
    category: bestCategory,
    headline: bestHeadline,
  };
}

/**
 * Extracts specific topics, preserving negations and constraints,
 * ordered by their appearance in the original input text.
 */
export function extractTopics(text: string): string[] {
  if (!text.trim()) return [];

  interface Candidate {
    phrase: string;
    normalized: string;
    index: number;
  }

  const candidates: Candidate[] = [];
  const addedNormalized = new Set<string>();

  const addCandidate = (phrase: string, index: number) => {
    const clean = phrase.trim();
    const norm = clean.toLowerCase().replace(/^(the|existing|current)\s+/, "");
    if (norm.length >= 3 && !addedNormalized.has(norm)) {
      addedNormalized.add(norm);
      candidates.push({
        phrase: clean,
        normalized: norm,
        index: index >= 0 ? index : 9999,
      });
    }
  };

  // 1. Explicit Negations & Constraints (Preserves negations, does NOT lose them)
  const negations = [
    {
      regex: /(?:do not|don't|never)\s+(?:change|touch|alter|modify)\s+(?:the\s+)?([a-z0-9 _-]{3,28})/i,
      formatter: (m: string) => `${m.trim()} constraint`,
    },
    {
      regex: /(?:do not|don't|never)\s+(?:remove|delete)\s+(?:the\s+)?([a-z0-9 _-]{3,28})/i,
      formatter: (m: string) => `retaining the ${m.trim()}`,
    },
    {
      regex: /(?:keep|preserve|maintain|retain)\s+(?:the\s+)?(?:existing\s+|current\s+)?(monochrome\s+palette|dark\s+background|light\s+background|navigation|font|header|footer)/i,
      formatter: (m: string) => {
        const item = m.trim().toLowerCase();
        if (item === "dark background" || item === "light background") return `existing ${item}`;
        if (item === "monochrome palette") return "monochrome palette";
        if (item === "navigation") return "navigation";
        return `current ${item}`;
      },
    },
    {
      regex: /keep\s+the\s+existing\s+([a-z0-9 _-]{3,28})/i,
      formatter: (m: string) => `existing ${m.trim()}`,
    },
  ];

  for (const neg of negations) {
    const match = text.match(neg.regex);
    if (match && match[1] && match.index !== undefined) {
      const cleanMatch = match[1].replace(/[.,;:!?].*$/, "").trim();
      addCandidate(neg.formatter(cleanMatch), match.index);
    }
  }

  // 2. High-Precision Domain Pattern Groups (prioritized within each root domain)
  const patternGroups: { regex: RegExp; phrase: string }[][] = [
    // Hero
    [
      { regex: /hero\s+(?:heading|title|text)|change\s+the\s+hero\s+heading/i, phrase: "the hero heading" },
      { regex: /hero\s+(?:banner|section|image)/i, phrase: "hero section" },
    ],
    // CTA
    [
      { regex: /move\s+the\s+cta|cta\s+placement/i, phrase: "CTA placement" },
      { regex: /cta\s+button|call\s+to\s+action|\bcta\b/i, phrase: "CTA button" },
    ],
    // Save button
    [
      { regex: /move\s+(?:the\s+)?save\s+button|save-button\s+placement/i, phrase: "save-button placement" },
      { regex: /save\s+button/i, phrase: "save button" },
    ],
    // Settings & Spacing
    [
      { regex: /(?:increase|decrease|adjust)\s+(?:the\s+)?spacing\s+on\s+(?:the\s+)?settings\s+screen|settings-screen\s+spacing/i, phrase: "settings-screen spacing" },
      { regex: /settings\s+screen/i, phrase: "settings screen" },
    ],
    // Navigation
    [
      { regex: /navigation\s+bar/i, phrase: "navigation bar" },
      { regex: /\bnavigation\b/i, phrase: "navigation" },
    ],
    // Wordmark / Logo
    [
      { regex: /revised\s+wordmark|use\s+(?:the\s+)?(?:revised\s+)?wordmark|\bwordmark\b/i, phrase: "the wordmark" },
      { regex: /\blogo\b/i, phrase: "logo" },
    ],
    // Icons
    [
      { regex: /(?:reduce|increase|adjust)\s+(?:the\s+)?icon\s+size|icon\s+sizing/i, phrase: "icon sizing" },
      { regex: /iconography|\bicons?\b/i, phrase: "iconography" },
    ],
    // Palette
    [
      { regex: /monochrome\s+palette/i, phrase: "monochrome palette" },
      { regex: /color\s+palette/i, phrase: "color palette" },
    ],
    // Background
    [
      { regex: /dark\s+background/i, phrase: "existing dark background" },
      { regex: /light\s+background/i, phrase: "light background" },
    ],
    // Structured Page Components
    [
      { regex: /pricing\s+table/i, phrase: "pricing table" },
    ],
    [
      { regex: /checkout\s+flow/i, phrase: "checkout flow" },
    ],
    [
      { regex: /search\s+bar/i, phrase: "search bar" },
    ],
    [
      { regex: /footer\s+text/i, phrase: "footer text" },
    ],
    [
      { regex: /header\s+logo/i, phrase: "header logo" },
    ],
  ];

  for (const group of patternGroups) {
    for (const pat of group) {
      const match = text.match(pat.regex);
      if (match && match.index !== undefined) {
        addCandidate(pat.phrase, match.index);
        break; // Only the most specific match in the group is added
      }
    }
  }

  // Sort candidates by their appearance in the text
  candidates.sort((a, b) => a.index - b.index);

  return candidates.slice(0, 4).map((c) => c.phrase);
}

/**
 * Builds a natural, Oxford-comma formatted supporting sentence from extracted topics.
 */
export function formatTopicsSupportingLine(topics: string[]): string {
  if (topics.length === 0) {
    return "Your submission is ready for reconciliation.";
  }

  let listStr: string;
  if (topics.length === 1) {
    listStr = topics[0];
  } else if (topics.length === 2) {
    listStr = `${topics[0]} and ${topics[1]}`;
  } else {
    const head = topics.slice(0, -1).join(", ");
    listStr = `${head}, and ${topics[topics.length - 1]}`;
  }

  return `Your feedback covers ${listStr}.`;
}

/**
 * Builds truthful, stage-aware descriptions for the 5-step reconciliation checklist.
 */
export function generateStepDescriptions(
  category: FeedbackDomainCategory,
  topics: string[]
): {
  received: string;
  awaitingModel: string;
  responseReceived: string;
  preparingBrief: string;
  resultsReady: string;
} {
  // Stage 1: Received
  let received = "Received your submitted feedback.";
  if (category === "website") {
    received = "Received the current website revision feedback.";
  } else if (category === "mobile") {
    received = "Received the current mobile app revision feedback.";
  } else if (category === "brand") {
    received = "Received the current brand revision feedback.";
  } else if (category === "content") {
    received = "Received the current content revision feedback.";
  } else if (category === "technical") {
    received = "Received the current technical revision feedback.";
  }

  // Stage 2: Awaiting model
  let awaitingModel = "Waiting for upstream model analysis of submitted feedback.";
  if (topics.length > 0) {
    // Simplify topics for the concise step text (e.g. "the hero heading" -> "heading")
    const cleanList = topics
      .map((t) => t.replace(/^(the|existing|current)\s+/i, ""))
      .slice(0, 3);

    let summaryStr = "";
    if (cleanList.length === 1) {
      summaryStr = cleanList[0];
    } else if (cleanList.length === 2) {
      summaryStr = `${cleanList[0]} and ${cleanList[1]}`;
    } else {
      summaryStr = `${cleanList.slice(0, -1).join(", ")}, and ${cleanList[cleanList.length - 1]}`;
    }
    awaitingModel = `Waiting for analysis of the submitted ${summaryStr} feedback.`;
  } else if (category === "website") {
    awaitingModel = "Waiting for analysis of the submitted website revisions.";
  } else if (category === "mobile") {
    awaitingModel = "Waiting for analysis of the submitted mobile revisions.";
  } else if (category === "brand") {
    awaitingModel = "Waiting for analysis of the submitted brand revisions.";
  }

  // Stage 3: Response received
  const responseReceived = "AI response received from server. Payload structure verified.";

  // Stage 4: Preparing revision brief
  const preparingBrief = "Preparing revision brief & applying to workspace.";

  // Stage 5: Results ready
  const resultsReady = "Revision brief ready for human-in-the-loop review.";

  return {
    received,
    awaitingModel,
    responseReceived,
    preparingBrief,
    resultsReady,
  };
}

/**
 * Main factory function to derive a comprehensive TaskDescription.
 */
export function deriveTaskDescription(params: DeriveTaskDescriptionParams): TaskDescription {
  const text = cleanText(params.rawFeedback || "");
  const modelLabel = params.modelLabel || "Google Gemini";
  const charCount = params.characterCount ?? text.length;
  const wordCount = params.wordCount ?? (text ? text.split(/\s+/).length : 0);
  const messageCount = params.messageCount ?? (text ? 1 : 0);

  // If input is empty or whitespace
  if (!text) {
    return {
      category: "general",
      headline: "Reviewing your feedback",
      supportingLine: "Your submission is ready for reconciliation.",
      statusLine: `Waiting for ${modelLabel} to return the structured analysis.`,
      metadataLine: "0 characters · 0 words · 0 messages",
      extractedTopics: [],
      hasTopics: false,
      stepDescriptions: {
        received: "Received your submitted feedback.",
        awaitingModel: `Waiting for ${modelLabel} to return the structured analysis.`,
        responseReceived: "AI response received from server.",
        preparingBrief: "Preparing revision brief for workspace.",
        resultsReady: "Revision brief ready for human-in-the-loop review.",
      },
    };
  }

  const { category, headline } = classifyDomain(text, params.projectContext);
  const extractedTopics = extractTopics(text);
  const hasTopics = extractedTopics.length > 0;
  const supportingLine = formatTopicsSupportingLine(extractedTopics);

  const statusLine = `Waiting for ${modelLabel} to return the structured analysis.`;

  const metaParts = [
    `${charCount.toLocaleString()} ${charCount === 1 ? "character" : "characters"}`,
    `${wordCount.toLocaleString()} ${wordCount === 1 ? "word" : "words"}`,
  ];
  if (messageCount > 0) {
    metaParts.push(`${messageCount} ${messageCount === 1 ? "message" : "messages"}`);
  }
  if (params.attachmentCount && params.attachmentCount > 0) {
    metaParts.push(params.attachmentSummaryLabel || `${params.attachmentCount} att`);
  }
  const metadataLine = metaParts.join(" · ");

  const stepDescriptions = generateStepDescriptions(category, extractedTopics);

  return {
    category,
    headline,
    supportingLine,
    statusLine,
    metadataLine,
    extractedTopics,
    hasTopics,
    stepDescriptions,
  };
}
