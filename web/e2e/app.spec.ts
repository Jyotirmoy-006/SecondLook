import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("checking content", () => {
  test("a pasted KYC scam is marked dangerous with annotated tricks", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Bank KYC alert" }).click();
    const verdict = page.getByRole("heading", { name: "Very likely a scam" });
    await expect(verdict).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId("annotated-text").locator("mark").first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "What to do now" })).toBeVisible();
    await expect(page.getByRole("link", { name: /recovery steps/i }).first()).toBeVisible();
  });

  test("a genuine OTP alert is not flagged and the code is masked", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Genuine OTP" }).click();
    await expect(page.getByRole("heading", { name: "No strong scam signs" })).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId("annotated-text")).not.toContainText("482913");
  });

  test("a lookalike bank link is caught", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("tab", { name: "Link" }).click();
    await page.getByLabel(/paste the link/i).fill("https://www.hdfcbamk-rewards.com/redeem-points");
    await page.getByRole("button", { name: /check it/i }).click();
    await expect(page.getByText("Lookalike of HDFC Bank").first()).toBeVisible({ timeout: 30_000 });
  });

  test("empty input shows a helpful error", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /check it/i }).click();
    await expect(page.locator("form").getByRole("alert")).toContainText("Paste the message");
  });
});

test("recovery checklist and complaint draft", async ({ page }) => {
  await page.goto("/recover");
  await page.getByLabel(/I sent money/).check();
  await expect(page.getByText("Call 1930 (National Cyber Crime Helpline)").first()).toBeVisible();
  await page.getByLabel("Your name").fill("Lakshmi");
  await expect(page.getByLabel("Complaint draft")).toContainText("I, Lakshmi");
});

test("security headers are sent", async ({ request }) => {
  const res = await request.get("/");
  const h = res.headers();
  expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
  const scriptSrc = h["content-security-policy"].split(";").find((d) => d.trim().startsWith("script-src")) ?? "";
  expect(scriptSrc).toMatch(/'nonce-[A-Za-z0-9+/=]+'/);
  expect(scriptSrc).not.toContain("unsafe-inline");
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["x-powered-by"]).toBeUndefined();
});

for (const path of ["/", "/recover", "/guard", "/privacy"]) {
  test(`no serious accessibility issues on ${path}`, async ({ page }) => {
    await page.goto(path);
    // The animated phone is an illustration (role="img" with a text label).
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).exclude("[data-decorative]").analyze();
    const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  });
}
