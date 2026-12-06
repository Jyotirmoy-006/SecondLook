import { describe, expect, it } from "vitest";
import { buildChecklist, draftComplaint } from "./recovery";

describe("buildChecklist", () => {
  it("puts the most urgent steps first", () => {
    const steps = buildChecklist(["paid"]);
    expect(steps[0].id).toBe("call1930");
    const order = steps.map((s) => s.when);
    expect(order).toEqual([...order].sort((a, b) => ["now", "today", "week"].indexOf(a) - ["now", "today", "week"].indexOf(b)));
  });

  it("merges losses without duplicates", () => {
    const steps = buildChecklist(["paid", "otp", "app"]);
    const ids = steps.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain("airplane");
    expect(ids).toContain("changePasswords");
  });

  it("keeps the calm advice only when the user just clicked", () => {
    expect(buildChecklist(["clicked"]).map((s) => s.id)).toContain("watch");
    expect(buildChecklist(["clicked", "paid"]).map((s) => s.id)).not.toContain("watch");
  });

  it("returns nothing when nothing is selected", () => {
    expect(buildChecklist([])).toEqual([]);
  });
});

describe("draftComplaint", () => {
  it("fills in the user's details", () => {
    const text = draftComplaint({ name: "Lakshmi", losses: ["paid"], amount: "4,999", when: "5 Dec, 7 pm", reference: "UTR 1234", scammer: "fraud@ybl", story: "They said my power would be cut." });
    expect(text).toContain("I, Lakshmi");
    expect(text).toContain("Rs 4,999");
    expect(text).toContain("fraud@ybl");
    expect(text).toContain("power would be cut");
  });

  it("leaves clear placeholders and strips control characters", () => {
    const text = draftComplaint({ name: "A\u0007B", losses: [], amount: "", when: "", reference: "", scammer: "", story: "" });
    expect(text).toContain("[transaction ID / UTR]");
    expect(text).not.toMatch(/\u0007/);
  });
});
