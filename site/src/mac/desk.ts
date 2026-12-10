// The model Mac's chrome, laid out in points as macOS 26 lays it out on a 1512 x 982 screen (a 14-inch
// MacBook Pro at its default size). Every number here was measured from screencaptures of real
// windows over this page's own wallpaper (tests/capture-ref.sh, tests/accuracy.py); the glyphs and
// icons are drawn for this page and are none of Apple's.
import { ICON_BASE, ICON_RIM, appName, glyphs, icons, setGlyphs } from "./apps";
import { glyph } from "../icons";

export const W = 1512, H = 982, MB = 33;

// ---------------------------------------------------------------- menu bar
// A title's ink as AppKit draws it, in points: titles sit 21.8 pt of empty space apart, the first
// (the app's name, bold) at 55 pt from the left edge.
const INK: Record<string, number> = {
  Finder: 40, TextEdit: 52, Terminal: 54.5, Safari: 37, Notes: 37, Music: 37, Messages: 59, "System Settings": 101, Mail: 28, Photos: 47, Calendar: 61, Maps: 34, Preview: 53, "Script Editor": 82,
  File: 20.25, Edit: 22.25, View: 28.25, Go: 16.13, Window: 47.25, Help: 26.5, Format: 41.5, Shell: 28, History: 42, Bookmarks: 66, Song: 33, Controls: 57, Account: 55, Mailbox: 53, Message: 55, Image: 37, Tools: 34, Script: 37,
};
export const MENUS: Record<string, string[]> = {
  files: ["File", "Edit", "View", "Go", "Window", "Help"],
  text: ["File", "Edit", "Format", "View", "Window", "Help"],
  term: ["Shell", "Edit", "View", "Window", "Help"],
  web: ["File", "Edit", "View", "History", "Bookmarks", "Window", "Help"],
  notes: ["File", "Edit", "Format", "View", "Window", "Help"],
  settings: ["Edit", "View", "Window", "Help"],
  music: ["File", "Edit", "Song", "View", "Controls", "Account", "Window", "Help"],
};
export function menuTitlesHTML(app: string): string {
  const name = appName[app] ?? "Finder";
  let x = 55 - (app === "text" || app === "term" ? 0.5 : 0);
  return [name, ...(MENUS[app] ?? MENUS.files)].map((t, i) => {
    const html = `<span class="m${i ? "" : " app"}" style="left:${x}px">${t}</span>`;
    x += (INK[t] ?? t.length * 7.4) + 21.8;
    return html;
  }).join("");
}

// The status items, right to left from the clock: each glyph sits at the left of a slot as wide as
// the space from its ink to the next item's ink.
const status: [string, number, string, string][] = [
  // id, slot, glyph, aria
  ["ext", 40, `<span class="g ext">${glyphs.cube}</span>`, ""],
  ["tutto", 37.5, `<span class="g tg">${glyph(18)}</span>`, "Tutto"],
  ["play", 37, `<span class="g play">${glyphs.play}</span>`, ""],
  ["wave", 37, `<span class="g wave">${glyphs.wave}</span>`, ""],
  ["moon", 37.5, `<span class="g moon">${glyphs.moon}</span>`, ""],
  ["bt", 31.5, `<span class="g bt">${glyphs.bt}</span>`, ""],
  ["input", 43.5, `<span class="g input">EN</span>`, ""],
  ["wifi", 35.5, `<span class="g wifi">${glyphs.wifi}</span>`, ""],
  ["battery", 47, `<span class="g battery">${glyphs.battery}</span>`, ""],
  ["cc", 37.5, `<span class="g cc">${glyphs.toggles}</span>`, ""],
];
export function statusHTML(): string {
  return status.map(([id, slot, g, aria]) => id === "tutto"
    ? `<button type="button" class="si tutto" style="width:${slot}px" aria-label="${aria}" aria-haspopup="dialog" aria-expanded="false">${g}<span class="time" hidden></span></button>`
    : `<span class="si ${id}" style="width:${slot}px" aria-hidden="true">${g}</span>`).join("");
}

