import { domainToUnicode } from "node:url";
import { parse } from "tldts";
import { BRANDS, OFFICIAL_DOMAINS, RISKY_TLDS, URL_SHORTENERS } from "./brands";
import { LIMITS, type Signal, type Span } from "./schema";

export interface FoundUrl {
  raw: string;
  span: Span;
}

/** Finds links in free text: full URLs, www. links and bare domains like sbi-kyc.in/x. */
export function extractUrls(text: string): FoundUrl[] {
  const pattern =
    /\b(?:https?:\/\/[^\s<>"'`]+|www\.[^\s<>"'`]+|(?:[\p{L}\p{N}](?:[\p{L}\p{N}-]{0,61}[\p{L}\p{N}])?\.)+[\p{L}]{2,24}(?:\/[^\s<>"'`]*)?)/giu;
  const found: FoundUrl[] = [];
  const seen = new Set<string>();
  for (const m of text.matchAll(pattern)) {
    const raw = m[0].replace(/[),.;:!?'"\]}>]+$/u, "");
    const parsed = parse(toUrlString(raw));
    // Bare words like "e.g" or "file.apk" are not domains.
    if (!parsed.isIp && (!parsed.domain || parsed.isIcann === false)) continue;
    const key = raw.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    found.push({ raw, span: { start: m.index, end: m.index + raw.length } });
    if (found.length >= LIMITS.maxLinksPerRequest) break;
  }
  return found;
}

function toUrlString(raw: string): string {
  return /^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `http://${raw}`;
}

/** Parses user input into a URL. Only http and https are accepted. */
export function normalizeUrl(input: string): URL | null {
  try {
    const url = new URL(toUrlString(input.trim()));
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (!url.hostname) return null;
    return url;
  } catch {
    return null;
  }
}

/** Maps visually confusable characters to the Latin letter they imitate. */
const CONFUSABLES: Record<string, string> = {
  а: "a", е: "e", о: "o", р: "p", с: "c", у: "y", х: "x", і: "i", ј: "j", ѕ: "s", ԁ: "d",
  ԛ: "q", ԝ: "w", һ: "h", ӏ: "l", ɡ: "g", α: "a", ο: "o", ν: "v", τ: "t", ι: "i", κ: "k",
  ρ: "p", ѵ: "v", "0": "o", "1": "l", "3": "e", "5": "s", "@": "a", "$": "s",
};

export function skeleton(label: string): string {
  return Array.from(label.normalize("NFKC").toLowerCase())
    .map((ch) => CONFUSABLES[ch] ?? ch)
    .join("")
    .replace(/rn/g, "m")
    .replace(/vv/g, "w")
    .replace(/[^a-z0-9]/g, "");
}

export function editDistance(a: string, b: string): number {
  if (a === b) return 0;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const temp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = temp;
    }
  }
  return prev[b.length];
}

/** Returns the brand name if the hostname belongs to a known official domain. */
export function officialBrandFor(hostname: string): string | undefined {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  for (const [domain, brand] of OFFICIAL_DOMAINS) {
    if (host === domain || host.endsWith(`.${domain}`)) return brand;
  }
  return undefined;
}

const SCRIPT_TESTS: [string, RegExp][] = [
  ["Latin", /\p{Script=Latin}/u],
  ["Cyrillic", /\p{Script=Cyrillic}/u],
  ["Greek", /\p{Script=Greek}/u],
  ["Armenian", /\p{Script=Armenian}/u],
];

function scriptsIn(label: string): string[] {
  return SCRIPT_TESTS.filter(([, re]) => re.test(label)).map(([name]) => name);
}

export interface StaticLinkAnalysis {
  url: URL;
  hostname: string;
  displayHost: string;
  registrableDomain?: string;
  official?: string;
  isShortener: boolean;
  signals: Signal[];
}

let counter = 0;
function sid(prefix: string): string {
  counter = (counter + 1) % 1_000_000;
  return `${prefix}-${counter}`;
}

