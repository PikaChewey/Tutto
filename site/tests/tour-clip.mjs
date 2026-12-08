// Records the hero as a visitor sees it: the ghost-cursor tour plays, then a person takes over
// (drags a window, pastes from clipboard history, captures an area). Real-time video, then mp4.
// node tests/tour-clip.mjs <out dir> [url]
import { chromium } from "playwright-core";
import { mkdirSync, readdirSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
const [dir, url = "http://localhost:4521/"] = process.argv.slice(2);
const vids = dir + "/raw"; rmSync(vids, { recursive: true, force: true }); mkdirSync(vids, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, recordVideo: { dir: vids, size: { width: 1440, height: 900 } } });
const page = await ctx.newPage();
const t0 = Date.now();
await page.goto(url, { waitUntil: "networkidle" });
await page.waitForFunction(() => window.__ready === true);
await page.waitForFunction(() => tutto.tour.running, null, { timeout: 8000 });
const tourAt = (Date.now() - t0) / 1000;
await page.waitForFunction(() => !tutto.tour.running, null, { timeout: 60000, polling: 200 });
// A person takes over.
const s = await page.locator("#screen").boundingBox(), k = s.width / 1440;
const at = (x, y) => [s.x + x * k, s.y + y * k];
await page.mouse.move(...at(700, 820), { steps: 10 }); await page.waitForTimeout(400);
const tb = await page.locator('.wins > [data-w="files"] .tb').boundingBox();
await page.mouse.move(tb.x + tb.width * 0.55, tb.y + 22, { steps: 14 }); await page.mouse.down();
await page.mouse.move(tb.x + tb.width * 0.55 - 150, tb.y + 60, { steps: 30 }); await page.mouse.up(); await page.waitForTimeout(500);
await page.mouse.move(...at(1000, 600), { steps: 12 });
await page.keyboard.press("v"); await page.waitForTimeout(700);
await page.keyboard.type("strip", { delay: 110 }); await page.waitForTimeout(500);
await page.keyboard.press("Enter"); await page.waitForTimeout(1400);
await page.keyboard.press("s"); await page.waitForTimeout(500);
await page.mouse.move(...at(380, 160), { steps: 6 }); await page.mouse.down();
await page.mouse.move(...at(900, 520), { steps: 24 }); await page.mouse.up(); await page.waitForTimeout(700);
const cv = await page.locator(".ed canvas").boundingBox();
await page.mouse.move(cv.x + cv.width * .25, cv.y + cv.height * .55); await page.mouse.down();
for (let i = 1; i <= 20; i++) await page.mouse.move(cv.x + cv.width * (.25 + .025 * i), cv.y + cv.height * (.55 + .12 * Math.sin(i / 3)));
await page.mouse.up(); await page.waitForTimeout(500);
await page.locator('.ed [data-a="copy"]').click(); await page.waitForTimeout(2200);
const end = (Date.now() - t0) / 1000;
await ctx.close(); await browser.close();
const webm = vids + "/" + readdirSync(vids).find((f) => f.endsWith(".webm"));
const start = Math.max(0, tourAt - 0.6);
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-ss", String(start), "-i", webm, "-t", String(end - start), "-vf", "fps=30,format=yuv420p", "-c:v", "libx264", "-crf", "18", "-preset", "slow", "-movflags", "+faststart", dir + "/tutto-tour.mp4"]);
console.log(`tour began at ${tourAt.toFixed(1)} s; clip ${(end - start).toFixed(1)} s → ${dir}/tutto-tour.mp4`);
