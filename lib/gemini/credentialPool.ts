import {
  CredentialEntry,
  CredentialHealthState,
  CredentialPoolConfig,
  FailureClassification,
  PoolAttemptLogEvent,
} from "./types";

/**
 * Sanitizes any log string to strictly ensure no Gemini API key or secret token
 * is ever output to console, logs, or error diagnostics.
 */
export function sanitizeLogMessage(message: string): string {
  if (!message) return "";
  return message
    .replace(/AIzaSy[A-Za-z0-9_-]{20,}/g, "[REDACTED_API_KEY]")
    .replace(/AQ\.[A-Za-z0-9_-]{20,}/g, "[REDACTED_API_KEY]")
    .replace(/key=[A-Za-z0-9_-]+/gi, "key=[REDACTED]")
    .replace(/x-goog-api-key:\s*[^\s,]+/gi, "x-goog-api-key: [REDACTED]");
}

/**
 * Formats a safe structured log message for pool monitoring.
 * Guarantees zero sensitive credential leakage.
 */
export function logPoolEvent(event: PoolAttemptLogEvent): void {
  const safeReason = event.reason ? ` reason=${sanitizeLogMessage(event.reason)}` : "";
  const safeDuration = typeof event.durationMs === "number" ? ` duration=${event.durationMs}ms` : "";
  const safeStatus = event.status !== undefined ? ` status=${event.status}` : "";

  console.log(
    `[gemini-pool] requestId=${event.requestId} credential=${event.credentialIndex} model=${event.model} attempt=${event.attempt} action=${event.action}${safeReason}${safeStatus}${safeDuration}`
  );
}

/**
 * Classifies a raw HTTP status or caught error into a structured failure category.
 */
export function classifyGeminiFailure(
  status: number | undefined,
  errorTextOrMessage: string,
  errorName?: string
): FailureClassification {
  if (errorName === "AbortError" && errorTextOrMessage.includes("The user aborted a request")) {
    return "client_abort";
  }

  if (status === 401 || status === 403) {
    return "auth_error";
  }

  if (status === 400) {
    return "bad_request";
  }

  if (status === 404) {
    return "model_not_found";
  }

  if (status === 429) {
    return "rate_limit";
  }

  if (
    status === 500 ||
    status === 502 ||
    status === 503 ||
    status === 504 ||
    errorName === "AbortError" ||
    errorName === "TimeoutError" ||
    errorName === "TypeError" ||
    errorTextOrMessage.toLowerCase().includes("network") ||
    errorTextOrMessage.toLowerCase().includes("fetch failed") ||
    errorTextOrMessage.toLowerCase().includes("econnreset") ||
    errorTextOrMessage.toLowerCase().includes("etimedout")
  ) {
    return "transient_server";
  }

  return "unknown";
}

/**
 * Deterministic Multi-Key Gemini Credential Pool with Automatic Failover.
 * 
 * Enforces:
 * 1. Deterministic selection: cred 1 -> cred 2 -> cred 3
 * 2. In-memory temporary cooldowns for 429 quota exhaustion & 5xx transient errors
 * 3. Health marking for misconfigured credentials (401/403)
 * 4. Zero secret leakage in logs or telemetry
 * 5. Bounded iteration (no infinite retry loops)
 */
export class GeminiCredentialPool {
  private credentials: CredentialEntry[] = [];
  private readonly cooldownMs429: number;
  private readonly cooldownMsServerErr: number;
  private readonly unhealthyCooldownMs: number;

  constructor(config?: Partial<CredentialPoolConfig>) {
    this.cooldownMs429 = config?.cooldownMs429 ?? 60_000;
    this.cooldownMsServerErr = config?.cooldownMsServerErr ?? 15_000;
    this.unhealthyCooldownMs = config?.unhealthyCooldownMs ?? 3_600_000; // 1 hour for 401/403

    if (config?.keys) {
      this.initFromKeys(config.keys);
    }
  }

  /**
   * Initializes or reconfigures pool credentials.
   * Filters empty strings and deduplicates identical keys while preserving order.
   */
  public initFromKeys(keys: string[]): void {
    const seen = new Set<string>();
    const validKeys: string[] = [];

    for (const key of keys) {
      const trimmed = key ? key.trim() : "";
      if (trimmed.length > 0 && !seen.has(trimmed)) {
        seen.add(trimmed);
        validKeys.push(trimmed);
      }
    }

    this.credentials = validKeys.map((key, idx) => ({
      id: `cred-${idx + 1}`,
      index: idx + 1,
      apiKey: key,
      state: "healthy" as CredentialHealthState,
      cooldownUntil: 0,
      failureMeta: undefined,
    }));
  }

