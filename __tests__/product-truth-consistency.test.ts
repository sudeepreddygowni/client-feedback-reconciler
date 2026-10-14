import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { SUPPORTED_MODELS, DEFAULT_MODEL_ID, ALLOWED_MODEL_IDS, FAILOVER_CHAIN_MODELS } from "../lib/models";

describe("Product Truth & Configuration Consistency", () => {
  test("runtime gemini configuration aligns with model catalog", () => {
    // Primary model in runtime must match DEFAULT_MODEL_ID
    assert.strictEqual(DEFAULT_MODEL_ID, "gemini-flash-lite-latest");

    // Primary and fallback models must be in ALLOWED_MODEL_IDS
    assert.ok(
      ALLOWED_MODEL_IDS.includes(DEFAULT_MODEL_ID),
      "Default model must be in ALLOWED_MODEL_IDS"
    );
    assert.ok(
      ALLOWED_MODEL_IDS.includes("gemini-3.1-flash-lite"),
      "Fallback model must be in ALLOWED_MODEL_IDS"
    );

    // Failover chain models must include gemini-3.1-flash-lite
    const failoverIds = FAILOVER_CHAIN_MODELS.map((m) => m.id);
    assert.ok(
      failoverIds.includes("gemini-3.1-flash-lite"),
      "Failover chain must include gemini-3.1-flash-lite"
    );
  });

  test("SUPPORTED_MODELS contains verified primary and fallback candidates", () => {
    const primary = SUPPORTED_MODELS.find((m) => m.id === "gemini-flash-lite-latest");
    assert.ok(primary, "Primary model must exist in registry");
    assert.strictEqual(primary.tier, "primary");

    const fallback = SUPPORTED_MODELS.find((m) => m.id === "gemini-3.1-flash-lite");
    assert.ok(fallback, "Fallback model must exist in registry");
    assert.strictEqual(fallback.tier, "fast");
  });

  test("public copy pages do not contain stale Gemini 2.5 references", () => {
    const publicPages = [
      path.join(__dirname, "../app/faq/page.tsx"),
      path.join(__dirname, "../app/how-it-works/page.tsx"),
      path.join(__dirname, "../app/page.tsx"),
      path.join(__dirname, "../app/why/page.tsx"),
      path.join(__dirname, "../app/brief/page.tsx"),
      path.join(__dirname, "../app/limitations/page.tsx"),
    ];

    for (const pagePath of publicPages) {
      if (fs.existsSync(pagePath)) {
        const content = fs.readFileSync(pagePath, "utf-8");
        const match = content.match(/Gemini 2\.5/i);
        assert.strictEqual(
          match,
          null,
          `File ${path.basename(pagePath)} should not contain stale "Gemini 2.5" references`
        );
      }
    }
  });

  test("faq page explicitly partitions data handling into 4 truthful stages", () => {
    const faqPath = path.join(__dirname, "../app/faq/page.tsx");
    const content = fs.readFileSync(faqPath, "utf-8");

    assert.ok(
      content.includes("Browser-Local Persistence"),
      "FAQ must explicitly explain Browser-Local Persistence"
    );
    assert.ok(
      content.includes("Temporary Server Processing"),
      "FAQ must explicitly explain Temporary Server Processing"
    );
    assert.ok(
      content.includes("Model-Provider Processing"),
      "FAQ must explicitly explain Model-Provider Processing"
    );
    assert.ok(
      content.includes("Operational Logging"),
      "FAQ must explicitly explain Operational Logging"
    );

    // Must not claim unverified Google Cloud enterprise terms
    assert.strictEqual(
      content.includes("Google Cloud enterprise terms"),
      false,
      "FAQ must not claim unverified Google Cloud enterprise terms"
    );
    assert.strictEqual(
      content.includes("Google Cloud API terms"),
      false,
      "FAQ must not claim unverified Google Cloud API terms"
    );
  });

  test("limitations page explains streaming heartbeats, rate limiting, and upstream provider boundaries honestly", () => {
    const limitationsPath = path.join(__dirname, "../app/limitations/page.tsx");
    const content = fs.readFileSync(limitationsPath, "utf-8");

    assert.ok(
      content.includes("Serverless Streaming & Heartbeats"),
      "Limitations must explain streaming heartbeats"
    );
    assert.ok(
      content.includes("Per-Instance Rate Limiting"),
      "Limitations must explain per-instance rate limiting boundaries"
    );
    assert.ok(
      content.includes("Browser-Local Persistence"),
      "Limitations must note local device security responsibility"
    );
    assert.ok(
      content.includes("Upstream Provider Boundaries"),
      "Limitations must articulate upstream provider boundaries"
    );
  });
});
