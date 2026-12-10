// The model Mac: a macOS 26 desktop (windows that drag, focus, close, minimise and come back from
// the Dock, a magnifying Dock, menus, a live clock) with Tutto running in it as it runs on a real
// Mac. Every action reports through `done` so the things-to-try widget and the tests see it.
import { Panel, type PanelEvent } from "../panel";
import { appName, ensureIconDefs, glyphs, icons } from "./apps";
import { BADGES, DOCK, H, MB, SCENES, W, menuTitlesHTML, statusHTML, winHTML, type Win } from "./desk";

export { W, H, MB };
export type Done = "panel" | "hover" | "mute" | "awake" | "switcher" | "clipboard" | "capture" | "strip";

const WIDTHS = [0.33, 0.5, 0.66, 0.75];
const WALLS = ["wall-0", "wall-1", "wall-2"];

const clips: { t: string; k: "Text" | "Link"; src: string; age: string; long: string }[] = [
  { t: "Ask about the strip widths before Friday", k: "Text", src: "Notes", age: "2m", long: "2 minutes ago" },
  { t: "https://github.com/PikaChewey/Tutto", k: "Link", src: "Safari", age: "9m", long: "9 minutes ago" },
  { t: "git clone https://github.com/PikaChewey/Tutto.git", k: "Text", src: "Terminal", age: "14m", long: "14 minutes ago" },
  { t: "Executed 570 tests, with 0 failures in 16.2 seconds", k: "Text", src: "Terminal", age: "38m", long: "38 minutes ago" },
  { t: "Launch notes for the README", k: "Text", src: "TextEdit", age: "1h", long: "1 hour ago" },
  { t: "Check the panel over a white page and a dark one.", k: "Text", src: "Notes", age: "3h", long: "3 hours ago" },
  { t: "Record the tour at 1440 × 900", k: "Text", src: "TextEdit", age: "1d", long: "Yesterday" },
];
const symText = `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" aria-hidden="true"><path d="M2.5 3.5h11M2.5 6.5h8M2.5 9.5h11M2.5 12.5h7"/></svg>`;
const symLink = `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" aria-hidden="true"><path d="M7 9a2.8 2.8 0 0 0 4 0l2-2a2.8 2.8 0 0 0-4-4l-.8.8M9 7a2.8 2.8 0 0 0-4 0L3 9a2.8 2.8 0 0 0 4 4l.8-.8"/></svg>`;

export class Mac {
  root = document.createElement("div");
  panel: Panel;
  private wins: Win[] = [
    { id: "web", app: "web", title: "PikaChewey/Tutto", x: 342, y: 64, w: 1000, h: 700, state: "open" },
    { id: "files", app: "files", title: "Applications", x: 424, y: 120, w: 920, h: 436, state: "open" },
    { id: "notes", app: "notes", title: "Launch checklist", x: 346, y: 300, w: 860, h: 520, state: "open" },
    { id: "term", app: "term", title: "tmp — zsh — 92×22", x: 812, y: 470, w: 660, h: 330, state: "open" },
    { id: "doc", app: "text", title: "Launch notes.txt", x: 152, y: 73, w: 656, h: 422, state: "min" },
    { id: "music", app: "music", title: "Music", x: 1080, y: 96, w: 330, h: 300, state: "closed" },
    { id: "settings", app: "settings", title: "General", x: 395, y: 128, w: 723, h: 669, state: "closed" },
  ];
  private order: string[] = ["web", "files", "term", "notes"];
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
  private dockRecent = DOCK.recent;
  private dockDots: number[] | null = null;
  pointerOver = false;
  reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  constructor(private done: (d: Done) => void, private opts: { fixture?: string } = {}) {
    ensureIconDefs();
    this.root.className = "os";
    this.root.setAttribute("role", "application");
    this.root.setAttribute("aria-label", "A model Mac with Tutto running in its menu bar");
    this.panel = new Panel((e) => this.panelEvent(e), { fixture: !!opts.fixture });
    const sc = opts.fixture ? SCENES[opts.fixture] ?? SCENES.desk : null;
    if (sc) {
      // The reference scene: one window at the captured frame (or none), the Dock as it was.
      this.wins.forEach((w) => (w.state = "closed"));
      if (sc.win) { const [id, x, y, ww, hh] = sc.win; const w = this.winState(id); Object.assign(w, { x, y, w: ww, h: hh, state: "open" }); this.order = [id]; } else this.order = [];
      if (sc.win?.[0] === "term") this.winState("term").title = "guest — ref-terminal.command — sleep ◂ ref-terminal.command — 120×30";
      if (sc.recent) this.dockRecent = sc.recent;
      this.dockDots = sc.dots;
      this.root.classList.add("fixture");
    }
    this.build();
    this.tick();
    if (!sc) setInterval(() => this.tick(), 1000);
  }