// ---------------------------------------------------------------- Dock
// 64 pt tiles 4 pt apart, a 35 pt gap with a hairline between the apps kept in the Dock, the recent
// ones and the Trash; the shelf is 83.5 pt tall and its bottom 6 pt above the screen's edge.
export const DOCK = {
  kept: ["files", "chat", "settings", "web", "photos", "music", "notes", "mail", "calendar", "code", "term"],
  recent: ["text", "maps", "preview"],
};
export const BADGES: Record<string, number> = { chat: 3, settings: 1, mail: 2 };

// ---------------------------------------------------------------- windows
export interface Win { id: string; app: string; title: string; x: number; y: number; w: number; h: number; state: "open" | "min" | "closed" }

const tl = `<span class="tl"><b data-a="close">${glyphs.x}</b><b data-a="min">${glyphs.minus}</b><b data-a="zoom">${glyphs.full}</b></span>`;
const cap = (items: string, cls = "") => `<span class="cap2 ${cls}">${items}</span>`;
const i = (g: string, cls = "") => `<i class="${cls}">${g}</i>`;

/** Finder's grid: the first apps in /Applications, A to F, with icons drawn here. */
export const FINDER_APPS: [string, string, string][] = [
  ["App Store", "#5aa8ff", "#1f6ff0"], ["Apps", "#9aa0aa", "#6c727c"], ["Automator", "#d7dbe2", "#8c939e"], ["Books", "#ffb54d", "#ff8a1f"], ["Calculator", "#a6abb3", "#6f7680"], ["Calendar", "#ff6a5f", "#e8433a"],
  ["Chess", "#d9b48a", "#8a6440"], ["Clock", "#e9eaee", "#9aa0aa"], ["Contacts", "#c9b39a", "#8f7a64"], ["Dictionary", "#e9eaee", "#b2b7bf"], ["FaceTime", "#6ee07a", "#2fb24b"], ["Find My", "#6ee07a", "#1fa84a"],
  ["Font Book", "#d2d5db", "#7d838d"], ["Freeform", "#5ad1e6", "#1a8fb8"], ["Games", "#ff7a6b", "#e0443a"], ["Home", "#ffb547", "#ff8a1f"], ["Image Capture", "#9fd0ff", "#4f8fe0"], ["Image Playground", "#c7a6ff", "#7a5cf0"],
  ["Journal", "#b8a0ff", "#7c55f0"], ["Launchpad", "#9fb4ff", "#5f78f0"], ["Mail", "#7cc4ff", "#2f86f6"], ["Maps", "#8be08a", "#2fb24b"], ["Messages", "#7be67f", "#2fc04a"], ["Mission Control", "#e9eaee", "#9aa0aa"],
];

