// node tests/shotjs.mjs <url> <out.png> <w> <h> <dpr> "<js to run before the shot>"
import { chromium } from "playwright-core";
const [url, out, w, h, dpr, js = ""] = process.argv.slice(2);
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +dpr });
await page.goto(url, { waitUntil: "networkidle" });
await page.waitForFunction(() => window.__ready === true);
if (js) await page.evaluate(js);
await page.waitForTimeout(700);
await page.screenshot({ path: out });
await browser.close();
