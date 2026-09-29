import { getServerEnv } from "./env";
import { SYSTEM_INSTRUCTION } from "./prompt";
import { isValidModelId, DEFAULT_MODEL_ID, FAILOVER_CHAIN_MODELS } from "./models";

export interface GeminiReconciliationResponse {
  rawText: string;
}

export interface GeminiReconciliationResult {
  rawText: string;
  modelRequested: string;
  modelUsed: string;
  fallbackUsed: boolean;
  attempt: number;
  durationMs: number;
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
    totalTokenCount?: number;
  };
}

export type GeminiErrorCategory =
  | "auth"
  | "rate_limit"
  | "timeout"
  | "model_unavailable"
  | "server_error"
  | "client_error"
  | "output_error";

export class GeminiError extends Error {
  public readonly code: string;
  public readonly status: number;
  public readonly retryable: boolean;
  public readonly category: GeminiErrorCategory;

  constructor(
    message: string,
    options: {
      code: string;
      status: number;
      retryable: boolean;
      category: GeminiErrorCategory;
    }
  ) {
    super(message);
    this.name = "GeminiError";
    this.code = options.code;
    this.status = options.status;
    this.retryable = options.retryable;
    this.category = options.category;
  }
}

export async function callGeminiReconciliationDetailed(
  userPrompt: string,
  requestedModel?: string
): Promise<GeminiReconciliationResult> {
  const { GEMINI_API_KEY, GEMINI_MODEL } = getServerEnv();

  const defaultModel = GEMINI_MODEL || DEFAULT_MODEL_ID;
  const primaryModel =
    requestedModel && isValidModelId(requestedModel) ? requestedModel : defaultModel;

  // Authoritative candidate sequence:
  // 1. Requested model (first attempt)
  // 2. Configured default model (if different)
  // 3. Permitted fallback candidates from the server registry
  const candidateModels = [
    primaryModel,
    defaultModel,
    ...FAILOVER_CHAIN_MODELS.map((m) => m.id),
  ].filter((v, i, a) => Boolean(v) && a.indexOf(v) === i);

  const requestStart = performance.now();
  // Vercel serverless maxDuration is 30s. Leave 3.5s for JSON parsing, validation, post-processing, and network serialization.
  const TOTAL_BUDGET_MS = Number(process.env.GEMINI_TOTAL_BUDGET_MS) || 26500;
  // Primary attempt gets up to 14 seconds, leaving at least 12.5 seconds for failover candidate(s)
  const PRIMARY_TIMEOUT_MS = Number(process.env.GEMINI_PRIMARY_TIMEOUT_MS) || 14000;
  // Minimum remaining budget required to attempt a fallback model
  const MIN_FAILOVER_BUDGET_MS = Number(process.env.GEMINI_MIN_FAILOVER_BUDGET_MS) || 5000;

  let lastError: GeminiError | null = null;
  let attempt = 0;

  for (let i = 0; i < candidateModels.length; i++) {
    const model = candidateModels[i];
    const isLastModel = i === candidateModels.length - 1;
    const elapsedSoFar = performance.now() - requestStart;
    const remainingBudget = TOTAL_BUDGET_MS - elapsedSoFar;

    // If budget is depleted, do not start an attempt doomed to timeout
    if (remainingBudget < MIN_FAILOVER_BUDGET_MS && attempt > 0) {
      console.log(
        `[reconcile] budget exhausted (${Math.round(remainingBudget)}ms remaining), skipping further fallbacks`
      );
      break;
    }

    attempt++;
    const attemptStart = performance.now();
    const attemptTimeout = Math.min(
      PRIMARY_TIMEOUT_MS,
      Math.max(3000, remainingBudget - 500)
    );

    console.log(
      `[reconcile] gemini attempt=${attempt} model=${model} start timestamp=${new Date().toISOString()} (budget_remaining=${Math.round(remainingBudget)}ms attempt_timeout=${Math.round(attemptTimeout)}ms)`
    );

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

    const payload = {
      system_instruction: {
        parts: [{ text: SYSTEM_INSTRUCTION }],
      },
      contents: [
        {
          role: "user",
          parts: [{ text: userPrompt }],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: "application/json",
      },
    };

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), attemptTimeout);

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": GEMINI_API_KEY,
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      const attemptDuration = Math.round(performance.now() - attemptStart);

      if (!res.ok) {
        const errorText = await res.text();
        let apiMessage = "";
        try {
          const errorJson = JSON.parse(errorText);
          apiMessage = errorJson.error?.message || "";
        } catch {
          apiMessage = errorText.slice(0, 200);
        }

        console.log(
          `[reconcile] gemini attempt=${attempt} model=${model} duration=${attemptDuration}ms status=${res.status} error_category=http_${res.status}`
        );

        // 401 / 403: Authentication or permission error -> NON-RETRYABLE
        if (res.status === 401 || res.status === 403) {
          throw new GeminiError(
            "Authentication failed. Please verify that your GEMINI_API_KEY is valid and active.",
            {
              code: "UPSTREAM_AUTH_ERROR",
              status: 401,
              retryable: false,
              category: "auth",
            }
          );
        }

        // 400: Bad request -> NON-RETRYABLE
        if (res.status === 400) {
          throw new GeminiError(
            `Invalid request sent to Gemini: ${apiMessage || "Bad Request"}`,
            {
              code: "UPSTREAM_BAD_REQUEST",
              status: 400,
              retryable: false,
              category: "client_error",
            }
          );
        }

        // 404: Model not found or deprecated -> Fail over to next candidate
        if (res.status === 404) {
          const err = new GeminiError(
            `Model '${model}' is unavailable (404): ${apiMessage}`,
            {
              code: "UPSTREAM_MODEL_NOT_FOUND",
              status: 502,
              retryable: true,
              category: "model_unavailable",
            }
          );
          const remainingNow = TOTAL_BUDGET_MS - (performance.now() - requestStart);
          if (!isLastModel && remainingNow >= MIN_FAILOVER_BUDGET_MS) {
            console.log(`[reconcile] failover: model=${model} returned 404, attempting next candidate`);
            lastError = err;
            continue;
          }
          throw err;
        }

        // 503: Model overloaded / high demand spike -> Fail over to next candidate
        if (res.status === 503) {
          const err = new GeminiError(
            `Gemini service temporarily overloaded (${model}): ${apiMessage || "High demand spike"}`,
            {
              code: "UPSTREAM_SERVICE_UNAVAILABLE",
              status: 503,
              retryable: true,
              category: "server_error",
            }
          );
          const remainingNow = TOTAL_BUDGET_MS - (performance.now() - requestStart);
          if (!isLastModel && remainingNow >= MIN_FAILOVER_BUDGET_MS) {
            console.log(`[reconcile] failover: model=${model} returned 503, attempting next candidate`);
            lastError = err;
            continue;
          }
          throw err;
        }

        // 429: Rate limit
        if (res.status === 429) {
          const retryMatch = apiMessage.match(/retry in ([0-9.]+)s/i);
          const retrySec = retryMatch ? Math.ceil(parseFloat(retryMatch[1])) : undefined;
          const retryNotice = retrySec
            ? ` Please retry in ${retrySec} seconds.`
            : " Please wait a few moments and try again.";

          const err = new GeminiError(
            `Gemini API rate limit reached (${model}).${retryNotice}`,
            {
              code: "UPSTREAM_RATE_LIMIT",
              status: 429,
              retryable: true,
              category: "rate_limit",
            }
          );
          const remainingNow = TOTAL_BUDGET_MS - (performance.now() - requestStart);
          if (!isLastModel && remainingNow >= (MIN_FAILOVER_BUDGET_MS + 1000)) {
            console.log(`[reconcile] failover: model=${model} returned 429, waiting 1000ms then attempting next candidate`);
            await new Promise((r) => setTimeout(r, 1000));
            lastError = err;
            continue;
          }
          throw err;
        }

        // Other HTTP error
        const genericErr = new GeminiError(
          `Gemini API returned unexpected status ${res.status}: ${apiMessage}`,
          {
            code: `UPSTREAM_HTTP_${res.status}`,
            status: 502,
            retryable: true,
            category: "server_error",
          }
        );
        const remainingNow = TOTAL_BUDGET_MS - (performance.now() - requestStart);
        if (!isLastModel && remainingNow >= MIN_FAILOVER_BUDGET_MS) {
          console.log(`[reconcile] failover: model=${model} failed with HTTP ${res.status}, trying next candidate`);
          lastError = genericErr;
          continue;
        }
        throw genericErr;
      }

      const data = await res.json();
      const candidate = data.candidates?.[0];

      if (!candidate) {
        console.log(
          `[reconcile] gemini attempt=${attempt} model=${model} duration=${attemptDuration}ms status=failed error_category=empty_candidate`
        );
        const emptyErr = new GeminiError(
          `Gemini (${model}) returned an empty response with no candidates.`,
          {
            code: "UPSTREAM_EMPTY_CANDIDATE",
            status: 502,
            retryable: true,
            category: "output_error",
          }
        );
        const remainingNow = TOTAL_BUDGET_MS - (performance.now() - requestStart);
        if (!isLastModel && remainingNow >= MIN_FAILOVER_BUDGET_MS) {
          lastError = emptyErr;
          continue;
        }
        throw emptyErr;
      }

      const textPart = candidate.content?.parts?.[0]?.text;
      if (!textPart) {
        console.log(
          `[reconcile] gemini attempt=${attempt} model=${model} duration=${attemptDuration}ms status=failed error_category=empty_text_part`
        );
        const emptyTextErr = new GeminiError(
          `Gemini (${model}) candidate did not contain any text output.`,
          {
            code: "UPSTREAM_EMPTY_TEXT",
            status: 502,
            retryable: true,
            category: "output_error",
          }
        );
        const remainingNow = TOTAL_BUDGET_MS - (performance.now() - requestStart);
        if (!isLastModel && remainingNow >= MIN_FAILOVER_BUDGET_MS) {
          lastError = emptyTextErr;
          continue;
        }
        throw emptyTextErr;
      }

      console.log(`[reconcile] gemini attempt=${attempt} model=${model} duration=${attemptDuration}ms status=success`);
      const usageMetadata = data.usageMetadata
        ? {
            promptTokenCount: typeof data.usageMetadata.promptTokenCount === "number" ? data.usageMetadata.promptTokenCount : undefined,
            candidatesTokenCount: typeof data.usageMetadata.candidatesTokenCount === "number" ? data.usageMetadata.candidatesTokenCount : undefined,
            totalTokenCount: typeof data.usageMetadata.totalTokenCount === "number" ? data.usageMetadata.totalTokenCount : undefined,
          }
        : undefined;

      return {
        rawText: textPart,
        modelRequested: primaryModel,
        modelUsed: model,
        fallbackUsed: model !== primaryModel,
        attempt,
        durationMs: Math.round(performance.now() - requestStart),
        usageMetadata,
      };
    } catch (err: unknown) {
      clearTimeout(timeoutId);
      const attemptDuration = Math.round(performance.now() - attemptStart);

      if (err instanceof GeminiError) {
        throw err;
      }

      if (err instanceof Error) {
        if (err.name === "AbortError" || err.name === "TimeoutError") {
          console.log(
            `[reconcile] gemini attempt=${attempt} model=${model} duration=${attemptDuration}ms status=failed error_category=AbortError (timeout)`
          );
          const totalElapsed = performance.now() - requestStart;
          const remainingAfterTimeout = TOTAL_BUDGET_MS - totalElapsed;

          // If we still have sufficient budget and another candidate, try next
          if (remainingAfterTimeout >= MIN_FAILOVER_BUDGET_MS && !isLastModel) {
            console.log(`[reconcile] failover: attempt timed out after ${attemptDuration}ms, trying next candidate`);
            lastError = new GeminiError(
              `Attempt with ${model} timed out after ${attemptDuration}ms`,
              {
                code: "UPSTREAM_ATTEMPT_TIMEOUT",
                status: 504,
                retryable: true,
                category: "timeout",
              }
            );
            continue;
          }

          throw new GeminiError(
            `Reconciliation request timed out after ${Math.round(totalElapsed / 1000)} seconds. Try analyzing a smaller batch of feedback or retry.`,
            {
              code: "UPSTREAM_TIMEOUT",
              status: 504,
              retryable: true,
              category: "timeout",
            }
          );
        }

        console.log(
          `[reconcile] gemini attempt=${attempt} model=${model} duration=${attemptDuration}ms status=failed error_category=${err.name}: ${err.message}`
        );
        const netErr = new GeminiError(
          `Network error contacting Gemini API (${model}): ${err.message}`,
          {
            code: "UPSTREAM_NETWORK_ERROR",
            status: 502,
            retryable: true,
            category: "server_error",
          }
        );

        const remainingNow = TOTAL_BUDGET_MS - (performance.now() - requestStart);
        if (!isLastModel && remainingNow >= MIN_FAILOVER_BUDGET_MS) {
          console.log(`[reconcile] failover: network error on model=${model}, trying next candidate`);
          lastError = netErr;
          continue;
        }
        throw netErr;
      }

      throw new GeminiError("Unknown error occurred while contacting Gemini API.", {
        code: "UPSTREAM_UNKNOWN_ERROR",
        status: 502,
        retryable: true,
        category: "server_error",
      });
    }
  }

  throw (
    lastError ||
    new GeminiError("Failed to reach Gemini API across all candidate models.", {
      code: "UPSTREAM_ALL_MODELS_FAILED",
      status: 502,
      retryable: true,
      category: "server_error",
    })
  );
}

/**
 * Backward-compatible helper returning raw text string
 */
export async function callGeminiReconciliation(
  userPrompt: string,
  requestedModel?: string
): Promise<string> {
  const result = await callGeminiReconciliationDetailed(userPrompt, requestedModel);
  return result.rawText;
}

