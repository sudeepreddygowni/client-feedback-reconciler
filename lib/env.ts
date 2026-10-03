import { z } from "zod";
import { DEFAULT_MODEL_ID } from "./models";

const OptionalKeySchema = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v && v.length > 0 ? v : undefined));

const EnvSchema = z
  .object({
    GEMINI_API_KEY: OptionalKeySchema,
    GEMINI_API_KEY_1: OptionalKeySchema,
    GEMINI_API_KEY_2: OptionalKeySchema,
    GEMINI_API_KEY_3: OptionalKeySchema,
    GEMINI_API_KEY_4: OptionalKeySchema,
    GEMINI_API_KEY_5: OptionalKeySchema,
    GEMINI_MODEL: z.string().default(DEFAULT_MODEL_ID),
  })
  .refine(
    (data) => Boolean(data.GEMINI_API_KEY_1 || data.GEMINI_API_KEY),
    {
      message: "Missing Gemini API key: at least GEMINI_API_KEY_1 or GEMINI_API_KEY must be provided.",
      path: ["GEMINI_API_KEY"],
    }
  );

export interface ServerEnv {
  GEMINI_API_KEY: string;
  GEMINI_API_KEYS: string[];
  GEMINI_MODEL: string;
}

export function getServerEnv(): ServerEnv {
  const result = EnvSchema.safeParse({
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    GEMINI_API_KEY_1: process.env.GEMINI_API_KEY_1,
    GEMINI_API_KEY_2: process.env.GEMINI_API_KEY_2,
    GEMINI_API_KEY_3: process.env.GEMINI_API_KEY_3,
    GEMINI_API_KEY_4: process.env.GEMINI_API_KEY_4,
    GEMINI_API_KEY_5: process.env.GEMINI_API_KEY_5,
    GEMINI_MODEL: process.env.GEMINI_MODEL || DEFAULT_MODEL_ID,
  });

  if (!result.success) {
    throw new Error(
      "Missing or invalid GEMINI_API_KEY in server environment. Please set GEMINI_API_KEY_1 (or GEMINI_API_KEY) in your environment."
    );
  }

  const data = result.data;

  // Multi-key priority: If GEMINI_API_KEY_1 exists, collect configured numbered keys.
  // Otherwise, fall back to the legacy single GEMINI_API_KEY.
  let keys: string[] = [];
  if (data.GEMINI_API_KEY_1) {
    const rawKeys = [
      data.GEMINI_API_KEY_1,
      data.GEMINI_API_KEY_2,
      data.GEMINI_API_KEY_3,
      data.GEMINI_API_KEY_4,
      data.GEMINI_API_KEY_5,
    ].filter((k): k is string => Boolean(k && k.length > 0));

    const seen = new Set<string>();
    for (const key of rawKeys) {
      if (!seen.has(key)) {
        seen.add(key);
        keys.push(key);
      }
    }
  } else if (data.GEMINI_API_KEY) {
    keys = [data.GEMINI_API_KEY];
  }

  const primaryKey = keys[0] || "";

  return {
    GEMINI_API_KEY: primaryKey,
    GEMINI_API_KEYS: keys,
    GEMINI_MODEL: data.GEMINI_MODEL,
  };
}
