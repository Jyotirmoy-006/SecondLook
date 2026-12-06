/**
 * One-shot evaluation on the held-out set (written independently of the rules).
 * Reports rules-only results locally and AI-on results from the live API.
 *   npx tsx scripts/eval-heldout.ts            (SKIP_LIVE=1 for rules only)
 */
import { analyzeContent } from "../src/lib/analysis/engine";
import { HELDOUT_GENUINE, HELDOUT_SCAMS } from "../src/lib/analysis/heldout-data";
import type { LinkNetwork } from "../src/lib/analysis/net";

const BASE = process.env.BASE ?? "https://secondlook-six.vercel.app";
const offline: LinkNetwork = {
  resolveRedirects: async (u) => ({ finalUrl: u.href, chain: [] }),
  domainAgeDays: async () => undefined,
  safeBrowsing: async () => new Set(),
};

async function live(text: string): Promise<{ verdict: string; ai: boolean }> {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const r = await fetch(`${BASE}/api/analyze`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind: "text", text, language: "en" }),
      signal: AbortSignal.timeout(60_000),
    }).catch(() => null);
    if (!r || r.status === 429) {
      await new Promise((res) => setTimeout(res, 15_000));
      continue;
    }
    const b = (await r.json()) as { verdict: string; ai: { used: boolean } };
    return { verdict: b.verdict, ai: b.ai.used };
  }
  throw new Error("live API unavailable");
}

function summary(name: string, scams: string[], genuine: string[]) {
  const flagged = scams.filter((v) => v !== "safe").length;
  const fa = genuine.filter((v) => v === "dangerous").length;
  const sus = genuine.filter((v) => v === "suspicious").length;
  console.log(`${name}: scams flagged ${flagged}/${scams.length}; genuine marked dangerous ${fa}/${genuine.length}, suspicious ${sus}/${genuine.length}`);
}

async function main() {
  const verdict = async (t: string) => (await analyzeContent({ kind: "text", text: t, language: "en" }, { net: offline })).verdict;
  const rs = await Promise.all(HELDOUT_SCAMS.map(verdict));
  const rg = await Promise.all(HELDOUT_GENUINE.map(verdict));
  HELDOUT_SCAMS.forEach((t, i) => rs[i] === "safe" && console.log(`  rules missed: ${t.slice(0, 90)}`));
  HELDOUT_GENUINE.forEach((t, i) => rg[i] !== "safe" && console.log(`  rules flagged genuine (${rg[i]}): ${t.slice(0, 90)}`));
  summary("Rules only", rs, rg);
  if (process.env.SKIP_LIVE) return;

  const ls: string[] = [];
  const lg: string[] = [];
  let aiUsed = 0;
  for (const [list, out, label] of [[HELDOUT_SCAMS, ls, "scam"], [HELDOUT_GENUINE, lg, "genuine"]] as const) {
    for (const t of list) {
      const r = await live(t);
      out.push(r.verdict);
      if (r.ai) aiUsed += 1;
      if ((label === "scam" && r.verdict === "safe") || (label === "genuine" && r.verdict !== "safe")) {
        console.log(`  live ${label} -> ${r.verdict}: ${t.slice(0, 90)}`);
      }
      await new Promise((res) => setTimeout(res, 6500));
    }
  }
  summary(`Live, AI on (${aiUsed}/${ls.length + lg.length} used AI)`, ls, lg);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
