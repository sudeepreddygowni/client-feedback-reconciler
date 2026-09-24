import { NextRequest, NextResponse } from "next/server";
import { ReconcileRequestSchema, ReconciledFeedbackSchema } from "@/lib/schemas/reconciliation";
import { constructPrompt } from "@/lib/prompt";
import { callGeminiReconciliation } from "@/lib/gemini";
import { normalizeReconciliation } from "@/lib/reconciliation/postProcessing";

export const maxDuration = 30; // Max serverless function duration (Vercel)
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const reqStart = performance.now();
  console.log(`[reconcile] request start timestamp=${new Date().toISOString()}`);

  try {
    const parseStart = performance.now();
    let body;
    try {
      body = await req.json();
    } catch {
      console.log(`[reconcile] request total=${Math.round(performance.now() - reqStart)}ms status=400 (invalid json)`);
      return NextResponse.json(
        { error: "Invalid JSON in request body." },
        { status: 400 }
      );
    }

    // 1. Validate request payload
    const parsedRequest = ReconcileRequestSchema.safeParse(body);
    if (!parsedRequest.success) {
      console.log(`[reconcile] request total=${Math.round(performance.now() - reqStart)}ms status=400 (schema error)`);
      const errorMsg = parsedRequest.error.errors.map((e) => e.message).join(", ");
      return NextResponse.json({ error: errorMsg }, { status: 400 });
    }

    const { rawFeedback, projectContext } = parsedRequest.data;
    const inputParseDuration = Math.round(performance.now() - parseStart);
    const estMessages = rawFeedback.split(/\n+/).filter((l) => l.trim().length > 0).length;
    console.log(`[reconcile] input parsed duration=${inputParseDuration}ms est_messages=${estMessages} chars=${rawFeedback.length}`);

    // 2. Build injection-safe prompt
    const promptStart = performance.now();
    const prompt = constructPrompt(rawFeedback, projectContext);
    const promptDuration = Math.round(performance.now() - promptStart);
    console.log(`[reconcile] prompt built duration=${promptDuration}ms prompt_chars=${prompt.length}`);

    // 3. Call Gemini
    const geminiStart = performance.now();
    const rawAiOutput = await callGeminiReconciliation(prompt);
    const geminiTotalDuration = Math.round(performance.now() - geminiStart);
    console.log(`[reconcile] gemini total duration=${geminiTotalDuration}ms raw_output_chars=${rawAiOutput.length}`);

    // 4. Parse AI output
    const jsonStart = performance.now();
    let parsedJson;
    try {
      parsedJson = JSON.parse(rawAiOutput);
    } catch (parseError) {
      const jsonDuration = Math.round(performance.now() - jsonStart);
      console.log(`[reconcile] json parse failed duration=${jsonDuration}ms status=502`);
      return NextResponse.json(
        {
          error: "AI model returned a non-JSON output format.",
          details: parseError instanceof Error ? parseError.message : "JSON syntax error",
        },
        { status: 502 }
      );
    }
    const jsonDuration = Math.round(performance.now() - jsonStart);
    console.log(`[reconcile] json parsed duration=${jsonDuration}ms`);

    // 5. Strict schema validation with Zod
    const valStart = performance.now();
    const schemaValidation = ReconciledFeedbackSchema.safeParse(parsedJson);
    const valDuration = Math.round(performance.now() - valStart);

    if (!schemaValidation.success) {
      console.error(`[reconcile] validation failed duration=${valDuration}ms status=502:`, JSON.stringify(schemaValidation.error.errors, null, 2));
      return NextResponse.json(
        {
          error: "AI response did not conform to the expected reconciliation structure.",
          validationErrors: schemaValidation.error.errors,
        },
        { status: 502 }
      );
    }

    console.log(`[reconcile] validation duration=${valDuration}ms status=success`);

    // 6. Apply deterministic post-processing guarantees
    const postProcessStart = performance.now();
    const normalizedData = normalizeReconciliation(schemaValidation.data, rawFeedback);
    const postProcessDuration = Math.round(performance.now() - postProcessStart);
    console.log(`[reconcile] post-processing duration=${postProcessDuration}ms`);

    const totalDuration = Math.round(performance.now() - reqStart);
    console.log(`[reconcile] request total=${totalDuration}ms status=200`);

    // 7. Return strictly typed, validated, and normalized reconciliation payload
    return NextResponse.json(normalizedData, {
      status: 200,
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch (err: unknown) {
    const totalDuration = Math.round(performance.now() - reqStart);
    const message = err instanceof Error ? err.message : "Internal server error during reconciliation.";
    console.log(`[reconcile] request total=${totalDuration}ms status=500 error="${message}"`);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