/** A circle as a path, for the glyphs below. */
const ci = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
/** Each app's pictogram, drawn here (no Apple artwork): a path on the 1024 grid, stroked ("s") or filled ("f"). */
const FINDER_GLYPHS: Record<string, [string, "s" | "f"]> = {
  "App Store": ["M356 430h312l-26 250H382z M440 430v-34a72 72 0 0 1 144 0v34", "s"],
  "Apps": [[404, 512, 620].flatMap((y) => [404, 512, 620].map((x) => ci(x, y, 36))).join(""), "f"],
  "Automator": [ci(512, 512, 92) + Array.from({ length: 8 }, (_, a) => { const t = (a * Math.PI) / 4, c = Math.cos(t), n = Math.sin(t); return `M${(512 + 130 * c).toFixed(0)} ${(512 + 130 * n).toFixed(0)}L${(512 + 176 * c).toFixed(0)} ${(512 + 176 * n).toFixed(0)}`; }).join("") + ci(512, 512, 26), "s"],
  "Books": ["M512 400c-50-36-110-46-176-40v290c66-6 126 4 176 40c50-36 110-46 176-40V360c-66-6-126 4-176 40zM512 400v290", "s"],
  "Calculator": ["M430 390v80M390 430h80 M554 430h80 M404 564l52 52M456 564l-52 52 M554 572h80M554 612h80", "s"],
  "Calendar": ["M360 372h304v300H360z M360 440h304 M420 520h1M492 520h1M564 520h1M420 600h1M492 600h1", "s"],
  "Chess": [ci(512, 404, 48) + "M468 470h88l42 170H426z M392 668h240", "s"],
  "Clock": [ci(512, 512, 176) + "M512 512V392M512 512l84 60", "s"],
  "Contacts": [ci(512, 440, 72) + "M370 690a142 124 0 0 1 284 0", "s"],
  "Dictionary": ["M384 340h248a20 20 0 0 1 20 20v330H404a20 20 0 0 1-20-20z M384 650a20 20 0 0 1 20-20h248 M470 566l42-122 42 122M486 524h52", "s"],
  "FaceTime": ["M336 424h224a28 28 0 0 1 28 28v120a28 28 0 0 1-28 28H336a28 28 0 0 1-28-28V452a28 28 0 0 1 28-28z M588 484l124-64v184l-124-64", "s"],
  "Find My": [ci(512, 512, 176) + ci(512, 512, 96) + ci(512, 512, 18), "s"],
  "Font Book": ["M352 664l104-304 104 304M390 560h132 " + ci(632, 606, 56) + "M688 550v114", "s"],
  "Freeform": ["M332 640c44-210 128-210 162-84s118 124 196-110", "s"],
  "Games": ["M408 436h208c62 0 104 62 116 152s-62 112-104 42l-30-50H426l-30 50c-42 70-116 48-104-42s54-152 116-152z M428 500v64M396 532h64 M600 512h1M644 552h1", "s"],
  "Home": ["M336 524L512 368l176 156 M384 488v196h256V488 M472 684v-104h80v104", "s"],
  "Image Capture": ["M352 430h76l30-50h108l30 50h76a20 20 0 0 1 20 20v214a20 20 0 0 1-20 20H352a20 20 0 0 1-20-20V450a20 20 0 0 1 20-20z" + ci(512, 556, 72), "s"],
  "Image Playground": ["M512 330c20 112 70 162 182 182-112 20-162 70-182 182-20-112-70-162-182-182 112-20 162-70 182-182z", "f"],
  "Journal": ["M384 336h256v360H384z M436 336v360 M576 336v112l-30-24-30 24V336", "s"],
  "Launchpad": [[[376, 376], [528, 376], [376, 528], [528, 528]].map(([x, y]) => `M${x + 30} ${y}h60a30 30 0 0 1 30 30v60a30 30 0 0 1-30 30h-60a30 30 0 0 1-30-30v-60a30 30 0 0 1 30-30z`).join(""), "f"],
  "Mail": ["M336 396h352v240H336z M340 404l172 132 172-132", "s"],
  "Maps": ["M336 400l112-40 128 40 112-40v280l-112 40-128-40-112 40z M448 360v280M576 400v280", "s"],
  "Messages": ["M512 360c-100 0-180 64-180 144 0 46 26 86 68 112-6 30-24 56-48 72 50-2 92-20 120-46 14 2 26 4 40 4 100 0 180-64 180-142s-80-144-180-144z", "s"],
  "Mission Control": ["M328 380h160v112H328zM536 380h160v112H536zM400 540h224v132H400z", "s"],
};

function appTile(name: string, c1: string, c2: string, k: number) {
  const [d, mode] = FINDER_GLYPHS[name] ?? [ci(512, 512, 150), "f"];
  const paint = mode === "f" ? `fill="url(#ft${k})"` : `fill="none" stroke="url(#ft${k})" stroke-width="38" stroke-linecap="round" stroke-linejoin="round"`;
  return `<span class="fic"><svg viewBox="0 0 1024 1024" aria-hidden="true"><defs><linearGradient id="ft${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>
    ${ICON_BASE}<path d="${d}" ${paint} transform="matrix(1.2 0 0 1.2 -102.4 -102.4)"/>${ICON_RIM}</svg></span><span class="lab${name === "Image Playground" ? " dim" : ""}">${name}</span>`;
}

