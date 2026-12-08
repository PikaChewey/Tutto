// Tutto's surfaces from the model, alone on the colour their renders were drawn on, at 2x.
// node tests/surfaces.mjs <out dir> [base url]
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
const [dir, base = "http://localhost:4521/"] = process.argv.slice(2);
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
for (const [what, sel] of [["switcher", ".sw2"], ["clipboard", ".cb"]]) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  await page.goto(`${base}?surface=${what}&bg=4b4b4b`, { waitUntil: "networkidle" });
  await page.waitForFunction(() => window.__ready === true);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  await page.locator(sel).screenshot({ path: `${dir}/${what}.png`, omitBackground: false });
  console.log("shot", what);
  await page.close();
}
await browser.close();
