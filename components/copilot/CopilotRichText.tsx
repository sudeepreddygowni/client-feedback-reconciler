import React, { useMemo } from "react";

export interface CopilotRichTextProps {
  content: string;
  className?: string;
  isStreaming?: boolean;
}

interface InlineToken {
  type: "text" | "bold" | "code" | "italic";
  content: string;
}

/**
 * Safely parses inline markdown tokens (bold, code, italic) into typed data structures.
 * Automatically closes unclosed streaming formatting tokens to prevent syntax leakage.
 */
function parseInlineTokens(text: string): InlineToken[] {
  if (!text) return [];

  let sanitized = text;

  // Auto-close unclosed ** from active streaming responses
  const boldMatches = (sanitized.match(/\*\*/g) || []).length;
  if (boldMatches % 2 === 1) {
    sanitized += "**";
  }

  // Auto-close unclosed ` from active streaming responses
  const codeMatches = (sanitized.match(/`/g) || []).length;
  if (codeMatches % 2 === 1) {
    sanitized += "`";
  }

  const tokens: InlineToken[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(sanitized)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({
        type: "text",
        content: sanitized.slice(lastIndex, match.index),
      });
    }

    const raw = match[0];
    if (raw.startsWith("**") && raw.endsWith("**") && raw.length >= 4) {
      tokens.push({
        type: "bold",
        content: raw.slice(2, -2),
      });
    } else if (raw.startsWith("`") && raw.endsWith("`") && raw.length >= 2) {
      tokens.push({
        type: "code",
        content: raw.slice(1, -1),
      });
    } else if (raw.startsWith("*") && raw.endsWith("*") && raw.length >= 2) {
      tokens.push({
        type: "italic",
        content: raw.slice(1, -1),
      });
    } else {
      tokens.push({
        type: "text",
        content: raw,
      });
    }

    lastIndex = regex.lastIndex;
  }

  if (lastIndex < sanitized.length) {
    tokens.push({
      type: "text",
      content: sanitized.slice(lastIndex),
    });
  }

  return tokens;
}

/**
 * Renders inline tokens as safe, strongly-typed React elements.
 * Never uses dangerouslySetInnerHTML — React escapes all text natively.
 */
