// In-memory rate limiter: max `limit` hits per `windowMs`; going over blocks the key for `blockMs`.
// shortcut: memory is per server instance (each Vercel instance counts on its own, a restart resets it),
// move to Redis/Upstash if attacks become real.
const buckets = new Map();

export function rateLimit(key, { limit = 5, windowMs = 60_000, blockMs = 15 * 60_000, now = Date.now() } = {}) {
  let b = buckets.get(key);
  if (b?.blockedUntil > now) return { ok: false, retryAfter: Math.ceil((b.blockedUntil - now) / 1000) };
  if (!b || now - b.start >= windowMs || b.blockedUntil) b = { start: now, count: 0 };
  b.count += 1;
  if (b.count > limit) b.blockedUntil = now + blockMs;
  buckets.set(key, b);
  if (buckets.size > 10_000) for (const [k, v] of buckets) if (now - v.start > windowMs && !(v.blockedUntil > now)) buckets.delete(k);
  return b.blockedUntil ? { ok: false, retryAfter: Math.ceil(blockMs / 1000) } : { ok: true };
}
