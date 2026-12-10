// Shoots one scene once per CSS variant (added as a style tag), for trying values against the
// reference before writing them. Writes tests/out/var/<scene>-<i>.png.
//   node tests/tools/variants.mjs <scene> '<css 0>' '<css 1>' …
// A variant that starts with 'js:' is run in the page instead (an expression, e.g. a loop over elements).
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
const [scene, ...vars] = process.argv.slice(2);
const dir = new URL("../out/var/", import.meta.url).pathname; mkdirSync(dir, { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
for (const [i, css] of vars.entries()) {
  const p = await b.newPage({ viewport: { width: 1512, height: 982 }, deviceScaleFactor: 2 });
  const q = scene === "switcher" || scene === "clipboard" ? `surface=${scene}&bg=4b4b4b` : `scene=${scene}`; // Tutto's surfaces alone, as model-ref shoots them
  await p.goto(`http://localhost:4521/?fixture=ref&${q}`, { waitUntil: "networkidle" });
  await p.waitForFunction(() => window.__ready === true);
  if (css.startsWith("js:")) await p.evaluate(css.slice(3)); else if (css) await p.addStyleTag({ content: css }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
  await p.screenshot({ path: `${dir}${scene}-${i}.png` }); await p.close();
}
await b.close();
