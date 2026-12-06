/**
 * Records real footage of the live app for the promo video (Playwright video).
 * Usage: E2E_BASE_URL=https://… npx tsx e2e/record.ts
 */
import { chromium, type Page } from "@playwright/test";
import { mkdir, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";

const base = process.env.E2E_BASE_URL ?? "http://localhost:3100";
const outDir = process.env.FOOTAGE_DIR ?? "../video/public/footage";
const size = { width: 1440, height: 900 };

const MESSAGE =
  "Dear Customer, your SBI YONO account will be blocked today due to pending KYC. Update PAN immediately at sbi-kyc-verify.top/login or call 9123456780. Share the OTP sent to you to confirm.";

/** A visible cursor, since headless recordings do not draw one. */
const CURSOR = `
  const c = document.createElement('div');
  c.id = '__cursor';
  Object.assign(c.style, { position: 'fixed', left: '0px', top: '0px', width: '22px', height: '22px', zIndex: 99999,
    pointerEvents: 'none', transition: 'transform 60ms linear', transform: 'translate(-100px,-100px)' });
  c.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M3 2l7 19 2.6-7.4L20 11z" fill="#121a2e" stroke="#fff" stroke-width="1.5"/></svg>';
  const add = () => document.body && document.body.appendChild(c);
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', add) : add();
  window.addEventListener('mousemove', e => { c.style.transform = 'translate(' + e.clientX + 'px,' + e.clientY + 'px)'; });
  window.addEventListener('mousedown', () => { c.style.scale = '0.85'; });
  window.addEventListener('mouseup', () => { c.style.scale = '1'; });
`;

async function glide(page: Page, x: number, y: number, steps = 28) {
  await page.mouse.move(x, y, { steps });
}

async function smoothScroll(page: Page, distance: number, ms: number) {
  // Passed as a string: tsx would otherwise inject helpers the page doesn't have.
  await page.evaluate(`new Promise((resolve) => {
    const d = ${Number(distance)}, t = ${Number(ms)}, start = window.scrollY, t0 = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / t);
      const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      window.scrollTo(0, start + d * ease);
      if (p < 1) requestAnimationFrame(tick); else resolve();
    };
    requestAnimationFrame(tick);
  })`);
}

async function main() {
  await mkdir(outDir, { recursive: true });
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: size, recordVideo: { dir: outDir, size }, deviceScaleFactor: 1 });
  await context.addInitScript(CURSOR);
  const page = await context.newPage();
  // Marks are seconds into the recording, used to cut the video.
  const t0 = Date.now();
  const marks: Record<string, number> = {};
  const mark = (name: string) => (marks[name] = Math.round((Date.now() - t0) / 100) / 10);

  await page.goto(base, { waitUntil: "networkidle" });
  await page.mouse.move(700, 500);
  await page.waitForTimeout(1200);
  mark("typeStart");

  const box = await page.locator("#msg").boundingBox();
  if (!box) throw new Error("message box not found");
  await glide(page, box.x + 120, box.y + 60);
  await page.mouse.down();
  await page.mouse.up();
  await page.locator("#msg").pressSequentially(MESSAGE, { delay: 18 });
  await page.waitForTimeout(500);

  const check = await page.getByRole("button", { name: /check it/i }).boundingBox();
  if (!check) throw new Error("check button not found");
  await glide(page, check.x + check.width / 2, check.y + check.height / 2);
  mark("click");
  await page.mouse.down();
  await page.mouse.up();

  await page.getByRole("heading", { name: "Very likely a scam" }).waitFor({ timeout: 40_000 });
  mark("verdict");
  await page.waitForTimeout(2600);
  await glide(page, 900, 520, 20);
  mark("notes");
  await smoothScroll(page, 620, 2200);
  await page.waitForTimeout(2200);
  mark("evidence");
  await smoothScroll(page, 760, 2400);
  await page.waitForTimeout(2200);
  await smoothScroll(page, 700, 2200);
  await page.waitForTimeout(1500);
  mark("evidenceEnd");

  // Recovery page: tick what happened, type a name, watch the complaint fill in.
  await page.goto(`${base}/recover`, { waitUntil: "networkidle" });
  await page.waitForTimeout(800);
  mark("recover");
  for (const label of [/I sent money/, /I shared an OTP/]) {
    const b = await page.getByLabel(label).boundingBox();
    if (b) {
      await glide(page, b.x + 10, b.y + b.height / 2, 22);
      await page.mouse.down();
      await page.mouse.up();
      await page.waitForTimeout(700);
    }
  }
  await smoothScroll(page, 520, 1800);
  await page.waitForTimeout(800);
  const name = page.getByLabel("Your name");
  await name.scrollIntoViewIfNeeded();
  const nb = await name.boundingBox();
  if (nb) await glide(page, nb.x + 60, nb.y + nb.height / 2, 20);
  await name.click();
  await name.pressSequentially("Lakshmi", { delay: 70 });
  await page.waitForTimeout(600);
  await smoothScroll(page, 500, 1800);
  await page.waitForTimeout(1800);
  mark("recoverEnd");

  const video = page.video();
  await context.close();
  await browser.close();
  if (video) await rename(await video.path(), join(outDir, "web-demo.webm"));
  await writeFile(join(outDir, "marks.json"), JSON.stringify(marks, null, 2));
  console.log("marks", marks);
  console.log("footage saved to", join(outDir, "web-demo.webm"));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
