/**
 * Live 12-Message Stress Test & Evaluation Runner
 * Executes against configured local .env.local Gemini credentials without mocks,
 * measures latency, validates against ReconciledFeedbackSchema + normalizeReconciliation,
 * and evaluates output using the 100-point rubric.
 */
import fs from "node:fs";
import path from "node:path";
import { constructPrompt } from "../lib/prompt";
import { callGeminiReconciliationStream } from "../lib/gemini";
import { ReconciledFeedbackSchema } from "../lib/schemas/reconciliation";
import { normalizeReconciliation } from "../lib/reconciliation/postProcessing";
import {
  STRESS_TEST_12_MESSAGES,
  scoreStressTestReconciliation,
} from "../lib/evaluation/stressEval";

// Load .env.local cleanly into process.env
const envPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m && !line.trim().startsWith("#")) {
      const k = m[1];
      const v = m[2].replace(/^['"]|['"]$/g, "").trim();
      if (!process.env[k]) process.env[k] = v;
    }
  }
}

async function main() {
  const runs = Number(process.env.STRESS_EVAL_RUNS || "2");
  const model = process.env.GEMINI_MODEL || "gemini-flash-lite-latest";
  const prompt = constructPrompt(STRESS_TEST_12_MESSAGES);
  const results: Array<{
    run: number;
    durationMs: number;
    modelUsed: string;
    score: ReturnType<typeof scoreStressTestReconciliation>;
    counts: Record<string, number>;
    readyTitles: string[];
    blockedTitles: string[];
    clarificationTitles: string[];
    supersededTopics: string[];
    conflictTopics: string[];
    tensionTopics: string[];
    ambiguityPhrases: string[];
    duplicateStatements: string[];
  }> = [];

  for (let i = 1; i <= runs; i++) {
    const t0 = performance.now();
    let res = await callGeminiReconciliationStream({
      userPrompt: prompt,
      requestedModel: model,
      onChunk: () => {},
    });
    let parsed: unknown;
    let retried = false;
    try {
      parsed = JSON.parse(res.rawText);
    } catch (e) {
      retried = true;
      console.error(`Run ${i} truncated/invalid JSON (${res.rawText.length} chars), retrying once...`);
      res = await callGeminiReconciliationStream({
        userPrompt: prompt,
        requestedModel: model,
        onChunk: () => {},
      });
      parsed = JSON.parse(res.rawText);
    }
    const validated = ReconciledFeedbackSchema.parse(parsed);
    const normalized = normalizeReconciliation(validated, STRESS_TEST_12_MESSAGES);
    const totalMs = Math.round(performance.now() - t0);
    const score = scoreStressTestReconciliation(normalized, STRESS_TEST_12_MESSAGES);
    if (retried) console.error(`Run ${i} retry succeeded in ${totalMs}ms`);

    results.push({
      run: i,
      durationMs: totalMs,
      modelUsed: res.modelUsed,
      score,
      counts: {
        requirements: normalized.requirements.length,
        ready: normalized.requirements.filter((r) => (r.status || "ready") === "ready").length,
        blocked: normalized.requirements.filter((r) => r.status === "blocked_by_conflict").length,
        requiresClarification: normalized.requirements.filter((r) => r.status === "requires_clarification").length,
        conflicts: normalized.conflicts.length,
        tensions: normalized.tensions.length,
        ambiguities: normalized.ambiguities.length,
        duplicates: normalized.duplicates.length,
        changedInstructions: normalized.changedInstructions.length,
      },
      readyTitles: normalized.requirements.filter((r) => (r.status || "ready") === "ready").map((r) => r.title),
      blockedTitles: normalized.requirements.filter((r) => r.status === "blocked_by_conflict").map((r) => r.title),
      clarificationTitles: normalized.requirements.filter((r) => r.status === "requires_clarification").map((r) => r.title),
      supersededTopics: normalized.changedInstructions.map((c) => `${c.topic} (${c.status})`),
      conflictTopics: normalized.conflicts.map((c) => c.topic),
      tensionTopics: normalized.tensions.map((t) => t.topic),
      ambiguityPhrases: normalized.ambiguities.map((a) => a.vaguePhrase),
      duplicateStatements: normalized.duplicates.map((d) => `${d.consolidatedStatement} (${d.occurrences.length} occs)`),
    });
  }

  const avgMs = Math.round(results.reduce((s, r) => s + r.durationMs, 0) / results.length);
  const avgScore = +(results.reduce((s, r) => s + r.score.total, 0) / results.length).toFixed(1);
  console.log(JSON.stringify({ model, runs, avgMs, avgScore, results }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
