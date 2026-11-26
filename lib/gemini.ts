import { getServerEnv } from "./env";
import { SYSTEM_INSTRUCTION } from "./prompt";
import { isValidModelId, DEFAULT_MODEL_ID, FAILOVER_CHAIN_MODELS } from "./models";
import {
  GeminiCredentialPool,
  getCredentialPool,
  setCredentialPoolForTesting,
  logPoolEvent,
  classifyGeminiFailure,
  sanitizeLogMessage,
} from "./gemini/credentialPool";
import { CredentialEntry, FailureClassification } from "./gemini/types";

export {
  GeminiCredentialPool,
  getCredentialPool,
  setCredentialPoolForTesting,
  sanitizeLogMessage,
};
export * from "./gemini/types";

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

export function getBudgetConfiguration() {
  const envBudget = Number(process.env.GEMINI_TOTAL_BUDGET_MS);
  const TOTAL_BUDGET_MS = !isNaN(envBudget) && envBudget > 0 ? envBudget : 26500;
  const PRIMARY_TIMEOUT_MS =
    Number(process.env.GEMINI_PRIMARY_TIMEOUT_MS) ||
    Math.min(14000, Math.max(3000, TOTAL_BUDGET_MS - 6000));
  const MIN_FAILOVER_BUDGET_MS =
    Number(process.env.GEMINI_MIN_FAILOVER_BUDGET_MS) ||
    Math.min(5000, Math.max(2000, Math.floor(TOTAL_BUDGET_MS * 0.2)));

  return { TOTAL_BUDGET_MS, PRIMARY_TIMEOUT_MS, MIN_FAILOVER_BUDGET_MS };
}

/**
 * Standard non-streaming reconciliation caller.
 * Preserves 100% backward compatibility while adding multi-key credential pool failover.
 */