  // ======================= Building =======================

  private build() {
    const fx = !!this.opts.fixture;
    this.root.innerHTML = `
      <div class="wall"><img alt="" src="${WALLS[0]}.webp" srcset="${WALLS[0]}-1x.webp 1x, ${WALLS[0]}.webp 2x" width="${W}" height="${H}" decoding="async"></div>
      ${fx ? "" : this.widgetHTML()}
      <div class="wins"></div>
      <div class="mb"><span class="apple" aria-hidden="true"></span><span class="mts"></span>
        <span class="r">${statusHTML()}<span class="clock"></span></span>
      </div>
      <div class="dock2" aria-label="Dock"></div>
      <div class="pw" hidden></div>
      <div class="sw2 tglass" role="listbox" aria-label="Windows"></div>
      <div class="cb tglass" role="dialog" aria-label="Clipboard history"></div>
      <div class="sbar tglass" aria-hidden="true"></div>
      <div class="toast2 tglass" role="status" aria-live="polite"><div class="th" hidden></div><div class="tx"><b></b><span></span></div></div>`;
    this.$(".pw").appendChild(this.panel.el);
    this.$(".wins").innerHTML = this.wins.map((w) => winHTML(w, { fixture: fx })).join("");
    this.wins.forEach((w) => this.place(w, false));
    this.buildDock();
    this.restack();
    this.wire();
    this.placePanel();
  }

  private $<T extends HTMLElement = HTMLElement>(sel: string) { return this.root.querySelector<T>(sel)!; }
  private winEl(id: string) { return this.$(`.wins > [data-w="${id}"]`); }

