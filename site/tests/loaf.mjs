// Records long animation frames (PerformanceObserver "long-animation-frame") while a script
// drags a window around the hero Mac and opens and closes Tutto's panel. Pass: no frame > 50 ms.
// node tests/loaf.mjs [url]
import { chromium } from "playwright-core";
const url = (process.argv[2] || "http://localhost:4521/").replace(/\/?$/, "/");
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(url + "?notour", { waitUntil: "networkidle" });
await page.waitForFunction(() => window.__ready === true);
await page.waitForTimeout(800);
await page.evaluate(() => {
  window.__loaf = [];
  new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__loaf.push({ d: Math.round(e.duration), b: Math.round(e.blockingDuration), at: window.__step, s: e.scripts.map((x) => `${x.invoker}:${Math.round(x.duration)}`).join(' '), render: Math.round(e.renderStart ? e.renderStart - e.startTime : -1), sl: Math.round(e.styleAndLayoutStart ? e.styleAndLayoutStart - e.startTime : -1), first: Math.round(e.firstUIEventTimestamp ? e.firstUIEventTimestamp - e.startTime : -1) }))).observe({ type: "long-animation-frame" });
});
const tb = await page.locator('.wins > [data-w="web"] .ttl').first().boundingBox().catch(() => null)
  ?? await page.locator('.wins > [data-w="web"] .tb').first().boundingBox();
const x = tb.x + tb.width / 2, y = tb.y + tb.height / 2;
const t0 = Date.now();
const step = (n) => page.evaluate((n) => (window.__step = n), n);
for (let r = 0; r < 3; r++) {
  await step('drag' + r); await page.mouse.move(x, y); await page.mouse.down();
  for (let i = 0; i <= 40; i++) await page.mouse.move(x - 260 * Math.sin(i / 40 * Math.PI), y + 120 * Math.sin(i / 20 * Math.PI));
  await page.mouse.up();
  await step('panel' + r); await page.locator(".mb .tutto").click(); await page.waitForTimeout(450);
  await step('sound' + r);
  await page.locator('[data-chip="sound"]').click(); await page.waitForTimeout(300);
  await step('close' + r); await page.locator(".mb .tutto").click(); await page.waitForTimeout(400);
}
await page.waitForTimeout(300);
const loaf = await page.evaluate(() => window.__loaf);
const worst = loaf.reduce((m, e) => Math.max(m, e.d), 0);
console.log(`${((Date.now() - t0) / 1000).toFixed(1)} s of dragging and panel opens; ${loaf.length} long frames recorded; worst ${worst} ms`, JSON.stringify(loaf));
console.log(worst <= 50 ? "PASS  no animation frame over 50 ms" : "FAIL  a frame took over 50 ms");
await browser.close();
process.exit(worst <= 50 ? 0 : 1);
