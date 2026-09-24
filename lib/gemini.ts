import { getServerEnv } from "./env";
import { SYSTEM_INSTRUCTION } from "./prompt";

export interface GeminiReconciliationResponse {
  rawText: string;
}

export async function callGeminiReconciliation(userPrompt: string): Promise<string> {
  const { GEMINI_API_KEY, GEMINI_MODEL } = getServerEnv();

  const candidateModels = [
    GEMINI_MODEL,
    "gemini-flash-lite-latest",
    "gemini-3.5-flash-lite",
    "gemini-3.1-flash-lite",
  ].filter((v, i, a) => a.indexOf(v) === i);

  let lastError: Error | null = null;
  let attempt = 0;

  for (const model of candidateModels) {
    attempt++;
    const attemptStart = performance.now();
    console.log(`[reconcile] gemini attempt=${attempt} model=${model} start timestamp=${new Date().toISOString()}`);

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`;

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
        thinkingConfig: {
          thinkingBudget: 1,
        },
      },
    };

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 25000); // 25s timeout

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      const attemptDuration = Math.round(performance.now() - attemptStart);

      if (!res.ok) {
        const errorText = await res.text();
        let errorMessage = `Gemini API (${model}) returned status ${res.status}`;
        try {
          const errorJson = JSON.parse(errorText);
          if (errorJson.error?.message) {
            errorMessage = `${errorMessage}: ${errorJson.error.message}`;
          }
        } catch {
          errorMessage = `${errorMessage}: ${errorText.slice(0, 200)}`;
        }

        console.log(`[reconcile] gemini attempt=${attempt} model=${model} duration=${attemptDuration}ms status=${res.status} error_category=http_${res.status}`);

        // If temporary 503 capacity spike occurs, try the fallback model
        if (res.status === 503 && model !== candidateModels[candidateModels.length - 1]) {
          console.log(`[reconcile] failover triggered: model=${model} returned 503, trying next candidate`);
          lastError = new Error(errorMessage);
          continue;
        }

        if (res.status === 429) {
          throw new Error("Rate limit exceeded from Gemini API. Please wait a few moments and try again.");
        }
        if (res.status === 400) {
          throw new Error(`Invalid request parameters sent to Gemini: ${errorMessage}`);
        }
        if (res.status === 403 || res.status === 401) {
          throw new Error("Authentication failed. Please verify that your GEMINI_API_KEY is valid and active.");
        }

        throw new Error(errorMessage);
      }

      const data = await res.json();
      const candidate = data.candidates?.[0];

      if (!candidate) {
        console.log(`[reconcile] gemini attempt=${attempt} model=${model} duration=${attemptDuration}ms status=failed error_category=empty_candidate`);
        throw new Error(`Gemini (${model}) returned an empty response with no candidates.`);
      }

      const textPart = candidate.content?.parts?.[0]?.text;
      if (!textPart) {
        console.log(`[reconcile] gemini attempt=${attempt} model=${model} duration=${attemptDuration}ms status=failed error_category=empty_text_part`);
        throw new Error(`Gemini (${model}) candidate did not contain any text output.`);
      }

      console.log(`[reconcile] gemini attempt=${attempt} model=${model} duration=${attemptDuration}ms status=success`);
      return textPart;
    } catch (err: unknown) {
      clearTimeout(timeoutId);
      const attemptDuration = Math.round(performance.now() - attemptStart);

      if (err instanceof Error) {
        if (err.name === "AbortError") {
          console.log(`[reconcile] gemini attempt=${attempt} model=${model} duration=${attemptDuration}ms status=failed error_category=AbortError (timeout)`);
          throw new Error("Reconciliation request timed out after 25 seconds. Try analyzing a smaller batch of feedback.");
        }
        console.log(`[reconcile] gemini attempt=${attempt} model=${model} duration=${attemptDuration}ms status=failed error_category=${err.name}`);
        lastError = err;
        // If this was a network or transient error and we have another model, try it
        if (model !== candidateModels[candidateModels.length - 1]) {
          console.log(`[reconcile] failover triggered: model=${model} failed, trying next candidate`);
          continue;
        }
        throw err;
      }
      console.log(`[reconcile] gemini attempt=${attempt} model=${model} duration=${attemptDuration}ms status=failed error_category=UnknownError`);
      throw new Error("Unknown error occurred while contacting Gemini API.");
    }
  }

  throw lastError || new Error("Failed to contact Gemini API across candidate models.");
}

