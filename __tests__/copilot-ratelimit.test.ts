import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { checkRateLimit } from "../lib/rateLimit";

describe("Copilot Rate Limiter Namespace Isolation", () => {
  test("enforces independent rate limit counters for reconcile vs copilot namespaces", () => {
    const testIp = `192.168.100.${Math.floor(Math.random() * 200) + 10}`;

    // Exhaust copilot quota (15 requests)
    for (let i = 0; i < 15; i++) {
      const res = checkRateLimit(testIp, "copilot");
      assert.equal(res.allowed, true, `Copilot request #${i + 1} should be allowed`);
    }

    // 16th copilot request should be blocked
    const blockedCopilot = checkRateLimit(testIp, "copilot");
    assert.equal(blockedCopilot.allowed, false, "16th copilot request must be blocked");
    assert.ok(blockedCopilot.retryAfter > 0);

    // Default/reconcile namespace for the SAME IP must NOT be blocked!
    const reconcileRes = checkRateLimit(testIp);
    assert.equal(
      reconcileRes.allowed,
      true,
      "Reconcile namespace should remain available despite copilot quota exhaustion"
    );
  });
});
