import { describe, expect, it } from "vitest";
import { domainAgeDays, isPublicAddress, resolveRedirects } from "./net";

describe("SSRF guard", () => {
  it.each(["127.0.0.1", "10.1.2.3", "172.16.5.4", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "::1", "fe80::1", "fd00::1", "::ffff:127.0.0.1"])(
    "blocks %s",
    (ip) => expect(isPublicAddress(ip)).toBe(false),
  );

  it.each(["8.8.8.8", "142.250.183.14", "2606:4700:4700::1111"])("allows %s", (ip) => {
    expect(isPublicAddress(ip)).toBe(true);
  });

  it("rejects non-IP strings", () => {
    expect(isPublicAddress("localhost")).toBe(false);
  });

  it("refuses to follow links to private IP literals", async () => {
    const r = await resolveRedirects(new URL("http://169.254.169.254/latest/meta-data"));
    expect(r.blocked).toBe(true);
  });

  it("refuses hostnames that resolve to loopback", async () => {
    const r = await resolveRedirects(new URL("http://localhost/"));
    expect(r.blocked).toBe(true);
  });

  it("refuses unusual ports", async () => {
    const r = await resolveRedirects(new URL("http://example.com:6379/"));
    expect(r.blocked).toBe(true);
  });
});

describe("domainAgeDays", () => {
  it("rejects malformed domains without a network call", async () => {
    expect(await domainAgeDays("bad domain/../x")).toBeUndefined();
  });
});

describe("SSRF guard: transition and compatibility ranges", () => {
  it.each(["2002:7f00:1::1", "::7f00:1", "192.88.99.1"])("blocks %s", (ip) => {
    expect(isPublicAddress(ip)).toBe(false);
  });
});
