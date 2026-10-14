import { NextRequest, NextResponse } from "next/server";
import { CopilotRequestSchema } from "@/lib/schemas/copilot";
import { serializeReconciliationContext } from "@/lib/copilot/contextSerializer";
import {
  COPILOT_SYSTEM_INSTRUCTION,
  buildCopilotGeminiContents,
} from "@/lib/copilot/prompt";
import { callGeminiCopilotStream } from "@/lib/copilot/stream";
import { checkRateLimit } from "@/lib/rateLimit";
import { isValidModelId, ALLOWED_MODEL_IDS } from "@/lib/models";
import { GeminiError, GeminiStreamStartInfo } from "@/lib/gemini";

export const maxDuration = 30; // Max serverless function duration (Vercel)
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const reqStart = performance.now();
  const requestId = `cop_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  console.log(`[copilot] requestId=${requestId} request start timestamp=${new Date().toISOString()}`);

  try {
    // 0. Enforce client-side rate limiting on dedicated copilot namespace
    const clientIp =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "127.0.0.1";
    const rateLimit = checkRateLimit(clientIp, "copilot");
    if (!rateLimit.allowed) {
      console.log(
        `[copilot] requestId=${requestId} status=429 rate limit reached for ip=${clientIp} retryAfter=${rateLimit.retryAfter}s`
      );
      return NextResponse.json(
        {
          error: `Too many copilot requests. Please wait ${rateLimit.retryAfter} seconds before trying again.`,
          code: "RATE_LIMIT_EXCEEDED",
          category: "rate_limit",
          retryable: true,
          retryAfter: rateLimit.retryAfter,
          requestId,
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(rateLimit.retryAfter),
            "Cache-Control": "no-store",
          },
        }
      );
    }

    // 1. Parse JSON body
    let body;
    try {
      body = await req.json();
    } catch {
      console.log(`[copilot] requestId=${requestId} status=400 (invalid json)`);
      return NextResponse.json(
        {
          error: "Invalid JSON in request body.",
          code: "INVALID_JSON",
          category: "client_error",
          retryable: false,
          requestId,
        },
        { status: 400 }
      );
    }

    // 2. Strict Zod validation
    const parsedRequest = CopilotRequestSchema.safeParse(body);
    if (!parsedRequest.success) {
      const errorMsg = parsedRequest.error.errors.map((e) => e.message).join(", ");
      console.log(`[copilot] requestId=${requestId} status=400 schema error: ${errorMsg}`);
      return NextResponse.json(
        {
          error: errorMsg,
          code: "INVALID_REQUEST_SCHEMA",
          category: "client_error",
          retryable: false,
          details: parsedRequest.error.errors,
          requestId,
        },
        { status: 400 }
      );
    }

    const { message, conversation, reconciliationContext, model: requestedModel } = parsedRequest.data;

    // Validate requested model if provided
    if (requestedModel && !isValidModelId(requestedModel)) {
      console.log(`[copilot] requestId=${requestId} invalid model rejected: ${requestedModel}`);
      return NextResponse.json(
        {
          error: `Model '${requestedModel}' is not in the allowed models list. Allowed: ${ALLOWED_MODEL_IDS.join(", ")}`,
          code: "INVALID_MODEL_ID",
          category: "client_error",
          retryable: false,
          requestId,
        },
        { status: 400 }
      );
    }

    // 3. Serialize reconciliation context into structured data block
    const serializedContext = serializeReconciliationContext(reconciliationContext);

    // 4. Construct multi-turn contents array with reconciliation data explicitly framed as DATA
    const contents = buildCopilotGeminiContents(serializedContext, conversation, message);

    console.log(
      `[copilot] requestId=${requestId} serializedContextChars=${serializedContext.length} historyTurns=${conversation.length} messageChars=${message.length}`
    );

    // 5. Establish SSE stream directly to client
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        function sendEvent(type: string, data: Record<string, unknown>) {
          const payload = `event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`;
          controller.enqueue(encoder.encode(payload));
        }

        // Keep-alive heartbeat: prevents mobile carrier NATs and proxy firewalls from terminating idle connections
        const pingInterval = setInterval(() => {
          try {
            controller.enqueue(encoder.encode(": ping\n\n"));
          } catch {
            clearInterval(pingInterval);
          }
        }, 3000);

        const abortHandler = () => {
          clearInterval(pingInterval);
        };
        req.signal.addEventListener("abort", abortHandler, { once: true });

        try {
          const streamResult = await callGeminiCopilotStream({
            systemInstruction: COPILOT_SYSTEM_INSTRUCTION,
            contents,
            requestedModel,
            requestId,
            signal: req.signal,
            onStart: (info: GeminiStreamStartInfo) => {
              sendEvent("start", {
                requestId,
                modelRequested: info.modelRequested,
                modelUsed: info.modelUsed,
                fallbackUsed: info.fallbackUsed,
                attempt: info.attempt,
              });
            },
            onChunk: (chunk) => {
              sendEvent("chunk", {
                text: chunk.text,
                chunkIndex: chunk.chunkIndex,
                totalChars: chunk.totalChars,
              });
            },
          });

          clearInterval(pingInterval);
          req.signal.removeEventListener("abort", abortHandler);

          const totalDuration = Math.round(performance.now() - reqStart);

          sendEvent("complete", {
            content: streamResult.rawText,
            requestId,
            modelRequested: streamResult.modelRequested,
            modelUsed: streamResult.modelUsed,
            fallbackUsed: streamResult.fallbackUsed,
            durationMs: totalDuration,
            tokens: streamResult.usageMetadata
              ? {
                  promptTokens: streamResult.usageMetadata.promptTokenCount,
                  candidateTokens: streamResult.usageMetadata.candidatesTokenCount,
                  totalTokens: streamResult.usageMetadata.totalTokenCount,
                }
              : undefined,
          });

          controller.close();
        } catch (streamErr: unknown) {
          clearInterval(pingInterval);
          req.signal.removeEventListener("abort", abortHandler);

          if (req.signal.aborted) {
            try { controller.close(); } catch {}
            return;
          }

          if (streamErr instanceof GeminiError) {
            sendEvent("error", {
              error: streamErr.message,
              code: streamErr.code,
              category: streamErr.category,
              retryable: streamErr.retryable,
              requestId,
            });
          } else {
            const errMessage = streamErr instanceof Error ? streamErr.message : "Internal streaming error.";
            sendEvent("error", {
              error: errMessage,
              code: "INTERNAL_STREAM_ERROR",
              category: "server_error",
              retryable: false,
              requestId,
            });
          }
          try { controller.close(); } catch {}
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        "Connection": "keep-alive",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (err: unknown) {
    const totalDuration = Math.round(performance.now() - reqStart);

    if (err instanceof GeminiError) {
      console.log(`[copilot] requestId=${requestId} status=${err.status} code=${err.code} error="${err.message}"`);
      return NextResponse.json(
        {
          error: err.message,
          code: err.code,
          category: err.category,
          retryable: err.retryable,
          requestId,
        },
        { status: err.status }
      );
    }

    const message = err instanceof Error ? err.message : "Internal server error during copilot processing.";
    console.log(`[copilot] requestId=${requestId} totalDuration=${totalDuration}ms status=500 error="${message}"`);
    return NextResponse.json(
      {
        error: message,
        code: "INTERNAL_SERVER_ERROR",
        category: "server_error",
        retryable: false,
        requestId,
      },
      { status: 500 }
    );
  }
}
