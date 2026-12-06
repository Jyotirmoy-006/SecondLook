import { describe, expect, it } from "vitest";
import { parseUpiUri, upiSignals } from "./upi";

describe("parseUpiUri", () => {
  it("reads payee, name, amount and note", () => {
    expect(parseUpiUri("upi://pay?pa=9876543210@ybl&pn=SBI%20Refund&am=4999&tn=Cashback")).toEqual({
      payeeAddress: "9876543210@ybl",
      payeeName: "SBI Refund",
      amount: "4999",
      note: "Cashback",
    });
  });

  it.each(["https://example.com", "upi://pay?pn=NoAddress", "upi://pay?pa=<script>@x"])("rejects %s", (v) => {
    expect(parseUpiUri(v)).toBeNull();
  });
});

describe("upiSignals", () => {
  it("always explains that scanning sends money", () => {
    const s = upiSignals({ payeeAddress: "shop@okaxis", payeeName: "Ravi Stores" });
    expect(s[0].title).toContain("sends money");
    expect(s.some((x) => x.floor)).toBe(false);
  });

  it("raises a hard floor for refund / prize bait", () => {
    const s = upiSignals({ payeeAddress: "9876543210@ybl", payeeName: "Govt Refund Office", note: "claim refund" });
    expect(Math.max(...s.map((x) => x.floor ?? 0))).toBeGreaterThanOrEqual(85);
    expect(s.map((x) => x.id)).toContain("upi-personal");
  });
});