export async function callGeminiReconciliationDetailed(
  userPrompt: string,
  requestedModel?: string,
  options?: { requestId?: string }
): Promise<GeminiReconciliationResult> {
  const env = getServerEnv();
  const pool = getCredentialPool(env.GEMINI_API_KEYS);
  const requestId = options?.requestId || `req_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  const defaultModel = env.GEMINI_MODEL || DEFAULT_MODEL_ID;
  const primaryModel =
    requestedModel && isValidModelId(requestedModel) ? requestedModel : defaultModel;

  // Candidate model sequence:
  // 1. Primary / requested model
  // 2. Default model (if different)
  // 3. Fallback chain models from authoritative server registry
  const candidateModels = [
    primaryModel,
    defaultModel,
    ...FAILOVER_CHAIN_MODELS.map((m) => m.id),
  ].filter((v, i, a) => Boolean(v) && a.indexOf(v) === i);

  const requestStart = performance.now();
  // Vercel serverless maxDuration is 30s. Leave headroom for parsing, validation, and serialization.
  const { TOTAL_BUDGET_MS, PRIMARY_TIMEOUT_MS, MIN_FAILOVER_BUDGET_MS } = getBudgetConfiguration();

  let lastError: GeminiError | null = null;
  let totalAttempts = 0;

  for (let modelIdx = 0; modelIdx < candidateModels.length; modelIdx++) {
    const model = candidateModels[modelIdx];
    const isLastModel = modelIdx === candidateModels.length - 1;

    // Retrieve eligible credentials from pool in deterministic priority order
    const eligibleCreds = pool.getEligibleCredentials();
    if (eligibleCreds.length === 0) {
      logPoolEvent({
        requestId,
        credentialId: "none",
        credentialIndex: 0,
        model,
        attempt: totalAttempts,
        action: "exhausted",
        reason: "all_credentials_unhealthy",
      });
      break;
    }

    for (let credIdx = 0; credIdx < eligibleCreds.length; credIdx++) {
      const cred = eligibleCreds[credIdx];
      const isLastCred = credIdx === eligibleCreds.length - 1;
      const elapsedSoFar = performance.now() - requestStart;
      const remainingBudget = TOTAL_BUDGET_MS - elapsedSoFar;

      // Stop if budget is depleted
      if (remainingBudget < MIN_FAILOVER_BUDGET_MS && totalAttempts > 0) {
        console.log(
          `[reconcile] budget exhausted (${Math.round(remainingBudget)}ms remaining), skipping further attempts`
        );
        logPoolEvent({
          requestId,
          credentialId: cred.id,
          credentialIndex: cred.index,
          model,
          attempt: totalAttempts,
          action: "budget_exhausted",
          reason: `${Math.round(remainingBudget)}ms_remaining`,
        });
        break;
      }

      totalAttempts++;
      const attemptStart = performance.now();
      const attemptTimeout = Math.min(
        PRIMARY_TIMEOUT_MS,
        Math.max(3000, remainingBudget - 500)
      );

      console.log(
        `[reconcile] gemini attempt=${totalAttempts} credential=${cred.index} model=${model} start (budget_remaining=${Math.round(remainingBudget)}ms attempt_timeout=${Math.round(attemptTimeout)}ms)`
      );

      logPoolEvent({
        requestId,
        credentialId: cred.id,
        credentialIndex: cred.index,
        model,
        attempt: totalAttempts,
        action: "start",
      });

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
            "x-goog-api-key": cred.apiKey,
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
            `[reconcile] gemini attempt=${totalAttempts} credential=${cred.index} model=${model} duration=${attemptDuration}ms status=${res.status} error_category=http_${res.status}`
          );

          const classification = classifyGeminiFailure(res.status, apiMessage);

          // 401 / 403: Invalid credentials or permissions
          if (classification === "auth_error") {
            pool.recordFailure(cred.id, "auth_error", { status: res.status, reason: apiMessage });
            const authErr = new GeminiError(
              "Authentication failed. Please verify that your Gemini API credentials are valid and active.",
              {
                code: "UPSTREAM_AUTH_ERROR",
                status: 401,
                retryable: false,
                category: "auth",
              }
            );

            logPoolEvent({
              requestId,
              credentialId: cred.id,
              credentialIndex: cred.index,
              model,
              attempt: totalAttempts,
              action: "deprioritized",
              reason: `auth_error_${res.status}`,
              status: res.status,
            });

            // If another eligible credential exists in the pool, fail over to it!
            const remainingNow = TOTAL_BUDGET_MS - (performance.now() - requestStart);
            if (!isLastCred && remainingNow >= MIN_FAILOVER_BUDGET_MS) {
              lastError = authErr;
              continue;
            }
            throw authErr;
          }

          // 400: Bad request -> Non-retryable client/programming error
          if (classification === "bad_request") {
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

          // 404: Model not found or deprecated -> Model fallback, not credential failover
          if (classification === "model_not_found") {
            pool.recordFailure(cred.id, "model_not_found", { status: 404, reason: apiMessage });
            const notFoundErr = new GeminiError(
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
              console.log(`[reconcile] failover: model=${model} returned 404, attempting next model candidate`);
              lastError = notFoundErr;
              break; // Break inner credential loop -> move to next model in candidateModels
            }
            throw notFoundErr;
          }

          // 429: Rate limit / Quota exhaustion
          if (classification === "rate_limit") {
            const retryMatch = apiMessage.match(/retry in ([0-9.]+)s/i);
            const retrySec = retryMatch ? Math.ceil(parseFloat(retryMatch[1])) : undefined;
            const retryMs = retrySec ? retrySec * 1000 : 60_000;
            const retryNotice = retrySec
              ? ` Please retry in ${retrySec} seconds.`
              : " Please wait a few moments and try again.";

            pool.recordFailure(cred.id, "rate_limit", {
              status: 429,
              reason: apiMessage,
              retryAfterMs: retryMs,
            });

            const rateLimitErr = new GeminiError(
              `Gemini API rate limit reached (${model}).${retryNotice}`,
              {
                code: "UPSTREAM_RATE_LIMIT",
                status: 429,
                retryable: true,
                category: "rate_limit",
              }
            );

            logPoolEvent({
              requestId,
              credentialId: cred.id,
              credentialIndex: cred.index,
              model,
              attempt: totalAttempts,
              action: "failover",
              reason: "429",
              status: 429,
            });

            const remainingNow = TOTAL_BUDGET_MS - (performance.now() - requestStart);

            // 1. Try next credential on SAME model if available and budget permits
            if (!isLastCred && remainingNow >= MIN_FAILOVER_BUDGET_MS) {
              lastError = rateLimitErr;
              continue;
            }

            // 2. Otherwise try next model in candidate sequence if budget permits
            if (!isLastModel && remainingNow >= (MIN_FAILOVER_BUDGET_MS + 1000)) {
              console.log(`[reconcile] failover: all credentials rate limited for model=${model}, trying next model candidate`);
              await new Promise((r) => setTimeout(r, 1000));
              lastError = rateLimitErr;
              break;
            }

            throw rateLimitErr;
          }

          // 503 / 500 / 502 / 504: Transient upstream server error
          pool.recordFailure(cred.id, "transient_server", { status: res.status, reason: apiMessage });

          const serverErr = new GeminiError(
            res.status === 503
              ? `Gemini service temporarily overloaded (${model}): ${apiMessage || "High demand spike"}`
              : `Gemini API returned unexpected status ${res.status}: ${apiMessage}`,
            {
              code: res.status === 503 ? "UPSTREAM_SERVICE_UNAVAILABLE" : `UPSTREAM_HTTP_${res.status}`,
              status: res.status === 503 ? 503 : 502,
              retryable: true,
              category: "server_error",
            }
          );

          logPoolEvent({
            requestId,
            credentialId: cred.id,
            credentialIndex: cred.index,
            model,
            attempt: totalAttempts,
            action: "failover",
            reason: `http_${res.status}`,
            status: res.status,
          });

          const remainingNow = TOTAL_BUDGET_MS - (performance.now() - requestStart);

          // 1. Try next credential on SAME model
          if (!isLastCred && remainingNow >= MIN_FAILOVER_BUDGET_MS) {
            lastError = serverErr;
            continue;
          }

          // 2. Try next candidate model
          if (!isLastModel && remainingNow >= MIN_FAILOVER_BUDGET_MS) {
            console.log(`[reconcile] failover: model=${model} returned ${res.status}, trying next model candidate`);
            lastError = serverErr;
            break;
          }

          throw serverErr;
        }

        const data = await res.json();
        const candidate = data.candidates?.[0];

        if (!candidate) {
          console.log(
            `[reconcile] gemini attempt=${totalAttempts} credential=${cred.index} model=${model} duration=${attemptDuration}ms status=failed error_category=empty_candidate`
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
          pool.recordFailure(cred.id, "transient_server", { status: 502, reason: "empty_candidate" });
          const remainingNow = TOTAL_BUDGET_MS - (performance.now() - requestStart);
          if ((!isLastCred || !isLastModel) && remainingNow >= MIN_FAILOVER_BUDGET_MS) {
            lastError = emptyErr;
            if (!isLastCred) continue;
            break;
          }
          throw emptyErr;
        }

        const textPart = candidate.content?.parts?.[0]?.text;
        if (!textPart) {
          console.log(
            `[reconcile] gemini attempt=${totalAttempts} credential=${cred.index} model=${model} duration=${attemptDuration}ms status=failed error_category=empty_text_part`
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
          pool.recordFailure(cred.id, "transient_server", { status: 502, reason: "empty_text_part" });
          const remainingNow = TOTAL_BUDGET_MS - (performance.now() - requestStart);
          if ((!isLastCred || !isLastModel) && remainingNow >= MIN_FAILOVER_BUDGET_MS) {
            lastError = emptyTextErr;
            if (!isLastCred) continue;
            break;
          }
          throw emptyTextErr;
        }

        // Success!
        pool.recordSuccess(cred.id);
        const totalDuration = Math.round(performance.now() - requestStart);

        console.log(
          `[reconcile] gemini attempt=${totalAttempts} credential=${cred.index} model=${model} duration=${attemptDuration}ms status=success`
        );

        logPoolEvent({
          requestId,
          credentialId: cred.id,
          credentialIndex: cred.index,
          model,
          attempt: totalAttempts,
          action: "success",
          durationMs: totalDuration,
          status: 200,
        });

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
          attempt: totalAttempts,
          durationMs: totalDuration,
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
              `[reconcile] gemini attempt=${totalAttempts} credential=${cred.index} model=${model} duration=${attemptDuration}ms status=failed error_category=timeout`
            );
            pool.recordFailure(cred.id, "transient_server", { status: 504, reason: "timeout" });

            logPoolEvent({
              requestId,
              credentialId: cred.id,
              credentialIndex: cred.index,
              model,
              attempt: totalAttempts,
              action: "failover",
              reason: "timeout",
              status: 504,
            });

            const totalElapsed = performance.now() - requestStart;
            const remainingAfterTimeout = TOTAL_BUDGET_MS - totalElapsed;

            // 1. Try next credential on same model
            if (!isLastCred && remainingAfterTimeout >= MIN_FAILOVER_BUDGET_MS) {
              lastError = new GeminiError(
                `Attempt with ${model} on credential ${cred.index} timed out after ${attemptDuration}ms`,
                {
                  code: "UPSTREAM_ATTEMPT_TIMEOUT",
                  status: 504,
                  retryable: true,
                  category: "timeout",
                }
              );
              continue;
            }

            // 2. Try next model
            if (!isLastModel && remainingAfterTimeout >= MIN_FAILOVER_BUDGET_MS) {
              lastError = new GeminiError(
                `Attempt with ${model} timed out after ${attemptDuration}ms`,
                {
                  code: "UPSTREAM_ATTEMPT_TIMEOUT",
                  status: 504,
                  retryable: true,
                  category: "timeout",
                }
              );
              break;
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

          // Network error (fetch failure, connection reset)
          console.log(
            `[reconcile] gemini attempt=${totalAttempts} credential=${cred.index} model=${model} duration=${attemptDuration}ms status=failed error_category=${err.name}: ${err.message}`
          );
          pool.recordFailure(cred.id, "transient_server", { status: 502, reason: err.message });

          logPoolEvent({
            requestId,
            credentialId: cred.id,
            credentialIndex: cred.index,
            model,
            attempt: totalAttempts,
            action: "failover",
            reason: `network_${err.name}`,
            status: 502,
          });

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
          if (!isLastCred && remainingNow >= MIN_FAILOVER_BUDGET_MS) {
            lastError = netErr;
            continue;
          }
          if (!isLastModel && remainingNow >= MIN_FAILOVER_BUDGET_MS) {
            lastError = netErr;
            break;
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
  }

  throw (
    lastError ||
    new GeminiError("Failed to reach Gemini API across all candidate models and credentials.", {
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

export interface GeminiStreamChunk {
  text: string;
  chunkIndex: number;
  totalChars: number;
}

export interface GeminiStreamStartInfo {
  modelRequested: string;
  modelUsed: string;
  fallbackUsed: boolean;
  attempt: number;
}

export interface GeminiStreamOptions {
  userPrompt: string;
  requestedModel?: string;
  requestId?: string;
  signal?: AbortSignal;
  onStart?: (info: GeminiStreamStartInfo) => void;
  onChunk: (chunk: GeminiStreamChunk) => void;
}

export interface GeminiStreamResult extends GeminiReconciliationResult {
  chunkCount: number;
}

/**
 * End-to-end streaming caller for Google Gemini models with Multi-Key Credential Pool support.
 * 
 * Features:
 * - Genuine SSE streaming from Google Gemini :streamGenerateContent?alt=sse
 * - Multi-key credential pool with automatic failover across credentials before falling over models
 * - Partial output protection: never transparently switches credentials or models after partial output emitted
 * - Total request budget enforcement (~26.5s) to guarantee adherence to serverless runtime limits
 * - Cancellation propagation: cleanly aborts upstream requests when client aborts
 * - Safe server-only logging: zero secret or API key leakage
 */
export async function callGeminiReconciliationStream(
  options: GeminiStreamOptions
): Promise<GeminiStreamResult> {
  const { userPrompt, requestedModel, requestId: externalRequestId, signal, onStart, onChunk } = options;

  if (signal?.aborted) {
    throw new DOMException("The user aborted a request.", "AbortError");
  }

  const env = getServerEnv();
  const pool = getCredentialPool(env.GEMINI_API_KEYS);
  const requestId = externalRequestId || `req_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  const defaultModel = env.GEMINI_MODEL || DEFAULT_MODEL_ID;
  const primaryModel =
    requestedModel && isValidModelId(requestedModel) ? requestedModel : defaultModel;

  const candidateModels = [
    primaryModel,
    defaultModel,
    ...FAILOVER_CHAIN_MODELS.map((m) => m.id),
  ].filter((v, i, a) => Boolean(v) && a.indexOf(v) === i);

  const requestStart = performance.now();
  const { TOTAL_BUDGET_MS, PRIMARY_TIMEOUT_MS, MIN_FAILOVER_BUDGET_MS } = getBudgetConfiguration();

  let lastError: GeminiError | null = null;
  let totalAttempts = 0;

  for (let modelIdx = 0; modelIdx < candidateModels.length; modelIdx++) {
    const model = candidateModels[modelIdx];
    const isLastModel = modelIdx === candidateModels.length - 1;

    const eligibleCreds = pool.getEligibleCredentials();
    if (eligibleCreds.length === 0) {
      logPoolEvent({
        requestId,
        credentialId: "none",
        credentialIndex: 0,
        model,
        attempt: totalAttempts,
        action: "exhausted",
        reason: "all_credentials_unhealthy",
      });
      break;
    }

    for (let credIdx = 0; credIdx < eligibleCreds.length; credIdx++) {
      const cred = eligibleCreds[credIdx];
      const isLastCred = credIdx === eligibleCreds.length - 1;
      const elapsedSoFar = performance.now() - requestStart;
      const remainingBudget = TOTAL_BUDGET_MS - elapsedSoFar;

      if (remainingBudget < MIN_FAILOVER_BUDGET_MS && totalAttempts > 0) {
        console.log(
          `[reconcile-stream] budget exhausted (${Math.round(remainingBudget)}ms remaining), skipping further attempts`
        );
        logPoolEvent({
          requestId,
          credentialId: cred.id,
          credentialIndex: cred.index,
          model,
          attempt: totalAttempts,
          action: "budget_exhausted",
          reason: `${Math.round(remainingBudget)}ms_remaining`,
        });
        break;
      }

      totalAttempts++;
      const attemptStart = performance.now();
      const attemptTimeout = Math.min(
        PRIMARY_TIMEOUT_MS,
        Math.max(3000, remainingBudget - 500)
      );

      console.log(
        `[reconcile-stream] gemini attempt=${totalAttempts} credential=${cred.index} model=${model} start (budget_remaining=${Math.round(remainingBudget)}ms attempt_timeout=${Math.round(attemptTimeout)}ms)`
      );

      logPoolEvent({
        requestId,
        credentialId: cred.id,
        credentialIndex: cred.index,
        model,
        attempt: totalAttempts,
        action: "start",
      });

      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse`;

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

      const abortHandler = () => {
        controller.abort();
      };

      if (signal) {
        signal.addEventListener("abort", abortHandler, { once: true });
      }

      let totalText = "";
      let chunkCount = 0;

      try {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": cred.apiKey,
          },
          body: JSON.stringify(payload),
          signal: controller.signal,
        });

        clearTimeout(timeoutId);
        if (signal) {
          signal.removeEventListener("abort", abortHandler);
        }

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
            `[reconcile-stream] gemini attempt=${totalAttempts} credential=${cred.index} model=${model} duration=${attemptDuration}ms status=${res.status} error_category=http_${res.status}`
          );

          const classification = classifyGeminiFailure(res.status, apiMessage);

          if (classification === "auth_error") {
            pool.recordFailure(cred.id, "auth_error", { status: res.status, reason: apiMessage });
            const authErr = new GeminiError(
              "Authentication failed. Please verify that your Gemini API credentials are valid and active.",
              {
                code: "UPSTREAM_AUTH_ERROR",
                status: 401,
                retryable: false,
                category: "auth",
              }
            );

            logPoolEvent({
              requestId,
              credentialId: cred.id,
              credentialIndex: cred.index,
              model,
              attempt: totalAttempts,
              action: "deprioritized",
              reason: `auth_error_${res.status}`,
              status: res.status,
            });

            const remainingNow = TOTAL_BUDGET_MS - (performance.now() - requestStart);
            if (!isLastCred && remainingNow >= MIN_FAILOVER_BUDGET_MS) {
              lastError = authErr;
              continue;
            }
            throw authErr;
          }

          if (classification === "bad_request") {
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

          if (classification === "model_not_found") {
            pool.recordFailure(cred.id, "model_not_found", { status: 404, reason: apiMessage });
            const notFoundErr = new GeminiError(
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
              console.log(`[reconcile-stream] failover: model=${model} returned 404, attempting next model candidate`);
              lastError = notFoundErr;
              break;
            }
            throw notFoundErr;
          }

          if (classification === "rate_limit") {
            const retryMatch = apiMessage.match(/retry in ([0-9.]+)s/i);
            const retrySec = retryMatch ? Math.ceil(parseFloat(retryMatch[1])) : undefined;
            const retryMs = retrySec ? retrySec * 1000 : 60_000;
            const retryNotice = retrySec
              ? ` Please retry in ${retrySec} seconds.`
              : " Please wait a few moments and try again.";

            pool.recordFailure(cred.id, "rate_limit", {
              status: 429,
              reason: apiMessage,
              retryAfterMs: retryMs,
            });

            const rateLimitErr = new GeminiError(
              `Gemini API rate limit reached (${model}).${retryNotice}`,
              {
                code: "UPSTREAM_RATE_LIMIT",
                status: 429,
                retryable: true,
                category: "rate_limit",
              }
            );

            logPoolEvent({
              requestId,
              credentialId: cred.id,
              credentialIndex: cred.index,
              model,
              attempt: totalAttempts,
              action: "failover",
              reason: "429",
              status: 429,
            });

            const remainingNow = TOTAL_BUDGET_MS - (performance.now() - requestStart);

            // 1. Try next credential on same model
            if (!isLastCred && remainingNow >= MIN_FAILOVER_BUDGET_MS) {
              lastError = rateLimitErr;
              continue;
            }

            // 2. Try next model
            if (!isLastModel && remainingNow >= (MIN_FAILOVER_BUDGET_MS + 1000)) {
              console.log(`[reconcile-stream] failover: all credentials rate limited for model=${model}, waiting 1000ms then attempting next model candidate`);
              await new Promise((r) => setTimeout(r, 1000));
              lastError = rateLimitErr;
              break;
            }

            throw rateLimitErr;
          }

          // 503 / 500 / 502 / 504: Transient upstream server error
          pool.recordFailure(cred.id, "transient_server", { status: res.status, reason: apiMessage });

          const serverErr = new GeminiError(
            res.status === 503
              ? `Gemini service temporarily overloaded (${model}): ${apiMessage || "High demand spike"}`
              : `Gemini API returned unexpected status ${res.status}: ${apiMessage}`,
            {
              code: res.status === 503 ? "UPSTREAM_SERVICE_UNAVAILABLE" : `UPSTREAM_HTTP_${res.status}`,
              status: res.status === 503 ? 503 : 502,
              retryable: true,
              category: "server_error",
            }
          );

          logPoolEvent({
            requestId,
            credentialId: cred.id,
            credentialIndex: cred.index,
            model,
            attempt: totalAttempts,
            action: "failover",
            reason: `http_${res.status}`,
            status: res.status,
          });

          const remainingNow = TOTAL_BUDGET_MS - (performance.now() - requestStart);
          if (!isLastCred && remainingNow >= MIN_FAILOVER_BUDGET_MS) {
            lastError = serverErr;
            continue;
          }
          if (!isLastModel && remainingNow >= MIN_FAILOVER_BUDGET_MS) {
            console.log(`[reconcile-stream] failover: model=${model} returned ${res.status}, trying next model candidate`);
            lastError = serverErr;
            break;
          }
          throw serverErr;
        }

        // Notify client stream start with model metadata
        if (onStart) {
          onStart({
            modelRequested: primaryModel,
            modelUsed: model,
            fallbackUsed: model !== primaryModel,
            attempt: totalAttempts,
          });
        }

        const reader = res.body?.getReader();
        if (!reader) {
          throw new GeminiError("No readable stream response received from Gemini API.", {
            code: "UPSTREAM_NO_STREAM",
            status: 502,
            retryable: true,
            category: "output_error",
          });
        }

        let usageMetadata: GeminiReconciliationResult["usageMetadata"] = undefined;
        let buffer = "";
        const decoder = new TextDecoder();

        const processSseLine = (line: string) => {
          const trimmed = line.trim();
          if (!trimmed.startsWith("data:")) return;
          const dataJsonStr = trimmed.slice(5).trim();
          if (!dataJsonStr || dataJsonStr === "[DONE]") return;
          try {
            const data = JSON.parse(dataJsonStr);
            if (data.usageMetadata) {
              usageMetadata = {
                promptTokenCount: typeof data.usageMetadata.promptTokenCount === "number" ? data.usageMetadata.promptTokenCount : undefined,
                candidatesTokenCount: typeof data.usageMetadata.candidatesTokenCount === "number" ? data.usageMetadata.candidatesTokenCount : undefined,
                totalTokenCount: typeof data.usageMetadata.totalTokenCount === "number" ? data.usageMetadata.totalTokenCount : undefined,
              };
            }

            const parts = data.candidates?.[0]?.content?.parts;
            const textPart = Array.isArray(parts)
              ? parts
                  .filter((p: { thought?: boolean; text?: unknown }) => !p?.thought && typeof p?.text === "string")
                  .map((p: { text: string }) => p.text)
                  .join("")
              : data.candidates?.[0]?.content?.parts?.[0]?.text;

            if (typeof textPart === "string" && textPart.length > 0) {
              totalText += textPart;
              chunkCount++;
              onChunk({
                text: textPart,
                chunkIndex: chunkCount,
                totalChars: totalText.length,
              });
            }
          } catch {
            // Non-JSON SSE ping/comment - safe to ignore
          }
        };

        try {
          while (true) {
            if (signal?.aborted) {
              await reader.cancel();
              throw new DOMException("The user aborted a request.", "AbortError");
            }

            const { value, done } = await reader.read();
            if (done) {
              buffer += decoder.decode();
              if (buffer.trim()) {
                for (const line of buffer.split("\n")) {
                  processSseLine(line);
                }
                buffer = "";
              }
              break;
            }

            if (value) {
              buffer += decoder.decode(value, { stream: true });
              const lines = buffer.split("\n");
              buffer = lines.pop() || "";
              for (const line of lines) {
                processSseLine(line);
              }
            }
          }
        } catch (streamErr: unknown) {
          if (streamErr instanceof Error && streamErr.name === "AbortError") {
            throw streamErr;
          }

          // CRITICAL PRODUCT TRUTH RULE:
          // Do NOT transparently switch credentials or models after partial output has already been emitted!
          if (totalText.length > 0) {
            console.log(`[reconcile-stream] stream interrupted on model=${model} after emitting ${totalText.length} chars`);
            throw new GeminiError(
              `Stream from ${model} was interrupted after ${totalText.length} characters of output were received.`,
              {
                code: "UPSTREAM_STREAM_INTERRUPTED",
                status: 502,
                retryable: true,
                category: "server_error",
              }
            );
          }

          // If stream died before emitting ANY text, we can safely attempt failover
          throw streamErr;
        }

        if (totalText.trim().length === 0) {
          throw new GeminiError(`Gemini (${model}) candidate stream did not contain any text output.`, {
            code: "UPSTREAM_EMPTY_TEXT",
            status: 502,
            retryable: true,
            category: "output_error",
          });
        }

        pool.recordSuccess(cred.id);
        const totalDuration = Math.round(performance.now() - requestStart);

        console.log(
          `[reconcile-stream] gemini stream complete attempt=${totalAttempts} credential=${cred.index} model=${model} chunks=${chunkCount} chars=${totalText.length} duration=${totalDuration}ms`
        );

        logPoolEvent({
          requestId,
          credentialId: cred.id,
          credentialIndex: cred.index,
          model,
          attempt: totalAttempts,
          action: "success",
          durationMs: totalDuration,
          status: 200,
        });

        return {
          rawText: totalText,
          modelRequested: primaryModel,
          modelUsed: model,
          fallbackUsed: model !== primaryModel,
          attempt: totalAttempts,
          durationMs: totalDuration,
          usageMetadata,
          chunkCount,
        };
      } catch (err: unknown) {
        clearTimeout(timeoutId);
        if (signal) {
          signal.removeEventListener("abort", abortHandler);
        }

        const attemptDuration = Math.round(performance.now() - attemptStart);

        if (err instanceof GeminiError) {
          if (err.code === "UPSTREAM_STREAM_INTERRUPTED") {
            throw err;
          }
          if (!err.retryable) {
            throw err;
          }
          lastError = err;
        } else if (err instanceof Error) {
          if (err.name === "AbortError" || err.name === "TimeoutError") {
            if (signal?.aborted) {
              throw err;
            }

            console.log(
              `[reconcile-stream] gemini attempt=${totalAttempts} credential=${cred.index} model=${model} duration=${attemptDuration}ms status=failed (timeout)`
            );
            pool.recordFailure(cred.id, "transient_server", { status: 504, reason: "timeout" });

            logPoolEvent({
              requestId,
              credentialId: cred.id,
              credentialIndex: cred.index,
              model,
              attempt: totalAttempts,
              action: "failover",
              reason: "timeout",
              status: 504,
            });

            const totalElapsed = performance.now() - requestStart;
            const remainingAfterTimeout = TOTAL_BUDGET_MS - totalElapsed;

            // Only attempt failover if totalText was 0 (no partial output leaked)
            if (totalText.length === 0) {
              if (!isLastCred && remainingAfterTimeout >= MIN_FAILOVER_BUDGET_MS) {
                lastError = new GeminiError(
                  `Attempt with ${model} on credential ${cred.index} timed out before output`,
                  {
                    code: "UPSTREAM_ATTEMPT_TIMEOUT",
                    status: 504,
                    retryable: true,
                    category: "timeout",
                  }
                );
                continue;
              }

              if (!isLastModel && remainingAfterTimeout >= MIN_FAILOVER_BUDGET_MS) {
                lastError = new GeminiError(
                  `Attempt with ${model} timed out before output`,
                  {
                    code: "UPSTREAM_ATTEMPT_TIMEOUT",
                    status: 504,
                    retryable: true,
                    category: "timeout",
                  }
                );
                break;
              }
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

          // Network error before output emitted
          console.log(
            `[reconcile-stream] gemini attempt=${totalAttempts} credential=${cred.index} model=${model} duration=${attemptDuration}ms error=${err.name}: ${err.message}`
          );
          pool.recordFailure(cred.id, "transient_server", { status: 502, reason: err.message });

          logPoolEvent({
            requestId,
            credentialId: cred.id,
            credentialIndex: cred.index,
            model,
            attempt: totalAttempts,
            action: "failover",
            reason: `network_${err.name}`,
            status: 502,
          });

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
          if (totalText.length === 0) {
            if (!isLastCred && remainingNow >= MIN_FAILOVER_BUDGET_MS) {
              lastError = netErr;
              continue;
            }
            if (!isLastModel && remainingNow >= MIN_FAILOVER_BUDGET_MS) {
              lastError = netErr;
              break;
            }
          }
          throw netErr;
        } else {
          throw new GeminiError("Unknown error occurred while contacting Gemini API.", {
            code: "UPSTREAM_UNKNOWN_ERROR",
            status: 502,
            retryable: true,
            category: "server_error",
          });
        }
      }
    }
  }

  throw (
    lastError ||
    new GeminiError("Failed to reach Gemini API across all candidate models and credentials.", {
      code: "UPSTREAM_ALL_MODELS_FAILED",
      status: 502,
      retryable: true,
      category: "server_error",
    })
  );
}
