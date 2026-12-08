// A short clip of the model in use: frames from the browser while it works through the checklist,
// stitched with ffmpeg. node tests/clip.mjs <out dir> [url]
import { chromium } from "playwright-core";
import { mkdirSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
const [dir, url = "http://localhost:4521/"] = process.argv.slice(2);
rmSync(dir + "/frames", { recursive: true, force: true });
mkdirSync(dir + "/frames", { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1280, height: 760 }, deviceScaleFactor: 2 });
await page.goto(url, { waitUntil: "networkidle" });
await page.waitForFunction(() => window.__ready === true);
await page.evaluate(() => { const t = document.getElementById("try"); scrollTo(0, t.getBoundingClientRect().top + scrollY - 64); });
let n = 0;
const st = await page.locator(".stage").boundingBox();
const clip = { x: Math.max(st.x - 12, 0), y: Math.max(st.y - 12, 0), width: Math.min(st.width + 24, 1280), height: Math.min(st.height + 24, 760 - Math.max(st.y - 12, 0)) };
const frames = async (count) => { for (let i = 0; i < count; i++) { await page.screenshot({ path: `${dir}/frames/${String(n++).padStart(4, "0")}.png`, clip }); await page.waitForTimeout(40); } };
const desk = await page.locator(".desktop").boundingBox();
const glide = async (x, y, steps = 8) => { await page.mouse.move(x, y, { steps }); };

await frames(8);
const glyph = await page.locator(".menubar .tutto").boundingBox();
await glide(glyph.x + glyph.width / 2, glyph.y + glyph.height / 2, 12); await frames(4);
await page.mouse.click(glyph.x + glyph.width / 2, glyph.y + glyph.height / 2); await frames(12);
for (const id of ["area", "record", "clipboard"]) { const b = await page.locator(`.p-tools [data-tool="${id}"]`).boundingBox(); await glide(b.x + b.width / 2, b.y + b.height / 2, 6); await frames(7); }
const sound = await page.locator('[data-chip="sound"]').boundingBox();
await glide(sound.x + sound.width / 2, sound.y + sound.height / 2, 10); await page.mouse.click(sound.x + sound.width / 2, sound.y + sound.height / 2); await frames(8);
const music = await page.locator('.ctrl [data-app="music"]').boundingBox();
await glide(music.x + music.width / 2, music.y + music.height / 2, 8); await frames(4);
await page.mouse.click(music.x + music.width / 2, music.y + music.height / 2); await frames(12);
await glide(desk.x + desk.width * 0.3, desk.y + desk.height * 0.5, 10);
await page.mouse.click(desk.x + desk.width * 0.3, desk.y + desk.height * 0.5); await frames(5);
await page.keyboard.press("Tab"); await frames(6); await page.keyboard.press("Tab"); await frames(6); await page.keyboard.press("Tab"); await frames(22);
await page.keyboard.press("ArrowRight"); await frames(9); await page.keyboard.press("ArrowRight"); await frames(9);
await page.keyboard.press("r"); await frames(10); await page.keyboard.press("r"); await frames(10);
await page.keyboard.press("v"); await frames(8); await page.keyboard.press("ArrowDown"); await frames(4); await page.keyboard.press("Enter"); await frames(14);
await page.keyboard.press("s"); await frames(4);
await page.mouse.move(desk.x + desk.width * 0.22, desk.y + desk.height * 0.2); await page.mouse.down();
for (let i = 1; i <= 8; i++) { await page.mouse.move(desk.x + desk.width * (0.22 + 0.04 * i), desk.y + desk.height * (0.2 + 0.035 * i)); await frames(1); }
await page.mouse.up(); await frames(6);
const cv = await page.locator(".editor canvas").boundingBox();
await page.mouse.move(cv.x + cv.width * 0.25, cv.y + cv.height * 0.6); await page.mouse.down();
for (let i = 1; i <= 10; i++) { await page.mouse.move(cv.x + cv.width * (0.25 + 0.04 * i), cv.y + cv.height * (0.6 - 0.03 * Math.sin(i))); await frames(1); }
await page.mouse.up(); await frames(16);
await browser.close();
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", "12", "-i", `${dir}/frames/%04d.png`, "-vf", "scale=1600:-2:flags=lanczos,format=yuv420p", "-c:v", "libx264", "-crf", "20", "-movflags", "+faststart", `${dir}/tutto-model.mp4`]);
console.log(`${n} frames → ${dir}/tutto-model.mp4`);
