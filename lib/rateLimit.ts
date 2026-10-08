/**
 * Lightweight, in-memory sliding-window rate limiter for the MVP.
 * Prevents rapid bursts or runaway loops from consuming the Gemini API quota.
 * 
 * Note: For production deployments spanning multiple serverless instances,
 * an edge-level rate limiter (e.g. Cloudflare WAF, Vercel Edge Middleware with Upstash/KV)
 * is recommended.
 */

interface RateLimitRecord {
  timestamps: number[];
}

const rateLimitMap = new Map<string, RateLimitRecord>();

const WINDOW_MS = 60_000; // 1 minute window
const MAX_REQUESTS_PER_WINDOW = 15; // 15 requests/min per IP (comfortably under the 20 RPM upstream ceiling)

// Prune entries older than WINDOW_MS every 5 minutes to prevent memory leaks
let lastCleanup = Date.now();
const CLEANUP_INTERVAL_MS = 300_000;

function cleanupStaleRecords(): void {
  const now = Date.now();
  if (now - lastCleanup < CLEANUP_INTERVAL_MS) return;
  lastCleanup = now;

  for (const [ip, record] of rateLimitMap.entries()) {
    record.timestamps = record.timestamps.filter((t) => now - t < WINDOW_MS);
    if (record.timestamps.length === 0) {
      rateLimitMap.delete(ip);
    }
  }
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfter: number; // in seconds
}

export function checkRateLimit(ip: string, namespace?: string): RateLimitResult {
  cleanupStaleRecords();

  const key = namespace ? `${namespace}:${ip}` : ip;
  const now = Date.now();
  let record = rateLimitMap.get(key);

  if (!record) {
    record = { timestamps: [] };
    rateLimitMap.set(key, record);
  }

  // Filter timestamps within the current sliding window
  record.timestamps = record.timestamps.filter((t) => now - t < WINDOW_MS);

  if (record.timestamps.length >= MAX_REQUESTS_PER_WINDOW) {
    const oldestInWindow = record.timestamps[0];
    const retryAfterMs = WINDOW_MS - (now - oldestInWindow);
    const retryAfter = Math.max(1, Math.ceil(retryAfterMs / 1000));

    return {
      allowed: false,
      remaining: 0,
      retryAfter,
    };
  }

  record.timestamps.push(now);

  return {
    allowed: true,
    remaining: MAX_REQUESTS_PER_WINDOW - record.timestamps.length,
    retryAfter: 0,
  };
}
