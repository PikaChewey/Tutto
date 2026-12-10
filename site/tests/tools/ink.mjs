// Renders an HTML snippet at 2x on a given background and saves a PNG, for measuring type.
//   node tests/tools/ink.mjs out.png width height '<html>'
import { chromium } from "playwright-core";
const [out, w, h, html] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 2 });
await p.setContent(`<html><head><style>body{margin:0;background:#03071a;color:#fff;font-family:system-ui}</style></head><body>${html}</body></html>`);
await p.evaluate(() => document.fonts.ready);
await p.screenshot({ path: out });
await b.close();
