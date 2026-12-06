import type { LinkNetwork } from "./net";
import type { LinkReport, Signal } from "./schema";
import { analyzeUrlStatic, normalizeUrl } from "./url";

const NEW_DOMAIN_DAYS = 30;
const YOUNG_DOMAIN_DAYS = 180;

/** Full link analysis: static checks, redirect unrolling, domain age, Safe Browsing. */
export async function analyzeLink(input: string, net: LinkNetwork): Promise<LinkReport> {
  const url = normalizeUrl(input);
  if (!url) {
    return {
      input,
      redirects: [],
      signals: [
        {
          id: "link-invalid",
          source: "link",
          severity: "low",
          tactic: "suspicious_link",
          title: "Not a normal web link",
          detail: "SecondLook only opens http and https links. Other link types can launch apps or files.",
        },
      ],
    };
  }

  const first = analyzeUrlStatic(url);
  const signals: Signal[] = [...first.signals];
  let final = first;
  let redirects: string[] = [];

  if (!first.official) {
    const hop = await net.resolveRedirects(url);
    redirects = hop.chain;
    if (hop.blocked) {
      signals.push({
        id: "link-private",
        source: "link",
        severity: "high",
        tactic: "suspicious_link",
        floor: 70,
        title: "Link points into a private network",
        detail: "This link tries to reach an internal or local address. SecondLook did not open it.",
      });
    }
    const finalUrl = normalizeUrl(hop.finalUrl);
    if (finalUrl && finalUrl.hostname !== url.hostname) {
      final = analyzeUrlStatic(finalUrl);
      signals.push({
        id: "link-redirect",
        source: "link",
        severity: final.official ? "info" : "medium",
        tactic: "suspicious_link",
        title: `Actually leads to ${final.displayHost}`,
        detail: `The link passes through ${redirects.length} redirect${redirects.length === 1 ? "" : "s"} and ends at ${final.displayHost}.`,
      });
      // Findings about the destination matter more than the wrapper.
      signals.push(...final.signals.filter((s) => !first.signals.some((f) => f.title === s.title)));
    }
  }

  const [ageDays, sbHits] = await Promise.all([
    final.official || !final.registrableDomain ? Promise.resolve(undefined) : net.domainAgeDays(final.registrableDomain),
    net.safeBrowsing(Array.from(new Set([url.href, final.url.href]))),
  ]);

  if (sbHits.size > 0) {
    signals.push({
      id: "link-safebrowsing",
      source: "link",
      severity: "critical",
      tactic: "suspicious_link",
      floor: 95,
      title: "Listed by Google Safe Browsing",
      detail: "Google has flagged this site as dangerous (phishing or malware). Do not open it.",
    });
  }

  if (ageDays !== undefined) {
    if (ageDays < NEW_DOMAIN_DAYS) {
      signals.push({
        id: "link-new-domain",
        source: "link",
        severity: "high",
        tactic: "suspicious_link",
        floor: 70,
        title: `Website created ${ageDays === 0 ? "today" : `${ageDays} day${ageDays === 1 ? "" : "s"} ago`}`,
        detail: "Scam sites are usually days old. Real banks and shops have had their websites for years.",
      });
    } else if (ageDays < YOUNG_DOMAIN_DAYS) {
      signals.push({
        id: "link-young-domain",
        source: "link",
        severity: "medium",
        tactic: "suspicious_link",
        title: `Website is only ${Math.round(ageDays / 30)} months old`,
        detail: "Young websites are not always scams, but be careful with payments or logins.",
      });
    }
  }

  return {
    input,
    finalUrl: final.url.href,
    hostname: final.displayHost,
    registrableDomain: final.registrableDomain,
    official: final.official,
    ageDays,
    redirects,
    signals,
  };
}
