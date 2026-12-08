// Drives every checklist item on the model the way a visitor would (clicks, hovers, keys) and
// asserts what changed; then does it again from the checklist's own buttons on a fresh page.
// node tests/drive.mjs [url]   (default http://localhost:4521/)
import { chromium } from "playwright-core";
const url = process.argv[2] || "http://localhost:4521/";
const browser = await chromium.launch({ channel: "chrome" });
const results = [];
const errors = [];
const check = (name, ok, detail = "") => { results.push({ name, ok, detail }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`); };

async function fresh(w = 1440, h = 900) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForFunction(() => window.__ready === true);
  await page.locator("#try").scrollIntoViewIfNeeded();
  return page;
}
const S = (page, fn, arg) => page.evaluate(fn, arg);
const overDesktop = async (page) => { const b = await page.locator(".desktop").boundingBox(); await page.mouse.move(b.x + b.width * 0.3, b.y + b.height * 0.5); return b; };

// ---------- As a visitor ----------
let page = await fresh();
await page.locator(".menubar .tutto").click();
check("panel opens from the menu bar glyph", await S(page, () => !document.querySelector(".panelwrap").hidden));

await page.locator('.p-tools [data-tool="record"]').hover();
await page.waitForTimeout(250);
const label = await S(page, () => { const l = document.querySelector(".toollabel"); return { shown: !l.hidden, text: l.textContent.trim() }; });
check("hovering a tool shows its name and keys", label.shown && label.text === "Record Screen⌃⇧R", JSON.stringify(label.text));

await page.locator('[data-chip="sound"]').click();
await page.locator('.ctrl [data-app="music"]').click();
const muted = await S(page, () => ({ cls: document.querySelector('.ctrl [data-app="music"]').classList.contains("muted"), api: tutto.desk.api.isMuted("music"), hint: document.querySelector(".ctrl [data-hint]").textContent }));
check("clicking an app in Sound mutes it", muted.cls && muted.api, muted.hint);

await page.keyboard.press("Escape");
await overDesktop(page);
await page.mouse.click((await page.locator(".desktop").boundingBox()).x + 40, (await page.locator(".desktop").boundingBox()).y + 300);
const before = await S(page, () => tutto.desk.focusIndex);
await overDesktop(page);
await page.keyboard.press("Tab");
const sw = await S(page, () => ({ open: tutto.desk.switcherOpen, cards: document.querySelectorAll(".switcher .scard").length }));
await page.keyboard.press("Tab");
await page.waitForTimeout(1700);
const after = await S(page, () => tutto.desk.focusIndex);
check("Tab opens the window switcher with a card per window, then switches", sw.open && sw.cards === 5 && after !== before, `cards ${sw.cards}, focus ${before} → ${after}`);

await overDesktop(page);
const s0 = await S(page, () => ({ f: tutto.desk.focusIndex, t: document.querySelector(".win.focus").style.transform }));
const offs = [await S(page, () => tutto.desk.stripOffset)];
await page.keyboard.press("ArrowRight");
await page.waitForTimeout(450);
const s1 = await S(page, () => ({ f: tutto.desk.focusIndex }));
for (let i = 0; i < 4; i++) { offs.push(await S(page, () => tutto.desk.stripOffset)); await page.keyboard.press("ArrowRight"); await page.waitForTimeout(120); }
check("→ moves along the strip and scrolls it", s1.f === (s0.f + 1) % 5 && new Set(offs).size > 1, `focus ${s0.f} → ${s1.f}, offsets ${offs.join(",")}`);

const w0 = await S(page, () => ({ frac: tutto.desk.focusWidth, px: document.querySelector(".win.focus").offsetWidth }));
await page.keyboard.press("r");
const w1 = await S(page, () => ({ frac: tutto.desk.focusWidth, px: document.querySelector(".win.focus").offsetWidth }));
check("R cycles the focused window's width", w1.frac !== w0.frac && w1.px !== w0.px, `${w0.frac} (${w0.px}px) → ${w1.frac} (${w1.px}px)`);

await page.keyboard.press("v");
const palOpen = await S(page, () => tutto.desk.palOpen);
await page.keyboard.press("ArrowDown");
await page.keyboard.press("Enter");
const pasted = await S(page, () => ({ text: tutto.desk.pastedText, open: tutto.desk.palOpen, front: document.querySelector(".win.focus").dataset.win }));
check("V opens clipboard history and ↩ pastes into Notes", palOpen && !pasted.open && pasted.text.length > 5 && pasted.front === "notes", pasted.text);

await overDesktop(page);
await page.keyboard.press("s");
const shade = await S(page, () => !!document.querySelector(".shade"));
const d = await page.locator(".desktop").boundingBox();
await page.mouse.move(d.x + d.width * 0.3, d.y + d.height * 0.25);
await page.mouse.down();
await page.mouse.move(d.x + d.width * 0.55, d.y + d.height * 0.55, { steps: 6 });
await page.mouse.up();
await page.waitForTimeout(200);
await page.locator(".editor canvas").scrollIntoViewIfNeeded();
const ed = await page.locator(".editor canvas").boundingBox();
await page.mouse.move(ed.x + ed.width * 0.3, ed.y + ed.height * 0.5); await page.mouse.down(); await page.mouse.move(ed.x + ed.width * 0.6, ed.y + ed.height * 0.6, { steps: 5 }); await page.mouse.up();
const drawn = await S(page, () => { const c = document.querySelector(".editor canvas"); const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return { editor: tutto.desk.editorOpen, inked: n }; });
check("S starts a capture; a drag opens the editor; drawing marks it", shade && drawn.editor && drawn.inked > 50, `inked ${drawn.inked} px`);

const count = await S(page, () => document.getElementById("count").textContent);
check("the checklist ticked itself as each was done", count === "8 of 8", count);
await page.close();

// ---------- From the checklist's buttons ----------
page = await fresh();
const ids = await S(page, () => tutto.items.map((i) => i.id));
for (const id of ids) {
  await page.locator(`#todo [data-id="${id}"] button`).click();
  await page.waitForTimeout(id === "mute" ? 800 : id === "clipboard" ? 1700 : 400);
  const ok = await S(page, (id) => document.querySelector(`#todo [data-id="${id}"]`).classList.contains("done"), id);
  check(`checklist button "${id}" starts it`, ok);
  await page.keyboard.press("Escape");
  await S(page, () => { tutto.desk.commitSwitcher(false); tutto.desk.closePalette(); document.querySelector(".editor")?.remove(); });
}
await page.close();

// ---------- A shorter screen: an opened control scrolls into view and takes the click ----------
page = await fresh(1280, 760);
await page.locator(".menubar .tutto").click();
await page.locator('[data-chip="sound"]').click();
await page.waitForTimeout(500);
await page.locator('.ctrl [data-app="music"]').click();
check("1280 × 760: Sound opens in view and an app mutes by click", await S(page, () => tutto.desk.api.isMuted("music")));
await page.close();

// ---------- Phone: the model works by tap at 390 px ----------
page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
page.on("pageerror", (e) => errors.push(e.message));
await page.goto(url, { waitUntil: "networkidle" });
await page.waitForFunction(() => window.__ready === true);
await page.locator("#try").scrollIntoViewIfNeeded();
await page.locator(".menubar .tutto").tap();
const phone = await S(page, () => ({ open: !document.querySelector(".panelwrap").hidden, overflow: document.documentElement.scrollWidth - innerWidth,
  panelRight: document.querySelector(".panel").getBoundingClientRect().right, screenRight: document.querySelector(".screen").getBoundingClientRect().right }));
check("phone: tapping the glyph opens the panel inside the screen, no sideways scroll", phone.open && phone.overflow <= 0 && phone.panelRight <= phone.screenRight + 0.5, JSON.stringify(phone));
await page.locator('.keybtn:has-text("Strip right")').tap();
check("phone: the on-screen keys work by tap", await S(page, () => tutto.desk.focusIndex) === 2);
await page.close();

check("no console errors", errors.length === 0, errors.join(" | "));
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed} of ${results.length} passed`);
await browser.close();
process.exit(failed ? 1 : 0);