/** Checks a URL without any network access. */
export function analyzeUrlStatic(url: URL): StaticLinkAnalysis {
  const hostname = url.hostname.toLowerCase();
  const displayHost = domainToUnicode(hostname) || hostname;
  const parsed = parse(url.href);
  const registrableDomain = parsed.domain ?? undefined;
  const signals: Signal[] = [];
  const add = (s: Omit<Signal, "id" | "source">) =>
    signals.push({ id: sid("link"), source: "link", tactic: "suspicious_link", ...s });

  const official = officialBrandFor(hostname);
  if (official) {
    signals.push({
      id: sid("link"),
      source: "link",
      severity: "info",
      trust: true,
      title: `Official ${official} domain`,
      detail: `${displayHost} belongs to ${official}. The link itself looks genuine, but still never share OTPs or PINs.`,
    });
  }

  if (parsed.isIp) {
    add({
      severity: "high",
      floor: 70,
      title: "Link points to a raw IP address",
      detail: "Real companies use their name in links. A bare number like 103.21.4.9 hides who runs the site.",
    });
  }

  if (url.username || url.password) {
    add({
      severity: "high",
      floor: 70,
      title: "Link hides its real destination with “@”",
      detail: `Everything before “@” is ignored by the browser. This link really goes to ${displayHost}.`,
    });
  }

  if (hostname.split(".").some((l) => l.startsWith("xn--"))) {
    const scripts = scriptsIn(displayHost);
    add({
      severity: scripts.length > 1 ? "critical" : "high",
      floor: scripts.length > 1 ? 85 : undefined,
      title: scripts.length > 1 ? "Domain mixes alphabets to imitate another" : "Domain uses non-Latin characters",
      detail:
        scripts.length > 1
          ? `“${displayHost}” mixes ${scripts.join(" and ")} letters that look identical to normal ones. This is a homograph attack.`
          : `“${displayHost}” is written with special characters that can look like a familiar name.`,
    });
  }

  if (url.protocol === "http:" && !parsed.isIp) {
    add({
      severity: "low",
      title: "Not a secure (https) link",
      detail: "Anything typed on this page can be read in transit. Banks always use https.",
    });
  }

  const isShortener = registrableDomain ? URL_SHORTENERS.has(registrableDomain) || URL_SHORTENERS.has(hostname) : false;
  if (isShortener) {
    add({
      severity: "medium",
      title: "Shortened link hides the destination",
      detail: "Short links are used to hide where you will land. SecondLook follows it to show the real site.",
    });
  }

  const tld = parsed.publicSuffix?.split(".").pop();
  if (!official && tld && RISKY_TLDS.has(tld)) {
    add({
      severity: "medium",
      title: `Cheap domain ending “.${tld}”`,
      detail: `“.${tld}” domains cost very little and are used heavily in phishing. Indian banks use .co.in, .com or .bank.in.`,
    });
  }

  if (!official && registrableDomain && parsed.domainWithoutSuffix) {
    const brandHit = findImpersonatedBrand(hostname, parsed.domainWithoutSuffix);
    if (brandHit) add(brandHit);
  }

  const subdomainDepth = parsed.subdomain ? parsed.subdomain.split(".").length : 0;
  if (subdomainDepth >= 3) {
    add({
      severity: "low",
      title: "Unusually long chain of sub-domains",
      detail: `The real owner is ${registrableDomain ?? displayHost}; the words in front of it are decoration.`,
    });
  }

  if (!official && /\.apk(?:$|[?#])/i.test(url.pathname + url.search)) {
    add({
      severity: "critical",
      tactic: "remote_access",
      floor: 85,
      title: "Link downloads an Android app (APK)",
      detail: "Apps from links can read your SMS and OTPs. Only install apps from the Play Store.",
    });
  }

  if (!official && /(?:login|log-in|signin|verify|kyc|update|secure|account|wallet|reward|refund|claim|bonus|blocked)/i.test(hostname + url.pathname)) {
    add({
      severity: "low",
      title: "Bait words in the link",
      detail: "Words like “verify”, “kyc” or “reward” in a link are common in phishing pages.",
    });
  }

  return { url, hostname, displayHost, registrableDomain, official, isShortener, signals };
}

function findImpersonatedBrand(
  hostname: string,
  domainLabel: string,
): Omit<Signal, "id" | "source"> | undefined {
  const tokens = hostname.split(/[^a-z0-9\p{L}]+/u).filter(Boolean);
  // Compare the whole label and each hyphen-separated part ("hdfcbamk-rewards").
  const candidates = [domainLabel, ...domainLabel.split("-").filter((p) => p.length >= 4 && p !== domainLabel)];

  for (const brand of BRANDS) {
    for (const officialDomain of brand.domains) {
      const officialLabel = officialDomain.split(".")[0];
      if (officialLabel.length < 4) continue;
      const officialSkeleton = skeleton(officialLabel);
      // Short names collide with real words (apple → apply), so they only match
      // on character swaps; longer names also tolerate typos.
      const tolerance = officialSkeleton.length >= 10 ? 2 : officialSkeleton.length >= 7 ? 1 : 0;
      const hit = candidates.some((c) => {
        const s = skeleton(c);
        const looksSame = s === officialSkeleton && c !== officialLabel;
        const distance = editDistance(s, officialSkeleton);
        return looksSame || (distance > 0 && distance <= tolerance);
      });
      if (hit) {
        return {
          severity: "critical",
          floor: 85,
          title: `Lookalike of ${brand.name}`,
          detail: `“${domainLabel}” is made to look like “${officialLabel}”, but it is a different website. ${brand.name}'s real site is ${brand.domains[0]}.`,
        };
      }
    }
    const keywordHit = brand.keywords.find((k) =>
      tokens.some((t) => {
        const s = skeleton(t);
        return k.length >= 5 ? s.includes(k) : s === k || s.startsWith(k) || s.endsWith(k);
      }),
    );
    if (keywordHit) {
      return {
        severity: "high",
        floor: 75,
        title: `Uses the name “${keywordHit.toUpperCase()}” but is not ${brand.name}`,
        detail: `This site is not owned by ${brand.name}. Their real website is ${brand.domains[0]}. Scammers put brand names in links to look official.`,
      };
    }
  }
  return undefined;
}
