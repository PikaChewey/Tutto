import "./styles.css";
import "./model.css";
import "./mac/os.css";
import "./mac/tutto.css";
import "./page.css";
import { Panel } from "./panel";
import { Mac, W, H, type Done } from "./mac/mac";
import { Tour } from "./mac/tour";
import { agentsDemo, clipboardDemo, countUp, muteDemo, readingsDemo, reveals, switcherDemo } from "./sections";
import { small } from "./icons";
import { ensureIconDefs } from "./mac/apps";

const q = new URLSearchParams(location.search);
document.querySelectorAll<HTMLElement>(".ghi").forEach((g) => (g.innerHTML = small.github));

if (q.has("panel")) {
  // The panel alone over #808080, for the match test against the app's render.
  document.body.className = "panel-only";
  document.body.innerHTML = `<div class="solo"></div>`;
  document.querySelector(".solo")!.appendChild(new Panel(() => {}, { real: q.has("real") }).el);
  (window as any).__ready = true;
} else if (q.has("model")) {
  // The Mac alone at 1:1, for the real-versus-model crops.
  document.body.className = "surface-only";
  document.body.innerHTML = "";
  const host = document.createElement("div");
  host.className = "surface-host";
  document.body.appendChild(host);
  const mac = new Mac(() => {});
  host.appendChild(mac.root);
  (window as any).tutto = { mac };
  (window as any).__ready = true;
} else if (q.get("fixture") === "ref" && !q.has("surface")) {
  // The reference scenes at the real Mac's size, frozen (tests/model-ref.mjs, tests/accuracy.py).
  document.body.className = "surface-only";
  document.body.innerHTML = "";
  const host = document.createElement("div");
  host.className = "surface-host";
  document.body.appendChild(host);
  const scene = q.get("scene") ?? "desk";
  const mac = new Mac(() => {}, { fixture: scene });
  host.appendChild(mac.root);
  if (scene === "menu") mac.desktopMenuAt(560, 415);
  if (scene === "panel") mac.togglePanel(true, false);
  (window as any).tutto = { mac };
  (window as any).__ready = true;
} else if (q.has("surface")) {
  // One of Tutto's surfaces alone, on the colour its render was drawn on (match test).
  document.body.className = "surface-only";
  document.body.innerHTML = "";
  document.body.style.background = "#000"; // the renders' transparent corners
  const host = document.createElement("div");
  host.className = "surface-host";
  document.body.appendChild(host);
  const mac = new Mac(() => {}, q.has("fixture") ? { fixture: "desk" } : {});
  mac.root.style.background = "transparent";
  host.appendChild(mac.root);
  const what = q.get("surface");
  mac.root.querySelectorAll(".wall, .wins, .mb, .dock2, .widget").forEach((n) => ((n as HTMLElement).style.visibility = "hidden"));
  if (what === "switcher") {
    // The windows of the switcher's demo render, most recent first: Safari, Notes, Terminal, Finder, TextEdit (minimized).
    (window as any).__swIcons = true;
    ["files", "term", "notes", "web"].forEach((id) => mac.focus(id));
    mac.minimize("doc");
    mac.switcherStep(1);
  }
  if (what === "clipboard") { mac.focus("web"); mac.openClipboard(); }
  document.querySelectorAll<HTMLElement>(".tglass").forEach((g) => { g.style.background = `#${q.get("bg") ?? "4a4a4a"}`; g.style.backdropFilter = "none"; g.style.boxShadow = "inset 0 0 0 1px rgba(255,255,255,.1)"; });
  (window as any).tutto = { mac };
  (window as any).__ready = true;
} else {
  const phone = matchMedia("(max-width: 699px)").matches;
  const screen = document.getElementById("screen")!;
  let mac: Mac | null = null, tour: Tour | null = null;

  if (phone) {
    // On a phone the Mac becomes what you'd hold: Tutto's panel at its own size, by touch.
    document.getElementById("display")!.hidden = true;
    const ph = document.getElementById("phone")!;
    ph.hidden = false;
    const p = new Panel(() => {});
    ph.innerHTML = `<div class="ph-bar"><span>Tutto</span><span class="ph-say">Tap anything: it's the real panel</span></div>`;
    ph.appendChild(p.el);
    p.start();
    (window as any).tutto = { panel: p };
  } else {
    mac = new Mac((d: Done) => { if (!tour?.running) mac!.markDone(d); });
    screen.appendChild(mac.root);
    const fit = () => {
      const k = screen.clientWidth / W;
      mac!.root.style.transform = `scale(${k})`;
    };
    new ResizeObserver(fit).observe(screen);
    fit();
    tour = new Tour(mac);
    const startTour = () => { if (!document.hidden) tour!.start(); };
    new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); setTimeout(startTour, q.has("notour") ? 1e9 : 1100); } }, { threshold: 0.5 }).observe(screen);
    (window as any).tutto = { mac, tour };
  }

  // The sections' live pieces. The switcher's cards picture the model's own windows.
  const pics = [
    { app: "notes", title: "Launch checklist", w: 620, h: 470 }, { app: "web", title: "github.com/PikaChewey/Tutto", w: 840, h: 610 },
    { app: "term", title: "app — -zsh", w: 580, h: 300 }, { app: "files", title: "Documents", w: 760, h: 470 }, { app: "music", title: "Evening Set", w: 330, h: 300 },
  ].map((p) => {
    const src = mac?.root.querySelector(`.wins > .app-${p.app}`);
    return { ...p, html: src ? src.outerHTML.replace(/style="[^"]*"/, `style="position:relative;width:${p.w}px;height:${p.h}px;transform:none;opacity:1"`).replace(/ (min|gone|front)/g, "").replace(/data-w="[^"]*"/, "") : `<div class="ms-blank"></div>` };
  });
  switcherDemo(document.getElementById("demo-switcher")!, pics);
  readingsDemo(document.getElementById("demo-readings")!);
  muteDemo(document.getElementById("demo-mute")!);
  clipboardDemo(document.getElementById("demo-clipboard")!);
  agentsDemo(document.getElementById("demo-agents")!);
  countUp(document.body);
  reveals();

  document.getElementById("copy")!.addEventListener("click", async (e) => {
    const b = e.currentTarget as HTMLButtonElement;
    try { await navigator.clipboard.writeText("git clone https://github.com/PikaChewey/Tutto.git\ncd Tutto\nscripts/build.sh --install"); b.textContent = "Copied"; }
    catch { b.textContent = "Select and copy"; }
    setTimeout(() => (b.textContent = "Copy"), 1600);
  });

  // #try-switcher, #try-clipboard…: a link straight to one thing on the model.
  const hash = location.hash.match(/^#try-(\w+)/);
  if (hash && mac) setTimeout(() => { tour?.handover(); mac!.run(hash[1] as Done); }, 400);
  ensureIconDefs();
  (window as any).__ready = true;
  void H;
}
