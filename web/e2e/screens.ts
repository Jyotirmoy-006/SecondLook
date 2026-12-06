/**
 * Captures screenshots of key screens for the README and the promo video.
 * Run with: npx tsx e2e/screens.ts  (server must be running on E2E_BASE_URL or :3100)
 */
import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";

const base = process.env.E2E_BASE_URL ?? "http://localhost:3100";
const out = process.env.SHOTS_DIR ?? "../docs/screens";

async function main() {
  await mkdir(out, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });

  await page.goto(base);
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${out}/home.png` });
  // Scroll-driven reveals only finish once each section has been in view.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.screenshot({ path: `${out}/home-full.png`, fullPage: true });
  await page.emulateMedia({ reducedMotion: "no-preference" });

  await page.getByRole("button", { name: "Bank KYC alert" }).click();
  await page.getByRole("heading", { name: /scam/i }).first().waitFor({ timeout: 40_000 });
  // Let staggered note animations finish everywhere, not only in the viewport.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForTimeout(2500);
  await page.locator("#result").screenshot({ path: `${out}/result.png` });

  await page.goto(`${base}/recover`);
  await page.getByLabel(/I sent money/).check();
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${out}/recover.png`, fullPage: true });

  await page.goto(`${base}/guard`);
  await page.waitForTimeout(3500);
  await page.screenshot({ path: `${out}/guard.png` });

  const mobile = await browser.newPage({ viewport: { width: 412, height: 900 }, deviceScaleFactor: 2 });
  await mobile.goto(base);
  await mobile.waitForTimeout(1500);
  await mobile.screenshot({ path: `${out}/mobile.png` });

  await browser.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
