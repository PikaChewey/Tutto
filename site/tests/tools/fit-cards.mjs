// Renders the panel scene with the capsules' and cards' own fill, rim and text removed, so
// fit-cards.py can see the frame the real tints sit on. Writes tests/out/shots/panel-bare.png.
import { chromium } from "playwright-core";
const base = (process.argv[2] || "http://localhost:4521/").replace(/\/?$/, "/");
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({ viewport: { width: 1512, height: 982 }, deviceScaleFactor: 2 });
await p.goto(base + "?fixture=ref&scene=panel", { waitUntil: "networkidle" });
await p.waitForFunction(() => window.__ready === true);
await p.addStyleTag({ content: ".panel .pc, .panel .cap { background: transparent !important; box-shadow: none !important; } .panel .pc *, .panel .cap * { visibility: hidden !important; }" });
await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400);
await p.screenshot({ path: new URL("../out/shots/panel-bare.png", import.meta.url).pathname });
await b.close();
