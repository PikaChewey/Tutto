// node tests/shot.mjs <url> <out.png> [width] [height] [dpr] [selector]
import { chromium } from "playwright-core";
const [url, out, w = "320", h = "900", dpr = "2", sel] = process.argv.slice(2);
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +dpr });
const errors = [];
page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") errors.push(`${m.type()}: ${m.text()}`); });
page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
await page.goto(url, { waitUntil: "networkidle" });
await page.waitForFunction(() => window.__ready === true);
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(300);
if (sel) await page.locator(sel).screenshot({ path: out }); else await page.screenshot({ path: out });
console.log(JSON.stringify({ out, errors }));
await browser.close();
