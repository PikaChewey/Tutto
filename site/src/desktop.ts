// The model Mac: menu bar at 9:41, windows on Tutto's scrolling strip, a Dock, and Tutto's tools
// drawn as the app draws them. Every action reports to `onDone` so the checklist ticks itself.
import { apps, glyph, small } from "./icons";
import { Panel, type PanelEvent } from "./panel";

export type Done = "panel" | "hover" | "mute" | "switcher" | "strip" | "width" | "clipboard" | "capture";

interface Win { id: string; app: string; title: string; frac: number; html: string; cls: string }

const WIDTHS = [0.25, 0.33, 0.5, 0.66, 0.75];

const notesBody = `<p><b>Launch checklist</b></p><p>Screens for the README, one per tool.</p><p>Ask about the strip widths.</p><p class="paste-target"></p>`;
const termBody = `<div><span class="dim">~/app ❯</span> swift test</div><div class="dim">Building for debugging…</div><div>Executed 570 tests, with 0 failures</div><div><span class="dim">~/app ❯</span> ▍</div>`;
const webBody = `<div class="url">docs.example.com/getting-started</div><div class="page"><div class="h"></div><div class="l" style="width:92%"></div><div class="l" style="width:84%"></div><div class="l" style="width:88%"></div><div class="l" style="width:60%"></div><div class="img"></div></div>`;
const mailBody = ["Design review moved to 3 PM|Calendar update", "Your build finished|Release 1.4 is ready", "Lunch Thursday?|Reply when you can"].map((r) => {
  const [a, b] = r.split("|");
  return `<div class="row">${apps.mail.replace('class="ico"', 'class="ico" style="width:28px;height:28px"')}<div><b>${a}</b><span>${b}</span></div></div>`;
}).join("");
const musicBody = `<div><div class="art"></div><b style="font-size:15px">Slow Light</b><div style="color:rgba(255,255,255,.55);font-size:13px">Evening Set</div></div>`;

const clips = [
  { t: "Ask about the strip widths before Friday", k: "Notes", c: "" },
  { t: "https://github.com/PikaChewey/Tutto", k: "Link", c: "" },
  { t: "#0A84FF", k: "Colour", c: "#0A84FF" },
  { t: "git clone https://github.com/PikaChewey/Tutto.git", k: "Terminal", c: "" },
  { t: "Executed 570 tests, with 0 failures", k: "Terminal", c: "" },
];

export class Desktop {
  root: HTMLElement;
  private screen: HTMLElement;
  private panel: Panel;
  private panelWrap!: HTMLElement;
  private wins: Win[];
  private focus = 1;
  private offset = 0;
  private W = 1360;
  private H = 880;
  private phone = false;
  private switcherSel = -1;
  private switcherTimer = 0;
  private lastFocus = 0;
  private palSel = 0;
  private toastTimer = 0;
  private pointerInside = false;
  private capture: { x0: number; y0: number; el: HTMLElement; sel: HTMLElement; size: HTMLElement } | null = null;

  constructor(screen: HTMLElement, private onDone: (d: Done) => void) {
    this.screen = screen;
    this.root = document.createElement("div");
    this.root.className = "desktop";
    this.root.setAttribute("aria-label", "A model of a Mac with Tutto running");
    this.wins = [
      { id: "notes", app: "notes", title: "Notes", frac: 0.33, html: notesBody, cls: "notes" },
      { id: "web", app: "web", title: "Getting started", frac: 0.5, html: webBody, cls: "web" },
      { id: "term", app: "term", title: "~/app — zsh", frac: 0.33, html: termBody, cls: "term" },
      { id: "mail", app: "mail", title: "Inbox", frac: 0.5, html: mailBody, cls: "mail" },
      { id: "music", app: "music", title: "Music", frac: 0.33, html: musicBody, cls: "music" },
    ];
    this.panel = new Panel((e) => this.panelEvent(e));
    this.build();
    screen.appendChild(this.root);
    new ResizeObserver(() => this.fit()).observe(screen);
    this.fit();
  }

  // ---------- Layout ----------

