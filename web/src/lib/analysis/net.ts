import "server-only";
import { lookup as dnsLookup } from "node:dns";
import http from "node:http";
import https from "node:https";
import { BlockList, isIP, type LookupFunction } from "node:net";

/**
 * Network lookups for link analysis. Every outbound request made on behalf of
 * user input goes through the SSRF guard below.
 */

const blocked = new BlockList();
for (const [net, prefix] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16],
  ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.88.99.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15],
  ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4],
] as const) {
  blocked.addSubnet(net, prefix, "ipv4");
}
for (const [net, prefix] of [
  ["::", 96], ["::1", 128], ["2002::", 16], ["fc00::", 7], ["fe80::", 10], ["ff00::", 8], ["64:ff9b::", 96], ["2001:db8::", 32],
] as const) {
  blocked.addSubnet(net, prefix, "ipv6");
}

export function isPublicAddress(address: string): boolean {
  const family = isIP(address);
  if (family === 0) return false;
  if (family === 6) {
    const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(address);
    if (mapped) return isPublicAddress(mapped[1]);
    return !blocked.check(address, "ipv6");
  }
  return !blocked.check(address, "ipv4");
}

export class BlockedDestinationError extends Error {
  constructor(host: string) {
    super(`Refusing to connect to non-public address for ${host}`);
    this.name = "BlockedDestinationError";
  }
}

/**
 * DNS lookup that refuses private, loopback and link-local results. Because it
 * runs inside the socket connect, DNS rebinding between check and use is not possible.
 */
export const safeLookup: LookupFunction = (hostname, options, callback) => {
  dnsLookup(hostname, { ...options, all: true }, (err, addresses) => {
    if (err) return callback(err, "", 4);
    const list = Array.isArray(addresses) ? addresses : [];
    if (list.length === 0 || list.some((a) => !isPublicAddress(a.address))) {
      return callback(new BlockedDestinationError(hostname), "", 4);
    }
    if (options.all) return (callback as unknown as (e: null, a: typeof list) => void)(null, list);
    return callback(null, list[0].address, list[0].family);
  });
};

export interface RedirectResult {
  finalUrl: string;
  chain: string[];
  blocked?: boolean;
}

const MAX_REDIRECTS = 5;
const HOP_TIMEOUT_MS = 3000;
/** Budget for the whole redirect chain, so a slow chain cannot hold the request open. */
const CHAIN_BUDGET_MS = 8000;

function headOnce(url: URL): Promise<{ status: number; location?: string }> {
  return new Promise((resolve, reject) => {
    const client = url.protocol === "https:" ? https : http;
    const req = client.request(
      url,
      {
        method: "HEAD",
        lookup: safeLookup,
        timeout: HOP_TIMEOUT_MS,
        headers: { "user-agent": "SecondLookLinkCheck/1.0 (+scam-safety; HEAD only)" },
      },
      (res) => {
        res.resume();
        const location = res.headers.location;
        resolve({ status: res.statusCode ?? 0, location: typeof location === "string" ? location : undefined });
      },
    );
    // Socket "timeout" only fires when idle; this hard timer also stops servers that trickle bytes.
    const timer = setTimeout(() => req.destroy(new Error("timeout")), HOP_TIMEOUT_MS);
    req.on("timeout", () => req.destroy(new Error("timeout")));
    req.on("error", reject);
    req.on("close", () => clearTimeout(timer));
    req.end();
  });
}

/** Follows redirects with HEAD requests only, re-validating every hop. */
export async function resolveRedirects(start: URL): Promise<RedirectResult> {
  const chain: string[] = [];
  let current = start;
  const deadline = Date.now() + CHAIN_BUDGET_MS;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    if (Date.now() > deadline) break;
    if (current.protocol !== "http:" && current.protocol !== "https:") break;
    if (current.port && current.port !== "80" && current.port !== "443") {
      return { finalUrl: current.href, chain, blocked: true };
    }
    if (isIP(current.hostname.replace(/^\[|\]$/g, "")) && !isPublicAddress(current.hostname.replace(/^\[|\]$/g, ""))) {
      return { finalUrl: current.href, chain, blocked: true };
    }
    let res: { status: number; location?: string };
    try {
      res = await headOnce(current);
    } catch (err) {
      if (err instanceof BlockedDestinationError) return { finalUrl: current.href, chain, blocked: true };
      break;
    }
    if (res.status >= 300 && res.status < 400 && res.location) {
      const next = new URL(res.location, current);
      chain.push(next.href);
      current = next;
      continue;
    }
    break;
  }
  return { finalUrl: current.href, chain };
}

interface RdapEvent {
  eventAction?: string;
  eventDate?: string;
}

/** Domain age from public RDAP (no key needed). Returns undefined if unknown. */
export async function domainAgeDays(domain: string, now = Date.now()): Promise<number | undefined> {
  if (!/^[a-z0-9.-]{3,253}$/i.test(domain)) return undefined;
  try {
    const res = await fetch(`https://rdap.org/domain/${encodeURIComponent(domain)}`, {
      headers: { accept: "application/rdap+json" },
      signal: AbortSignal.timeout(2500),
      redirect: "follow",
    });
    if (!res.ok) return undefined;
    const body = (await res.json()) as { events?: RdapEvent[] };
    const reg = body.events?.find((e) => e.eventAction === "registration")?.eventDate;
    if (!reg) return undefined;
    const ms = now - Date.parse(reg);
    return Number.isFinite(ms) && ms >= 0 ? Math.floor(ms / 86_400_000) : undefined;
  } catch {
    return undefined;
  }
}

/** Google Safe Browsing v4 lookup. Skipped (empty result) when no key is set. */
export async function safeBrowsingMatches(urls: string[], apiKey: string | undefined): Promise<Set<string>> {
  if (!apiKey || urls.length === 0) return new Set();
  try {
    const res = await fetch(
      `https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        signal: AbortSignal.timeout(2500),
        body: JSON.stringify({
          client: { clientId: "secondlook", clientVersion: "1.0.0" },
          threatInfo: {
            threatTypes: ["MALWARE", "SOCIAL_ENGINEERING", "UNWANTED_SOFTWARE", "POTENTIALLY_HARMFUL_APPLICATION"],
            platformTypes: ["ANY_PLATFORM"],
            threatEntryTypes: ["URL"],
            threatEntries: urls.map((url) => ({ url })),
          },
        }),
      },
    );
    if (!res.ok) return new Set();
    const body = (await res.json()) as { matches?: { threat?: { url?: string } }[] };
    return new Set((body.matches ?? []).map((m) => m.threat?.url).filter((u): u is string => !!u));
  } catch {
    return new Set();
  }
}

export interface LinkNetwork {
  resolveRedirects(url: URL): Promise<RedirectResult>;
  domainAgeDays(domain: string): Promise<number | undefined>;
  safeBrowsing(urls: string[]): Promise<Set<string>>;
}

export function createLinkNetwork(safeBrowsingKey: string | undefined): LinkNetwork {
  return {
    resolveRedirects,
    domainAgeDays: (d) => domainAgeDays(d),
    safeBrowsing: (urls) => safeBrowsingMatches(urls, safeBrowsingKey),
  };
}
