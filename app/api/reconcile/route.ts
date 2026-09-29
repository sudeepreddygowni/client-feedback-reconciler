import { NextRequest, NextResponse } from "next/server";
import { ReconcileRequestSchema, ReconciledFeedbackSchema } from "@/lib/schemas/reconciliation";
import { constructPrompt } from "@/lib/prompt";
import { callGeminiReconciliationDetailed, GeminiError } from "@/lib/gemini";
import { normalizeReconciliation } from "@/lib/reconciliation/postProcessing";
import { checkRateLimit } from "@/lib/rateLimit";
import { isValidModelId, ALLOWED_MODEL_IDS } from "@/lib/models";

export const maxDuration = 30; // Max serverless function duration (Vercel)
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const reqStart = performance.now();
  const requestId = `req_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  console.log(`[reconcile] requestId=${requestId} request start timestamp=${new Date().toISOString()}`);

  try {
    // 0. Enforce client-side rate limiting to prevent quota exhaustion
    const clientIp =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "127.0.0.1";
    const rateLimit = checkRateLimit(clientIp);
    if (!rateLimit.allowed) {
      console.log(
        `[reconcile] requestId=${requestId} status=429 rate limit reached for ip=${clientIp} retryAfter=${rateLimit.retryAfter}s`
      );
      return NextResponse.json(
        {
          error: `Too many reconciliation requests. Please wait ${rateLimit.retryAfter} seconds before trying again.`,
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

    const parseStart = performance.now();
    let body;
    try {
      body = await req.json();
    } catch {
      console.log(`[reconcile] requestId=${requestId} request total=${Math.round(performance.now() - reqStart)}ms status=400 (invalid json)`);
      return NextResponse.json(
        {
          error: "Invalid JSON in request body.",
          code: "INVALID_JSON",
          category: "client_error",
          retryable: false,
        },
        { status: 400 }
      );
    }

    // 1. Validate request payload
    const parsedRequest = ReconcileRequestSchema.safeParse(body);
    if (!parsedRequest.success) {
      console.log(`[reconcile] requestId=${requestId} request total=${Math.round(performance.now() - reqStart)}ms status=400 (schema error)`);
      const errorMsg = parsedRequest.error.errors.map((e) => e.message).join(", ");
      return NextResponse.json(
        {
          error: errorMsg,
          code: "INVALID_REQUEST_SCHEMA",
          category: "client_error",
          retryable: false,
          details: parsedRequest.error.errors,
        },
        { status: 400 }
      );
    }

    const { rawFeedback, projectContext, model: requestedModel, attachments } = parsedRequest.data;

    // Validate requested model against server allowlist if provided
    if (requestedModel && !isValidModelId(requestedModel)) {
      console.log(`[reconcile] requestId=${requestId} invalid model rejected: ${requestedModel}`);
      return NextResponse.json(
        {
          error: `Model '${requestedModel}' is not in the allowed models list. Allowed: ${ALLOWED_MODEL_IDS.join(", ")}`,
          code: "INVALID_MODEL_ID",
          category: "client_error",
          retryable: false,
        },
        { status: 400 }
      );
    }

    const inputParseDuration = Math.round(performance.now() - parseStart);
    const estMessages = rawFeedback.split(/\n+/).filter((l) => l.trim().length > 0).length;
    console.log(`[reconcile] requestId=${requestId} input parsed duration=${inputParseDuration}ms est_messages=${estMessages} chars=${rawFeedback.length} model=${requestedModel || "default"}`);

    // 2. Build injection-safe prompt
    const promptStart = performance.now();
    const prompt = constructPrompt(rawFeedback, projectContext);
    const promptDuration = Math.round(performance.now() - promptStart);
    console.log(`[reconcile] requestId=${requestId} prompt built duration=${promptDuration}ms prompt_chars=${prompt.length}`);

    // 3. Call Gemini with validated model and failover tracking
    const geminiStart = performance.now();
    const geminiResult = await callGeminiReconciliationDetailed(prompt, requestedModel);
    const rawAiOutput = geminiResult.rawText;
    const geminiTotalDuration = Math.round(performance.now() - geminiStart);
    console.log(
      `[reconcile] requestId=${requestId} modelRequested=${geminiResult.modelRequested} modelUsed=${geminiResult.modelUsed} fallbackUsed=${geminiResult.fallbackUsed} gemini total duration=${geminiTotalDuration}ms raw_output_chars=${rawAiOutput.length}`
    );

    // 4. Parse AI output
    const jsonStart = performance.now();
    let parsedJson;
    try {
      parsedJson = JSON.parse(rawAiOutput);
    } catch (parseError) {
      const jsonDuration = Math.round(performance.now() - jsonStart);
      console.log(`[reconcile] requestId=${requestId} json parse failed duration=${jsonDuration}ms status=502`);
      return NextResponse.json(
        {
          error: "AI model returned a non-JSON output format.",
          code: "UPSTREAM_INVALID_JSON",
          category: "output_error",
          retryable: true,
          details: parseError instanceof Error ? parseError.message : "JSON syntax error",
        },
        { status: 502 }
      );
    }
    const jsonDuration = Math.round(performance.now() - jsonStart);
    console.log(`[reconcile] requestId=${requestId} json parsed duration=${jsonDuration}ms`);

    // 5. Strict schema validation with Zod
    const valStart = performance.now();
    const schemaValidation = ReconciledFeedbackSchema.safeParse(parsedJson);
    const valDuration = Math.round(performance.now() - valStart);

    if (!schemaValidation.success) {
      console.error(`[reconcile] requestId=${requestId} validation failed duration=${valDuration}ms status=502:`, JSON.stringify(schemaValidation.error.errors, null, 2));
      return NextResponse.json(
        {
          error: "AI response did not conform to the expected reconciliation structure.",
          code: "UPSTREAM_SCHEMA_VIOLATION",
          category: "output_error",
          retryable: true,
          validationErrors: schemaValidation.error.errors,
        },
        { status: 502 }
      );
    }

    console.log(`[reconcile] requestId=${requestId} validation duration=${valDuration}ms status=success`);

    // 6. Apply deterministic post-processing guarantees
    const postProcessStart = performance.now();
    const normalizedData = normalizeReconciliation(schemaValidation.data, rawFeedback);
    const postProcessDuration = Math.round(performance.now() - postProcessStart);
    console.log(`[reconcile] requestId=${requestId} post-processing duration=${postProcessDuration}ms`);

    const totalDuration = Math.round(performance.now() - reqStart);
    console.log(`[reconcile] requestId=${requestId} request total=${totalDuration}ms status=200`);

    // 7. Return strictly typed, validated, and normalized reconciliation payload with real operational metadata
    const responsePayload = {
      ...normalizedData,
      meta: {
        modelRequested: geminiResult.modelRequested,
        modelUsed: geminiResult.modelUsed,
        fallbackUsed: geminiResult.fallbackUsed,
        durationMs: totalDuration,
        inputChars: rawFeedback.length,
        outputChars: rawAiOutput.length,
        requestId,
        rateLimit: {
          remaining: rateLimit.remaining,
          limit: 15,
          windowMs: 60000,
        },
        tokens: geminiResult.usageMetadata
          ? {
              promptTokens: geminiResult.usageMetadata.promptTokenCount,
              candidateTokens: geminiResult.usageMetadata.candidatesTokenCount,
              totalTokens: geminiResult.usageMetadata.totalTokenCount,
            }
          : undefined,
        attachmentsProcessed: attachments?.filter((a) => a.status === "processed").length || 0,
        attachmentsContext: attachments?.filter((a) => a.status === "context_only").length || 0,
      },
    };

    return NextResponse.json(responsePayload, {
      status: 200,
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch (err: unknown) {
    const totalDuration = Math.round(performance.now() - reqStart);

    if (err instanceof GeminiError) {
      console.log(`[reconcile] requestId=${requestId} request total=${totalDuration}ms status=${err.status} code=${err.code} category=${err.category} error="${err.message}"`);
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

    const message = err instanceof Error ? err.message : "Internal server error during reconciliation.";
    console.log(`[reconcile] requestId=${requestId} request total=${totalDuration}ms status=500 error="${message}"`);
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
