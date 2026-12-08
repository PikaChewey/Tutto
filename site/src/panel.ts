// Tutto's menu bar panel, as the app draws it (MenuPanel.swift): header, tools bar, battery card,
// six readings, Agents, the control chips and the footer. Numbers and agent sessions are made up.
import { apps, chip, glyph, small, tool } from "./icons";

export type PanelEvent =
  | { kind: "tool-hover"; id: string; title: string; keys: string[] }
  | { kind: "tool-run"; id: string }
  | { kind: "chip"; id: string; open: boolean }
  | { kind: "mute"; app: string; muted: boolean }
  | { kind: "open-tutto" };

export const tools = [
  { id: "area", title: "Capture Area", keys: ["⇧", "⌘", "2"] },
  { id: "edit", title: "Capture and Edit", keys: ["⇧", "⌘", "1"] },
  { id: "screen", title: "Capture Screen", keys: ["⇧", "⌘", "`"] },
  { id: "record", title: "Record Screen", keys: ["⌃", "⇧", "R"] },
  { id: "scroll", title: "Scrolling Capture", keys: ["⌃", "⇧", "S"] },
  { id: "clipboard", title: "Clipboard History", keys: ["⌃", "⇧", "V"] },
  { id: "snap", title: "Snap Window", keys: ["⌃", "⇧", "B"] },
  { id: "words", title: "Count Words", keys: ["⌃", "⇧", "C"] },
  { id: "clean", title: "Clean Up", keys: [] },
] as const;

const soundApps = [
  { id: "web", name: "Browser", playing: true },
  { id: "music", name: "Music", playing: true },
  { id: "chat", name: "Chat", playing: false },
  { id: "mail", name: "Mail", playing: false },
];

function line(points: number[], w = 74, h = 10): string {
  const max = Math.max(...points), min = Math.min(...points);
  const xs = points.map((_, i) => (i / (points.length - 1)) * w);
  const ys = points.map((p) => h - 1 - ((p - min) / (max - min || 1)) * (h - 2));
  const d = xs.map((x, i) => `${i ? "L" : "M"}${x.toFixed(1)} ${ys[i].toFixed(1)}`).join("");
  return `<svg class="line" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><path d="${d}L${w} ${h}L0 ${h}Z" fill="rgba(10,132,255,.18)"/><path d="${d}" fill="none" stroke="#0a84ff" stroke-width="1.25" vector-effect="non-scaling-stroke"/></svg>`;
}

export class Panel {
  el: HTMLElement;
  private label!: HTMLElement;
  private openChip: string | null = null;
  private muted = new Set<string>();
  private launching = false;
  private series: number[][] = [];
  private timer = 0;
  reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  constructor(private emit: (e: PanelEvent) => void, private opts: { real?: boolean } = {}) {
    this.el = document.createElement("div");
    this.el.className = "panel";
    this.el.setAttribute("role", "dialog");
    this.el.setAttribute("aria-label", "Tutto");
    this.series = [
      [22, 23, 22, 22, 21, 22, 21, 22, 22, 22], [83, 83, 83, 83, 83, 83, 83, 83, 83, 83],
      [35, 36, 35, 36, 37, 36, 35, 36, 36, 36], [], [52, 56, 54, 58, 55, 57, 59, 56, 57, 59], [],
    ];
    this.render();
  }