function renderInlineTokens(tokens: InlineToken[], keyPrefix: string): React.ReactNode[] {
  return tokens.map((token, idx) => {
    const key = `${keyPrefix}_${idx}`;
    switch (token.type) {
      case "bold":
        return (
          <strong key={key} className="font-semibold text-[#101C3B] dark:text-[#F2F0EA]">
            {token.content}
          </strong>
        );
      case "code":
        return (
          <code
            key={key}
            className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-[#F7F6F2] dark:bg-[#111110] text-[#101C3B] dark:text-[#F2F0EA] border border-[#E5E3DC] dark:border-white/[0.08]"
          >
            {token.content}
          </code>
        );
      case "italic":
        return (
          <em key={key} className="italic text-[#475569] dark:text-zinc-400">
            {token.content}
          </em>
        );
      case "text":
      default:
        return <React.Fragment key={key}>{token.content}</React.Fragment>;
    }
  });
}

type BlockItem =
  | { type: "heading"; level: number; numberPrefix: string | null; text: string }
  | { type: "standalone-bold-title"; text: string }
  | { type: "callout"; label: string; content: string }
  | { type: "numbered-item"; numberStr: string; text: string }
  | { type: "bullet-item"; text: string }
  | { type: "quote"; text: string }
  | { type: "code-block"; language?: string; code: string }
  | { type: "paragraph"; text: string }
  | { type: "spacer" };

/**
 * Parses raw text lines into structured, semantic analysis blocks.
 */
function parseBlocks(rawText: string): BlockItem[] {
  const lines = rawText.split("\n");
  const blocks: BlockItem[] = [];

  let inCodeBlock = false;
  let codeBlockLang = "";
  let codeBlockLines: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (inCodeBlock) {
      if (trimmed.startsWith("```")) {
        blocks.push({
          type: "code-block",
          language: codeBlockLang,
          code: codeBlockLines.join("\n"),
        });
        inCodeBlock = false;
        codeBlockLang = "";
        codeBlockLines = [];
      } else {
        codeBlockLines.push(line);
      }
      continue;
    }

    if (trimmed.startsWith("```")) {
      inCodeBlock = true;
      codeBlockLang = trimmed.slice(3).trim();
      codeBlockLines = [];
      continue;
    }

    if (!trimmed) {
      // Condense consecutive empty lines to a single spacer
      if (blocks.length > 0 && blocks[blocks.length - 1].type !== "spacer") {
        blocks.push({ type: "spacer" });
      }
      continue;
    }

    // 1. Markdown Heading (#, ##, ###)
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      let headingText = headingMatch[2].trim();

      // Clean bold markers inside headings if present e.g. "## **1. Conflict**"
      if (headingText.startsWith("**") && headingText.endsWith("**")) {
        headingText = headingText.slice(2, -2).trim();
      }

      // Detect numbered prefix e.g. "1. Hard Conflict" or "01 - Hard Conflict"
      const numMatch = headingText.match(/^(\d+)[\.\-–\s]\s*(.+)$/);
      let numberPrefix: string | null = null;
      if (numMatch) {
        numberPrefix = String(numMatch[1]).padStart(2, "0");
        headingText = numMatch[2].trim();
      }

      blocks.push({
        type: "heading",
        level,
        numberPrefix,
        text: headingText,
      });
      continue;
    }

    // 2. Standalone bold title line e.g. "**Hero CTA**" or "**Hero CTA:**"
    const standaloneBoldMatch = trimmed.match(/^\*\*([^*]+)\*\*:?$/);
    if (standaloneBoldMatch) {
      blocks.push({
        type: "standalone-bold-title",
        text: standaloneBoldMatch[1].trim(),
      });
      continue;
    }

    // 3. Editorial Metadata Callout e.g. "Evidence:", "Action:", "Conflict:", "Uncertainty:", "Version A:"
    const calloutMatch = trimmed.match(
      /^(Conflict|Evidence|Action|Uncertainty|Conclusion|Note|Resolution|Decision|Question|Clarification|Version [A-Z0-9]):\s*(.+)$/i
    );
    if (calloutMatch) {
      blocks.push({
        type: "callout",
        label: calloutMatch[1].trim(),
        content: calloutMatch[2].trim(),
      });
      continue;
    }

    // 4. Numbered list item e.g. "1. ..." or "01. ..."
    const numberedMatch = trimmed.match(/^(\d+)[\.\)]\s+(.+)$/);
    if (numberedMatch) {
      blocks.push({
        type: "numbered-item",
        numberStr: String(numberedMatch[1]).padStart(2, "0"),
        text: numberedMatch[2].trim(),
      });
      continue;
    }

    // 5. Bullet list item e.g. "- ..." or "* ..." or "• ..."
    const bulletMatch = trimmed.match(/^[-*•]\s+(.+)$/);
    if (bulletMatch) {
      blocks.push({
        type: "bullet-item",
        text: bulletMatch[1].trim(),
      });
      continue;
    }

    // 6. Blockquote e.g. "> ..."
    const quoteMatch = trimmed.match(/^>\s*(.+)$/);
    if (quoteMatch) {
      blocks.push({
        type: "quote",
        text: quoteMatch[1].trim(),
      });
      continue;
    }

    // 7. Standard paragraph
    blocks.push({
      type: "paragraph",
      text: trimmed,
    });
  }

  // Handle unclosed code block from active streaming
  if (inCodeBlock && codeBlockLines.length > 0) {
    blocks.push({
      type: "code-block",
      language: codeBlockLang,
      code: codeBlockLines.join("\n"),
    });
  }

  return blocks;
}

/**
 * CopilotRichText: Pure, safe React response renderer.
 * Eliminates all raw markdown artifacts (##, **, etc.) while maintaining
 * rigorous security boundaries: 0 dangerouslySetInnerHTML, 0 script injection.
 */
