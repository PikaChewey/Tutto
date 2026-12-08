// The live pieces in the page's sections: each is a small working part of Tutto, not a picture.
import { appName, icons } from "./mac/apps";
import { chip, small } from "./icons";

const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

/** ⌘Tab: drag (or hover, or use the arrows) across the cards; the one under you is selected. */
export function switcherDemo(el: HTMLElement, pictures: { app: string; title: string; html: string; w: number; h: number }[]) {
  el.innerHTML = `<div class="ms" tabindex="0" role="listbox" aria-label="Windows: drag across, or use the arrow keys">
      <div class="ms-top"><b>WINDOWS</b><b>${pictures.length}</b><span class="ms-sel"></span></div>
      <div class="ms-row">${pictures.map((p, i) => `<div class="ms-card" role="option" data-i="${i}"><span class="ms-pic"><span class="ms-clip"><div style="width:${p.w}px;height:${p.h}px;transform:translate(-50%,-50%) scale(${Math.min(208 / p.w, 130 / p.h)})">${p.html}</div></span><span class="ms-num">${i + 1}</span></span>
        <span class="ms-who"><span class="ico2">${icons[p.app]}</span><span><b>${p.title}</b><span>${appName[p.app]}</span></span></span></div>`).join("")}</div>
    </div>`;
  const ms = el.querySelector<HTMLElement>(".ms")!, cards = [...el.querySelectorAll<HTMLElement>(".ms-card")];
  let sel = 1;
  const set = (i: number) => {
    sel = (i + cards.length) % cards.length;
    cards.forEach((c, j) => c.classList.toggle("sel", j === sel));
    ms.setAttribute("aria-activedescendant", "");
    el.querySelector(".ms-sel")!.textContent = `${pictures[sel].title} · ${appName[pictures[sel].app]}`;
    (window as any).__switcherDemo = sel;
  };
  set(1);
  const pick = (x: number) => { const hit = cards.findIndex((c) => { const r = c.getBoundingClientRect(); return x >= r.left - 7 && x <= r.right + 7; }); if (hit >= 0) set(hit); };
  ms.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse" || e.buttons) pick(e.clientX); });
  ms.addEventListener("pointerdown", (e) => pick(e.clientX));
  ms.addEventListener("keydown", (e) => { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); set(sel + (e.key === "ArrowRight" ? 1 : -1)); } });
}

/** The readings: numbers and their faint lines move once a second while on screen. */
export function readingsDemo(el: HTMLElement) {
  const rows = [
    { lab: "CPU", u: "%", v: 22, min: 6, max: 70, s: [] as number[] },
    { lab: "Memory", u: "%", v: 83, min: 80, max: 87, s: [] as number[] },
    { lab: "Network", u: "KB/s", v: 59, min: 4, max: 900, s: [] as number[], down: true },
  ];
  rows.forEach((r) => { for (let i = 0; i < 24; i++) r.s.push(r.v); });
  el.innerHTML = `<div class="rd">${rows.map((r, i) => `<div class="rd-t" data-i="${i}"><span>${r.lab}</span><b><i>${r.down ? "↓ " : ""}${r.v}</i><small>${r.u}</small></b><svg viewBox="0 0 96 22" preserveAspectRatio="none"><path class="a"/><path class="l"/></svg></div>`).join("")}
    <div class="rd-w"><span>Battery</span><b><i>61</i><small>%</small></b><span class="rd-sub">12 W drain · Health 93 % · 181 cycles</span></div></div>`;
  const draw = () => rows.forEach((r, i) => {
    const t = el.querySelector(`.rd-t[data-i="${i}"]`)!, max = Math.max(...r.s), min = Math.min(...r.s);
    const pts = r.s.map((v, j) => `${(j / (r.s.length - 1)) * 96},${21 - ((v - min) / (max - min || 1)) * 18}`);
    t.querySelector(".l")!.setAttribute("d", `M${pts.join("L")}`);
    t.querySelector(".a")!.setAttribute("d", `M${pts.join("L")}L96,22L0,22Z`);
    t.querySelector("i")!.textContent = `${r.down ? "↓ " : ""}${r.v}`;
  });
  draw();
  if (reduce) return;
  let timer = 0;
  new IntersectionObserver(([e]) => {
    clearInterval(timer);
    if (e.isIntersecting) timer = window.setInterval(() => {
      rows.forEach((r) => { r.v = Math.round(Math.min(r.max, Math.max(r.min, r.v + (Math.random() - 0.5) * (r.max - r.min) * 0.18))); r.s.push(r.v); r.s.shift(); });
      draw();
    }, 1000);
  }).observe(el);
}

