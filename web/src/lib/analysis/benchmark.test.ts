import { describe, expect, it } from "vitest";
import { analyzeContent } from "./engine";
import { GENUINE, SCAMS } from "./benchmark-data";
import type { LinkNetwork } from "./net";

/**
 * Accuracy benchmark for the code-only path (no AI, no network), i.e. the
 * worst case when Gemini is unavailable. Messages are written in the style of
 * real Indian scam and genuine SMS/WhatsApp texts. A scam counts as caught when
 * it is flagged "suspicious" or "dangerous"; a genuine message counts as a false
 * alarm only when flagged "dangerous".
 */
const offline: LinkNetwork = {
  resolveRedirects: async (u) => ({ finalUrl: u.href, chain: [] }),
  domainAgeDays: async () => undefined,
  safeBrowsing: async () => new Set(),
};

async function verdictOf(text: string) {
  return (await analyzeContent({ kind: "text", text, language: "en" }, { net: offline })).verdict;
}

describe("offline accuracy benchmark", () => {
  it("catches scams and rarely raises false alarms without the AI", async () => {
    const scamVerdicts = await Promise.all(SCAMS.map(verdictOf));
    const genuineVerdicts = await Promise.all(GENUINE.map(verdictOf));
    const caught = scamVerdicts.filter((v) => v !== "safe").length;
    const dangerous = scamVerdicts.filter((v) => v === "dangerous").length;
    const falseAlarms = genuineVerdicts.filter((v) => v === "dangerous").length;
    const flaggedGenuine = genuineVerdicts.filter((v) => v !== "safe").length;
    console.info(
      `benchmark: scams caught ${caught}/${SCAMS.length} (${dangerous} as dangerous); ` +
        `genuine flagged dangerous ${falseAlarms}/${GENUINE.length}, suspicious-or-worse ${flaggedGenuine}/${GENUINE.length}`,
    );
    const missed = SCAMS.filter((_, i) => scamVerdicts[i] === "safe");
    const alarms = GENUINE.filter((_, i) => genuineVerdicts[i] === "dangerous");
    expect(missed, "scams rated safe").toEqual([]);
    expect(alarms, "genuine messages rated dangerous").toEqual([]);
  });
});
