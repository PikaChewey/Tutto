// The model Mac: a macOS 26 desktop (windows that drag, focus, close, minimise and come back from
// the Dock, a magnifying Dock, menus, a live clock) with Tutto running in it as it runs on a real
// Mac. Every action reports through `done` so the things-to-try widget and the tests see it.
import { Panel, type PanelEvent } from "../panel";
import { appName, ensureIconDefs, fileIcon, files, glyphs, icons, notes, terminal, wallpaper } from "./apps";
import { glyph, small } from "../icons";

export type Done = "panel" | "hover" | "mute" | "awake" | "switcher" | "clipboard" | "capture" | "strip";

interface Win { id: string; app: string; title: string; x: number; y: number; w: number; h: number; plain?: boolean; state: "open" | "min" | "closed" }

export const W = 1440, H = 900, MB = 33;
const WIDTHS = [0.33, 0.5, 0.66, 0.75];

const clips = [
  { t: "Ask about the strip widths before Friday", k: "Text", src: "Notes", ic: "notes" },
  { t: "https://github.com/PikaChewey/Tutto", k: "Link", src: "Browser", ic: "web" },
  { t: "#0A84FF", k: "Text", src: "Files", ic: "files", sw: "#0A84FF" },
  { t: "git clone https://github.com/PikaChewey/Tutto.git", k: "Text", src: "Terminal", ic: "term" },
  { t: "Executed 570 tests, with 0 failures in 16.2 seconds", k: "Text", src: "Terminal", ic: "term" },
  { t: "Panel.png · 640 × 1676", k: "Image", src: "Files", ic: "files" },
  { t: "Launch notes for the README", k: "Text", src: "Notes", ic: "notes" },
];

export class Mac {
  root = document.createElement("div");
  panel: Panel;
  private wins: Win[] = [
    { id: "files", app: "files", title: "Documents", x: 372, y: 58, w: 760, h: 470, state: "open" },
    { id: "web", app: "web", title: "github.com/PikaChewey/Tutto", x: 540, y: 120, w: 840, h: 586, state: "open" },
    { id: "notes", app: "notes", title: "Notes", x: 346, y: 250, w: 620, h: 470, state: "open" },
    { id: "term", app: "term", title: "app — -zsh — 92×22", x: 820, y: 470, w: 580, h: 300, plain: true, state: "open" },
    { id: "music", app: "music", title: "Music", x: 1060, y: 96, w: 330, h: 300, state: "min" },
    { id: "doc", app: "text", title: "Launch notes.txt", x: 140, y: 420, w: 656, h: 422, plain: true, state: "min" },
  ];
  private order: string[] = ["files", "web", "term", "notes"];
  private z = 10;
  private wallIndex = 0;
  private muted = false;
  private awakeEnd = 0;
  private awakeTimer = 0;
  private strip: { on: boolean; focus: number; frames: Record<string, [number, number, number, number]>; widths: Record<string, number> } = { on: false, focus: 0, frames: {}, widths: {} };
  private swSel = -1;
  private swTimer = 0;
  private cbSel = 0;
  private cbQuery = "";
  private toastTimer = 0;
  private capture: { x0: number; y0: number; el: HTMLElement } | null = null;
  pointerOver = false;
  reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  constructor(private done: (d: Done) => void) {
    ensureIconDefs();
    this.root.className = "os";
    this.root.setAttribute("role", "application");
    this.root.setAttribute("aria-label", "A model Mac with Tutto running in its menu bar");
    this.panel = new Panel((e) => this.panelEvent(e));
    this.build();
    this.tick();
    setInterval(() => this.tick(), 1000);
  }

  // ======================= Building =======================

  private build() {
    this.root.innerHTML = `
      <div class="wall">${wallpaper(0)}</div>
      ${this.widgetHTML()}
      <div class="wins"></div>
      <div class="mb">
        <span class="m app">Notes</span><span class="m">File</span><span class="m">Edit</span><span class="m">Format</span><span class="m">View</span><span class="m">Window</span><span class="m">Help</span>
        <span class="r">
          <button type="button" class="si tutto" aria-label="Tutto" aria-haspopup="dialog" aria-expanded="false">${glyph(18)}<span class="time" hidden></span></button>
          <span class="si dotted" aria-hidden="true">${glyphs.cube}</span>
          <span class="si" aria-hidden="true">${glyphs.wave}</span>
          <span class="si" aria-hidden="true">${glyphs.play}</span>
          <span class="si" aria-hidden="true">${glyphs.moon}</span>
          <span class="si" aria-hidden="true">${glyphs.bt}</span>
          <span class="si" aria-hidden="true">${glyphs.wifi}</span>
          <span class="si" aria-hidden="true"><span class="badge-in">EN</span></span>
          <span class="si" aria-hidden="true">${glyphs.battery}</span>
          <span class="si" aria-hidden="true">${glyphs.spot}</span>
          <span class="si" aria-hidden="true">${glyphs.toggles}</span>
          <span class="clock"></span>
        </span>
      </div>
      <div class="dock2" aria-label="Dock">${["files", "web", "notes", "text", "term", "music", "chat", "settings"].map((a) => this.tileHTML(a)).join("")}<span class="div"></span>${this.tileHTML("trash")}</div>
      <div class="pw" hidden></div>
      <div class="sw2 tglass" role="listbox" aria-label="Windows"></div>
      <div class="cb tglass" role="dialog" aria-label="Clipboard history"></div>
      <div class="sbar tglass" aria-hidden="true"></div>
      <div class="toast2 tglass" role="status" aria-live="polite"><div class="th" hidden></div><div class="tx"><b></b><span></span></div></div>`;
    this.$(".pw").appendChild(this.panel.el);
    this.$(".wins").innerHTML = this.wins.map((w) => this.winHTML(w)).join("");
    this.wins.forEach((w) => this.place(w, false));
    this.restack();
    this.wire();
    this.placePanel();
  }

  private $<T extends HTMLElement = HTMLElement>(sel: string) { return this.root.querySelector<T>(sel)!; }
  private winEl(id: string) { return this.$(`.wins > [data-w="${id}"]`); }

