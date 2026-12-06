import { describe, expect, it } from "vitest";
import type { Signal } from "./schema";
import { fuse, ruleScore, verdictFor } from "./score";

const sig = (p: Partial<Signal>): Signal => ({ id: "x", source: "rules", severity: "medium", title: p.title ?? Math.random().toString(), detail: "", ...p });

describe("fusion", () => {
  it("maps scores to bands", () => {
    expect(verdictFor(10)).toBe("safe");
    expect(verdictFor(35)).toBe("suspicious");
    expect(verdictFor(70)).toBe("dangerous");
  });

  it("combines evidence with noisy-OR and never exceeds 100", () => {
    const many = Array.from({ length: 30 }, (_, i) => sig({ severity: "critical", title: `t${i}` }));
    expect(ruleScore(many)).toBeLessThanOrEqual(100);
    expect(ruleScore([sig({ severity: "medium" })])).toBe(20);
  });

  it("counts the same finding only once", () => {
    expect(ruleScore([sig({ title: "same" }), sig({ title: "same" })])).toBe(20);
  });

  it("does not let the AI lower a hard floor", () => {
    const r = fuse({ signals: [sig({ severity: "critical", floor: 85 })], aiScore: 0 });
    expect(r.score).toBe(85);
    expect(r.verdict).toBe("dangerous");
  });

  it("lets the AI raise a score when rules miss a new scam", () => {
    expect(fuse({ signals: [], aiScore: 92 }).verdict).toBe("dangerous");
  });

  it("limits how much the AI can lower soft rule evidence", () => {
    const signals = [sig({ severity: "high", title: "a" }), sig({ severity: "medium", title: "b" })];
    const rules = ruleScore(signals);
    expect(fuse({ signals, aiScore: 0 }).score).toBe(Math.round(0.85 * rules));
  });

  it("uses rules alone when the AI is unavailable", () => {
    expect(fuse({ signals: [sig({ severity: "high" })] }).score).toBe(35);
  });

  it("reduces the score for trust signals", () => {
    const base = [sig({ severity: "high", title: "a" })];
    expect(ruleScore([...base, sig({ severity: "info", trust: true })])).toBeLessThan(ruleScore(base));
  });
});