  private render() {
    const t = tools.map((x) => `<button type="button" data-tool="${x.id}" aria-label="${x.title}${x.keys.length ? `, ${x.keys.join("")}` : ""}">${tool[x.id]}</button>`).join("");
    const readings: { lab: string; n: string; u: string; s?: number; m?: number; alert?: boolean }[] = [
      { lab: "CPU", n: "22", u: "%", s: 0 }, { lab: "Memory", n: "83", u: "%", s: 1 }, { lab: "GPU", n: "36", u: "%", s: 2 },
      this.opts.real ? { lab: "Disk", n: "14.1", u: "GB", m: 0.97, alert: true } : { lab: "Disk", n: "212", u: "GB", m: 0.64 }, { lab: "Network", n: "↓ 59", u: "KB/s", s: 4 }, { lab: "Temp", n: "64", u: "°C", m: 0.4 },
    ];
    const tiles = readings.map((r, i) => `
      <div class="pc r10 tilep${r.alert ? " alert" : ""}" data-reading="${r.lab}" title="${r.lab}">
        <div class="lab">${r.lab}</div>
        <div class="num" data-i="${i}">${r.n}<small>${r.u}</small></div>
        ${r.m !== undefined ? `<div class="meter"><i style="width:${r.m * 100}%"></i></div>` : line(this.series[r.s!])}
      </div>`).join("");
    const rows: [string, string, string, string][] = [
      ["claude", "Add dark mode to settings", `<span class="wait">Waiting 4 min</span>`, "hand"],
      ["codex", "Fix the flaky upload test", "12 min", ""],
      ["claude", "Speed up the image cache", "1 h 5 min", ""],
      ["claude", "Plan the next release", "25 min", "dot"],
      ["codex", "Set up the release script", "2 h 3 min", "dot"],
      ["claude", "Review the landing page copy", "8 h", "dot"],
    ];
    const agentRows = rows.map(([a, title, age, mark], i) => `
      <div class="arow" style="top:${36.5 + i * 27}px" role="button" tabindex="-1">
        <span class="ico">${apps[a].replace('<span class="ico">', "").replace("</span>", "")}${mark === "dot" ? '<i class="dot"></i>' : ""}</span>
        <span class="t">${title}</span><span class="a">${age}</span>
      </div>`).join("");
    this.el.innerHTML = `
      <div class="cap p-head">
        <span aria-hidden="true">${glyph(18)}</span>
        ${this.opts.real ? `<span class="v">${small.warn}Disk almost full</span><span class="d">14.1 GB free</span>` : `<span class="v">On battery</span><span class="d">4 h 12 min left</span>`}
      </div>
      <div class="scroll">
        <div class="cards">
          <div class="cap p-tools" role="toolbar" aria-label="Tools">${t}</div>
          <div class="pc p-batt">
            <div class="top">
              <span class="battico" aria-hidden="true"><i style="width:61%"></i></span>
              <span class="pct">61<small>%</small></span>
              <span class="hc">Health 93 %<br>181 cycles</span>
              <span class="w"><b>${this.opts.real ? 20 : 12}<small>W</small></b><span>DRAIN</span></span>
            </div>
            <div class="busy"><span class="lab">Busiest</span>
              <span class="chipapp">${apps.web}41 %</span><span class="chipapp">${apps.music}12 %</span><span class="chipapp">${apps.term}8 %</span>
            </div>
            <div class="rule"></div>
            <div class="bt"><span style="width:16px;height:16px;display:grid">${small.bt}</span>Bluetooth batteries<button type="button">Show</button></div>
          </div>
          <div class="p-tiles">${tiles}</div>
          <div class="pc p-agents">
            <div class="hd">Agents <span>1 needs you</span></div>
            ${agentRows}
            <div class="aline" style="top:200px">1 more unread</div>
            <div class="aline" style="top:230px"><span class="pair">${apps.claude}${apps.claude}</span><b>2 done</b> Landing page, Write the API docs</div>
            <div class="aline" style="top:260px">2 dev servers left running <span style="color:var(--ink2)">762.9 MB</span><button type="button" class="stop">Stop</button></div>
            <div class="limits">
              <div class="limit"><div class="row">${apps.claude}Claude<b>63<small>%</small></b></div><div class="bar"><i style="width:63%"></i><u style="left:69%"></u></div><div class="cap2">Week · Thu 2 AM</div></div>
              <div class="limit hot"><div class="row">${apps.codex}Codex<b>78<small>%</small></b></div><div class="bar"><i style="width:78%"></i><u style="left:60%"></u></div><div class="cap2">5 h · Out in 45 min</div></div>
            </div>
          </div>
          <div class="p-chips" role="group" aria-label="Controls">
            ${(["awake", "clicker", "fan", "sound", "compress"] as const).map((c) =>
              `<button type="button" class="pc r10 chip" data-chip="${c}" aria-expanded="false">${chip[c]}<span>${c[0].toUpperCase() + c.slice(1)}</span></button>`).join("")}
          </div>
          <div class="ctrlhost"></div>
        </div>
      </div>
      <div class="cap p-foot"><span>Open Tutto</span><span class="more" aria-hidden="true"><span style="width:16px;height:16px;display:block">${small.ellipsis}</span></span></div>
      <div class="toollabel" hidden><span class="tt"></span><span class="k"></span></div>`;
    this.label = this.el.querySelector(".toollabel")!;
    this.wire();
  }

