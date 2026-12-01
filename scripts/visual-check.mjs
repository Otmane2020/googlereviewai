// Renders key pages at phone and desktop sizes and walks the pre-signup wizard; saves screenshots to ./shots.
import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

const base = "http://127.0.0.1:4173";
mkdirSync("shots", { recursive: true });
const browser = await chromium.launch();
const errors = [];
const french = (context) => context.addInitScript(() => {
  for (const key of ["app_language", "app_language_explicit", "i18nextLng"]) localStorage.setItem(key, "fr");
});

// Static pages
for (const [sizeName, width, height] of [["phone", 390, 844], ["desktop", 1440, 900]]) {
  const context = await browser.newContext({ viewport: { width, height }, locale: "fr-FR", reducedMotion: "reduce" });
  await french(context);
  for (const [name, path] of [["home", "/"], ["auth", "/auth"], ["shell", "/boutique"]]) {
    const page = await context.newPage();
    page.on("pageerror", (e) => errors.push(`${name}/${sizeName}: ${e.message}`));
    try {
      await page.goto(base + path, { waitUntil: "networkidle", timeout: 60000 });
      await page.waitForTimeout(1500);
      await page.screenshot({ path: `shots/${name}-${sizeName}-top.png` });
      await page.screenshot({ path: `shots/${name}-${sizeName}-full.jpg`, fullPage: true, type: "jpeg", quality: 70 });
    } catch (e) { errors.push(`${name}/${sizeName}: ${e.message}`); }
    await page.close();
  }
  await context.close();
}

// The shop in English
{
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "en-US" });
  await context.addInitScript(() => { for (const key of ["app_language", "app_language_explicit", "i18nextLng"]) localStorage.setItem(key, "en"); });
  const page = await context.newPage();
  try {
    await page.goto(base + "/boutique", { waitUntil: "networkidle", timeout: 60000 });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: "shots/shop-en-phone.png" });
  } catch (e) { errors.push(`shop-en: ${e.message}`); }
  await context.close();
}

// The wizard, on a phone
{
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "fr-FR" });
  await french(context);
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(`flow: ${e.message}`));
  try {
    await page.goto(base + "/", { waitUntil: "networkidle", timeout: 60000 });
    await page.fill("#scanner-search", "Cafe de Flore Paris");
    await page.waitForSelector('[role="listbox"] button', { timeout: 20000 });
    await page.screenshot({ path: "shots/flow-0-search.png" });
    await page.click('[role="listbox"] button');
    await page.waitForSelector("#presignup-flow .cm-btn:not([disabled])", { timeout: 30000 });
    await page.waitForTimeout(2500);
    await page.screenshot({ path: "shots/flow-1-profile.png" });
    await page.click("#presignup-flow .cm-btn");
    await page.waitForTimeout(1900);
    await page.screenshot({ path: "shots/flow-2-scan.png" });
    await page.waitForSelector("#presignup-flow .cm-badge", { timeout: 30000 });
    await page.waitForTimeout(6000);
    await page.screenshot({ path: "shots/flow-3-review.png", fullPage: false });
    await page.click("#presignup-flow .cm-btn");
    await page.waitForTimeout(2500);
    await page.screenshot({ path: "shots/flow-4-post.png" });
    await page.click("#presignup-flow .cm-btn");
    await page.waitForTimeout(1200);
    await page.screenshot({ path: "shots/flow-5-account.png" });
  } catch (e) {
    errors.push(`flow: ${e.message}`);
    await page.screenshot({ path: "shots/flow-error.png" }).catch(() => {});
  }
  await context.close();
}
await browser.close();
writeFileSync("shots/errors.log", errors.join("\n"));
console.log(errors.length ? errors.join("\n") : "no page errors");