  private build() {
    this.root.innerHTML = `
      <div class="menubar">
        <span class="app">Notes</span>
        <span class="menu m-wide">File</span><span class="menu m-wide">Edit</span><span class="menu m-wide">View</span><span class="menu m-wide">Window</span><span class="menu m-wide">Help</span>
        <span class="right">
          <button type="button" class="item tutto" aria-label="Tutto" aria-haspopup="dialog" aria-expanded="false">${glyph(18)}</button>
          <span class="item" aria-hidden="true">${small.wifi}</span>
          <span class="item" aria-hidden="true">${small.battery}</span>
          <span class="clock">Tue 9:41</span>
        </span>
      </div>
      <div class="wins"></div>
      <div class="stripbar" aria-hidden="true"></div>
      <div class="dock" aria-hidden="true">${["notes", "web", "term", "mail", "music", "chat"].map((a) => apps[a]).join("")}</div>
      <div class="callout glass" aria-hidden="true">Click to open Tutto</div>
      <div class="panelwrap" hidden></div>
      <div class="switcher glass" role="listbox" aria-label="Windows"></div>
      <div class="palette glass" role="dialog" aria-label="Clipboard history"></div>
      <div class="toast glass" role="status" aria-live="polite"><div><b></b><span></span></div></div>
      <div class="flash"></div>`;
    this.panelWrap = this.root.querySelector(".panelwrap")!;
    this.panelWrap.appendChild(this.panel.el);
    this.root.querySelector(".tutto")!.addEventListener("click", (e) => { e.stopPropagation(); this.togglePanel(); });
    this.root.addEventListener("pointerdown", (e) => {
      const t = e.target as HTMLElement;
      if (!this.panelWrap.hidden && !t.closest(".panelwrap") && !t.closest(".tutto")) this.togglePanel(false);
    });
    this.root.addEventListener("pointerenter", () => (this.pointerInside = true));
    this.root.addEventListener("pointerleave", () => (this.pointerInside = false));
    const winsEl = this.root.querySelector<HTMLElement>(".wins")!;
    winsEl.innerHTML = this.wins.map((w) => `
      <div class="win ${w.cls}" data-win="${w.id}">
        <div class="bar"><span class="lights"><i></i><i></i><i></i></span><span class="title">${w.title}</span></div>
        <div class="body">${w.html}</div>
      </div>`).join("");
    winsEl.querySelectorAll<HTMLElement>(":scope > .win").forEach((el, i) => el.addEventListener("pointerdown", () => {
      if (i !== this.focus) this.focusWin(i);
    }));
    document.addEventListener("keydown", (e) => this.key(e));
    document.addEventListener("keyup", (e) => { if (e.key === "Control" || e.key === "Alt") this.stripBar(false); });
  }

  /** Wide screens: a 1360 × 880 Mac scaled to fit. Phones: the screen at its own size, 1:1. */
  private fit() {
    // The screen's size is the stylesheet's (reserved before this runs, so nothing below it moves).
    const w = this.screen.clientWidth;
    this.phone = matchMedia("(max-width: 699px)").matches;
    if (this.phone) {
      this.W = w; this.H = this.screen.clientHeight;
      this.root.style.transform = "none";
    } else {
      this.W = 1360; this.H = 880;
      this.root.style.transform = `scale(${w / this.W})`;
    }
    this.root.style.width = `${this.W}px`;
    this.root.style.height = `${this.H}px`;
    this.root.classList.toggle("phone", this.phone);
    this.root.querySelectorAll<HTMLElement>(".m-wide").forEach((m) => (m.style.display = this.phone ? "none" : ""));
    const icon = this.root.querySelector<HTMLElement>(".tutto")!;
    const ix = icon.offsetLeft + icon.offsetWidth / 2;
    const left = Math.min(Math.max(ix - 160, 8), this.W - 328);
    this.panelWrap.style.left = `${left}px`;
    const callout = this.root.querySelector<HTMLElement>(".callout");
    if (callout) callout.style.left = `${Math.min(ix - 26, this.W - callout.offsetWidth - 8)}px`;
    const room = this.H - 30 - 8;
    const scroll = this.panel.el.querySelector<HTMLElement>(".scroll")!;
    scroll.style.maxHeight = `${room - 34 - 8 - 42 - 16}px`;
    this.layout(false);
  }

  private gap = 10;
  private winWidth(w: Win) { return Math.round(this.W * (this.phone ? Math.max(w.frac, 0.82) : w.frac)) - this.gap; }

