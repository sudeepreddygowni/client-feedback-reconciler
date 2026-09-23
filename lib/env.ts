import { z } from "zod";

const EnvSchema = z.object({
  GEMINI_API_KEY: z.string().min(1, "GEMINI_API_KEY environment variable is required."),
  GEMINI_MODEL: z.string().default("gemini-flash-lite-latest"),
});

export function getServerEnv() {
  const result = EnvSchema.safeParse({
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    GEMINI_MODEL: process.env.GEMINI_MODEL || "gemini-flash-lite-latest",
  });

  if (!result.success) {
    console.error("Environment configuration error:", result.error.format());
    throw new Error(
      "Missing or invalid GEMINI_API_KEY in server environment. Please set GEMINI_API_KEY in your .env.local file."
    );
  }

  return result.data;
}
