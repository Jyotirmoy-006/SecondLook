import { describe, expect, it } from "vitest";
import { analyzeUrlStatic, editDistance, extractUrls, normalizeUrl, officialBrandFor, skeleton } from "./url";

const check = (raw: string) => analyzeUrlStatic(normalizeUrl(raw)!);
const titles = (raw: string) => check(raw).signals.map((s) => s.title);

describe("extractUrls", () => {
  it("finds full, www and bare-domain links", () => {
    const found = extractUrls("Visit https://a.example.com/x, or www.test.in and sbi-kyc.xyz/login now.");
    expect(found.map((f) => f.raw)).toEqual(["https://a.example.com/x", "www.test.in", "sbi-kyc.xyz/login"]);
  });

  it("ignores words that only look like domains", () => {
    expect(extractUrls("Rs.500 e.g. file.apk")).toEqual([]);
  });

  it("reports correct spans", () => {
    const text = "Go to bit.ly/abc now";
    const [f] = extractUrls(text);
    expect(text.slice(f.span.start, f.span.end)).toBe("bit.ly/abc");
  });
});

describe("normalizeUrl", () => {
  it("rejects non-web schemes", () => {
    expect(normalizeUrl("javascript:alert(1)")).toBeNull();
    expect(normalizeUrl("file:///etc/passwd")).toBeNull();
  });
});

describe("lookalike detection", () => {
  it("maps confusable characters to their Latin twin", () => {
    expect(skeleton("pаytm")).toBe("paytm"); // Cyrillic а
    expect(skeleton("arnazon")).toBe("amazon");
    expect(skeleton("hdfcbank")).toBe("hdfcbank");
    expect(skeleton("1c1c1bank")).toBe("lclclbank");
  });

  it("computes edit distance", () => {
    expect(editDistance("flipkart", "flipkort")).toBe(1);
    expect(editDistance("same", "same")).toBe(0);
  });

  it.each([
    ["https://flipkort.com/sale", "Lookalike of Flipkart"],
    ["https://arnazon.in/deal", "Lookalike of Amazon"],
    ["https://icicibamk.com", "Lookalike of ICICI Bank"],
    ["https://www.hdfcbamk-rewards.com/redeem", "Lookalike of HDFC Bank"],
  ])("flags %s", (url, title) => {
    expect(titles(url)).toContain(title);
  });

  it("flags a brand name inside a foreign domain", () => {
    expect(titles("https://sbi-kyc-update.xyz/login").some((t) => t.startsWith("Uses the name “SBI”"))).toBe(true);
  });

  it("flags homograph domains written with Cyrillic letters", () => {
    const s = check("https://pаypal.com"); // Cyrillic а
    expect(s.signals.some((x) => x.title.includes("mixes alphabets"))).toBe(true);
  });

  it("does not flag ordinary words that resemble short brands", () => {
    expect(titles("https://apply.example.org").some((t) => t.includes("Lookalike"))).toBe(false);
  });
});

describe("official domains", () => {
  it.each(["https://www.onlinesbi.sbi", "https://netbanking.hdfcbank.com/x", "https://pay.google.com", "https://www.incometax.gov.in"])(
    "trusts %s",
    (url) => {
      const s = check(url);
      expect(s.official).toBeDefined();
      expect(s.signals.every((x) => x.trust || x.severity === "low")).toBe(true);
    },
  );

  it("does not trust a domain that only ends with the same letters", () => {
    expect(officialBrandFor("fakehdfcbank.com")).toBeUndefined();
  });
});

describe("structural red flags", () => {
  it("flags raw IPs, @ tricks, shorteners, risky TLDs and APKs", () => {
    expect(titles("http://103.21.4.9/login")).toContain("Link points to a raw IP address");
    expect(titles("https://www.sbi.co.in@evil.top/")).toContain("Link hides its real destination with “@”");
    expect(titles("https://bit.ly/3xYz")).toContain("Shortened link hides the destination");
    expect(titles("https://prize-claim.top")).toContain("Cheap domain ending “.top”");
    expect(titles("https://files.example.com/bill.apk")).toContain("Link downloads an Android app (APK)");
  });
});
