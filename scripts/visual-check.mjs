// Renders key pages at phone and desktop sizes and saves screenshots to ./shots.
import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

const base = "http://127.0.0.1:4173";
const pages = [["home", "/"], ["auth", "/auth"], ["restaurants", "/restaurants"], ["blog", "/blog"], ["qr", "/qr-gratuit"]];
const sizes = [["phone", 390, 844], ["desktop", 1440, 900]];
mkdirSync("shots", { recursive: true });
const browser = await chromium.launch();
const errors = [];
for (const [sizeName, width, height] of sizes) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, locale: "fr-FR", reducedMotion: "reduce" });
  for (const [name, path] of pages) {
    const page = await context.newPage();
    page.on("pageerror", (e) => errors.push(`${name}/${sizeName}: ${e.message}`));
    try {
      await page.goto(base + path, { waitUntil: "networkidle", timeout: 60000 });
      await page.waitForTimeout(1500);
      await page.screenshot({ path: `shots/${name}-${sizeName}-top.png` });
      await page.screenshot({ path: `shots/${name}-${sizeName}-full.jpg`, fullPage: true, type: "jpeg", quality: 70 });
    } catch (e) {
      errors.push(`${name}/${sizeName}: ${e.message}`);
    }
    await page.close();
  }
  await context.close();
}
await browser.close();
writeFileSync("shots/errors.log", errors.join("\n"));
console.log(errors.length ? errors.join("\n") : "no page errors");
