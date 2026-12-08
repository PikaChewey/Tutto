// Screenshots of the page as a visitor first sees it: 1440×900 and a 390-wide phone.
// node tests/shots-v2.mjs [url] [outdir]
import { chromium } from "playwright-core";
const url = (process.argv[2] || "http://localhost:4521/").replace(/\/?$/, "/");
const out = process.argv[3] || ".";
const b = await chromium.launch({ channel: "chrome" });
let p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
await p.goto(url + "?notour", { waitUntil: "networkidle" }); await p.waitForFunction(() => window.__ready === true); await p.waitForTimeout(600);
await p.screenshot({ path: `${out}/tutto-1440.png` });
await p.close();
p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
await p.goto(url, { waitUntil: "networkidle" }); await p.waitForFunction(() => window.__ready === true); await p.waitForTimeout(600);
await p.screenshot({ path: `${out}/tutto-390.png` });
await p.screenshot({ path: `${out}/tutto-390-full.png`, fullPage: true });
await b.close();