  public size(): number {
    return this.credentials.length;
  }

  public getAllCredentials(): readonly CredentialEntry[] {
    return this.credentials;
  }

  /**
   * Evaluates active cooldowns and returns eligible credentials in deterministic priority order:
   * 1. Healthy credentials in index order (cred 1 -> cred 2 -> cred 3)
   * 2. Credentials whose cooldown has expired (recovered to healthy)
   * 3. If ALL credentials are in cooldown, returns cooldown credentials ordered by earliest expiry
   * Unhealthy credentials (401/403) are omitted unless no other credentials exist.
   */
  public getEligibleCredentials(): CredentialEntry[] {
    const now = Date.now();

    // First pass: recover expired cooldowns
    for (const cred of this.credentials) {
      if (cred.state === "cooldown" && now >= cred.cooldownUntil) {
        cred.state = "healthy";
        cred.cooldownUntil = 0;
      }
    }

    const healthy = this.credentials.filter((c) => c.state === "healthy");
    if (healthy.length > 0) {
      return [...healthy];
    }

    // Fallback: If all are in cooldown, pick credentials with earliest expiry
    const cooldown = this.credentials
      .filter((c) => c.state === "cooldown")
      .sort((a, b) => a.cooldownUntil - b.cooldownUntil);

    if (cooldown.length > 0) {
      return [...cooldown];
    }

    // If only unhealthy credentials remain, return empty (pool exhausted)
    return [];
  }

  /**
   * Records a failure on a credential and transitions its state.
   */
  public recordFailure(
    credentialId: string,
    classification: FailureClassification,
    meta?: {
      status?: number;
      code?: string;
      reason?: string;
      retryAfterMs?: number;
    }
  ): void {
    const cred = this.credentials.find((c) => c.id === credentialId);
    if (!cred) return;

    const now = Date.now();
    const currentFailures = (cred.failureMeta?.consecutiveFailures ?? 0) + 1;

    cred.failureMeta = {
      lastFailureAt: now,
      lastFailureStatus: meta?.status,
      lastFailureCode: meta?.code,
      lastFailureReason: meta?.reason,
      consecutiveFailures: currentFailures,
    };

    switch (classification) {
      case "rate_limit": {
        // Quota / 429: temporary cooldown
        const duration = meta?.retryAfterMs && meta.retryAfterMs > 0
          ? meta.retryAfterMs
          : this.cooldownMs429;
        cred.state = "cooldown";
        cred.cooldownUntil = now + duration;
        break;
      }

      case "transient_server": {
        // 5xx / timeout / network: temporary short cooldown
        cred.state = "cooldown";
        cred.cooldownUntil = now + this.cooldownMsServerErr;
        break;
      }

      case "auth_error": {
        // 401 / 403: mark unhealthy so future requests skip it
        cred.state = "unhealthy";
        cred.cooldownUntil = now + this.unhealthyCooldownMs;
        break;
      }

      default:
        // Do not alter state for bad_request, model_not_found, or client_abort
        break;
    }
  }

  /**
   * Records a successful request on a credential, restoring it to healthy state.
   */
  public recordSuccess(credentialId: string): void {
    const cred = this.credentials.find((c) => c.id === credentialId);
    if (!cred) return;

    cred.state = "healthy";
    cred.cooldownUntil = 0;
    if (cred.failureMeta) {
      cred.failureMeta.consecutiveFailures = 0;
    }
  }

  /**
   * Resets all credentials to healthy state with zero cooldown (useful for tests).
   */
  public reset(): void {
    for (const cred of this.credentials) {
      cred.state = "healthy";
      cred.cooldownUntil = 0;
      cred.failureMeta = undefined;
    }
  }
}

// Module-level pool singleton
let globalPoolInstance: GeminiCredentialPool | null = null;

export function getCredentialPool(initialKeys?: string[]): GeminiCredentialPool {
  if (!globalPoolInstance) {
    globalPoolInstance = new GeminiCredentialPool({ keys: initialKeys });
  } else if (initialKeys && initialKeys.length > 0 && globalPoolInstance.size() === 0) {
    globalPoolInstance.initFromKeys(initialKeys);
  }
  return globalPoolInstance;
}

export function setCredentialPoolForTesting(pool: GeminiCredentialPool | null): void {
  globalPoolInstance = pool;
}
