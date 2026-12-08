// A ghost cursor that shows the model off until the visitor moves, clicks or types: it opens Tutto,
// points at a tool, opens Sound and points at Music, then ⌘Tabs through the windows. It leaves
// nothing changed behind it and never ticks the checklist; the first real input hands over for good.
import { type Mac } from "./mac";

const ARROW = `<svg viewBox="0 0 22 30" width="22" height="30" aria-hidden="true"><path d="M2 2v22.5l5.6-5.4 3.6 8.4 3.7-1.6-3.5-8.2H19z" fill="#000" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>`;

export class Tour {
  private cursor = document.createElement("div");
  private chip = document.createElement("div");
  private timers: number[] = [];
  running = false;
  handedOver = false;

  constructor(private mac: Mac) {
    this.cursor.className = "ghostcur off";
    this.cursor.innerHTML = ARROW;
    this.chip.className = "handover";
    this.chip.textContent = "Your turn: everything on this screen works";
    mac.root.append(this.cursor, this.chip);
    const stop = (e: Event) => { if (e.isTrusted) this.handover(); };
    mac.root.addEventListener("pointermove", stop);
    window.addEventListener("pointerdown", stop, true);
    window.addEventListener("keydown", stop, true);
    window.addEventListener("wheel", stop, { passive: true });
  }

  /** Where an element's centre is, in the model's own points. */
  private at(el: Element | null, dx = 0, dy = 0): [number, number] {
    if (!el) return [700, 400];
    const r = el.getBoundingClientRect(), o = this.mac.root.getBoundingClientRect(), k = this.mac.scale();
    return [(r.left - o.left + r.width / 2) / k + dx, (r.top - o.top + r.height / 2) / k + dy];
  }
  private move([x, y]: [number, number]) { this.cursor.style.transform = `translate(${x - 2}px, ${y - 2}px)`; }
  private click() { this.cursor.classList.add("click"); this.later(() => this.cursor.classList.remove("click"), 120); }
  private later(fn: () => void, ms: number) { this.timers.push(window.setTimeout(() => { if (this.running) fn(); }, ms)); }

  start() {
    if (this.handedOver || this.running || this.mac.reduceMotion) return;
    this.running = true;
    const m = this.mac, p = m.panel.el;
    const front = m.frontId;
    let t = 0;
    const step = (ms: number, fn: () => void) => { t += ms; this.later(fn, t); };
    this.move([980, 620]);
    step(400, () => this.cursor.classList.remove("off"));
    step(500, () => this.move(this.at(m.root.querySelector(".mb .tutto"))));
    step(850, () => { this.click(); m.togglePanel(true); });
    step(700, () => this.move(this.at(p.querySelector('[data-tool="record"]'))));
    step(650, () => m.panel.hover("record"));
    step(1300, () => this.move(this.at(p.querySelector('[data-tool="clipboard"]'))));
    step(650, () => m.panel.hover("clipboard"));
    step(1200, () => { m.panel.hover(null); this.move(this.at(p.querySelector('[data-chip="sound"]'))); });
    step(800, () => { this.click(); m.panel.toggleChip("sound", true); });
    step(700, () => this.move(this.at(p.querySelector('.ctrl [data-app="music"]'))));
    step(650, () => p.querySelector('.ctrl [data-app="music"]')?.dispatchEvent(new PointerEvent("pointerenter")));
    step(1300, () => { m.panel.toggleChip("sound", false); this.move([760, 560]); });
    step(700, () => { this.click(); m.togglePanel(false); });
    step(700, () => m.switcherStep(1));
    step(650, () => m.switcherStep(1));
    step(650, () => m.switcherStep(1));
    step(900, () => { m.commitSwitcher(false); if (front) m.focus(front); });
    step(600, () => this.move([1180, 640]));
    step(900, () => this.finish(true));
  }

  private finish(chip: boolean) {
    this.timers.forEach(clearTimeout);
    this.timers = [];
    this.running = false;
    this.cursor.classList.add("off");
    if (chip) { this.chip.classList.add("show"); window.setTimeout(() => this.chip.classList.remove("show"), 2600); }
  }

  /** The visitor's first move: stop, put things back, and say it's theirs. */
  handover() {
    if (this.handedOver) return;
    this.handedOver = true;
    const wasRunning = this.running;
    this.finish(wasRunning);
    if (wasRunning) {
      this.mac.panel.hover(null);
      if (this.mac.swOpen) this.mac.commitSwitcher(false);
    }
  }
}