  private buildDock() {
    const kept = DOCK.kept, recent = this.dockRecent;
    const tile = (a: string, k: number) => {
      const name = appName[a];
      return `<button type="button" class="t" data-app="${a}" data-k="${k}" aria-label="${name}">
        <span class="ico2">${icons[a]}</span>${BADGES[a] ? `<span class="bdg">${BADGES[a]}</span>` : ""}<span class="dot"></span><span class="tip">${name}</span></button>`;
    };
    this.$(".dock2").innerHTML = `${kept.map((a, k) => tile(a, k)).join("")}<span class="div"></span>${recent.map((a, k) => tile(a, kept.length + k)).join("")}<span class="div"></span>${tile("trash", kept.length + recent.length)}`;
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
    const app = front ? this.wins.find((w) => w.id === front)!.app : SCENES[this.opts.fixture ?? ""]?.front ?? "files";
    const ms = this.$(".mb .mts");
    if (ms.dataset.app !== app) { ms.dataset.app = app; ms.innerHTML = menuTitlesHTML(app); this.wireMenus(); }
    this.root.querySelectorAll<HTMLElement>(".dock2 .t").forEach((t) => t.classList.toggle("run", this.dockDots ? this.dockDots.includes(+t.dataset.k!) : t.dataset.app === "files" || this.isRunning(t.dataset.app!)));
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

  private wireMenus() {
    this.root.querySelectorAll<HTMLElement>(".mb .m").forEach((m) => m.addEventListener("pointerdown", (e) => { e.stopPropagation(); this.menuFor(m); }));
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
      t.style.width = `${64 * s}px`; t.style.height = `${64 * s}px`;
      (t.firstElementChild as HTMLElement).style.transform = `scale(${s})`;
    });
  }

  private zoom(id: string) {
    const w = this.winState(id);
    const full: [number, number, number, number] = [8, MB + 6, W - 16, H - MB - 114];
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
    m.style.left = `${Math.min(x, W - 200)}px`; m.style.top = `${Math.min(y, H - 260)}px`;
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
    this.desktopMenuAt((e.clientX - r.left) / k, (e.clientY - r.top) / k);
  }
  desktopMenuAt(x: number, y: number) {
    this.showMenu(x, y, [
      ["New Folder", () => this.toast("New Folder", "untitled folder")], "-", "Get Info", "-",
      ["Change Wallpaper…", () => this.cycleWallpaper()], ["Edit Widgets…", () => this.toast("Widgets", "The things-to-try card stays")], "-",
      ["Use Stacks", () => this.toast("Stacks", "Nothing to stack on this desktop")], ["Sort By", () => {}, true], ["Show View Options", () => {}],
    ]);
  }
  cycleWallpaper() {
    this.wallIndex = (this.wallIndex + 1) % 3;
    const n = WALLS[this.wallIndex], img = this.$<HTMLImageElement>(".wall img");
    img.srcset = `${n}-1x.webp 1x, ${n}.webp 2x`; img.src = `${n}.webp`;
  }
  get wallpaperIndex() { return this.wallIndex; }

  private menuFor(m: HTMLElement) {
    const was = m.classList.contains("on");
    this.closeMenus();
    if (was) return;
    m.classList.add("on");
    const name = m.textContent || "";
    const x = m.offsetLeft - 11;
    const items: Record<string, (string | [string, () => void, boolean?])[]> = {
      File: [["New Finder Window", () => this.focus("files")], ["New Note", () => this.focus("notes")], "-", ["Close Window", () => this.frontId && this.close(this.frontId)]],
      Edit: [["Undo", () => {}], "Redo", "-", ["Cut", () => {}], ["Copy", () => {}], ["Paste", () => {}], ["Select All", () => {}]],
      View: [["Show Sidebar", () => {}], ["Show Toolbar", () => {}], "-", ["Enter Full Screen", () => this.frontId && this.zoom(this.frontId)]],
      Window: [["Minimize", () => this.frontId && this.minimize(this.frontId)], ["Zoom", () => this.frontId && this.zoom(this.frontId)], "-", ...this.wins.filter((w) => w.state !== "closed").map((w) => [w.title, () => this.focus(w.id)] as [string, () => void])],
    };
    const menu = this.showMenu(x, MB - 2, items[name] ?? [["Bring All to Front", () => {}]]);
    menu.style.borderTopLeftRadius = "8px";
  }

  // ======================= Clock and Stay Awake =======================

  private tick() {
    const now = this.opts.fixture ? new Date(2026, 11, 9, 0, 41) : new Date();
    const day = now.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }).replace(",", "");
    const time = now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace(/\s/, '<span class="nb">\u202f</span>'); // macOS sets a narrow no-break space before AM/PM
    this.$(".mb .clock").innerHTML = `${day}<span class="gap"></span>${time}`;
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
    const icon = this.$(".mb .tutto"), g = icon.querySelector<HTMLElement>(".g")!;
    const ix = icon.offsetLeft + (this.$(".mb .r").offsetLeft || 0) + g.offsetLeft + g.offsetWidth / 2;
    this.$(".pw").style.left = this.opts.fixture === "panel" ? "1133.5px" : `${Math.min(Math.max(ix - 160, 8), W - 328)}px`;
    this.panel.el.querySelector<HTMLElement>(".scroll")!.style.maxHeight = `${H - 39 - 8 - 34 - 8 - 42 - 12}px`;
  }
  get panelOpen() { return !this.$(".pw").hidden; }
  togglePanel(open = !this.panelOpen, highlight = true) {
    this.closeMenus();
    this.$(".pw").hidden = !open;
    const g = this.$(".mb .tutto");
    g.classList.toggle("on", open && highlight); g.setAttribute("aria-expanded", String(open));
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
      const titleOf = (w: Win) => w.app === "files" ? "Applications" : w.app === "notes" ? "Launch checklist" : w.app === "web" ? "PikaChewey/Tutto" : w.title;
      sw.style.width = `${Math.min(list.length, 6) * 222 - 14 + 44}px`;
      sw.innerHTML = `<div class="top"><span class="cap">Windows</span><b>${list.length}</b><span class="st"></span></div>
        <div class="strip"><div class="row">${list.map((w, i) => {
          const el = this.winEl(w.id), k = Math.min(208 / w.w, 130 / w.h);
          const clone = el.outerHTML.replace(/style="[^"]*"/, `style="position:relative;width:${w.w}px;height:${w.h}px;transform:none;opacity:1"`).replace(/ (min|gone|front)/g, "").replace(/data-w="[^"]*"/, "");
          const pic = (window as any).__swIcons ? `<span class="ico2 big">${icons[w.app]}</span>` : `<div class="thumb" style="transform:scale(${k}) translate(-50%,-50%)">${clone}</div>`;
          return `<button type="button" class="card${w.state === "min" ? " min" : ""}" role="option" data-i="${i}"><span class="pic"><span class="clip">${pic}</span>
              <span class="bdg">${i < 9 ? `<b>${i + 1}</b>` : ""}${w.state === "min" ? `<i>Minimized</i>` : ""}</span></span>
            <span class="who"><span class="ico2">${icons[w.app]}</span><span class="tx"><b>${titleOf(w)}</b><span>${appName[w.app]}</span></span></span></button>`;
        }).join("")}</div></div>
        <div class="hints">1–9 JUMP · W CLOSE · M MINIMIZE · Q QUIT · F FILL · R RENAME · / SEARCH · \` SAME APP · ESC</div>`;
      sw.querySelectorAll<HTMLElement>(".card").forEach((c) => c.addEventListener("click", () => { this.swSel = +c.dataset.i!; this.commitSwitcher(true); }));
      sw.classList.add("show");
      this.done("switcher");
    } else {
      this.swSel = (this.swSel + dir + list.length) % list.length;
    }
    sw.querySelectorAll<HTMLElement>(".card").forEach((c) => { c.classList.toggle("sel", +c.dataset.i! === this.swSel); c.setAttribute("aria-selected", String(+c.dataset.i! === this.swSel)); });
    const picked = list[this.swSel];
    sw.querySelector(".top .st")!.textContent = picked?.state === "min" ? "Minimized" : "";
    clearTimeout(this.swTimer);
    if (!this.opts.fixture) this.swTimer = window.setTimeout(() => this.commitSwitcher(true), 1500);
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
    (cb as any).filter = "All";
    const target = this.frontId ? appName[this.winState(this.frontId).app] : "the active app";
    cb.innerHTML = `<div class="srch">${glyphs.search}<input type="text" placeholder="Search clipboard history" aria-label="Search clipboard history" spellcheck="false" autocomplete="off">
        <span class="pills">${["All", "Text", "Images", "Files", "Links"].map((c, i) => `<button type="button" class="${i ? "" : "on"}" data-f="${c}">${c}</button>`).join("")}</span></div>
      <div class="main"><ul role="listbox" aria-label="Clips"></ul><div class="pv"></div></div>
      <div class="foot"><span>Paste to ${target}<kbd>↩</kbd></span><span>Copy<kbd>⌘↩</kbd></span><span>Pin<kbd>⇧⌘P</kbd></span><span>Delete<kbd>⌘⌫</kbd></span><span class="end">Type<kbd>⇥</kbd></span></div>`;
    const input = cb.querySelector("input")!;
    input.addEventListener("input", () => { this.cbQuery = input.value; this.cbSel = 0; this.cbRender(); });
    cb.querySelectorAll<HTMLElement>(".pills button").forEach((b) => b.addEventListener("click", () => {
      cb.querySelectorAll(".pills button").forEach((x) => x.classList.toggle("on", x === b)); (cb as any).filter = b.dataset.f; this.cbSel = 0; this.cbRender();
    }));
    this.cbRender();
    cb.classList.add("show");
    setTimeout(() => input.focus({ preventScroll: true }), 30);
  }
  private cbItems() {
    const f = (this.$(".cb") as any).filter as string | undefined;
    return clips.filter((c) => (!f || f === "All" || (f === "Links" ? c.k === "Link" : f === "Text" ? c.k === "Text" : false))
      && c.t.toLowerCase().includes(this.cbQuery.toLowerCase()));
  }
  private cbRender() {
    const items = this.cbItems();
    const ul = this.$(".cb ul");
    ul.innerHTML = items.length ? items.map((c, i) => `<li role="option" data-i="${i}" aria-selected="${i === this.cbSel}" class="${i === this.cbSel ? "sel" : ""}"><span class="k">${c.k === "Link" ? symLink : symText}</span><span class="t">${c.t}</span><small>${c.age}</small></li>`).join("")
      : this.cbQuery ? `<div class="empty">Nothing matches “${this.cbQuery.replace(/</g, "&lt;")}”.</div>` : "";
    ul.querySelectorAll<HTMLElement>("li").forEach((li) => {
      li.addEventListener("pointerenter", () => { this.cbSel = +li.dataset.i!; this.cbRender(); });
      li.addEventListener("dblclick", () => { this.cbSel = +li.dataset.i!; this.pasteSelected(); });
    });
    const c = items[this.cbSel];
    const field = (k: string, v: string) => `<span class="cap">${k}</span><span class="v">${v}</span>`;
    this.$(".cb .pv").innerHTML = c ? `<div class="body${c.k === "Link" ? " link" : ""}">${c.k === "Link"
        ? `<span class="lk">${symLink}</span><b>${new URL(c.t).host}</b><span class="u">${c.t}</span>` : c.t.replace(/</g, "&lt;")}</div>
      <div class="meta">${field("Source", c.src)}${field("Type", c.k)}${field("Size", `${c.t.length} characters`)}${field("Copied", c.long)}</div>`
      : `<div class="none">${""}<span>No history yet</span></div>`;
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
    const ex = (W - 1100) / 2, ey = MB + 40;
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
    const w = this.$(".widget"); // the live one: the editor's picture of the desk holds a copy
    const n = w.querySelectorAll(".done").length, all = w.querySelectorAll(".todo").length;
    w.querySelector(".count")!.textContent = `${n} of ${all}`;
  }
}
