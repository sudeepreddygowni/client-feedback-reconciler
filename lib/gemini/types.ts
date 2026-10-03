/**
 * Types for the Multi-Key Gemini Credential Pool and Automatic Failover System.
 * 
 * Server-only abstractions. Credentials and API keys must NEVER be exposed
 * to the client or leaked into telemetry logs.
 */

export type CredentialHealthState = "healthy" | "cooldown" | "unhealthy";

export type FailureClassification =
  | "rate_limit"       // HTTP 429 or quota exceeded
  | "transient_server" // HTTP 500, 502, 503, 504, network reset, timeout
  | "auth_error"        // HTTP 401, 403 (invalid key or permission)
  | "model_not_found"   // HTTP 404 (model ID not found or deprecated)
  | "bad_request"       // HTTP 400 (malformed request body)
  | "client_abort"      // Request aborted by client signal
  | "unknown";

export interface CredentialFailureMeta {
  lastFailureAt: number;
  lastFailureStatus?: number;
  lastFailureCode?: string;
  lastFailureReason?: string;
  consecutiveFailures: number;
}

export interface CredentialEntry {
  id: string; // e.g. "cred-1", "cred-2"
  index: number; // 1-based index matching GEMINI_API_KEY_N
  apiKey: string; // Server-side only secret
  state: CredentialHealthState;
  cooldownUntil: number; // Timestamp in ms
  failureMeta?: CredentialFailureMeta;
}

export interface CredentialPoolConfig {
  keys: string[];
  cooldownMs429?: number;       // Default: 60,000 ms (1 minute)
  cooldownMsServerErr?: number;  // Default: 15,000 ms (15 seconds)
  unhealthyCooldownMs?: number;  // Default: 3,600,000 ms (1 hour)
}

export interface PoolAttemptLogEvent {
  requestId: string;
  credentialId: string;
  credentialIndex: number;
  model: string;
  attempt: number;
  reason?: string;
  action: "start" | "success" | "failover" | "deprioritized" | "budget_exhausted" | "exhausted";
  durationMs?: number;
  status?: number | string;
}