  private wire() {
    const bar = this.el.querySelector<HTMLElement>(".p-tools")!;
    bar.querySelectorAll<HTMLButtonElement>("button").forEach((b) => {
      b.addEventListener("pointerenter", () => this.hover(b.dataset.tool!));
      b.addEventListener("focus", () => this.hover(b.dataset.tool!));
      b.addEventListener("click", () => this.press(b.dataset.tool!));
    });
    bar.addEventListener("pointerleave", () => { if (!this.launching) this.hover(null); });
    this.el.querySelectorAll<HTMLButtonElement>("[data-chip]").forEach((b) =>
      b.addEventListener("click", () => this.toggleChip(b.dataset.chip!)));
    this.el.querySelector(".p-foot")!.addEventListener("click", () => this.emit({ kind: "open-tutto" }));
  }

  /** Shows the tool's name and keys above its icon (null hides it). */
  hover(id: string | null) {
    const bar = this.el.querySelector<HTMLElement>(".p-tools")!;
    bar.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.tool === id));
    if (!id) { this.label.hidden = true; return; }
    const t = tools.find((x) => x.id === id)!;
    this.label.querySelector(".tt")!.textContent = t.title;
    this.label.querySelector(".k")!.innerHTML = t.keys.map((k) => `<i>${k}</i>`).join("");
    const btn = bar.querySelector<HTMLElement>(`[data-tool="${id}"]`)!;
    const wasHidden = this.label.hidden;
    this.label.hidden = false;
    const w = this.label.offsetWidth;
    const center = btn.offsetLeft + btn.offsetWidth / 2 + 10 + 6;
    const x = Math.min(Math.max(center - w / 2, 12), 320 - w - 12);
    if (wasHidden) { this.label.style.transition = "none"; requestAnimationFrame(() => (this.label.style.transition = "")); }
    this.label.style.transform = `translateX(${x}px)`;
    this.label.style.left = "0";
    this.emit({ kind: "tool-hover", id, title: t.title, keys: [...t.keys] });
  }

  /** Keys light 30 ms apart, then the tool runs 80 ms after the last (DESIGN.md §3 Motion). */
  press(id: string) {
    if (this.launching) return;
    this.launching = true;
    this.hover(id);
    const keys = [...this.label.querySelectorAll<HTMLElement>(".k i")];
    const step = this.reduceMotion ? 0 : 30;
    keys.forEach((k, i) => setTimeout(() => k.classList.add("lit"), step * i));
    setTimeout(() => {
      this.emit({ kind: "tool-run", id });
      setTimeout(() => { keys.forEach((k) => k.classList.remove("lit")); this.launching = false; this.hover(null); }, 400);
    }, step * keys.length + 80);
  }

  toggleChip(id: string, force?: boolean) {
    const open = force ?? this.openChip !== id;
    const opened = open && this.openChip !== id;
    this.openChip = open ? id : null;
    this.el.querySelectorAll<HTMLElement>("[data-chip]").forEach((c) => {
      c.classList.toggle("on", c.dataset.chip === this.openChip);
      c.setAttribute("aria-expanded", String(c.dataset.chip === this.openChip));
    });
    const host = this.el.querySelector<HTMLElement>(".ctrlhost")!;
    host.innerHTML = this.openChip ? `<div class="pc ctrl">${this.control(this.openChip)}</div>` : "";
    if (this.openChip === "sound") this.wireSound(host);
    // An opened control shows: the cards scroll to it when the screen is too short for all of them.
    if (opened) {
      const sc = this.el.querySelector<HTMLElement>(".scroll")!;
      sc.scrollTo({ top: sc.scrollHeight, behavior: this.reduceMotion ? "auto" : "smooth" });
    }
    host.querySelectorAll<HTMLElement>(".sw").forEach((s) => s.addEventListener("click", () => {
      s.classList.toggle("on");
      this.el.querySelector(`[data-chip="${this.openChip}"]`)?.classList.toggle("live", s.classList.contains("on"));
    }));
    host.querySelectorAll<HTMLElement>(".seg button").forEach((b) => b.addEventListener("click", () => {
      b.parentElement!.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b));
    }));
    this.emit({ kind: "chip", id, open });
  }

  private control(id: string): string {
    switch (id) {
      case "awake": return `<div class="rowc">Stay awake<div class="seg"><button>1h</button><button>2h</button><button>4h</button></div></div><div class="hint">Lid closed too. Type a time in the app, like 2h30.</div>`;
      case "clicker": return `<div class="rowc">Auto clicker<span style="color:var(--ink2);margin-left:6px">10 CPS · 1 min</span><button class="sw" aria-label="Auto clicker"></button></div><div class="hint">⌃⇧A starts and stops it from any app.</div>`;
      case "fan": return `<div class="rowc">Fan<div class="seg"><button class="on">Auto</button><button>Custom</button><button>Max</button></div></div><div class="hint">2,140 rpm · back to Auto when Tutto quits</div>`;
      case "compress": return `<div class="well">Drop files to compress, convert, resize or crop</div>`;
      default: return `<div class="apps">${soundApps.map((a) =>
        `<button type="button" data-app="${a.id}" aria-label="${this.muted.has(a.id) ? "Unmute" : "Mute"} ${a.name}" class="${this.muted.has(a.id) ? "muted" : ""}">${apps[a.id]}${
          this.muted.has(a.id) ? `<span class="badge">${small.mute}</span>` : a.playing ? `<span class="badge play">${small.play}</span>` : ""}</button>`).join("")}</div>
        <div class="hint" data-hint>Click an app to mute it at the speakers.</div>`;
    }
  }

  private wireSound(host: HTMLElement) {
    host.querySelectorAll<HTMLButtonElement>("[data-app]").forEach((b) => {
      const app = soundApps.find((a) => a.id === b.dataset.app)!;
      b.addEventListener("pointerenter", () => {
        host.querySelector("[data-hint]")!.textContent = `${this.muted.has(app.id) ? "Unmute" : "Mute"} ${app.name}`;
      });
      b.addEventListener("click", () => this.mute(app.id));
    });
  }

  mute(id: string) {
    const app = soundApps.find((a) => a.id === id)!;
    const now = !this.muted.has(id);
    now ? this.muted.add(id) : this.muted.delete(id);
    this.toggleChip("sound", true);
    this.el.querySelector(".ctrlhost [data-hint]")!.textContent = `${app.name} ${now ? "muted" : "unmuted"}`;
    this.emit({ kind: "mute", app: id, muted: now });
  }

  isMuted(id: string) { return this.muted.has(id); }

  /** The readings' faint lines move once a second while the panel shows (no motion under Reduce Motion). */
  start() {
    if (this.reduceMotion || this.timer) return;
    this.timer = window.setInterval(() => {
      const nums = this.el.querySelectorAll<HTMLElement>(".num");
      [0, 1, 2, 4].forEach((s) => {
        const arr = this.series[s];
        const last = arr[arr.length - 1];
        const next = Math.max(1, Math.round(last + (Math.random() - 0.5) * (s === 4 ? 18 : 5)));
        arr.push(next); arr.shift();
        const tile = nums[s].parentElement!;
        tile.querySelector("svg.line")!.outerHTML = line(arr);
        nums[s].firstChild!.textContent = s === 4 ? `↓ ${next}` : String(next);
      });
    }, 1000);
  }
  stop() { clearInterval(this.timer); this.timer = 0; }
}
