/**
 * Small in-memory rate limiter (fixed window per key).
 *
 * It lives inside the one Node server process, so it resets when the server restarts
 * and is not shared between several servers. That is enough for one restaurant site;
 * the database keeps its own limits for calls that skip the website.
 */
type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();
const MAX_KEYS = 50_000;

function sweep(now: number) {
  for (const [key, b] of buckets) if (b.resetAt <= now) buckets.delete(key);
}

/** Count one hit for `key`. Returns true while the key is within `limit` hits per `windowMs`. */
export function hit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  if (buckets.size > MAX_KEYS) sweep(now);
  const b = buckets.get(key);
  if (!b || b.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  b.count++;
  return b.count <= limit;
}

/** True when `key` has already used up `limit` hits, without counting a new one. */
export function isBlocked(key: string, limit: number): boolean {
  const b = buckets.get(key);
  return Boolean(b && b.resetAt > Date.now() && b.count >= limit);
}

/** Forget a key (for example after a successful login). */
export function reset(key: string) {
  buckets.delete(key);
}

/** The caller's IP address, or a fixed value when the server can't tell. */
export function clientIp(getAddress: () => string): string {
  try {
    return getAddress() || 'unknown';
  } catch {
    return 'unknown';
  }
}
