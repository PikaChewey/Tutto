// The model at 1:1 and 2x in three arrangements, for the real-versus-model crops (tests/crops.py).
// node tests/model-shots.mjs <out dir> [base url]
import { chromium } from "playwright-core";
import { writeFileSync, mkdirSync } from "node:fs";
const [dir, base = "http://localhost:4521/"] = process.argv.slice(2);
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
await page.goto(base + "?model", { waitUntil: "networkidle" });
await page.waitForFunction(() => window.__ready === true);
await page.evaluate(() => document.fonts.ready);
const rect = (sel) => page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }, sel);
const out = {};
await page.waitForTimeout(400);
await page.screenshot({ path: `${dir}/shot1.png` });
out.notes = await rect('.wins > [data-w="notes"]');
out.dock = await rect(".dock2");
// Files and the text document, both inactive, with Terminal in front elsewhere.
await page.evaluate(() => { const m = tutto.mac; m.minimize("notes"); m.minimize("web"); m.show("files", 16, 80); m.show("doc", 780, 100); m.show("term", 860, 560); });
await page.waitForTimeout(500);
await page.screenshot({ path: `${dir}/shot2.png` });
out.files = await rect('.wins > [data-w="files"]');
out.doc = await rect('.wins > [data-w="doc"]');
// The desktop's right-click menu.
await page.evaluate(() => { const m = tutto.mac; m.minimize("files"); m.minimize("doc"); m.minimize("term"); });
await page.waitForTimeout(450);
await page.evaluate(() => document.querySelectorAll(".widget").forEach((w) => (w.style.visibility = "hidden")));
await page.screenshot({ path: `${dir}/wall.png` });
await page.evaluate(() => document.querySelectorAll(".widget").forEach((w) => (w.style.visibility = "")));
await page.mouse.click(700, 300, { button: "right" });
await page.waitForTimeout(200);
await page.screenshot({ path: `${dir}/shot3.png` });
out.menu = await rect(".menu");
writeFileSync(`${dir}/rects.json`, JSON.stringify(out, null, 1));
console.log(JSON.stringify(out));
await browser.close();
