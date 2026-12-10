// Drives the v2 page's "Things to try" from its own buttons, each on its own fresh page, and asserts
// the item ticked and its effect happened; then the panel on a shorter screen and on a phone.
// (tests/drive2.mjs does the same items the way a visitor would, by pointer and keys.)
// node tests/drive.mjs [url]   (default http://localhost:4521/)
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

// What each item's button must leave behind, besides its tick
const effect = {
  panel: () => tutto.mac.panelOpen,
  hover: () => !document.querySelector(".toollabel")?.hidden && /⌃⇧R/.test(document.querySelector(".toollabel").textContent),
  mute: () => tutto.mac.musicMuted,
  awake: () => /^0:59:5\d$|^1:00:00$/.test(tutto.mac.awakeText),
  switcher: () => tutto.mac.frontId !== window.__front0,
  clipboard: () => tutto.mac.frontId === "notes" && tutto.mac.pastedText.length > 5,
  capture: () => tutto.mac.editorOpen,
  strip: () => tutto.mac.stripState.on,
};
const wait = { mute: 900, awake: 1600, switcher: 2000, clipboard: 1900, capture: 900, strip: 600 };

const ids = await (async () => { const p = await open(); const v = await E(p, () => [...document.querySelectorAll(".widget .todo")].map((b) => b.dataset.todo)); await p.close(); return v; })();
check("Things to try lists eight items", ids.length === 8, ids.join(", "));
for (const id of ids) {
  const page = await open();
  await E(page, () => { window.__front0 = tutto.mac.frontId; });
  await page.locator(`.widget [data-todo="${id}"]`).click();
  await page.waitForTimeout(wait[id] ?? 500);
  const st = await E(page, ([id, f]) => ({ done: document.querySelector(`.widget [data-todo="${id}"]`).classList.contains("done"), fx: new Function(`return (${f})()`)(), count: document.querySelector(".widget .count").textContent }), [id, effect[id].toString()]);
  check(`"${id}" from its button ticks and runs`, st.done && st.fx, st.count);
  await page.close();
}

// A shorter screen: Sound opens in view and an app mutes by click
let page = await open("?notour", 1280, 760);
await page.locator(".mb .tutto").click();
await page.locator('[data-chip="sound"]').click();
await page.waitForTimeout(500);
await page.locator('.ctrl [data-app="music"]').click();
check("1280 × 760: Sound opens and Music mutes by click", await E(page, () => tutto.mac.musicMuted));
await page.close();

// Phone: the panel works by tap at 390 px, with no sideways scroll
page = await open("", 390, 844, { deviceScaleFactor: 2, hasTouch: true, isMobile: true });
await page.locator('.phone-hero [data-chip="sound"]').scrollIntoViewIfNeeded();
await page.locator('.phone-hero [data-chip="sound"]').tap();
const ph = await E(page, () => ({ overflow: document.documentElement.scrollWidth - innerWidth, sound: document.querySelector('.phone-hero [data-chip="sound"]').getAttribute("aria-expanded") }));
check("phone: a chip opens by tap, no sideways scroll", ph.overflow <= 0 && ph.sound === "true", JSON.stringify(ph));
await page.close();

check("no console errors", errors.length === 0, errors.join(" | "));
const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed} of ${results.length} passed`);
await browser.close();
process.exit(failed ? 1 : 0);