/** Sound: every app's own mute. Its bars stop; the rest keep playing. */
export function muteDemo(el: HTMLElement) {
  const apps = ["web", "music", "chat", "term"];
  el.innerHTML = `<div class="md">${apps.map((a) => `<button type="button" class="md-a" data-app="${a}" aria-pressed="false" aria-label="Mute ${appName[a]}"><span class="ico2">${icons[a]}</span><span class="md-eq">${"<i></i>".repeat(5)}</span><span class="md-n">${appName[a]}</span></button>`).join("")}</div>
    <p class="md-say" aria-live="polite">Click an app to mute it at the speakers.</p>`;
  el.querySelectorAll<HTMLButtonElement>(".md-a").forEach((b) => b.addEventListener("click", () => {
    const on = b.getAttribute("aria-pressed") !== "true";
    b.setAttribute("aria-pressed", String(on));
    b.setAttribute("aria-label", `${on ? "Unmute" : "Mute"} ${appName[b.dataset.app!]}`);
    el.querySelector(".md-say")!.textContent = `${appName[b.dataset.app!]} ${on ? "muted; everything else keeps playing" : "back on"}`;
  }));
}

/** Clipboard history: a real search over real-looking copies. */
export function clipboardDemo(el: HTMLElement) {
  const items = [
    ["Ask about the strip widths before Friday", "Notes"], ["https://github.com/PikaChewey/Tutto", "Browser"], ["#0A84FF", "Files"],
    ["git clone https://github.com/PikaChewey/Tutto.git", "Terminal"], ["Executed 570 tests, with 0 failures", "Terminal"],
    ["Meeting moved to 3 PM, same room", "Chat"], ["Panel.png · 640 × 1676", "Files"], ["oats, lemons, coffee", "Notes"],
  ];
  el.innerHTML = `<div class="cd"><label class="cd-s">${small.search}<input type="text" placeholder="Search clipboard history" spellcheck="false" autocomplete="off" aria-label="Search clipboard history"></label>
    <ul class="cd-l"></ul><div class="cd-f"><span class="cd-n"></span><span>↩ paste · ⇧↩ as plain text</span></div></div>`;
  const input = el.querySelector("input")!, ul = el.querySelector("ul")!;
  const render = () => {
    const q = input.value.trim().toLowerCase();
    const hit = items.filter(([t]) => t.toLowerCase().includes(q));
    ul.innerHTML = hit.length ? hit.map(([t, s], i) => `<li class="${i ? "" : "sel"}"><span>${q ? t.replace(new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "i"), "<mark>$1</mark>") : t}</span><small>${s}</small></li>`).join("")
      : `<li class="cd-e">Nothing matches “${input.value}”</li>`;
    el.querySelector(".cd-n")!.textContent = `${hit.length} of ${items.length}`;
  };
  input.addEventListener("input", render);
  render();
}

/** Agents: sessions that wait and work, with ages that count up. */
export function agentsDemo(el: HTMLElement) {
  const start = Date.now();
  const rows: [string, string, number, string][] = [
    ["claude", "Add dark mode to settings", 240, "wait"], ["codex", "Fix the flaky upload test", 720, ""], ["claude", "Speed up the image cache", 3900, ""],
  ];
  el.innerHTML = `<div class="ad"><div class="ad-h"><b>Agents</b><span>1 needs you</span></div><div class="ad-rows"></div>
    <div class="ad-lim"><div><span>Claude</span><b>63<small>%</small></b><i style="--v:63%"></i><em>Week · Thu 2 AM</em></div><div class="hot"><span>Codex</span><b>78<small>%</small></b><i style="--v:78%"></i><em>5 h · Out in 45 min</em></div></div></div>`;
  const fmt = (s: number) => s < 3600 ? `${Math.floor(s / 60)} min` : `${Math.floor(s / 3600)} h ${Math.floor((s % 3600) / 60)} min`;
  const render = () => {
    const d = Math.floor((Date.now() - start) / 1000);
    el.querySelector(".ad-rows")!.innerHTML = rows.map(([a, t, s, k]) => `<div class="ad-r"><span class="ad-i ${a}"></span><b>${t}</b>${k ? `<span class="ad-w">Waiting ${fmt(s + d)}</span>` : `<span>${fmt(s + d)}</span>`}</div>`).join("");
  };
  render();
  if (!reduce) setInterval(render, 15000);
}

/** Numbers that count up once, when they come into view: data-count="0.011" data-pre="" data-suf=" %". */
export function countUp(root: HTMLElement) {
  root.querySelectorAll<HTMLElement>("[data-count]").forEach((n) => {
    const target = n.dataset.count!, num = parseFloat(target), dec = (target.split(".")[1] || "").length;
    const pre = n.dataset.pre ?? "", suf = n.dataset.suf ?? "";
    const show = (v: number) => (n.textContent = `${pre}${v.toFixed(dec)}${suf}`);
    show(num);
    if (reduce) return;
    show(0);
    new IntersectionObserver(([e], o) => {
      if (!e.isIntersecting) return;
      o.disconnect();
      const t0 = performance.now();
      const f = (t: number) => { const p = Math.min(1, (t - t0) / 700); show(num * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(f); };
      requestAnimationFrame(f);
    }, { threshold: 0.6 }).observe(n);
  });
}

/** Sections rise 8 px and fade in, once, as they arrive. */
export function reveals() {
  const els = document.querySelectorAll<HTMLElement>(".rv");
  if (reduce) { els.forEach((e) => e.classList.add("in")); return; }
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
  els.forEach((e) => io.observe(e));
}

export { chip };