  private tileHTML(a: string) {
    const name = a === "trash" ? "Trash" : appName[a];
    return `<button type="button" class="t${this.isRunning(a) ? " run" : ""}" data-app="${a}" aria-label="${name}" style="border:0;background:none;padding:0;cursor:default">
      <span class="ico2">${icons[a]}</span>${a === "chat" ? `<span class="bdg">2</span>` : ""}<span class="dot"></span><span class="tip">${name}</span></button>`;
  }
  private isRunning(a: string) { return this.wins.some((w) => w.app === a && w.state !== "closed"); }

  private widgetHTML() {
    const items: [Done, string][] = [
      ["panel", "Open Tutto in the menu bar"], ["hover", "Point at a tool for its keys"], ["mute", "Mute Music from Sound"],
      ["awake", "Stay awake for an hour"], ["switcher", "Switch windows with ⌘Tab"], ["clipboard", "Paste from clipboard history"],
      ["capture", "Capture an area and mark it up"], ["strip", "Line windows up on the strip"],
    ];
    return `<div class="widget" aria-label="Things to try">
      <div class="hd"><b>Things to try</b><span class="count">0 of ${items.length}</span></div>
      ${items.map(([id, t]) => `<button type="button" class="todo" data-todo="${id}"><span class="ck">${glyphs.check}</span>${t}</button>`).join("")}
      <p class="note">Over this screen, Tab, V and S stand in for ⌘Tab, ⌃⇧V and ⇧⌘1, which your browser keeps for itself.</p></div>`;
  }

  private winHTML(w: Win): string {
    const tl = `<span class="tl"><b data-a="close">${glyphs.x}</b><b data-a="min">${glyphs.minus}</b><b data-a="zoom">${glyphs.full}</b></span>`;
    let tb = "", body = "";
    switch (w.app) {
      case "files":
        tb = `<span class="cap2"><i>${glyphs.back}</i><span class="sep"></span><i>${glyphs.fwd}</i></span><span class="ttl">Documents</span><span style="flex:1"></span>
          <span class="cap2"><i>${glyphs.grid}</i><i>${glyphs.list}</i></span><span class="cap2"><i>${glyphs.share}</i></span><span class="cap2"><i>${glyphs.search}</i></span>`;
        body = `<div class="side">${this.sideHTML()}</div>
          <div class="fgrid">${files.map(([n, k]) => `<div class="fi"><span class="fic">${fileIcon(k)}</span><span>${n}</span></div>`).join("")}</div>`;
        break;
      case "web":
        tb = `<span class="cap2"><i>${glyphs.sidebar}</i></span><span class="cap2"><i>${glyphs.back}</i><i>${glyphs.fwd}</i></span>
          <span class="url">${glyphs.lock}<span>github.com/PikaChewey/Tutto</span></span><span class="cap2"><i>${glyphs.share}</i><i>${glyphs.plus}</i><i>${glyphs.tabs}</i></span>`;
        body = `<div class="page">
          <div class="crumb"><span class="av"></span>PikaChewey / <b>Tutto</b><span class="pub">Public</span></div>
          <div class="readme"><div class="rh"><img src="icon-256.webp" alt="" width="54" height="54"><div><h2>Tutto</h2><p>Every Mac utility you actually use, in one quiet menu bar app.</p></div></div>
          <p class="lead">Seventeen everyday tools in one native Swift app. The app is 14 MB, it uses about 20 MB of memory when it starts and no measurable CPU while idle.</p>
          <div class="rcols"><img src="panel-1x.webp" alt="" width="200" height="524"><ul><li><b>System</b> battery, CPU, GPU, memory, temperatures, fans</li><li><b>Agents</b> Claude Code and Codex sessions, unread chats, usage</li><li><b>⌘Tab</b> a card for every window</li><li><b>Screenshots</b> area, editor, scrolling, recording</li><li><b>Clipboard</b> history that pastes where you were</li><li><b>Sound</b> any app's own level, or muted</li></ul></div></div></div>`;
        break;
      case "notes":
        tb = `<span class="cap2"><i>${glyphs.sidebar}</i></span><span style="flex:1"></span><span class="cap2"><i>${glyphs.compose}</i></span><span class="cap2"><i>${glyphs.search}</i></span>`;
        body = `<div class="nlist">${notes.list.map(([t, d, p], i) => `<div class="nr${i === 0 ? " on" : ""}"><b>${t}</b><span><em>${d}</em> ${p}</span></div>`).join("")}</div>
          <div class="ned">${notes.body}</div>`;
        break;
      case "term":
        body = `<div class="term">${terminal}</div>`;
        break;
      case "text":
        body = `<div class="doc">Launch notes\n\nScreens for the README, one per tool.\nAsk about the strip widths before Friday.\nCheck the panel over a white page and a dark one.</div>`;
        break;
      case "music":
        tb = `<span class="ttl">Music</span>`;
        body = `<div class="mus"><div class="art"></div><b>Slow Light</b><span>Evening Set</span><div class="eq">${"<i></i>".repeat(12)}</div><div class="mbar"><i></i></div></div>`;
        break;
    }
    const title = w.plain ? `<span class="ttl">${w.app === "text" ? `<span class="dg"><svg viewBox="0 0 12 15" aria-hidden="true"><path d="M1 1h6.5L11 4.5V14H1z" fill="#d9dbdf"/><path d="M7.5 1v3.5H11" fill="#aeb2b8"/><path d="M3 7h6M3 9h6M3 11h4" stroke="#8a8f96" stroke-width=".8"/></svg></span>` : ""}${w.title}${w.app === "text" ? `<span class="dc">${glyphs.chev}</span>` : ""}</span>` : "";
    return `<section class="mw${w.plain ? " plain" : ""} app-${w.app}" data-w="${w.id}" aria-label="${appName[w.app]} window">
      ${tl}<div class="tb">${title}${tb}</div><div class="body">${body}</div></section>`;
  }

  private sideHTML() {
    const row = (g: string, t: string, on = false) => `<a class="${on ? "on" : ""}">${g}${t}</a>`;
    return `${row(glyphs.clock, "Recents")}${row(glyphs.shared, "Shared")}
      <h6>Favorites</h6>${row(glyphs.apps, "Applications")}${row(glyphs.window, "Desktop")}${row(glyphs.doc, "Documents", true)}${row(glyphs.dl, "Downloads")}
      <h6>Locations</h6>${row(glyphs.cloud, "Cloud Drive")}${row(glyphs.home, "Home")}${row(glyphs.drive, "Macintosh HD")}${row(glyphs.globe, "Network")}`;
  }

