import { describe, expect, it } from "vitest";
import { maskSensitive } from "./mask";

describe("maskSensitive", () => {
  it.each([
    ["Your OTP is 482913 for login", "482913"],
    ["482913 is your OTP for txn of Rs 500", "482913"],
    ["Verification code: 7781", "7781"],
    ["CVV 123 please", "123"],
  ])("masks the code in %s", (input, secret) => {
    const { text, count } = maskSensitive(input);
    expect(text).not.toContain(secret);
    expect(text).toHaveLength(input.length);
    expect(count).toBeGreaterThan(0);
  });

  it("masks a Luhn-valid card number but keeps the last four digits", () => {
    const { text } = maskSensitive("Card 4111 1111 1111 1111 blocked");
    expect(text).toContain("1111 blocked");
    expect(text).not.toContain("4111 1111");
  });

  it("leaves numbers that fail the Luhn check alone", () => {
    expect(maskSensitive("Order ref 4111111111111112").text).toBe("Order ref 4111111111111112");
  });

  it("masks grouped Aadhaar numbers", () => {
    const { text } = maskSensitive("Aadhaar 2345 6789 0123 linked");
    expect(text).toContain("0123");
    expect(text).not.toContain("2345 6789");
  });

  it("masks PAN numbers", () => {
    expect(maskSensitive("PAN ABCDE1234F").text).not.toContain("ABCDE1234F");
  });

  it("keeps phone numbers, which are evidence", () => {
    expect(maskSensitive("Call 9876543210 now").text).toContain("9876543210");
    expect(maskSensitive("WhatsApp +91 98765 43210").text).toContain("98765 43210");
  });
});
