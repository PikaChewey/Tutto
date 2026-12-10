// The model's side of the accuracy pairs: ?fixture=ref&scene=<name> at the real Mac's size
// (1512 x 982) and 2x, one full-screen shot per scene, plus Tutto's surfaces alone on the colour
// their renders were drawn on. Writes tests/out/shots/<scene>.png.
//   node tests/model-ref.mjs [base url] [scene…]
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
const base = (process.argv[2] || "http://localhost:4521/").replace(/\/?$/, "/");
const pick = process.argv.slice(3);
const dir = new URL("./out/shots/", import.meta.url).pathname;
mkdirSync(dir, { recursive: true });
const scenes = ["desk", "finder", "textedit", "terminal", "safari", "settings", "notes", "menu", "panel"];
const surfaces = [["switcher", "4b4b4b"], ["clipboard", "4b4b4b"]];
const browser = await chromium.launch({ channel: "chrome" });
const errors = [];
async function shoot(q, name) {
  const page = await browser.newPage({ viewport: { width: 1512, height: 982 }, deviceScaleFactor: 2 });
  page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error") errors.push(`${name}: ${m.text()}`); });
  await page.goto(base + q, { waitUntil: "networkidle" });
  await page.waitForFunction(() => window.__ready === true);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${dir}${name}.png` });
  await page.close();
  console.log("shot", name);
}
for (const s of scenes) if (!pick.length || pick.includes(s)) await shoot(`?fixture=ref&scene=${s}`, s);
for (const [s, bg] of surfaces) if (!pick.length || pick.includes(s)) await shoot(`?fixture=ref&surface=${s}&bg=${bg}`, s);
await browser.close();
if (errors.length) { console.log(errors.join("\n")); process.exit(1); }
