/**
 * Runs the labelled benchmark through a deployed SecondLook API, with the AI on.
 *   npx tsx scripts/eval-live.ts            (BASE=https://… to target another deployment)
 * Requests are spaced out to stay inside the API's per-minute rate limit.
 */
import { GENUINE, SCAMS } from "../src/lib/analysis/benchmark-data";

const BASE = process.env.BASE ?? "https://secondlook-six.vercel.app";
const GAP_MS = Number(process.env.GAP_MS ?? "7000");

type Row = { label: "scam" | "genuine"; verdict: string; score: number; ai: boolean; text: string };

async function check(text: string): Promise<{ verdict: string; score: number; ai: boolean }> {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const r = await fetch(`${BASE}/api/analyze`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind: "text", text, language: "en" }),
      signal: AbortSignal.timeout(60_000),
    }).catch(() => null);
    if (!r) {
      // Network hiccup on the client side; try again.
      await new Promise((res) => setTimeout(res, 5_000));
      continue;
    }
    if (r.status === 429) {
      await new Promise((res) => setTimeout(res, 15_000));
      continue;
    }
    const b = (await r.json()) as { verdict: string; score: number; ai: { used: boolean } };
    return { verdict: b.verdict, score: b.score, ai: b.ai.used };
  }
  throw new Error("rate limited");
}

async function main() {
  const rows: Row[] = [];
  const all = [...SCAMS.map((t) => ["scam", t] as const), ...GENUINE.map((t) => ["genuine", t] as const)];
  for (const [label, text] of all) {
    const r = await check(text);
    rows.push({ label, text, ...r });
    console.log(`${label.padEnd(7)} ${r.verdict.padEnd(10)} ${String(r.score).padStart(3)} ai=${r.ai}  ${text.slice(0, 70)}`);
    await new Promise((res) => setTimeout(res, GAP_MS));
  }
  const scams = rows.filter((r) => r.label === "scam");
  const genuine = rows.filter((r) => r.label === "genuine");
  console.log(
    `\nAI used on ${rows.filter((r) => r.ai).length}/${rows.length}. ` +
      `Scams flagged ${scams.filter((r) => r.verdict !== "safe").length}/${scams.length} ` +
      `(${scams.filter((r) => r.verdict === "dangerous").length} dangerous). ` +
      `Genuine flagged dangerous ${genuine.filter((r) => r.verdict === "dangerous").length}/${genuine.length}, ` +
      `suspicious ${genuine.filter((r) => r.verdict === "suspicious").length}/${genuine.length}.`,
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
