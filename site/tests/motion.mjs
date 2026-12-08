// With Reduce Motion on, nothing moves unless clicked: no running animations, no transition longer
// than 0.01 s, and the panel's readings stay still for 3 s while it's open.
import { chromium } from "playwright-core";
const url = process.argv[2] || "http://localhost:4521/";
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
await page.goto(url, { waitUntil: "networkidle" });
await page.waitForFunction(() => window.__ready === true);
await page.evaluate(() => tutto.desk.togglePanel(true));
const a = await page.evaluate(() => [...document.querySelectorAll(".desktop .num")].map((n) => n.textContent).join("|"));
await page.waitForTimeout(3000);
const b = await page.evaluate(() => [...document.querySelectorAll(".desktop .num")].map((n) => n.textContent).join("|"));
const anim = await page.evaluate(() => document.getAnimations().filter((x) => x.playState === "running").length);
const slow = await page.evaluate(() => [...document.querySelectorAll("*")].filter((e) => { const d = getComputedStyle(e).transitionDuration.split(",").map(parseFloat); return d.some((x) => x > 0.011); }).length);
const ok = a === b && anim === 0 && slow === 0;
console.log(`${ok ? "PASS" : "FAIL"}  reduce motion: readings still ${a === b}, running animations ${anim}, transitions > 0.01 s ${slow}`);
const page2 = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page2.goto(url, { waitUntil: "networkidle" });
await page2.waitForFunction(() => window.__ready === true);
await page2.evaluate(() => tutto.desk.togglePanel(true));
const c = await page2.evaluate(() => document.querySelector(".desktop .num").textContent);
await page2.waitForTimeout(3200);
const d = await page2.evaluate(() => document.querySelector(".desktop .num").textContent);
console.log(`info  without Reduce Motion the readings move: ${c} → ${d}`);
await browser.close();
process.exit(ok ? 0 : 1);
