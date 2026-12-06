import { describe, expect, it } from "vitest";
import type { Highlight } from "../analysis/schema";
import { buildSegments } from "./segments";

const h = (start: number, end: number, tactic: Highlight["tactic"], reason: string = tactic): Highlight => ({ start, end, tactic, reason, source: "rules" });

describe("buildSegments", () => {
  it("reassembles the original text exactly", () => {
    const text = "Act now: share OTP at bit.ly/x";
    const { segments } = buildSegments(text, [h(0, 7, "urgency"), h(9, 18, "credential_theft"), h(22, 30, "suspicious_link")]);
    expect(segments.map((s) => s.text).join("")).toBe(text);
  });

  it("flattens overlapping highlights and picks the most serious tactic", () => {
    const text = "urgent share OTP";
    const { segments, notes } = buildSegments(text, [h(0, 16, "urgency"), h(7, 16, "credential_theft")]);
    expect(notes).toHaveLength(2);
    const overlap = segments.find((s) => s.text === "share OTP");
    expect(overlap?.tactic).toBe("credential_theft");
    expect(overlap?.notes).toEqual([1, 2]);
    expect(overlap?.endsNotes).toEqual([1, 2]);
  });

  it("numbers repeated findings once", () => {
    const { notes } = buildSegments("now now", [h(0, 3, "urgency", "Rush"), h(4, 7, "urgency", "Rush")]);
    expect(notes).toHaveLength(1);
  });

  it("drops out-of-range highlights", () => {
    const { segments } = buildSegments("abc", [h(1, 10, "fear"), h(2, 1, "fear")]);
    expect(segments).toEqual([{ text: "abc", start: 0, tactic: undefined, notes: [], endsNotes: [] }]);
  });

  it("keeps markup-like text as plain text", () => {
    const text = "<img src=x onerror=alert(1)>";
    const { segments } = buildSegments(text, [h(0, 4, "fear")]);
    expect(segments.map((s) => s.text).join("")).toBe(text);
  });
});