  // ======================= Windows =======================

  private place(w: Win, animate = true) {
    const el = this.winEl(w.id);
    el.style.width = `${w.w}px`;
    el.style.height = `${w.h}px`;
    if (!animate) el.style.transition = "none";
    el.style.transform = `translate(${w.x}px, ${w.y}px)`;
    el.classList.toggle("min", w.state === "min");
    el.classList.toggle("gone", w.state === "closed");
    if (w.state === "min") el.style.transform = `translate(${w.x}px, ${w.y}px) translateY(420px) scale(.12)`;
    if (!animate) { void el.offsetWidth; el.style.transition = ""; }
  }

  focus(id: string) {
    const w = this.wins.find((x) => x.id === id);
    if (!w) return;
    if (w.state !== "open") { w.state = "open"; this.place(w); this.bounce(w.app); }
    this.order = this.order.filter((x) => x !== id).concat(id);
    this.restack();
    if (this.strip.on) { this.strip.focus = this.stripWins().findIndex((x) => x.id === id); this.layoutStrip(); }
  }
  private restack() {
    this.order.forEach((id, i) => (this.winEl(id).style.zIndex = String(this.z + i)));
    const front = [...this.order].reverse().find((id) => this.wins.find((w) => w.id === id)?.state === "open");
    this.root.querySelectorAll(".wins > .mw").forEach((el) => el.classList.toggle("front", (el as HTMLElement).dataset.w === front));
    this.$(".mb .app").textContent = front ? appName[this.wins.find((w) => w.id === front)!.app] : "Files";
    this.root.querySelectorAll<HTMLElement>(".dock2 .t").forEach((t) => t.classList.toggle("run", this.isRunning(t.dataset.app!)));
  }
  get frontId() { return [...this.order].reverse().find((id) => this.wins.find((w) => w.id === id)?.state === "open") ?? ""; }
  winState(id: string) { return this.wins.find((w) => w.id === id)!; }

  close(id: string) { const w = this.winState(id); w.state = "closed"; this.place(w); this.restack(); }
  minimize(id: string) { const w = this.winState(id); w.state = "min"; this.place(w); this.restack(); }

  private bounce(app: string) {
    if (this.reduceMotion) return;
    const t = this.$(`.dock2 [data-app="${app}"]`);
    t.classList.remove("bounce"); void t.offsetWidth; t.classList.add("bounce");
    setTimeout(() => t.classList.remove("bounce"), 950);
  }

  private dockClick(app: string) {
    if (app === "trash") return this.toast("Trash", "Empty");
    const ws = this.wins.filter((w) => w.app === app);
    if (!ws.length) { this.bounce(app); return this.toast(appName[app], "Opens like any app; this model keeps it closed"); }
    const w = ws[0];
    if (w.state !== "open") this.bounce(app);
    this.focus(w.id);
  }

  // ======================= Wiring =======================