const side = (rows: [string, string, string?][]) => rows.map(([g, t, extra]) => g === "h" ? `<h6>${t}</h6>` : `<a${t === "Applications" ? ' class="on"' : ""}><span class="sg">${g}</span><span class="st">${t}</span>${extra ? `<span class="sx">${extra}</span>` : ""}</a>`).join("");

export function winHTML(w: Win, opts: { fixture?: boolean } = {}): string {
  let tb = "", body = "", cls = "";
  switch (w.app) {
    case "files":
      cls = "tool";
      tb = `${cap(i(glyphs.back) + `<span class="sep"></span>` + i(glyphs.fwd), "nav off")}<span class="ttl">Applications</span>
        ${cap(i(glyphs.grid, "w") + i(glyphs.updown, "s"), "view")}${cap(i(glyphs.group, "w") + i(glyphs.down, "s"), "group")}
        ${cap(i(glyphs.share) + i(glyphs.tag) + i(glyphs.more), "acts")}${cap(i(glyphs.search), "find")}`;
      body = `<nav class="side">${side([
        [glyphs.clock, "Recents"], [glyphs.shared, "Shared"], ["h", "Favorites"],
        [glyphs.apps, "Applications"], [glyphs.desk, "Desktop"], [glyphs.doc, "Documents"], [glyphs.dl, "Downloads"], ["h", "Locations"],
        [glyphs.cloud, "iCloud Drive", glyphs.warn], [glyphs.home, "guest"], [glyphs.drive, "Macintosh HD"], [glyphs.drive, "Backup", glyphs.eject],
      ])}</nav><div class="grid">${FINDER_APPS.map(([n, a, b], k) => `<div class="fi">${appTile(n, a, b, k)}</div>`).join("")}</div>`;
      break;
    case "web": {
      cls = "tool";
      const url = opts.fixture ? "tutto-tan.vercel.app/sample" : "github.com/PikaChewey/Tutto";
      tb = `${cap(i(glyphs.sidebar) + i(glyphs.down, "s"), "sb")}${cap(i(glyphs.back) + `<span class="sep"></span>` + i(glyphs.fwd), opts.fixture ? "nav off" : "nav")}
        <span class="url${opts.fixture ? " sel" : ""}"><span class="ug">${glyphs.compass}</span><span class="ut">${opts.fixture ? `file:///guest/sample/${"ref-page.html"}` : url}</span><span class="ur">${glyphs.reload}</span></span>
        ${cap(i(glyphs.share) + i(glyphs.plus) + i(glyphs.tabs), "acts")}`;
      body = opts.fixture
        ? `<div class="banner"><span class="bx">${glyphs.xcirc}</span><span class="bi"></span><span class="bt"><b>Make Safari your default browser?</b><span>Safari brings faster performance, increased privacy protection, and longer battery life. It can even import all your bookmarks, history, and passwords when you switch.</span></span><span class="bb">Make Safari Default</span></div>
           <div class="page sample"><h1>Sample page</h1><p>A plain page for checking the window around it: the toolbar, the address field and the tab bar.</p><p>Nothing here changes; it only has to look the same each time.</p></div>`
        : `<div class="page gh">
          <div class="crumb"><span class="av"></span>PikaChewey / <b>Tutto</b><span class="pub">Public</span></div>
          <div class="readme"><div class="rh"><img src="icon-256.webp" alt="" width="54" height="54"><div><h2>Tutto</h2><p>Every Mac utility you actually use, in one quiet menu bar app.</p></div></div>
          <p class="lead">Seventeen everyday tools in one native Swift app. The app is 14 MB, it uses about 20 MB of memory when it starts and no measurable CPU while idle.</p>
          <div class="rcols"><img src="panel-1x.webp" alt="" width="200" height="524"><ul><li><b>System</b> battery, CPU, GPU, memory, temperatures, fans</li><li><b>Agents</b> Claude Code and Codex sessions, unread chats, usage</li><li><b>⌘Tab</b> a card for every window</li><li><b>Screenshots</b> area, editor, scrolling, recording</li><li><b>Clipboard</b> history that pastes where you were</li><li><b>Sound</b> any app's own level, or muted</li></ul></div></div></div>`;
      break;
    }
    case "notes":
      cls = "tool";
      tb = `${cap(i(glyphs.sidebar), "sb")}${cap(i(glyphs.list) + i(glyphs.grid), "lv")}${cap(i(glyphs.trash), "del")}<span class="fill"></span>
        ${cap(i(glyphs.compose), "new")}${cap(i(glyphs.aa) + i(glyphs.checklist) + i(glyphs.table) + i(glyphs.attach), "fmt")}${cap(i(glyphs.lock) + i(glyphs.share), "acts")}${cap(i(glyphs.search), "find")}`;
      body = `<div class="nlist"><h6>Today</h6>${[["Launch checklist", "9:41 AM", "Screens for the README, one per tool"], ["Strip widths", "9:12 AM", "25, 33, 50, 66 and 75 percent"]].map(([t, d, p], k) => `<div class="nr${k ? "" : " on"}"><b>${t}</b><span><em>${d}</em>${p}</span></div>`).join("")}
          <h6>Previous 7 Days</h6>${[["Ideas", "Monday", "A tour that plays until you move"], ["Groceries", "Sunday", "Oats, lemons, coffee"]].map(([t, d, p]) => `<div class="nr"><b>${t}</b><span><em>${d}</em>${p}</span></div>`).join("")}</div>
        <div class="ned"><p class="meta">December 8, 2026 at 9:41 AM</p><h1>Launch checklist</h1>
          <ul class="chk"><li class="on">Screens for the README, one per tool</li><li class="on">Check the panel over a white page</li><li>Ask about the strip widths before Friday</li><li>Record the tour clip</li></ul>
          <p>Paste below with ⌃⇧V:</p><p class="paste-target"></p></div>`;
      break;
    case "term":
      cls = "plain";
      tb = `<span class="ttl left"><span class="fold">${glyphs.folder}</span>${w.title}</span>`;
      body = `<div class="term"><div>Test Suite 'All tests' started at 2026-12-08 09:41:02.118.</div><div>Test Suite 'TuttoTests.xctest' started.</div><div>    Executed 570 tests, with 0 failures (0 unexpected) in 16.2 (16.4) seconds</div><div>Test Suite 'All tests' passed at 2026-12-08 09:41:18.512.</div><div>&nbsp;</div><div><span class="cur"></span></div></div>`;
      break;
    case "text":
      cls = "plain";
      tb = `<span class="ttl left"><span class="dg">${glyphs.txtdoc}</span>${w.title}<span class="dc">${glyphs.down}</span></span>`;
      body = `<div class="doc">Launch notes\n\nScreens for the README, one per tool.\nAsk about the strip widths before Friday.\nCheck the panel over a white page and a dark one.\nRecord the tour at 1440 x 900.\n</div>`;
      break;
    case "settings": {
      cls = "tool";
      const row = (c: string, g: string, t: string, on = false) => `<a class="${on ? "on" : ""}"><span class="sico" style="--c:${c}">${setGlyphs[g]}</span>${t}</a>`;
      tb = `${cap(i(glyphs.back) + `<span class="sep"></span>` + i(glyphs.fwd), "nav")}`;
      body = `<nav class="side"><span class="srch">${glyphs.search}<span>Search</span></span>
        <a class="acct"><span class="av">G</span><span><b>Guest User</b><small>Apple Account</small></span></a>
        <a class="warn">iCloud Storage Full<span class="bdg">1</span></a>
        ${row("#3d8ef7", "wifi", "Wi-Fi")}${row("#3d8ef7", "bt", "Bluetooth")}${row("#3d8ef7", "net", "Network")}${row("#3d8ef7", "vpn", "VPN")}${row("#34c759", "batt", "Battery")}
        <span class="gap"></span>${row("#c7c7cc", "gear", "General", true)}${row("#3d8ef7", "access", "Accessibility")}${row("#e5e5ea", "look", "Appearance")}${row("#c86bff", "spark", "Apple Intelligence &amp; Siri")}${row("#c7c7cc", "dock", "Desktop &amp; Dock")}${row("#3d8ef7", "disp", "Displays")}${row("#c7c7cc", "mbar", "Menu Bar")}${row("#c7c7cc", "spot", "Spotlight")}${row("#5ac8fa", "wall", "Wallpaper")}</nav>
        <div class="pane"><div class="hero"><span class="big">${setGlyphs.gear}</span><h2>General</h2><p>Manage your overall setup and preferences for Mac, such as software updates, device language, AirDrop, and more.</p></div>
        ${[[["about", "About"], ["update", "Software Update"], ["disk", "Storage"]], [["care", "AppleCare &amp; Warranty", "#ff453a"]], [["air", "AirDrop &amp; Continuity", "#3d8ef7"]], [["key", "AutoFill &amp; Passwords"], ["time", "Date &amp; Time", "#3d8ef7"], ["lang", "Language &amp; Region", "#3d8ef7"], ["items", "Login Items &amp; Extensions"], ["shr", "Sharing"]]].map((g) => `<div class="grp">${g.map(([k, t, c]) => `<div class="li"><span class="sico"${c ? ` style="--c:${c}"` : ""}>${setGlyphs[k]}</span>${t}<span class="chev">${glyphs.chev}</span></div>`).join("")}</div>`).join("")}</div>`;
      break;
    }
    case "music":
      cls = "plain";
      tb = `<span class="ttl">Music</span>`;
      body = `<div class="mus"><div class="art"></div><b>Slow Light</b><span>Evening Set</span><div class="eq">${"<i></i>".repeat(12)}</div><div class="mbar"><i></i></div></div>`;
      break;
  }
  return `<section class="mw ${cls} app-${w.app}" data-w="${w.id}" aria-label="${appName[w.app]} window">${tl}<div class="tb">${tb}</div><div class="body">${body}</div></section>`;
}

