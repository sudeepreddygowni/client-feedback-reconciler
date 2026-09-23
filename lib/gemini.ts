import { getServerEnv } from "./env";
import { SYSTEM_INSTRUCTION } from "./prompt";

export interface GeminiReconciliationResponse {
  rawText: string;
}

export async function callGeminiReconciliation(userPrompt: string): Promise<string> {
  const { GEMINI_API_KEY, GEMINI_MODEL } = getServerEnv();

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`;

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

    if (!res.ok) {
      const errorText = await res.text();
      let errorMessage = `Gemini API returned status ${res.status}`;
      try {
        const errorJson = JSON.parse(errorText);
        if (errorJson.error?.message) {
          errorMessage = `${errorMessage}: ${errorJson.error.message}`;
        }
      } catch {
        errorMessage = `${errorMessage}: ${errorText.slice(0, 200)}`;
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
      throw new Error("Gemini returned an empty response with no candidates.");
    }

    const textPart = candidate.content?.parts?.[0]?.text;
    if (!textPart) {
      throw new Error("Gemini candidate did not contain any text output.");
    }

    return textPart;
  } catch (err: unknown) {
    clearTimeout(timeoutId);
    if (err instanceof Error) {
      if (err.name === "AbortError") {
        throw new Error("Reconciliation request timed out after 25 seconds. Try analyzing a smaller batch of feedback.");
      }
      throw err;
    }
    throw new Error("Unknown error occurred while contacting Gemini API.");
  }
}