  private wire() {
    const r = this.root;
    r.addEventListener("pointerenter", () => (this.pointerOver = true));
    r.addEventListener("pointerleave", () => (this.pointerOver = false));
    // Drag by the title bar; a click brings a window forward.
    r.querySelectorAll<HTMLElement>(".wins > .mw").forEach((el) => {
      const id = el.dataset.w!;
      el.addEventListener("pointerdown", (e) => { if (!(e.target as HTMLElement).closest(".tl")) this.focus(id); });
      el.querySelector(".tl")!.addEventListener("click", (e) => {
        const a = (e.target as HTMLElement).closest<HTMLElement>("b")?.dataset.a;
        if (a === "close") this.close(id); else if (a === "min") this.minimize(id); else if (a === "zoom") this.zoom(id);
      });
      el.querySelector<HTMLElement>(".tb")!.addEventListener("pointerdown", (e) => {
        if ((e.target as HTMLElement).closest(".cap2, .url, .tl") || this.strip.on) return;
        const w = this.winState(id), k = this.scale(), sx = e.clientX, sy = e.clientY, ox = w.x, oy = w.y;
        el.setPointerCapture(e.pointerId);
        el.style.transition = "none";
        const move = (m: PointerEvent) => {
          w.x = Math.round(ox + (m.clientX - sx) / k); w.y = Math.round(Math.max(MB, oy + (m.clientY - sy) / k));
          el.style.transform = `translate(${w.x}px, ${w.y}px)`;
        };
        const up = () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.style.transition = ""; };
        el.addEventListener("pointermove", move); el.addEventListener("pointerup", up);
      });
    });
    // Dock: magnify under the pointer, click to open.
    const dock = this.$(".dock2");
    let raf = 0;
    dock.addEventListener("pointermove", (e) => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => this.magnify(e.clientX)); });
    dock.addEventListener("pointerleave", () => { cancelAnimationFrame(raf); this.magnify(null); });
    dock.querySelectorAll<HTMLElement>(".t").forEach((t) => t.addEventListener("click", () => this.dockClick(t.dataset.app!)));
    // Menu bar: Tutto's glyph opens its panel; app menus open a menu.
    this.$(".mb .tutto").addEventListener("click", (e) => { e.stopPropagation(); this.togglePanel(); });
    r.querySelectorAll<HTMLElement>(".mb .m").forEach((m) => m.addEventListener("pointerdown", (e) => { e.stopPropagation(); this.menuFor(m); }));
    // The desktop: right-click for its menu; any click outside closes menus and the panel.
    this.$(".wall").addEventListener("contextmenu", (e) => { e.preventDefault(); this.desktopMenu(e); });
    r.addEventListener("pointerdown", (e) => {
      const t = e.target as HTMLElement;
      if (!t.closest(".menu") && !t.closest(".mb .m")) this.closeMenus();
      if (this.panelOpen && !t.closest(".pw") && !t.closest(".mb .tutto")) this.togglePanel(false);
      if (this.cbOpen && !t.closest(".cb")) this.closeClipboard();
    });
    r.querySelectorAll<HTMLElement>(".widget .todo").forEach((b) => b.addEventListener("click", () => this.run(b.dataset.todo as Done)));
    // Stay Awake's chips on the panel set the time beside the glyph.
    this.panel.el.addEventListener("click", (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>(".ctrl .seg button");
      if (b && this.panel.el.querySelector('[data-chip="awake"].on')) this.stayAwake(parseInt(b.textContent || "1"));
    });
    document.addEventListener("keydown", (e) => this.key(e));
    document.addEventListener("keyup", (e) => { if (e.key === "Control" || e.key === "Alt") this.stripBar(false); });
  }

  private magnify(x: number | null) {
    const k = this.scale();
    this.root.querySelectorAll<HTMLElement>(".dock2 .t").forEach((t) => {
      let s = 1;
      if (x !== null && !this.reduceMotion) {
        const r = t.getBoundingClientRect();
        const d = Math.abs(x - (r.left + r.width / 2)) / k;
        s = 1 + 0.42 * Math.max(0, Math.cos(Math.min(d / 150, 1) * Math.PI / 2));
      }
      t.style.width = `${64 * s}px`;
      (t.firstElementChild as HTMLElement).style.transform = `scale(${s})`;
    });
  }

  private zoom(id: string) {
    const w = this.winState(id);
    const full: [number, number, number, number] = [8, MB + 6, W - 16, H - MB - 104];
    const was = (w as any).prev as [number, number, number, number] | undefined;
    if (was) { [w.x, w.y, w.w, w.h] = was; (w as any).prev = undefined; } else { (w as any).prev = [w.x, w.y, w.w, w.h]; [w.x, w.y, w.w, w.h] = full; }
    this.place(w);
  }

  scale() { return this.root.getBoundingClientRect().width / W || 1; }

  // ======================= Menus =======================

  private showMenu(x: number, y: number, items: (string | [string, () => void, boolean?])[]) {
    this.closeMenus();
    const m = document.createElement("div");
    m.className = "menu";
    m.setAttribute("role", "menu");
    m.innerHTML = items.map((it) => it === "-" ? "<hr>" : typeof it === "string" ? `<div class="it dis" role="menuitem" aria-disabled="true">${it}</div>`
      : `<div class="it" role="menuitem">${it[0]}${it[2] ? `<span class="ch">${glyphs.chev}</span>` : ""}</div>`).join("");
    m.style.left = `${Math.min(x, W - 230)}px`; m.style.top = `${Math.min(y, H - 260)}px`;
    let i = 0;
    m.querySelectorAll<HTMLElement>(".it").forEach((el) => {
      const it = items.filter((x) => x !== "-")[i++];
      if (Array.isArray(it)) el.addEventListener("click", () => { this.closeMenus(); it[1](); });
    });
    this.root.appendChild(m);
    return m;
  }
  closeMenus() { this.root.querySelectorAll(".menu").forEach((m) => m.remove()); this.root.querySelectorAll(".mb .m.on").forEach((m) => m.classList.remove("on")); }
  get menuOpen() { return !!this.root.querySelector(".menu"); }

  private desktopMenu(e: MouseEvent) {
    const r = this.root.getBoundingClientRect(), k = this.scale();
    this.showMenu((e.clientX - r.left) / k, (e.clientY - r.top) / k, [
      ["New Folder", () => this.toast("New Folder", "untitled folder")], "-", "Get Info",
      ["Change Wallpaper…", () => this.cycleWallpaper()], ["Edit Widgets…", () => this.toast("Widgets", "The things-to-try card stays")], "-",
      ["Use Stacks", () => this.toast("Stacks", "Nothing to stack on this desktop")], ["Sort By", () => {}, true], ["Show View Options", () => {}],
    ]);
  }
  cycleWallpaper() {
    this.wallIndex = (this.wallIndex + 1) % 3;
    this.$(".wall").innerHTML = wallpaper(this.wallIndex);
  }
  get wallpaperIndex() { return this.wallIndex; }

  private menuFor(m: HTMLElement) {
    const was = m.classList.contains("on");
    this.closeMenus();
    if (was) return;
    m.classList.add("on");
    const name = m.textContent || "";
    const x = m.offsetLeft;
    const items: Record<string, (string | [string, () => void, boolean?])[]> = {
      File: [["New Note", () => this.focus("notes")], ["New Window", () => this.focus("files")], "-", ["Close Window", () => this.frontId && this.close(this.frontId)]],
      Edit: [["Undo", () => {}], "Redo", "-", ["Cut", () => {}], ["Copy", () => {}], ["Paste", () => {}], ["Select All", () => {}]],
      View: [["Show Sidebar", () => {}], ["Show Toolbar", () => {}], "-", ["Enter Full Screen", () => this.frontId && this.zoom(this.frontId)]],
      Window: [["Minimize", () => this.frontId && this.minimize(this.frontId)], ["Zoom", () => this.frontId && this.zoom(this.frontId)], "-", ...this.wins.filter((w) => w.state !== "closed").map((w) => [w.title, () => this.focus(w.id)] as [string, () => void])],
    };
    const menu = this.showMenu(x, MB - 2, items[name] ?? [["Bring All to Front", () => {}]]);
    menu.style.borderTopLeftRadius = "8px";
  }

  // ======================= Clock and Stay Awake =======================

  private tick() {
    const now = new Date();
    const day = now.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }).replace(",", "");
    const time = now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    this.$(".mb .clock").textContent = `${day} ${time}`;
    if (this.awakeEnd) {
      const left = Math.max(0, Math.round((this.awakeEnd - Date.now()) / 1000));
      const t = this.$(".mb .tutto .time");
      t.hidden = false;
      t.textContent = `${Math.floor(left / 3600)}:${String(Math.floor((left % 3600) / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`;
    }
  }
  stayAwake(hours: number) {
    this.awakeEnd = Date.now() + hours * 3600_000;
    this.tick();
    this.toast("Staying awake", `${hours} h · lid closed too`);
    this.done("awake");
  }
  get awakeText() { const t = this.$(".mb .tutto .time"); return t.hidden ? "" : t.textContent; }

  // ======================= Tutto's panel =======================

  private placePanel() {
    const icon = this.$(".mb .tutto");
    const ix = icon.offsetLeft + icon.offsetWidth / 2;
    this.$(".pw").style.left = `${Math.min(Math.max(ix - 160, 8), W - 328)}px`;
    this.panel.el.querySelector<HTMLElement>(".scroll")!.style.maxHeight = `${H - 39 - 8 - 34 - 8 - 42 - 12}px`;
  }
  get panelOpen() { return !this.$(".pw").hidden; }
  togglePanel(open = !this.panelOpen) {
    this.closeMenus();
    this.$(".pw").hidden = !open;
    const g = this.$(".mb .tutto");
    g.classList.toggle("on", open); g.setAttribute("aria-expanded", String(open));
    if (open) { this.placePanel(); this.panel.start(); this.done("panel"); } else { this.panel.stop(); this.panel.hover(null); }
  }
  private panelEvent(e: PanelEvent) {
    if (e.kind === "tool-hover" && e.keys.length) this.done("hover");
    if (e.kind === "mute" && e.app === "music") { this.setMusicMuted(e.muted); if (e.muted) this.done("mute"); }
    if (e.kind === "tool-run") { this.togglePanel(false); setTimeout(() => this.runTool(e.id), 140); }
    if (e.kind === "open-tutto") this.toast("Open Tutto", "Settings, history and every page live in the app");
  }
  private setMusicMuted(m: boolean) { this.muted = m; this.winEl("music").classList.toggle("muted", m); }
  get musicMuted() { return this.muted; }

  private runTool(id: string) {
    switch (id) {
      case "area": return this.startCapture(false);
      case "edit": return this.startCapture(true);
      case "screen": return this.toast("Copied", `${W * 2} × ${H * 2}`, this.root);
      case "record": return this.toast("Recording", "⌃⇧R again saves an MP4");
      case "scroll": return this.toast("Scrolling capture", "Tutto scrolls the window and stitches one tall picture");
      case "clipboard": return this.openClipboard();
      case "snap": { const f = this.frontId; if (f) { const w = this.winState(f); [w.x, w.y, w.w, w.h] = [8, MB + 6, W / 2 - 12, H - MB - 104]; this.place(w); } return this.toast("Left half", appName[this.winState(f).app]); }
      case "words": return this.toast("Count Words", "38 words · 212 characters · 10 s to read");
      default: return this.toast("Clean Up", "Scan reads only; nothing moves until you choose");
    }
  }

  // ======================= Keys =======================

  private key(e: KeyboardEvent) {
    if ((e.target as HTMLElement)?.closest?.("input, textarea") && !(e.target as HTMLElement).closest(".cb")) return;
    if (this.cbOpen) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); this.cbMove(e.key === "ArrowDown" ? 1 : -1); return; }
      if (e.key === "Enter") { e.preventDefault(); this.pasteSelected(); return; }
      if (e.key === "Escape") { this.closeClipboard(); return; }
      return;
    }
    if (this.capture && e.key === "Escape") return this.endCapture();
    const ed = this.root.querySelector(".ed");
    if (ed && e.key === "Escape") { this.closeEditor(true); return; }
    if (this.swOpen && (e.key === "Enter" || e.key === "Escape")) { e.preventDefault(); this.commitSwitcher(e.key === "Enter"); return; }
    if (!this.pointerOver && !this.swOpen && !this.panelOpen) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if ((e.ctrlKey || e.altKey) && (e.key === "Control" || e.key === "Alt")) this.stripBar(true);
    if (k === "Tab") { e.preventDefault(); this.switcherStep(e.shiftKey ? -1 : 1); return; }
    if (this.swOpen && /^[1-9]$/.test(k)) { this.swSel = Math.min(+k - 1, this.openWins().length - 1); this.commitSwitcher(true); return; }
    if (e.ctrlKey && e.shiftKey && k === "v") { e.preventDefault(); this.openClipboard(); return; }
    if (e.metaKey && e.shiftKey && (k === "1" || k === "!")) { e.preventDefault(); this.startCapture(true); return; }
    if (e.metaKey || e.ctrlKey) {
      if (e.altKey && this.strip.on && (k === "ArrowLeft" || k === "ArrowRight")) { e.preventDefault(); this.stripMove(k === "ArrowRight" ? 1 : -1); }
      return;
    }
    if (k === "v") { e.preventDefault(); this.openClipboard(); return; }
    if (k === "s") { e.preventDefault(); this.startCapture(true); return; }
    if (this.strip.on && (k === "ArrowLeft" || k === "ArrowRight")) { e.preventDefault(); this.stripMove(k === "ArrowRight" ? 1 : -1); return; }
    if (this.strip.on && k === "r") { e.preventDefault(); this.stripWidth(); return; }
    if (k === "Escape") { this.closeMenus(); if (this.strip.on) this.stripOff(); else this.togglePanel(false); }
  }

  // ======================= ⌘Tab =======================

  openWins() { return [...this.order].reverse().map((id) => this.winState(id)).concat(this.wins.filter((w) => w.state === "min")).filter((w, i, a) => w.state !== "closed" && a.indexOf(w) === i); }
  get swOpen() { return this.$(".sw2").classList.contains("show"); }
  get swSelection() { return this.swSel; }

  /** A card for every window; each press moves on, and it switches a moment after the last. */
  switcherStep(dir = 1) {
    const sw = this.$(".sw2");
    const list = this.openWins();
    if (!this.swOpen) {
      this.togglePanel(false);
      this.swSel = list.length > 1 ? 1 : 0;
      sw.innerHTML = `<div class="top"><b class="cap-geist">Windows</b><b>${list.length}</b></div>
        <div class="row">${list.map((w, i) => {
          const el = this.winEl(w.id), k = Math.min(208 / w.w, 130 / w.h);
          const clone = el.outerHTML.replace(/style="[^"]*"/, `style="position:relative;width:${w.w}px;height:${w.h}px;transform:none;opacity:1"`).replace(/ (min|gone|front)/g, "").replace(/data-w="[^"]*"/, "");
          const pic = (window as any).__swIcons ? `<span class="ico2" style="position:absolute;left:76px;top:37px;width:56px;height:56px;filter:none">${icons[w.app]}</span>` : `<div style="transform:scale(${k}) translate(-50%,-50%)">${clone}</div>`;
          return `<button type="button" class="card" role="option" data-i="${i}"><span class="pic"><span class="clip">${pic}</span><span class="num">${i + 1}</span></span>
            <span class="who"><span class="ico2">${icons[w.app]}</span><span><b>${w.app === "files" ? "Documents" : w.app === "notes" ? "Launch checklist" : w.title}</b><span>${appName[w.app]}${w.state === "min" ? " · Minimized" : ""}</span></span></span></button>`;
        }).join("")}</div>
        <div class="hints">1–9 JUMP · W CLOSE · M MINIMIZE · Q QUIT · F FILL · R RENAME · / SEARCH · \` SAME APP · ESC</div>`;
      sw.querySelectorAll<HTMLElement>(".card").forEach((c) => c.addEventListener("click", () => { this.swSel = +c.dataset.i!; this.commitSwitcher(true); }));
      sw.classList.add("show");
      this.done("switcher");
    } else {
      this.swSel = (this.swSel + dir + list.length) % list.length;
    }
    sw.querySelectorAll<HTMLElement>(".card").forEach((c) => c.classList.toggle("sel", +c.dataset.i! === this.swSel));
    clearTimeout(this.swTimer);
    this.swTimer = window.setTimeout(() => this.commitSwitcher(true), 1500);
  }
  commitSwitcher(go: boolean) {
    clearTimeout(this.swTimer);
    const list = this.openWins();
    this.$(".sw2").classList.remove("show");
    if (go && list[this.swSel]) this.focus(list[this.swSel].id);
  }

  // ======================= Clipboard history =======================

  get cbOpen() { return this.$(".cb").classList.contains("show"); }
  openClipboard() {
    this.togglePanel(false);
    const cb = this.$(".cb");
    this.cbSel = 0; this.cbQuery = "";
    cb.innerHTML = `<div class="srch">${glyphs.search}<input type="text" placeholder="Search clipboard history" aria-label="Search clipboard history" spellcheck="false" autocomplete="off">
        <span class="chips">${["All", "Text", "Images", "Files", "Links"].map((c, i) => `<button type="button" class="${i ? "" : "on"}" data-f="${c}">${c}</button>`).join("")}</span></div>
      <div class="main"><ul role="listbox"></ul><div class="prev"></div></div>
      <div class="foot"><span>Paste to Notes<kbd>↩</kbd></span><span>Copy<kbd>⌘↩</kbd></span><span>Pin<kbd>⇧⌘P</kbd></span><span>Delete<kbd>⌘⌫</kbd></span><span class="end">Type<kbd>⇥</kbd></span></div>`;
    const input = cb.querySelector("input")!;
    input.addEventListener("input", () => { this.cbQuery = input.value; this.cbSel = 0; this.cbRender(); });
    cb.querySelectorAll<HTMLElement>(".chips button").forEach((b) => b.addEventListener("click", () => {
      cb.querySelectorAll(".chips button").forEach((x) => x.classList.toggle("on", x === b)); (cb as any).filter = b.dataset.f; this.cbSel = 0; this.cbRender();
    }));
    this.cbRender();
    cb.classList.add("show");
    setTimeout(() => input.focus({ preventScroll: true }), 30);
  }
  private cbItems() {
    const f = (this.$(".cb") as any).filter as string | undefined;
    return clips.filter((c) => (!f || f === "All" || (f === "Links" ? c.k === "Link" : f === "Images" ? c.k === "Image" : f === "Text" ? c.k === "Text" : false))
      && c.t.toLowerCase().includes(this.cbQuery.toLowerCase()));
  }
  private cbRender() {
    const items = this.cbItems();
    const ul = this.$(".cb ul");
    ul.innerHTML = items.length ? items.map((c, i) => `<li role="option" data-i="${i}" class="${i === this.cbSel ? "sel" : ""}">${c.sw ? `<span class="sw" style="background:${c.sw}"></span>` : `<span class="k ico2">${icons[c.ic]}</span>`}<span>${c.t}</span><small>${c.src}</small></li>`).join("")
      : `<div class="empty">Nothing matches “${this.cbQuery}”</div>`;
    ul.querySelectorAll<HTMLElement>("li").forEach((li) => {
      li.addEventListener("pointerenter", () => { this.cbSel = +li.dataset.i!; this.cbRender(); });
      li.addEventListener("dblclick", () => { this.cbSel = +li.dataset.i!; this.pasteSelected(); });
    });
    const c = items[this.cbSel];
    this.$(".cb .prev").innerHTML = c ? `<div>${c.t}</div><div class="meta">${c.k} · from ${c.src} · ${c.t.length} characters</div>` : "";
  }
  private cbMove(d: number) { const n = this.cbItems().length; if (n) { this.cbSel = (this.cbSel + d + n) % n; this.cbRender(); } }
  closeClipboard() { this.$(".cb").classList.remove("show"); (document.activeElement as HTMLElement)?.blur?.(); }
  pasteSelected() {
    const c = this.cbItems()[this.cbSel];
    this.closeClipboard();
    if (!c) return;
    this.focus("notes");
    this.$('.wins > [data-w="notes"] .paste-target').innerHTML = `<span class="pasted">${c.t.replace(/</g, "&lt;")}</span>`;
    this.toast("Pasted into Notes", "Your clipboard stays as it was");
    this.done("clipboard");
  }
  get pastedText() { return this.$('.wins > [data-w="notes"] .paste-target').textContent ?? ""; }
  searchClipboard(q: string) { const i = this.$<HTMLInputElement>(".cb input"); i.value = q; i.dispatchEvent(new Event("input")); }
  get clipboardRows() { return this.root.querySelectorAll(".cb li").length; }

  // ======================= Area capture and the editor =======================

  startCapture(edit = true) {
    if (this.capture) return;
    this.togglePanel(false); this.closeMenus();
    const shade = document.createElement("div");
    shade.className = "shade2";
    shade.innerHTML = `<div class="sel" hidden></div><div class="px" hidden></div>`;
    this.root.appendChild(shade);
    this.capture = { x0: 0, y0: 0, el: shade };
    const pt = (e: PointerEvent) => { const r = this.root.getBoundingClientRect(), k = this.scale(); return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k }; };
    const sel = shade.querySelector<HTMLElement>(".sel")!, px = shade.querySelector<HTMLElement>(".px")!;
    let down = false;
    shade.addEventListener("pointermove", (e) => {
      const p = pt(e);
      px.hidden = false;
      if (!down) { px.style.left = `${p.x + 14}px`; px.style.top = `${p.y + 16}px`; px.textContent = `${Math.round(p.x * 2)}, ${Math.round(p.y * 2)}`; return; }
      this.drawSel(sel, px, p.x, p.y);
    });
    shade.addEventListener("pointerdown", (e) => { const p = pt(e); down = true; this.capture!.x0 = p.x; this.capture!.y0 = p.y; shade.setPointerCapture(e.pointerId); sel.hidden = false; this.drawSel(sel, px, p.x, p.y); });
    shade.addEventListener("pointerup", (e) => {
      const p = pt(e);
      const r = this.drawSel(sel, px, p.x, p.y);
      this.endCapture();
      const area = r.w < 24 || r.h < 24 ? { x: 300, y: 140, w: 640, h: 400 } : r;
      if (edit) this.openEditor(area); else { this.toast("Copied", `${Math.round(area.w * 2)} × ${Math.round(area.h * 2)}`, this.root, area); this.done("capture"); }
    });
  }
  private drawSel(sel: HTMLElement, px: HTMLElement, x: number, y: number) {
    const c = this.capture!;
    const r = { x: Math.min(c.x0, x), y: Math.min(c.y0, y), w: Math.abs(x - c.x0), h: Math.abs(y - c.y0) };
    Object.assign(sel.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` });
    px.style.left = `${r.x + r.w + 8}px`; px.style.top = `${r.y + r.h + 8}px`;
    px.textContent = `${Math.round(r.w * 2)} × ${Math.round(r.h * 2)}`;
    return r;
  }
  endCapture() { this.capture?.el.remove(); this.capture = null; }
  captureArea(edit = true) { this.startCapture(edit); this.endCapture(); const a = { x: 300, y: 150, w: 660, h: 410 }; if (edit) this.openEditor(a); else this.toast("Copied", "1320 × 820", this.root, a); }

  private shotOf(area: { x: number; y: number; w: number; h: number }, k: number) {
    const clone = this.root.cloneNode(true) as HTMLElement;
    clone.querySelectorAll(".ed, .shade2, .toast2, .pw, .sw2, .cb, .menu, .ghostcur, .handover, .sbar").forEach((n) => n.remove());
    clone.className = "os clone";
    clone.removeAttribute("role");
    clone.removeAttribute("aria-label");
    clone.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
    clone.setAttribute("aria-hidden", "true");
    clone.inert = true;
    Object.assign(clone.style, { transform: `scale(${k}) translate(${-area.x}px, ${-area.y}px)`, transformOrigin: "0 0", width: `${W}px`, height: `${H}px` });
    return clone;
  }

  private openEditor(area: { x: number; y: number; w: number; h: number }) {
    this.root.querySelector(".ed")?.remove();
    const ed = document.createElement("div");
    ed.className = "ed";
    ed.setAttribute("role", "dialog"); ed.setAttribute("aria-label", "Screenshot editor");
    const ex = (W - 1100) / 2, ey = MB + 20;
    Object.assign(ed.style, { left: `${ex}px`, top: `${ey}px` });
    const toolsSvg = ["M5 5h14v14H5z", "M5 19c3-6 5-6 6-3s3 3 6-6", "M4 20l4-1 10-10-3-3L5 16z", "M5 19L19 5M11 5h8v8", "M4 6h16v12H4z", "M4 4h5v5H4zM15 4h5v5h-5zM4 15h5v5H4zM15 15h5v5h-5z"];
    ed.innerHTML = `<div class="etb"><span class="tl"><b style="background:#ec6765"></b><b style="background:#f2ca44"></b><b style="background:#65c466"></b></span>
        <span class="grp">${toolsSvg.map((d, i) => `<button type="button" class="tool${i === 1 ? " on" : ""}" data-tool="${i}" aria-label="${["Crop", "Draw", "Highlight", "Arrow", "Rectangle", "Pixelate"][i]}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg></button>`).join("")}</span>
        <button type="button" class="pill" data-a="text">Text</button><span class="sp"></span>
        <button type="button" class="pill" data-a="crop">Crop</button><span class="pill">${Math.round(area.w * 2)} × ${Math.round(area.h * 2)}</span><button type="button" class="pill" data-a="save">Save…</button><button type="button" class="pill white" data-a="copy">Copy</button></div>
      <div class="cv"><div class="shot"></div></div>
      <div class="st"><span>X ${Math.round(area.x * 2)}  Y ${Math.round(area.y * 2)}</span><span>100%</span><span class="h">TAB COPY COLOR · RETURN CROP · T TEXT · ESC COPY &amp; CLOSE</span></div>`;
    const k = Math.min(1040 / area.w, 640 / area.h, 1.6);
    const pw = Math.round(area.w * k), ph = Math.round(area.h * k);
    const shot = ed.querySelector<HTMLElement>(".shot")!;
    Object.assign(shot.style, { width: `${pw}px`, height: `${ph}px` });
    shot.appendChild(this.shotOf(area, k));
    const cv = document.createElement("canvas");
    cv.width = pw * 2; cv.height = ph * 2;
    shot.appendChild(cv);
    const ctx = cv.getContext("2d")!;
    ctx.scale(2, 2); ctx.lineCap = "round"; ctx.lineJoin = "round";
    let tool = 1, last: { x: number; y: number } | null = null;
    const pos = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * pw, y: ((e.clientY - r.top) / r.height) * ph }; };
    cv.addEventListener("pointerdown", (e) => { last = pos(e); cv.setPointerCapture(e.pointerId); });
    cv.addEventListener("pointermove", (e) => {
      if (!last || !e.buttons) return;
      const p = pos(e);
      ctx.strokeStyle = tool === 2 ? "rgba(255,214,10,.4)" : "#ff453a"; ctx.lineWidth = tool === 2 ? 16 : 4;
      ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke(); last = p;
    });
    cv.addEventListener("pointerup", () => (last = null));
    ed.querySelectorAll<HTMLElement>(".tool").forEach((b) => b.addEventListener("click", () => { tool = +b.dataset.tool!; ed.querySelectorAll(".tool").forEach((x) => x.classList.toggle("on", x === b)); }));
    ed.querySelector('[data-a="copy"]')!.addEventListener("click", () => this.closeEditor(true));
    ed.querySelector('[data-a="text"]')!.addEventListener("click", () => this.toast("Text copied", "Read on this Mac, nothing sent anywhere"));
    ed.querySelector('[data-a="save"]')!.addEventListener("click", () => this.toast("Saved", "Screenshot 2026-12-08 at 9.41.png"));
    ed.querySelector('[data-a="crop"]')!.addEventListener("click", () => this.toast("Crop", "Drag a box, then ↩"));
    (ed as any).area = area;
    this.root.appendChild(ed);
    this.done("capture");
  }
  closeEditor(copy: boolean) {
    const ed = this.root.querySelector<HTMLElement>(".ed");
    if (!ed) return;
    const area = (ed as any).area;
    ed.remove();
    if (copy) this.toast("Copied", `${Math.round(area.w * 2)} × ${Math.round(area.h * 2)}`, this.root, area);
  }
  get editorOpen() { return !!this.root.querySelector(".ed"); }
  get editorInk() { const c = this.root.querySelector<HTMLCanvasElement>(".ed canvas"); if (!c) return 0; const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; }

  // ======================= The strip =======================

  private stripWins() { return this.wins.filter((w) => w.state === "open" && w.id !== "music"); }
  /** For the crops: show a window as it is, in front. */
  show(id: string, x?: number, y?: number) { const w = this.winState(id); if (x !== undefined) { w.x = x; w.y = y!; } w.state = "open"; this.place(w, false); this.focus(id); }
  stripOn() {
    if (this.strip.on) return;
    this.closeMenus(); this.togglePanel(false);
    this.strip.on = true;
    this.strip.frames = Object.fromEntries(this.wins.map((w) => [w.id, [w.x, w.y, w.w, w.h]]));
    this.stripWins().forEach((w) => (this.strip.widths[w.id] ??= 0.5));
    this.strip.focus = Math.max(0, this.stripWins().findIndex((w) => w.id === this.frontId));
    this.layoutStrip();
    this.toast("Scrolling strip", "← → move along · R width · Esc puts windows back");
    this.done("strip");
  }
  stripOff() {
    this.strip.on = false;
    this.wins.forEach((w) => { const f = this.strip.frames[w.id]; if (f) [w.x, w.y, w.w, w.h] = f; this.place(w); });
    this.stripBar(false);
  }
  private layoutStrip() {
    const ws = this.stripWins(), gap = 10, top = MB + 8, h = H - MB - 8 - 104;
    let x = 0; const xs: number[] = [];
    ws.forEach((w) => { xs.push(x); x += Math.round(W * this.strip.widths[w.id]) - gap + gap; });
    const f = this.strip.focus, fw = Math.round(W * this.strip.widths[ws[f].id]) - gap;
    const offset = Math.max(0, Math.min(xs[f] - (W - fw) / 2, x - W + gap));
    ws.forEach((w, i) => { w.x = Math.round(xs[i] - offset + gap / 2); w.y = top; w.w = Math.round(W * this.strip.widths[w.id]) - gap; w.h = h; this.place(w); });
    this.order = this.order.filter((id) => id !== ws[f].id).concat(ws[f].id); this.restack();
    const bar = this.$(".sbar");
    bar.innerHTML = ws.map((w, i) => `<i class="${i === f ? "on" : ""}" style="width:${Math.round(this.strip.widths[w.id] * 110)}px"><span class="ico2">${icons[w.app]}</span></i>`).join("");
    this.flashStripBar();
  }
  stripMove(d: number) { const n = this.stripWins().length; this.strip.focus = (this.strip.focus + d + n) % n; this.layoutStrip(); }
  stripWidth() { const w = this.stripWins()[this.strip.focus]; const i = WIDTHS.indexOf(this.strip.widths[w.id]); this.strip.widths[w.id] = WIDTHS[(i + 1) % WIDTHS.length]; this.layoutStrip(); this.toast(`${Math.round(this.strip.widths[w.id] * 100)} %`, `${appName[w.app]} · ⌃⌥R in the app`); }
  get stripState() { return { on: this.strip.on, focus: this.strip.focus, width: this.strip.on ? this.strip.widths[this.stripWins()[this.strip.focus].id] : 0 }; }
  private stripBarTimer = 0;
  private stripBar(show: boolean) { this.$(".sbar").classList.toggle("show", show); }
  private flashStripBar() { this.stripBar(true); clearTimeout(this.stripBarTimer); this.stripBarTimer = window.setTimeout(() => this.stripBar(false), 1100); }

  // ======================= Toast =======================

  toast(title: string, detail: string, from?: HTMLElement, area?: { x: number; y: number; w: number; h: number }) {
    const t = this.$(".toast2");
    t.querySelector(".tx > b")!.textContent = title;
    t.querySelector(".tx > span")!.textContent = detail;
    const th = t.querySelector<HTMLElement>(".th")!;
    th.innerHTML = "";
    th.hidden = !from;
    t.classList.toggle("img", !!from);
    if (from) { const a = area ?? { x: 0, y: 0, w: W, h: H }; th.appendChild(this.shotOf(a, Math.max(32 / a.w, 32 / a.h))); }
    t.classList.add("show");
    clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => t.classList.remove("show"), 2400);
  }
  get toastText() { const t = this.$(".toast2"); return t.classList.contains("show") ? t.querySelector(".tx > b")!.textContent : ""; }

  // ======================= Things to try =======================

  run(id: Done) {
    this.closeMenus();
    switch (id) {
      case "panel": return this.togglePanel(true);
      case "hover": this.togglePanel(true); return this.panel.hover("record");
      case "mute": this.togglePanel(true); this.panel.toggleChip("sound", true); return setTimeout(() => { if (!this.muted) this.panel.mute("music"); }, 450);
      case "awake": this.togglePanel(true); this.panel.toggleChip("awake", true); return setTimeout(() => this.stayAwake(1), 450);
      case "switcher": return this.switcherStep(1);
      case "clipboard": this.openClipboard(); setTimeout(() => this.cbMove(1), 500); return setTimeout(() => this.cbOpen && this.pasteSelected(), 1200);
      case "capture": return this.captureArea(true);
      case "strip": return this.stripOn();
    }
  }
  markDone(id: Done) {
    const b = this.root.querySelector(`.widget [data-todo="${id}"]`);
    if (!b || b.classList.contains("done")) return;
    b.classList.add("done");
    const n = this.root.querySelectorAll(".widget .done").length, all = this.root.querySelectorAll(".widget .todo").length;
    this.$(".widget .count").textContent = `${n} of ${all}`;
  }
}
