/**
 * Fixed-window rate limiter kept in memory. On serverless each instance has
 * its own memory, so this protects the AI quota per instance; swap in a shared
 * store (e.g. Upstash Redis) behind the same interface for strict global limits.
 */
export interface RateLimiter {
  check(key: string, now?: number): { ok: boolean; retryAfterSec: number };
}

interface Window {
  start: number;
  count: number;
}

export function createRateLimiter(opts: { perMinute: number; perDay: number; maxKeys?: number }): RateLimiter {
  const minute = new Map<string, Window>();
  const day = new Map<string, Window>();
  const maxKeys = opts.maxKeys ?? 10_000;

  const hit = (store: Map<string, Window>, key: string, size: number, limit: number, now: number) => {
    let w = store.get(key);
    if (!w || now - w.start >= size) {
      if (store.size >= maxKeys) {
        const oldest = store.keys().next().value;
        if (oldest !== undefined) store.delete(oldest);
      }
      w = { start: now, count: 0 };
      store.set(key, w);
    }
    w.count += 1;
    return { ok: w.count <= limit, retryAfterSec: Math.ceil((w.start + size - now) / 1000) };
  };

  return {
    check(key, now = Date.now()) {
      const m = hit(minute, key, 60_000, opts.perMinute, now);
      if (!m.ok) return m;
      const d = hit(day, key, 86_400_000, opts.perDay, now);
      return d.ok ? { ok: true, retryAfterSec: 0 } : d;
    },
  };
}

/** Client IP as seen by the hosting proxy. Vercel sets x-real-ip / x-forwarded-for. */
export function clientKey(headers: Headers): string {
  const real = headers.get("x-real-ip")?.trim();
  if (real) return real;
  const fwd = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return fwd || "unknown";
}
