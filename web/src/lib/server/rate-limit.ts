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

/**
 * Client IP as seen by the hosting proxy. Vercel overwrites x-real-ip and
 * x-forwarded-for, so they can be trusted there; behind another host, put a
 * proxy in front that does the same. IPv6 clients are keyed by their /64,
 * because one user usually controls a whole /64.
 */
export function clientKey(headers: Headers): string {
  const ip = headers.get("x-real-ip")?.trim() || headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (!ip) return "unknown";
  return ip.includes(":") ? ipv6Prefix64(ip) : ip;
}

function ipv6Prefix64(ip: string): string {
  const bare = ip.replace(/^\[|\]$/g, "").split("%")[0].toLowerCase();
  const [head, tail = ""] = bare.split("::");
  const left = head ? head.split(":") : [];
  const right = bare.includes("::") && tail ? tail.split(":") : [];
  const groups = bare.includes("::") ? [...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill("0"), ...right] : left;
  return `${groups.slice(0, 4).map((g) => g || "0").join(":")}::/64`;
}
