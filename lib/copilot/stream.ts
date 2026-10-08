import { getServerEnv } from "@/lib/env";
import { isValidModelId, DEFAULT_MODEL_ID, FAILOVER_CHAIN_MODELS } from "@/lib/models";
import {
  getCredentialPool,
  logPoolEvent,
  classifyGeminiFailure,
} from "@/lib/gemini/credentialPool";
import {
  GeminiError,
  GeminiStreamChunk,
  GeminiStreamStartInfo,
} from "@/lib/gemini";
import { GeminiContentMessage } from "@/lib/copilot/prompt";

export interface GeminiCopilotStreamOptions {
  systemInstruction: string;
  contents: GeminiContentMessage[];
  requestedModel?: string;
  requestId?: string;
  signal?: AbortSignal;
  onStart?: (info: GeminiStreamStartInfo) => void;
  onChunk: (chunk: GeminiStreamChunk) => void;
}

export interface GeminiCopilotStreamResult {
  rawText: string;
  modelRequested: string;
  modelUsed: string;
  fallbackUsed: boolean;
  attempt: number;
  durationMs: number;
  chunkCount: number;
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
    totalTokenCount?: number;
  };
}

/**
 * Streaming caller for Client Communication Copilot with multi-key failover.
 * Reuses the existing credential pool, health states, and model fallback registry.
 */
export async function callGeminiCopilotStream(
  options: GeminiCopilotStreamOptions
): Promise<GeminiCopilotStreamResult> {
  const { systemInstruction, contents, requestedModel, requestId: externalRequestId, signal, onStart, onChunk } = options;

  if (signal?.aborted) {
    throw new DOMException("The user aborted a request.", "AbortError");
  }

  const env = getServerEnv();
  const pool = getCredentialPool(env.GEMINI_API_KEYS);
  const requestId = externalRequestId || `cop_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  const defaultModel = env.GEMINI_MODEL || DEFAULT_MODEL_ID;
  const primaryModel =
    requestedModel && isValidModelId(requestedModel) ? requestedModel : defaultModel;

  const candidateModels = [
    primaryModel,
    defaultModel,
    ...FAILOVER_CHAIN_MODELS.map((m) => m.id),
  ].filter((v, i, a) => Boolean(v) && a.indexOf(v) === i);

  const requestStart = performance.now();
  const TOTAL_BUDGET_MS = Number(process.env.GEMINI_TOTAL_BUDGET_MS) || 26500;
  const PRIMARY_TIMEOUT_MS = Number(process.env.GEMINI_PRIMARY_TIMEOUT_MS) || 14000;
  const MIN_FAILOVER_BUDGET_MS = Number(process.env.GEMINI_MIN_FAILOVER_BUDGET_MS) || 5000;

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
          `[copilot-stream] budget exhausted (${Math.round(remainingBudget)}ms remaining), skipping further attempts`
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
        `[copilot-stream] gemini attempt=${totalAttempts} credential=${cred.index} model=${model} start (budget_remaining=${Math.round(remainingBudget)}ms)`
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
          parts: [{ text: systemInstruction }],
        },
        contents,
        generationConfig: {
          temperature: 0.3,
          maxOutputTokens: 2048,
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
            `[copilot-stream] gemini attempt=${totalAttempts} credential=${cred.index} model=${model} duration=${attemptDuration}ms status=${res.status}`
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
              console.log(`[copilot-stream] failover: model=${model} returned 404, attempting next model candidate`);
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

            if (!isLastCred && remainingNow >= MIN_FAILOVER_BUDGET_MS) {
              lastError = rateLimitErr;
              continue;
            }

            if (!isLastModel && remainingNow >= (MIN_FAILOVER_BUDGET_MS + 1000)) {
              console.log(`[copilot-stream] failover: all credentials rate limited for model=${model}, waiting 1000ms then attempting next model`);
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
            lastError = serverErr;
            break;
          }
          throw serverErr;
        }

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

        let usageMetadata: GeminiCopilotStreamResult["usageMetadata"] = undefined;
        let buffer = "";
        const decoder = new TextDecoder();

        try {
          while (true) {
            if (signal?.aborted) {
              await reader.cancel();
              throw new DOMException("The user aborted a request.", "AbortError");
            }

            const { value, done } = await reader.read();
            if (done) break;

            if (value) {
              buffer += decoder.decode(value, { stream: true });
              const lines = buffer.split("\n");
              buffer = lines.pop() || "";

              for (const line of lines) {
                const trimmed = line.trim();
                if (trimmed.startsWith("data: ")) {
                  const dataJsonStr = trimmed.slice(6);
                  try {
                    const data = JSON.parse(dataJsonStr);
                    if (data.usageMetadata) {
                      usageMetadata = {
                        promptTokenCount: typeof data.usageMetadata.promptTokenCount === "number" ? data.usageMetadata.promptTokenCount : undefined,
                        candidatesTokenCount: typeof data.usageMetadata.candidatesTokenCount === "number" ? data.usageMetadata.candidatesTokenCount : undefined,
                        totalTokenCount: typeof data.usageMetadata.totalTokenCount === "number" ? data.usageMetadata.totalTokenCount : undefined,
                      };
                    }

                    const textPart = data.candidates?.[0]?.content?.parts?.[0]?.text;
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
                }
              }
            }
          }
        } catch (streamErr: unknown) {
          if (streamErr instanceof Error && streamErr.name === "AbortError") {
            throw streamErr;
          }

          if (totalText.length > 0) {
            console.log(`[copilot-stream] stream interrupted on model=${model} after emitting ${totalText.length} chars`);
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
          `[copilot-stream] gemini stream complete attempt=${totalAttempts} credential=${cred.index} model=${model} chunks=${chunkCount} chars=${totalText.length} duration=${totalDuration}ms`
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
              `[copilot-stream] gemini attempt=${totalAttempts} credential=${cred.index} model=${model} duration=${attemptDuration}ms status=failed (timeout)`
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
              `Copilot request timed out after ${Math.round(totalElapsed / 1000)} seconds. Please try again.`,
              {
                code: "UPSTREAM_TIMEOUT",
                status: 504,
                retryable: true,
                category: "timeout",
              }
            );
          }

          // Network error before output emitted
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
