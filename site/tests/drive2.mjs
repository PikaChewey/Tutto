// Drives the v2 page: the Mac (windows, Dock, menus, Tutto's panel, chips, switcher, clipboard,
// capture, editor, strip), the ghost-cursor handover, every section demo and the phone view, and
// asserts each one's state. Modifier shortcuts go in as DOM events (the real Tutto on this Mac
// catches ⇧⌘1 and ⌃⇧V system-wide), bare keys and pointer input through the browser.
// node tests/drive2.mjs [url]
import { chromium } from "playwright-core";
const url = (process.argv[2] || "http://localhost:4521/").replace(/\/?$/, "/");
const browser = await chromium.launch({ channel: "chrome" });
const results = [], errors = [];
const check = (name, ok, detail = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail !== "" ? "  — " + detail : ""}`); };
async function open(q = "?notour", w = 1440, h = 900, extra = {}) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1, ...extra });
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(url + q, { waitUntil: "networkidle" });
  await page.waitForFunction(() => window.__ready === true);
  return page;
}
const E = (page, fn, arg) => page.evaluate(fn, arg);
const box = (page, sel) => page.locator(sel).first().boundingBox();
const mid = (b) => [b.x + b.width / 2, b.y + b.height / 2];
const key = (page, k, mods = {}) => E(page, ([k, m]) => document.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, ...m })), [k, mods]);

let page = await open();
const M = "tutto.mac";
// 1 drag a window by its title bar
let b = await box(page, '.wins > [data-w="files"] .tb');
let x0 = await E(page, () => tutto.mac.winState("files").x);
await page.mouse.move(b.x + 330, b.y + 20); await page.mouse.down(); await page.mouse.move(b.x + 250, b.y + 60, { steps: 8 }); await page.mouse.up();
let x1 = await E(page, () => tutto.mac.winState("files").x);
check("a window drags by its title bar", x1 < x0 - 40, `x ${x0} → ${x1}`);
// 2 a click brings a window forward
b = await box(page, '.wins > [data-w="term"] .body');
await page.mouse.click(b.x + b.width - 30, b.y + b.height - 30);
check("a click brings a window to the front", await E(page, () => tutto.mac.frontId) === "term");
// 3 traffic lights show their glyphs on hover
b = await box(page, '.wins > [data-w="term"] .tl');
await page.mouse.move(b.x + 6, b.y + 6);
check("traffic lights show their glyphs on hover", await E(page, () => getComputedStyle(document.querySelector('.wins > [data-w="term"] .tl svg')).opacity) === "1");
// 4 close, 5 reopen from the Dock with a bounce
await page.locator('.wins > [data-w="term"] .tl b[data-a="close"]').click();
check("the red light closes the window", await E(page, () => tutto.mac.winState("term").state) === "closed");
await page.locator('.dock2 [data-app="term"]').click();
const bounced = await E(page, () => document.querySelector('.dock2 [data-app="term"]').classList.contains("bounce"));
check("the Dock reopens it, with a bounce", await E(page, () => tutto.mac.winState("term").state) === "open" && bounced);
// 6 minimise, 7 restore (click Notes forward first, as a person would)
b = await box(page, '.wins > [data-w="notes"] .body');
await page.mouse.click(b.x + 60, b.y + b.height - 40);
await page.locator('.wins > [data-w="notes"] .tl b[data-a="min"]').click();
check("the yellow light minimises to the Dock", await E(page, () => tutto.mac.winState("notes").state) === "min");
await page.locator('.dock2 [data-app="notes"]').click();
check("the Dock brings it back", await E(page, () => tutto.mac.winState("notes").state === "open" && tutto.mac.frontId === "notes"));
// 8 the Dock magnifies under the pointer
b = await box(page, '.dock2 [data-app="web"]');
await page.mouse.move(...mid(b));
await page.waitForTimeout(80);
check("the Dock magnifies under the pointer", (await box(page, '.dock2 [data-app="web"]')).width > b.width * 1.25, `${b.width.toFixed(0)} → ${(await box(page, '.dock2 [data-app="web"]')).width.toFixed(0)} px`);
// 9 right-click the desktop, 10 change the wallpaper from it
const wall = await box(page, ".wall");
await page.mouse.move(wall.x + 60, wall.y + wall.height - 140);
await page.mouse.click(wall.x + 60, wall.y + wall.height - 140, { button: "right" });
check("right-click on the desktop opens its menu", await E(page, () => !!document.querySelector(".menu")));
await page.locator('.menu .it:has-text("Change Wallpaper")').click();
check("Change Wallpaper… changes it", await E(page, () => tutto.mac.wallpaperIndex) === 1);
// 11 a menu bar menu
await page.locator('.mb .m:has-text("Window")').click();
await page.locator('.menu .it:has-text("Applications")').click();
check("Window menu lists the windows and switches", await E(page, () => tutto.mac.frontId) === "files");
// 12 Tutto's panel from its glyph
await page.locator(".mb .tutto").click();
check("Tutto's panel opens from its glyph", await E(page, () => tutto.mac.panelOpen));
// 13 a tool's name and keys
await page.locator('.p-tools [data-tool="record"]').hover();
await page.waitForTimeout(150);
const label = await E(page, () => document.querySelector(".toollabel").textContent.trim());
check("pointing at a tool shows its name and keys", label === "Record Screen⌃⇧R", label);
// 14-18 every chip opens its control
for (const c of ["awake", "clicker", "fan", "sound", "compress"]) {
  await page.locator(`[data-chip="${c}"]`).click();
  const ok = await E(page, (c) => document.querySelector(`[data-chip="${c}"]`).getAttribute("aria-expanded") === "true" && !!document.querySelector(".ctrlhost .ctrl"), c);
  check(`the ${c} chip opens its control`, ok);
}
// 19 mute Music: its playing badge goes, its window stops
await page.locator('[data-chip="sound"]').click();
await page.locator('.ctrl [data-app="music"]').click();
check("muting Music from Sound", await E(page, () => tutto.mac.musicMuted && !document.querySelector('.ctrl [data-app="music"] .badge.play')));
// 20 Stay Awake's time in the menu bar
await page.locator('[data-chip="awake"]').click();
await page.locator('.ctrl .seg button:has-text("1h")').click();
await page.waitForTimeout(1100);
const awake = await E(page, () => tutto.mac.awakeText);
check("Stay Awake puts its time beside the glyph", /^0:59:5\d|^1:00:00$/.test(awake), awake);
// 21 a tool runs from the panel (Clipboard History)
await page.locator('.p-tools [data-tool="clipboard"]').click();
await page.waitForTimeout(450);
check("a tool's click lights its keys and runs it", await E(page, () => tutto.mac.cbOpen));
// 22 clipboard: search, then paste into Notes
await page.keyboard.type("strip");
const rows = await E(page, () => tutto.mac.clipboardRows);
await page.keyboard.press("Enter");
const pasted = await E(page, () => [tutto.mac.pastedText, tutto.mac.frontId]);
check("clipboard history searches and pastes into Notes", rows === 1 && pasted[0].includes("strip widths") && pasted[1] === "notes", `${rows} row, "${pasted[0]}"`);
// 23 ⌘Tab: bare Tab over the screen
await page.mouse.move(wall.x + 700, wall.y + 300);
await page.keyboard.press("Tab");
const sw = await E(page, () => [tutto.mac.swOpen, document.querySelectorAll(".sw2 .card").length, tutto.mac.swSelection]);
await page.keyboard.press("Tab");
const sel2 = await E(page, () => tutto.mac.swSelection);
await page.keyboard.press("Enter");
check("Tab opens the switcher, moves, and switches", sw[0] && sw[1] >= 5 && sel2 === sw[2] + 1 && !(await E(page, () => tutto.mac.swOpen)), `${sw[1]} cards`);
// 24 ⇧⌘1 as a DOM event: select an area, the editor opens, drawing marks it
await key(page, "1", { metaKey: true, shiftKey: true });
const shade = await E(page, () => !!document.querySelector(".shade2"));
await page.mouse.move(wall.x + 400, wall.y + 150); await page.mouse.down(); await page.mouse.move(wall.x + 760, wall.y + 420, { steps: 6 }); await page.mouse.up();
await page.waitForTimeout(100);
const cv = await box(page, ".ed canvas");
await page.mouse.move(cv.x + cv.width * 0.3, cv.y + cv.height * 0.5); await page.mouse.down(); await page.mouse.move(cv.x + cv.width * 0.6, cv.y + cv.height * 0.6, { steps: 5 }); await page.mouse.up();
check("⇧⌘1 selects an area, opens the editor, and draws", shade && await E(page, () => tutto.mac.editorOpen && tutto.mac.editorInk > 50));
// 25 Copy closes it with a toast
await page.locator('.ed [data-a="copy"]').click();
const cp = await E(page, () => [tutto.mac.editorOpen, tutto.mac.toastText, scrollY]);
check("Copy closes the editor with a toast", !cp[0] && cp[1] === "Copied", JSON.stringify(cp));
// 26 ⌃⇧V as a DOM event opens clipboard history
await key(page, "V", { ctrlKey: true, shiftKey: true });
check("⌃⇧V opens clipboard history", await E(page, () => tutto.mac.cbOpen));
await page.keyboard.press("Escape");
// 27 the strip: on, →, R, Esc puts windows back
await page.locator('.os:not(.clone) > .widget [data-todo="strip"]').click();
const s0 = await E(page, () => tutto.mac.stripState);
await page.mouse.move(wall.x + 700, wall.y + 300);
await page.keyboard.press("ArrowRight");
const s1 = await E(page, () => tutto.mac.stripState);
await page.keyboard.press("r");
const s2 = await E(page, () => tutto.mac.stripState);
await page.keyboard.press("Escape");
check("the strip lines windows up, → moves, R widens, Esc puts them back", s0.on && s1.focus !== s0.focus && s2.width !== s1.width && !(await E(page, () => tutto.mac.stripState.on)), JSON.stringify([s0, s1, s2]));
// 28 the things-to-try widget ticked itself
const count = await E(page, () => document.querySelector(".widget .count").textContent);
check("things to try ticked itself", count === "8 of 8", count);
await page.close();

// ---------- The ghost cursor hands over on the first real move ----------
page = await open("");
await page.locator("#screen").scrollIntoViewIfNeeded();
await page.waitForFunction(() => tutto.tour.running, null, { timeout: 6000 });
const tourCount = await E(page, () => document.querySelector(".widget .count").textContent);
const s = await box(page, "#screen");
await page.mouse.move(s.x + 300, s.y + 300); await page.mouse.move(s.x + 320, s.y + 310);
await page.waitForTimeout(200);
check("the ghost tour runs, ticks nothing, and hands over on a real move", await E(page, () => !tutto.tour.running && tutto.tour.handedOver && document.querySelector(".ghostcur").classList.contains("off")) && tourCount === "0 of 8");

// ---------- Section demos ----------
const sd = await box(page, "#demo-switcher .ms");
await page.locator("#demo-switcher").scrollIntoViewIfNeeded();
const sd2 = await box(page, "#demo-switcher .ms");
await page.mouse.move(sd2.x + 40, sd2.y + 90); const d0 = await E(page, () => window.__switcherDemo);
await page.mouse.move(sd2.x + sd2.width - 60, sd2.y + 90, { steps: 6 }); const d1 = await E(page, () => window.__switcherDemo);
check("section: the switcher scrubs under the pointer", d0 !== d1, `${d0} → ${d1}`);
await page.locator("#demo-readings").scrollIntoViewIfNeeded();
const r0 = await E(page, () => [...document.querySelectorAll("#demo-readings .rd-t i")].map((i) => i.textContent).join());
await page.waitForTimeout(2300);
const r1 = await E(page, () => [...document.querySelectorAll("#demo-readings .rd-t i")].map((i) => i.textContent).join());
check("section: the readings move", r0 !== r1, `${r0} → ${r1}`);
await page.locator('#demo-mute [data-app="music"]').click();
check("section: an app mutes on click", await E(page, () => document.querySelector('#demo-mute [data-app="music"]').getAttribute("aria-pressed") === "true"));
await page.locator("#demo-clipboard input").fill("lemon");
check("section: the clipboard search filters", await E(page, () => document.querySelectorAll("#demo-clipboard li:not(.cd-e)").length) === 1);
check("section: agents list their sessions", await E(page, () => document.querySelectorAll("#demo-agents .ad-r").length) === 3);
await page.locator("#faq details").first().click();
check("FAQ opens", await E(page, () => document.querySelector("#faq details").open));
await page.close();

// ---------- Phone: the panel by touch ----------
page = await open("", 390, 844, { hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
await page.locator('.phone-hero [data-tool="clipboard"]').tap();
await page.locator('.phone-hero [data-chip="sound"]').tap();
const ph = await E(page, () => ({ overflow: document.documentElement.scrollWidth - innerWidth, sound: document.querySelector('.phone-hero [data-chip="sound"]').getAttribute("aria-expanded"), mac: !!document.querySelector(".os") }));
check("phone: Tutto's panel works by touch, no sideways scroll, no shrunk desktop", ph.overflow <= 0 && ph.sound === "true" && !ph.mac, JSON.stringify(ph));
await page.close();

check("no console errors", errors.length === 0, errors.slice(0, 3).join(" | "));
const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed} of ${results.length} passed`);
await browser.close();
process.exit(failed ? 1 : 0);