  /** Windows side by side; the strip scrolls just far enough to show the one in focus. */
  private layout(animate = true) {
    const xs: number[] = [];
    let x = this.gap;
    this.wins.forEach((w) => { xs.push(x); x += this.winWidth(w) + this.gap; });
    const fx = xs[this.focus], fw = this.winWidth(this.wins[this.focus]);
    if (fx - this.offset < this.gap) this.offset = fx - this.gap;
    if (fx + fw - this.offset > this.W - this.gap) this.offset = fx + fw - this.W + this.gap;
    const top = 32, height = this.H - top - (this.phone ? 80 : 84);
    this.root.querySelectorAll<HTMLElement>(":scope > .wins > .win").forEach((el, i) => {
      if (!animate) el.style.transition = "none";
      el.style.width = `${this.winWidth(this.wins[i])}px`;
      el.style.height = `${height}px`;
      el.style.transform = `translate(${xs[i] - this.offset}px, ${top - 32}px)`;
      el.classList.toggle("focus", i === this.focus);
      if (!animate) requestAnimationFrame(() => (el.style.transition = ""));
    });
    this.root.querySelector(".menubar .app")!.textContent = this.wins[this.focus].title === "~/app — zsh" ? "Terminal" : this.appName(this.wins[this.focus].app);
    const bar = this.root.querySelector<HTMLElement>(".stripbar")!;
    bar.innerHTML = this.wins.map((w, i) => `<i class="${i === this.focus ? "on" : ""}" style="width:${Math.round(w.frac * 120)}px"></i>`).join("");
  }

  private appName(a: string) { return ({ notes: "Notes", web: "Browser", term: "Terminal", mail: "Mail", music: "Music", chat: "Chat" } as Record<string, string>)[a]; }

  // ---------- Panel ----------

  togglePanel(open = this.panelWrap.hidden) {
    this.panelWrap.hidden = !open;
    this.root.querySelector(".tutto")!.classList.toggle("on", open);
    this.root.querySelector(".tutto")!.setAttribute("aria-expanded", String(open));
    if (open) { this.panel.start(); this.onDone("panel"); this.root.querySelector(".callout")?.remove(); } else { this.panel.stop(); this.panel.hover(null); }
  }
  get panelOpen() { return !this.panelWrap.hidden; }
  get api() { return this.panel; }

  private panelEvent(e: PanelEvent) {
    if (e.kind === "tool-hover" && e.keys.length) this.onDone("hover");
    if (e.kind === "mute" && e.muted) this.onDone("mute");
    if (e.kind === "tool-run") {
      this.togglePanel(false);
      setTimeout(() => this.runTool(e.id), 140);
    }
    if (e.kind === "open-tutto") this.toast("Open Tutto", "Settings, history and every page live in the app.");
  }

  private runTool(id: string) {
    switch (id) {
      case "area": return this.startCapture(false);
      case "edit": return this.startCapture(true);
      case "screen": this.flash(); return this.toast("Copied", "The whole screen · 2880 × 1800");
      case "record": return this.toast("Recording", "Press ⌃⇧R again to save an MP4");
      case "scroll": return this.toast("Scrolling capture", "Tutto scrolls the window and stitches one tall picture");
      case "clipboard": return this.openPalette();
      case "snap": this.wins[this.focus].frac = 0.5; this.layout(); return this.toast("Left half", this.wins[this.focus].title);
      case "words": return this.toast("Count Words", "26 words · 148 characters · 1 min to read");
      default: return this.toast("Clean Up", "Scans leftovers, caches and logs; nothing moves until you choose");
    }
  }

  // ---------- Keys ----------

