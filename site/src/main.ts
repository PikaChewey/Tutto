import "./styles.css";
import "./model.css";
import { Desktop, type Done } from "./desktop";
import { Panel } from "./panel";
import { small } from "./icons";

document.querySelectorAll<HTMLElement>(".ghi").forEach((g) => (g.innerHTML = small.github));

// ?panel: the panel alone over #808080 at its own size, for the match test against the app's render.
if (new URLSearchParams(location.search).has("panel")) {
  document.body.className = "panel-only";
  document.body.innerHTML = `<div class="solo"></div>`;
  const p = new Panel(() => {}, { real: new URLSearchParams(location.search).has("real") });
  document.querySelector(".solo")!.appendChild(p.el);
  (window as any).__ready = true;
} else {
  const items: { id: Done; text: string; run: (d: Desktop) => void }[] = [
    { id: "panel", text: "Open Tutto from the menu bar", run: (d) => d.togglePanel(true) },
    { id: "hover", text: "Point at a tool to see its keys", run: (d) => { d.togglePanel(true); d.api.hover("record"); } },
    { id: "mute", text: "Mute one app from Sound", run: (d) => { d.togglePanel(true); d.api.toggleChip("sound", true); setTimeout(() => d.api.mute("music"), 500); } },
    { id: "switcher", text: "Switch windows with ⌘Tab", run: (d) => d.switcherStep(1) },
    { id: "strip", text: "Move along the strip with ← →", run: (d) => d.move(1) },
    { id: "width", text: "Cycle a window's width with R", run: (d) => d.cycleWidth() },
    { id: "clipboard", text: "Paste from clipboard history", run: (d) => { d.openPalette(); setTimeout(() => d.palStep(1), 600); setTimeout(() => d.palOpen && d.pasteSelected(), 1300); } },
    { id: "capture", text: "Capture an area and mark it up", run: (d) => d.captureArea(true) },
  ];
  const done = new Set<Done>();
  const todo = document.getElementById("todo")!;
  todo.innerHTML = items.map((it) => `<li data-id="${it.id}"><button type="button"><span class="box">${small.check}</span>${it.text}</button></li>`).join("");
  const mark = (id: Done) => {
    if (done.has(id)) return;
    done.add(id);
    todo.querySelector(`[data-id="${id}"]`)!.classList.add("done");
    document.getElementById("count")!.textContent = `${done.size} of ${items.length}`;
    document.getElementById("bar")!.style.transform = `scaleX(${done.size / items.length})`;
  };
  const screen = document.getElementById("screen")!;
  const desk = new Desktop(screen, mark);
  const run = (id: Done) => {
    const it = items.find((x) => x.id === id);
    if (!it) return;
    if (id !== "panel" && id !== "hover" && id !== "mute") desk.togglePanel(false);
    it.run(desk);
  };
  todo.querySelectorAll<HTMLElement>("li").forEach((li) => li.querySelector("button")!.addEventListener("click", () => run(li.dataset.id as Done)));

  // On-screen keys: the browser can't take ⌘Tab or most ⌘⇧ keys, so these stand in for them.
  const keys: [string, string, () => void][] = [
    ["⌘ Tab", "Switch windows", () => { desk.togglePanel(false); desk.switcherStep(1); }],
    ["←", "Strip left", () => desk.move(-1)],
    ["→", "Strip right", () => desk.move(1)],
    ["R", "Width", () => desk.cycleWidth()],
    ["⌃⇧V", "Clipboard", () => { desk.togglePanel(false); desk.openPalette(); }],
    ["⇧⌘1", "Capture", () => desk.captureArea(true)],
  ];
  const keysEl = document.getElementById("keys")!;
  keysEl.innerHTML = keys.map(([k, label], i) => `<button type="button" class="keybtn" data-k="${i}">${k.split(" ").map((x) => `<kbd>${x}</kbd>`).join("")}${label}</button>`).join("");
  keysEl.querySelectorAll<HTMLElement>("button").forEach((b) => b.addEventListener("click", () => keys[+b.dataset.k!][2]()));

  // Tour links and #try=<item> deep links run an item on the model.
  document.querySelectorAll<HTMLElement>("[data-try]").forEach((b) => b.addEventListener("click", () => {
    document.getElementById("try")!.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    setTimeout(() => run(b.dataset.try as Done), 450);
  }));
  // #try-switcher, #try-strip…: a link straight to one item on the model.
  const hash = location.hash.match(/^#try-(\w+)/);
  if (hash) setTimeout(() => { document.getElementById("try")!.scrollIntoView(); run(hash[1] as Done); }, 300);

  document.getElementById("copy")!.addEventListener("click", async (e) => {
    const b = e.currentTarget as HTMLButtonElement;
    try { await navigator.clipboard.writeText("git clone https://github.com/PikaChewey/Tutto.git\ncd Tutto\nscripts/build.sh --install"); b.textContent = "Copied"; }
    catch { b.textContent = "Select and copy"; }
    setTimeout(() => (b.textContent = "Copy"), 1600);
  });

  (window as any).tutto = { desk, done, items };
  (window as any).__ready = true;
}
