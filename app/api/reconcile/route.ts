import { NextRequest, NextResponse } from "next/server";
import { ReconcileRequestSchema, ReconciledFeedbackSchema } from "@/lib/schemas/reconciliation";
import { constructPrompt } from "@/lib/prompt";
import { callGeminiReconciliation } from "@/lib/gemini";

export const maxDuration = 30; // Max serverless function duration (Vercel)
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    let body;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON in request body." },
        { status: 400 }
      );
    }

    // 1. Validate request payload
    const parsedRequest = ReconcileRequestSchema.safeParse(body);
    if (!parsedRequest.success) {
      const errorMsg = parsedRequest.error.errors.map((e) => e.message).join(", ");
      return NextResponse.json({ error: errorMsg }, { status: 400 });
    }

    const { rawFeedback, projectContext } = parsedRequest.data;

    // 2. Build injection-safe prompt
    const prompt = constructPrompt(rawFeedback, projectContext);

    // 3. Call Gemini
    const rawAiOutput = await callGeminiReconciliation(prompt);

    // 4. Parse AI output
    let parsedJson;
    try {
      parsedJson = JSON.parse(rawAiOutput);
    } catch (parseError) {
      console.error("Failed to parse Gemini response as JSON:", rawAiOutput);
      return NextResponse.json(
        {
          error: "AI model returned a non-JSON output format.",
          details: parseError instanceof Error ? parseError.message : "JSON syntax error",
        },
        { status: 502 }
      );
    }

    // 5. Strict schema validation with Zod
    const schemaValidation = ReconciledFeedbackSchema.safeParse(parsedJson);
    if (!schemaValidation.success) {
      console.error("Gemini output violated Zod schema:", schemaValidation.error.format());
      return NextResponse.json(
        {
          error: "AI response did not conform to the expected reconciliation structure.",
          validationErrors: schemaValidation.error.errors,
        },
        { status: 502 }
      );
    }

    // 6. Return strictly typed, validated reconciliation payload
    return NextResponse.json(schemaValidation.data, {
      status: 200,
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch (err: unknown) {
    console.error("Unhandled error in /api/reconcile:", err);
    const message = err instanceof Error ? err.message : "Internal server error during reconciliation.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