// ---------------------------------------------------------------- the reference fixture
/** ?fixture=ref&scene=…: the frames, front app and Dock that tests/capture-ref.sh captured, so the
 *  model and the real Mac can be compared pixel for pixel. */
export const SCENES: Record<string, { win?: [string, number, number, number, number]; front: string; dots: number[]; recent?: string[] }> = {
  desk: { front: "files", dots: [0, 3, 4, 5, 7, 8, 9, 11] },
  finder: { win: ["files", 296, 139, 920, 436], front: "files", dots: [0, 3, 4, 5, 7, 8, 9, 11] },
  textedit: { win: ["doc", 152, 73, 656, 422], front: "text", dots: [0, 3, 4, 5, 7, 8, 9, 11, 14], recent: ["text", "maps", "preview", "code"] },
  terminal: { win: ["term", 8, 41, 860, 499], front: "term", dots: [0, 3, 4, 5, 7, 8, 9, 11, 14], recent: ["term", "maps", "preview", "text"] },
  safari: { win: ["web", 94, 33, 1324, 859], front: "web", dots: [0, 3, 4, 5, 7, 8, 9, 11, 14], recent: ["maps", "preview", "term", "web"] },
  settings: { win: ["settings", 395, 128, 723, 669], front: "settings", dots: [0, 2, 3, 4, 5, 7, 8, 9, 11] },
  notes: { win: ["notes", 220, 110, 1000, 640], front: "notes", dots: [0, 3, 4, 5, 6, 7, 8, 9, 11] },
  menu: { front: "files", dots: [0, 3, 4, 5, 7, 8, 9, 11] },
  panel: { front: "files", dots: [0, 3, 4, 5, 7, 8, 9, 11] },
};