  private key(e: KeyboardEvent) {
    const typing = (e.target as HTMLElement)?.closest?.("input, textarea");
    if (typing) return;
    const over = this.pointerInside || this.overlayOpen();
    if (this.capture && e.key === "Escape") return this.endCapture(false);
    if (this.palOpen) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); this.palMove(e.key === "ArrowDown" ? 1 : -1); return; }
      if (e.key === "Enter") { e.preventDefault(); this.paste(this.palSel); return; }
      if (e.key === "Escape") { this.closePalette(); return; }
    }
    if (this.switcherOpen && (e.key === "Enter" || e.key === "Escape")) { e.preventDefault(); this.commitSwitcher(e.key === "Enter"); return; }
    if (!over) return;
    if (e.key === "Control" || e.key === "Alt") this.stripBar(true);
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k === "Tab") { e.preventDefault(); this.switcherStep(e.shiftKey ? -1 : 1); return; }
    if (e.metaKey) return;
    if (k === "ArrowRight" || k === "ArrowLeft") { e.preventDefault(); this.move(k === "ArrowRight" ? 1 : -1); return; }
    if (k === "r") { e.preventDefault(); this.cycleWidth(); return; }
    if (k === "v") { e.preventDefault(); this.openPalette(); return; }
    if (k === "s") { e.preventDefault(); this.startCapture(true); return; }
    if (k === "Escape") { this.togglePanel(false); }
  }

  private overlayOpen() { return this.switcherOpen || this.palOpen || !!this.capture || this.panelOpen; }

  // ---------- Strip ----------

  move(dir: number) {
    const next = this.focus + dir;
    this.focusWin(next < 0 ? this.wins.length - 1 : next >= this.wins.length ? 0 : next);
    this.onDone("strip");
  }
  focusWin(i: number) { this.lastFocus = this.focus; this.focus = i; this.layout(); this.flashStripBar(); }
  cycleWidth() {
    const w = this.wins[this.focus];
    const at = WIDTHS.findIndex((x) => Math.abs(x - w.frac) < 0.02);
    w.frac = WIDTHS[(at + 1) % WIDTHS.length];
    this.layout();
    this.flashStripBar();
    this.toast(`${Math.round(w.frac * 100)} %`, `${w.title} · ⌃⌥R in the app`, 1100);
    this.onDone("width");
  }
  private stripBar(show: boolean) { this.root.querySelector(".stripbar")!.classList.toggle("show", show); }
  private stripBarTimer = 0;
  private flashStripBar() {
    this.stripBar(true);
    clearTimeout(this.stripBarTimer);
    this.stripBarTimer = window.setTimeout(() => this.stripBar(false), 900);
  }
  get focusIndex() { return this.focus; }
  get focusWidth() { return this.wins[this.focus].frac; }
  get stripOffset() { return this.offset; }

  // ---------- ⌘Tab ----------

  get switcherOpen() { return this.root.querySelector(".switcher")!.classList.contains("show"); }

  /** A card for every window, not every app. Each press moves on; it switches a moment after the last. */
  switcherStep(dir = 1) {
    const sw = this.root.querySelector<HTMLElement>(".switcher")!;
    if (!this.switcherOpen) {
      // most recent first: the window you came from is next
      this.switcherSel = this.lastFocus === this.focus ? (this.focus + 1) % this.wins.length : this.lastFocus;
      const order = this.wins.map((_, i) => i);
      sw.innerHTML = order.map((i) => {
        const w = this.wins[i];
        return `<button type="button" class="scard" role="option" data-i="${i}">
          <div class="shot"><div style="width:${this.winWidth(w)}px;height:${this.H - 116}px;transform:scale(${180 / this.winWidth(w)})">${this.root.querySelector(`:scope > .wins > [data-win="${w.id}"]`)!.outerHTML.replace(/style="[^"]*"/, 'style="position:relative;transform:none;width:100%;height:100%"').replace(/data-win="[^"]*"/, "").replace(" focus", "")}</div></div>
          <div class="who">${apps[w.app]}<span>${w.title}</span><span class="n">${i + 1}</span></div></button>`;
      }).join("");
      sw.querySelectorAll<HTMLElement>(".scard").forEach((c) => c.addEventListener("click", () => { this.switcherSel = +c.dataset.i!; this.commitSwitcher(true); }));
      if (this.phone) sw.style.flexWrap = "wrap";
      sw.classList.add("show");
      this.onDone("switcher");
    } else {
      this.switcherSel = (this.switcherSel + dir + this.wins.length) % this.wins.length;
    }
    sw.querySelectorAll<HTMLElement>(".scard").forEach((c) => c.classList.toggle("sel", +c.dataset.i! === this.switcherSel));
    clearTimeout(this.switcherTimer);
    this.switcherTimer = window.setTimeout(() => this.commitSwitcher(true), 1400);
  }
  commitSwitcher(go: boolean) {
    clearTimeout(this.switcherTimer);
    this.root.querySelector(".switcher")!.classList.remove("show");
    if (go && this.switcherSel >= 0) this.focusWin(this.switcherSel);
  }

  // ---------- Clipboard history ----------

  get palOpen() { return this.root.querySelector(".palette")!.classList.contains("show"); }
  openPalette() {
    const p = this.root.querySelector<HTMLElement>(".palette")!;
    this.palSel = 0;
    p.innerHTML = `<div class="search">${`<span style="width:15px;height:15px;display:block">${small.search}</span>`}<span>Search clipboard history</span></div>
      <ul role="listbox">${clips.map((c, i) => `<li role="option" data-i="${i}">${c.c ? `<span class="sw-c" style="background:${c.c}"></span>` : ""}<span>${c.t}</span><span class="k">${c.k}</span></li>`).join("")}</ul>
      <div class="foot"><span>↩ paste</span><span>⇧↩ as plain text</span><span>⌘↩ copy</span></div>`;
    p.querySelectorAll<HTMLElement>("li").forEach((li) => {
      li.addEventListener("pointerenter", () => { this.palSel = +li.dataset.i!; this.palMove(0); });
      li.addEventListener("click", () => this.paste(+li.dataset.i!));
    });
    this.palMove(0);
    p.classList.add("show");
    if (this.phone) p.style.width = `${this.W - 24}px`;
  }
  private palMove(d: number) {
    this.palSel = (this.palSel + d + clips.length) % clips.length;
    this.root.querySelectorAll<HTMLElement>(".palette li").forEach((li) => li.classList.toggle("sel", +li.dataset.i! === this.palSel));
  }
  palStep(d: number) { this.palMove(d); }
  pasteSelected() { this.paste(this.palSel); }
  closePalette() { this.root.querySelector(".palette")!.classList.remove("show"); }
  paste(i: number) {
    this.closePalette();
    const notes = this.wins.findIndex((w) => w.id === "notes");
    this.focusWin(notes);
    const target = this.root.querySelector<HTMLElement>(':scope > .wins > [data-win="notes"] .paste-target')!;
    target.innerHTML = `<span class="pasted">${clips[i].t}</span>`;
    this.toast("Pasted into Notes", "Your clipboard stays as it was", 1600);
    this.onDone("clipboard");
  }
  get pastedText() { return this.root.querySelector(':scope > .wins > [data-win="notes"] .paste-target')!.textContent; }

  // ---------- Screenshot: select an area, then the editor ----------

  startCapture(edit: boolean) {
    if (this.capture) return;
    this.togglePanel(false);
    const shade = document.createElement("div");
    shade.className = "shade";
    shade.innerHTML = `<div class="tip glass">Drag across the screen · Esc cancels</div><div class="sel" hidden></div><div class="size" hidden></div>`;
    this.root.appendChild(shade);
    const sel = shade.querySelector<HTMLElement>(".sel")!, size = shade.querySelector<HTMLElement>(".size")!;
    this.capture = { x0: 0, y0: 0, el: shade, sel, size };
    const pt = (e: PointerEvent) => {
      const r = this.root.getBoundingClientRect(), k = r.width / this.W;
      return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k };
    };
    shade.addEventListener("pointerdown", (e) => {
      const p = pt(e);
      this.capture!.x0 = p.x; this.capture!.y0 = p.y;
      shade.setPointerCapture(e.pointerId);
      sel.hidden = false; size.hidden = false;
      this.drawSel(p.x, p.y);
    });
    shade.addEventListener("pointermove", (e) => { if (!sel.hidden && e.buttons) { const p = pt(e); this.drawSel(p.x, p.y); } });
    shade.addEventListener("pointerup", (e) => {
      const p = pt(e);
      const r = this.drawSel(p.x, p.y);
      // a click without a drag takes a sensible area
      const area = r.w < 20 || r.h < 20 ? { x: this.W * 0.2, y: 120, w: this.W * 0.5, h: this.H * 0.45 } : r;
      this.endCapture(true, area, edit);
    });
  }
  private drawSel(x: number, y: number) {
    const c = this.capture!;
    const r = { x: Math.min(c.x0, x), y: Math.min(c.y0, y), w: Math.abs(x - c.x0), h: Math.abs(y - c.y0) };
    Object.assign(c.sel.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` });
    Object.assign(c.size.style, { left: `${r.x + r.w + 8}px`, top: `${r.y + r.h + 8}px` });
    c.size.textContent = `${Math.round(r.w * 2)} × ${Math.round(r.h * 2)}`;
    return r;
  }
  /** Programmatic capture of an area (the checklist button, tests). */
  captureArea(edit = true) {
    this.startCapture(edit);
    this.endCapture(true, { x: this.W * 0.18, y: 110, w: this.W * 0.5, h: this.H * 0.45 }, edit);
  }
  endCapture(ok: boolean, area?: { x: number; y: number; w: number; h: number }, edit = true) {
    this.capture?.el.remove();
    this.capture = null;
    if (!ok || !area) return;
    if (!edit) { this.toast("Copied", `${Math.round(area.w * 2)} × ${Math.round(area.h * 2)}`); this.onDone("capture"); return; }
    this.openEditor(area);
  }
  private openEditor(area: { x: number; y: number; w: number; h: number }) {
    this.root.querySelector(".editor")?.remove();
    const maxW = this.W * (this.phone ? 0.94 : 0.62), maxH = this.H * 0.62;
    const k = Math.min(maxW / area.w, maxH / area.h, 1.4);
    const pw = Math.round(area.w * k), ph = Math.round(area.h * k);
    const ed = document.createElement("div");
    ed.className = "editor glass";
    ed.setAttribute("role", "dialog");
    ed.setAttribute("aria-label", "Screenshot editor");
    Object.assign(ed.style, { left: `${(this.W - pw) / 2}px`, top: `${Math.max(40, (this.H - ph - 40) / 2 - 10)}px`, width: `${pw}px` });
    ed.innerHTML = `<div class="tb">
        <button class="on" data-t="draw">Draw</button><button data-t="hl">Highlight</button><button data-t="arrow">Arrow</button><button data-t="text">Copy text</button>
        <span class="sp"></span><button class="done">Copy</button></div>
      <div class="pic" style="height:${ph}px"></div>`;
    const clone = this.root.cloneNode(true) as HTMLElement;
    clone.className = "desktop clone";
    clone.querySelectorAll(".editor, .shade, .toast, .panelwrap, .switcher, .palette").forEach((n) => n.remove());
    Object.assign(clone.style, { transform: `translate(${-area.x * k}px, ${-area.y * k}px) scale(${k})`, width: `${this.W}px`, height: `${this.H}px`, transformOrigin: "0 0" });
    const pic = ed.querySelector<HTMLElement>(".pic")!;
    pic.appendChild(clone);
    const cv = document.createElement("canvas");
    cv.width = pw * 2; cv.height = ph * 2;
    pic.appendChild(cv);
    const ctx = cv.getContext("2d")!;
    ctx.scale(2, 2); ctx.lineCap = "round"; ctx.lineJoin = "round";
    let mode = "draw", last: { x: number; y: number } | null = null;
    const pos = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * pw, y: ((e.clientY - r.top) / r.height) * ph }; };
    cv.addEventListener("pointerdown", (e) => { last = pos(e); cv.setPointerCapture(e.pointerId); });
    cv.addEventListener("pointermove", (e) => {
      if (!last || !e.buttons) return;
      const p = pos(e);
      ctx.strokeStyle = mode === "hl" ? "rgba(255,214,10,.35)" : "#ff453a";
      ctx.lineWidth = mode === "hl" ? 14 : 3.5;
      ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke();
      last = p;
    });
    cv.addEventListener("pointerup", () => (last = null));
    ed.querySelectorAll<HTMLButtonElement>(".tb button[data-t]").forEach((b) => b.addEventListener("click", () => {
      if (b.dataset.t === "text") { this.toast("Text copied", "Recognised on this Mac, nothing sent anywhere"); return; }
      mode = b.dataset.t!;
      ed.querySelectorAll(".tb button[data-t]").forEach((x) => x.classList.toggle("on", x === b));
    }));
    ed.querySelector(".done")!.addEventListener("click", () => { ed.remove(); this.toast("Copied", `${Math.round(area.w * 2)} × ${Math.round(area.h * 2)} · Esc copies and closes too`); });
    this.root.appendChild(ed);
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape" && ed.isConnected) { ed.remove(); this.toast("Copied", "Esc copies and closes"); document.removeEventListener("keydown", esc); } };
    document.addEventListener("keydown", esc);
    this.onDone("capture");
  }
  get editorOpen() { return !!this.root.querySelector(".editor"); }

  // ---------- Feedback ----------

  toast(title: string, detail: string, ms = 2200) {
    const t = this.root.querySelector<HTMLElement>(".toast")!;
    t.querySelector("b")!.textContent = title;
    t.querySelector("span")!.textContent = detail;
    t.classList.add("show");
    clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => t.classList.remove("show"), ms);
  }
  private flash() {
    const f = this.root.querySelector<HTMLElement>(".flash")!;
    f.classList.add("on");
    requestAnimationFrame(() => requestAnimationFrame(() => f.classList.remove("on")));
  }
}