export const CopilotRichText: React.FC<CopilotRichTextProps> = ({
  content,
  className = "",
  isStreaming = false,
}) => {
  const blocks = useMemo(() => parseBlocks(content), [content]);

  return (
    <div
      className={`space-y-2 text-[13px] sm:text-[14px] leading-relaxed text-[#101C3B] dark:text-[#F2F0EA] font-sans break-words ${className}`}
    >
      {blocks.map((block, index) => {
        const key = `block_${index}`;

        switch (block.type) {
          case "heading": {
            return (
              <div
                key={key}
                className="mt-4 mb-2 first:mt-0 pt-2 border-t border-[#E5E3DC] dark:border-white/[0.08] first:border-t-0 first:pt-0"
              >
                <div className="flex items-center gap-2">
                  {block.numberPrefix && (
                    <span className="text-[10px] font-mono tracking-wider text-[#64748B] dark:text-[#A7A49C] font-medium px-1.5 py-0.5 rounded bg-[#F7F6F2] dark:bg-[#111110] border border-[#E5E3DC] dark:border-white/[0.08]">
                      {block.numberPrefix}
                    </span>
                  )}
                  <h4 className="text-xs sm:text-[13px] font-semibold text-[#101C3B] dark:text-[#F2F0EA] uppercase tracking-wider font-sans">
                    {renderInlineTokens(parseInlineTokens(block.text), `${key}_h`)}
                  </h4>
                </div>
              </div>
            );
          }

          case "standalone-bold-title": {
            return (
              <div key={key} className="pt-1.5 first:pt-0">
                <h5 className="text-xs font-semibold text-[#101C3B] dark:text-[#F2F0EA] font-sans tracking-tight">
                  {renderInlineTokens(parseInlineTokens(block.text), `${key}_sbt`)}
                </h5>
              </div>
            );
          }

          case "callout": {
            const isAction = /action|decision/i.test(block.label);
            const isEvidence = /evidence/i.test(block.label);
            const isConflict = /conflict|uncertainty/i.test(block.label);

            let labelColor = "text-[#64748B] dark:text-[#A7A49C]";
            let borderColor = "border-[#E5E3DC] dark:border-white/[0.08]";
            let bgColor = "bg-[#F7F6F2] dark:bg-[#1B1B19]";

            if (isAction) {
              labelColor = "text-emerald-700 dark:text-emerald-400";
              borderColor = "border-emerald-200 dark:border-emerald-800/40";
              bgColor = "bg-emerald-50 dark:bg-emerald-950/20";
            } else if (isConflict) {
              labelColor = "text-amber-800 dark:text-amber-400";
              borderColor = "border-amber-200 dark:border-amber-800/40";
              bgColor = "bg-amber-50 dark:bg-amber-950/20";
            } else if (isEvidence) {
              labelColor = "text-[#475569] dark:text-[#A7A49C]";
              borderColor = "border-[#E5E3DC] dark:border-white/[0.08]";
              bgColor = "bg-[#F7F6F2] dark:bg-[#1B1B19]";
            }

            return (
              <div
                key={key}
                className={`my-2 p-2.5 sm:p-3 rounded-xl border ${bgColor} ${borderColor}`}
              >
                <span
                  className={`text-[10px] font-mono uppercase tracking-wider ${labelColor} font-semibold block mb-1`}
                >
                  {block.label}
                </span>
                <div className="text-xs sm:text-[13px] text-[#101C3B] dark:text-[#F2F0EA] leading-relaxed font-sans">
                  {renderInlineTokens(parseInlineTokens(block.content), `${key}_co`)}
                </div>
              </div>
            );
          }

          case "numbered-item": {
            return (
              <div key={key} className="flex items-start gap-2.5 my-1.5 pl-0.5">
                <span className="text-[11px] font-mono text-[#64748B] dark:text-[#A7A49C] font-medium shrink-0 pt-0.5 select-none">
                  {block.numberStr}
                </span>
                <div className="text-xs sm:text-[13px] leading-relaxed text-[#101C3B] dark:text-[#F2F0EA]">
                  {renderInlineTokens(parseInlineTokens(block.text), `${key}_num`)}
                </div>
              </div>
            );
          }

          case "bullet-item": {
            return (
              <div key={key} className="flex items-start gap-2.5 my-1.5 pl-0.5">
                <span
                  className="w-1.5 h-1.5 rounded-full bg-[#2146E8] dark:bg-[#3B62FF] shrink-0 mt-2 select-none"
                  aria-hidden="true"
                />
                <div className="text-xs sm:text-[13px] leading-relaxed text-[#101C3B] dark:text-[#F2F0EA]">
                  {renderInlineTokens(parseInlineTokens(block.text), `${key}_bul`)}
                </div>
              </div>
            );
          }

          case "quote": {
            return (
              <blockquote
                key={key}
                className="my-2.5 pl-3 py-1.5 border-l-2 border-[#2146E8] dark:border-[#3B62FF] bg-[#F7F6F2] dark:bg-[#1B1B19] text-xs sm:text-[13px] text-[#334155] dark:text-[#D5D3CC] italic font-sans rounded-r-lg"
              >
                {renderInlineTokens(parseInlineTokens(block.text), `${key}_q`)}
              </blockquote>
            );
          }

          case "code-block": {
            return (
              <div key={key} className="my-2 rounded-xl bg-[#101C3B] dark:bg-[#111110] border border-[#2A3B66] dark:border-white/[0.08] overflow-hidden">
                {block.language && (
                  <div className="px-3 py-1 bg-[#0A1226] dark:bg-black/40 border-b border-[#2A3B66] dark:border-white/[0.08] text-[10px] font-mono uppercase tracking-wider text-[#A7A49C]">
                    {block.language}
                  </div>
                )}
                <pre className="p-3 text-[11px] font-mono text-zinc-100 overflow-x-auto whitespace-pre">
                  <code>{block.code}</code>
                </pre>
              </div>
            );
          }

          case "spacer": {
            return <div key={key} className="h-1.5" aria-hidden="true" />;
          }

          case "paragraph":
          default: {
            return (
              <p key={key} className="text-xs sm:text-[13px] leading-relaxed text-[#101C3B] dark:text-[#F2F0EA] my-1">
                {renderInlineTokens(parseInlineTokens(block.text), `${key}_p`)}
              </p>
            );
          }
        }
      })}

      {/* Subtle cursor indicator when actively streaming */}
      {isStreaming && (
        <span
          className="inline-block w-1 h-3.5 ml-0.5 bg-[#2146E8] animate-pulse align-middle"
          aria-label="Generating..."
        />
      )}
    </div>
  );
};
