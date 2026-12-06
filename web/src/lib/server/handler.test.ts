import { describe, expect, it } from "vitest";
import type { LinkNetwork } from "../analysis/net";
import { parseConfig } from "./config";
import { createAnalyzeHandler } from "./handler";
import { imageMatchesType } from "./image";
import { clientKey, createRateLimiter } from "./rate-limit";

const net: LinkNetwork = {
  resolveRedirects: async (u) => ({ finalUrl: u.href, chain: [] }),
  domainAgeDays: async () => undefined,
  safeBrowsing: async () => new Set(),
};

const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request("http://test/api/analyze", {
    method: "POST",
    headers: { "content-type": "application/json", "x-real-ip": "1.2.3.4", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

describe("POST /api/analyze", () => {
  const make = (perMinute = 50) => createAnalyzeHandler({ net, limiter: createRateLimiter({ perMinute, perDay: 1000 }) });

  it("returns a verdict for a valid request", async () => {
    const res = await make()(post({ kind: "text", text: "Share OTP now", language: "en" }));
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    const body = await res.json();
    expect(body.verdict).toBeDefined();
  });

  it("rejects non-JSON content types", async () => {
    const res = await make()(post("hello", { "content-type": "text/plain" }));
    expect(res.status).toBe(415);
  });

  it("rejects malformed JSON and unknown fields", async () => {
    expect((await make()(post("{bad"))).status).toBe(400);
    expect((await make()(post({ kind: "text", text: "x", extra: 1 }))).status).toBe(400);
    expect((await make()(post({ kind: "sql", text: "x" }))).status).toBe(400);
  });

  it("rejects oversized text", async () => {
    const res = await make()(post({ kind: "text", text: "a".repeat(7000) }));
    expect(res.status).toBe(400);
  });

  it("rejects images whose bytes do not match the declared type", async () => {
    const res = await make()(post({ kind: "image", image: { mimeType: "image/png", data: Buffer.from("GIF89a-not-a-png").toString("base64") } }));
    expect(res.status).toBe(400);
  });

  it("rate-limits by client IP", async () => {
    const handler = make(2);
    const body = { kind: "text", text: "hello" };
    expect((await handler(post(body))).status).toBe(200);
    expect((await handler(post(body))).status).toBe(200);
    const limited = await handler(post(body));
    expect(limited.status).toBe(429);
    expect(Number(limited.headers.get("retry-after"))).toBeGreaterThan(0);
    expect((await handler(post(body, { "x-real-ip": "5.6.7.8" }))).status).toBe(200);
  });

  it("never echoes input in error messages", async () => {
    const res = await make()(post({ kind: "text", text: "<script>alert(1)</script>".repeat(400) }));
    expect(await res.text()).not.toContain("<script>");
  });
});

describe("helpers", () => {
  it("detects image types from magic bytes", () => {
    expect(imageMatchesType(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0]).toString("base64"), "image/jpeg")).toBe(true);
    expect(imageMatchesType(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 0]).toString("base64"), "image/jpeg")).toBe(false);
    expect(imageMatchesType(Buffer.from("RIFF0000WEBPVP8 ").toString("base64"), "image/webp")).toBe(true);
  });

  it("reads the client IP from proxy headers", () => {
    expect(clientKey(new Headers({ "x-forwarded-for": "9.9.9.9, 10.0.0.1" }))).toBe("9.9.9.9");
    expect(clientKey(new Headers())).toBe("unknown");
  });

  it("validates configuration and treats blank values as unset", () => {
    const c = parseConfig({ GEMINI_API_KEY: "", RATE_LIMIT_PER_MINUTE: "5" });
    expect(c.GEMINI_API_KEY).toBeUndefined();
    expect(c.RATE_LIMIT_PER_MINUTE).toBe(5);
    expect(() => parseConfig({ GEMINI_MODEL: "bad model; rm -rf" })).toThrow(/GEMINI_MODEL/);
    expect(() => parseConfig({ GEMINI_API_KEY: "short" })).toThrow(/GEMINI_API_KEY/);
  });
});

describe("hardening", () => {
  it("stops reading a body without content-length once it passes the limit", async () => {
    const big = new Uint8Array(1_000_000).fill(97);
    let sent = 0;
    const body = new ReadableStream<Uint8Array>({
      pull(c) {
        if (sent >= 6) return c.close();
        sent += 1;
        c.enqueue(big);
      },
    });
    const handler = createAnalyzeHandler({ net, limiter: createRateLimiter({ perMinute: 50, perDay: 1000 }) });
    const req = new Request("http://test/api/analyze", {
      method: "POST",
      headers: { "content-type": "application/json", "x-real-ip": "1.2.3.4" },
      body,
      duplex: "half",
    } as RequestInit);
    const res = await handler(req);
    expect(res.status).toBe(413);
    expect(sent).toBeLessThan(6);
  });
  it("keys IPv6 clients by their /64", () => {
    const a = clientKey(new Headers({ "x-real-ip": "2401:4900:1c2a:8f10::1" }));
    const b = clientKey(new Headers({ "x-real-ip": "2401:4900:1c2a:8f10:dead:beef:1:2" }));
    expect(a).toBe("2401:4900:1c2a:8f10::/64");
    expect(b).toBe(a);
    expect(clientKey(new Headers({ "x-forwarded-for": "5.6.7.8, 10.0.0.1" }))).toBe("5.6.7.8");
  });
});
