// Line icons drawn for this page in the manner of the SF Symbols the app uses, and app icons for
// made-up apps (no real app's artwork). Stroke icons use currentColor.

const s = (body: string, vb = "0 0 24 24", sw = 1.6) =>
  `<svg viewBox="${vb}" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

/** Tutto's menu bar glyph (DESIGN.md §4): 18 × 16, three 1.5 pt lines that stop at their knob, rings of
 *  radius 2.1 at x 11.5, 6 and 10. */
export function glyph(size = 18): string {
  const rows: [number, number][] = [[3.25, 11.5], [7.75, 6], [12.25, 10]];
  const r = 2.1;
  const parts = rows.map(([y, x]) =>
    `<path d="M1.25 ${y}H${(x - r - 0.9).toFixed(2)}M${(x + r + 0.9).toFixed(2)} ${y}H16.75"/><circle cx="${x}" cy="${y}" r="${r}"/>`).join("");
  return `<svg width="${size}" height="${(size * 16) / 18}" viewBox="0 0 18 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true">${parts}</svg>`;
}

export const tool = {
  area: s(`<rect x="3.5" y="5" width="17" height="14" rx="2.5" stroke-dasharray="2.6 2.6"/>`),
  edit: s(`<path d="M3 17c1.2-4.6 4.6-7.8 5.9-6.2 1.2 1.5-2.6 4.6-1.3 5.8 1 .9 2.6-.6 3.6-1.7"/><path d="M13.2 16.4 20.3 9.3a1.6 1.6 0 0 0-2.3-2.3l-7.1 7.1-.8 3.1z"/>`),
  screen: s(`<rect x="4.5" y="5.5" width="15" height="10" rx="1.4"/><path d="M2.5 18.5h19"/>`),
  record: s(`<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.6" fill="currentColor" stroke="none"/>`),
  scroll: s(`<path d="M12 4.5v11M7.5 11l4.5 4.5 4.5-4.5M8 19.5h8"/>`),
  clipboard: s(`<rect x="5.5" y="5" width="13" height="16" rx="2.4"/><path d="M9.2 3.5h5.6v3H9.2z"/><path d="M9 11h6M9 14.5h6M9 18h3.5"/>`),
  snap: s(`<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M12 5v14"/>`),
  words: s(`<path d="M4 6.5h9.5M16 6.5h4M4 10.5h4.5M11 10.5h9M4 14.5h7.5M14 14.5h6M4 18.5h5.5"/>`),
  clean: s(`<path d="M12 3.5l1.6 4.4L18 9.5l-4.4 1.6L12 15.5l-1.6-4.4L6 9.5l4.4-1.6z"/><path d="M18.5 15l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>`),
};

export const chip = {
  awake: s(`<path d="M5 10.5h11.5v3.5a5 5 0 0 1-5 5h-1.5a5 5 0 0 1-5-5z"/><path d="M16.5 11.5h1.2a2.3 2.3 0 0 1 0 4.6h-1.6"/><path d="M8.5 3.5c-.8 1 .8 1.8 0 3M12 3.5c-.8 1 .8 1.8 0 3"/>`),
  clicker: s(`<path d="M9.5 9.5l9.5 3.6-4.2 1.3-1.3 4.2z"/><path d="M8.8 4.5a5 5 0 0 0-4.3 4.3M12.5 5.6a5 5 0 0 0-6.9 6.9"/>`),
  fan: s(`<circle cx="12" cy="12" r="1.6"/><path d="M12 10.4c-.3-3.2.6-6 3.2-6.2 2.3-.2 2.9 2.7.4 4.3-1.2.8-2.4 1.3-3.6 1.9zM13.6 12c3.2-.3 6 .6 6.2 3.2.2 2.3-2.7 2.9-4.3.4-.8-1.2-1.3-2.4-1.9-3.6zM12 13.6c.3 3.2-.6 6-3.2 6.2-2.3.2-2.9-2.7-.4-4.3 1.2-.8 2.4-1.3 3.6-1.9zM10.4 12c-3.2.3-6-.6-6.2-3.2-.2-2.3 2.7-2.9 4.3-.4.8 1.2 1.3 2.4 1.9 3.6z"/>`),
  sound: s(`<path d="M4.5 9.5h3l4.5-4v13l-4.5-4h-3z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.6a7.6 7.6 0 0 1 0 10.8"/>`),
  compress: s(`<path d="M4.5 9.5A8 8 0 0 1 18.4 7.5M19.5 14.5a8 8 0 0 1-13.9 2"/><path d="M18.8 3.8v3.9h-3.9M5.2 20.2v-3.9h3.9"/>`),
};

export const small = {
  check: s(`<path d="M5 12.5l4.5 4.5L19 7.5"/>`, "0 0 24 24", 3),
  mute: s(`<path d="M4.5 9.5h3l4.5-4v13l-4.5-4h-3z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>`, "0 0 24 24", 2.4),
  play: s(`<path d="M4.5 9.5h3l4.5-4v13l-4.5-4h-3z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6"/>`, "0 0 24 24", 2.4),
  ellipsis: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5.5" cy="12" r="1.7" fill="currentColor"/><circle cx="12" cy="12" r="1.7" fill="currentColor"/><circle cx="18.5" cy="12" r="1.7" fill="currentColor"/></svg>`,
  warn: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M10.2 3.9a2.1 2.1 0 0 1 3.6 0l8.4 14.6a2.1 2.1 0 0 1-1.8 3.1H3.6a2.1 2.1 0 0 1-1.8-3.1zM10.9 8.6h2.2l-.3 6.6h-1.6zm1.1 8.2a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6z"/></svg>`,
  wifi: `<svg width="17" height="13" viewBox="0 0 17 13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M1.5 4.6a10.5 10.5 0 0 1 14 0M4 7.4a6.6 6.6 0 0 1 9 0M6.5 10.1a2.8 2.8 0 0 1 4 0"/></svg>`,
  battery: `<svg width="25" height="12" viewBox="0 0 25 12" fill="none" aria-hidden="true"><rect x=".75" y=".75" width="21" height="10.5" rx="3" stroke="currentColor" stroke-opacity=".55" stroke-width="1.2"/><rect x="2.5" y="2.5" width="13" height="7" rx="1.6" fill="currentColor"/><path d="M23.3 4v4" stroke="currentColor" stroke-opacity=".55" stroke-width="1.4" stroke-linecap="round"/></svg>`,
  bt: s(`<path d="M7 7.5l10 9-5 4v-17l5 4-10 9"/>`, "0 0 24 24", 1.8),
  // Two earbuds, drawn for this page (head and stem each).
  buds: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M7.6 3.2a3.6 3.6 0 0 0-.9 7.1l.9.2v9.3a1.2 1.2 0 0 0 2.4 0V7a3.6 3.6 0 0 0-2.4-3.8zM16.4 3.2a3.6 3.6 0 0 1 .9 7.1l-.9.2v9.3a1.2 1.2 0 0 1-2.4 0V7a3.6 3.6 0 0 1 2.4-3.8z"/></svg>`,
  search: s(`<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>`, "0 0 24 24", 1.8),
  github: `<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8a8 8 0 0 0 5.47 7.59c.4.07.55-.17.55-.38v-1.33c-2.23.48-2.7-1.07-2.7-1.07-.36-.92-.89-1.17-.89-1.17-.73-.5.06-.49.06-.49.8.06 1.23.83 1.23.83.72 1.22 1.88.87 2.33.66.07-.52.28-.87.5-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.6 7.6 0 0 1 4 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48v2.2c0 .21.15.46.55.38A8 8 0 0 0 16 8c0-4.42-3.58-8-8-8"/></svg>`,
};

/** App icons for the model's made-up apps: a rounded square, one colour field, one plain shape. */
const app = (bg: string, body: string) =>
  `<span class="ico"><svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" fill="${bg}"/>${body}</svg></span>`;

/** The agents' apps: a dark rounded tile inside the icon's frame, as an app icon sits, with a plain mark. */
const tile = (body: string) =>
  `<span class="ico"><svg viewBox="0 0 64 64" aria-hidden="true"><rect x="4" y="4" width="56" height="56" rx="14" fill="#1d1d1f" stroke="rgba(255,255,255,.2)" stroke-width="1.5"/>${body}</svg></span>`;

export const apps: Record<string, string> = {
  notes: app("#f4efe2", `<rect x="0" y="0" width="64" height="15" fill="#e9b949"/><path d="M14 27h36M14 36h36M14 45h24" stroke="#c9c1ad" stroke-width="3" stroke-linecap="round"/>`),
  term: app("#16171b", `<path d="M15 22l11 9-11 9" stroke="#e8e8ea" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M31 42h17" stroke="#e8e8ea" stroke-width="4.5" stroke-linecap="round"/>`),
  web: app("#2f6fdb", `<circle cx="32" cy="32" r="18" fill="none" stroke="#fff" stroke-width="3.5"/><path d="M14 32h36M32 14c-8 9-8 27 0 36M32 14c8 9 8 27 0 36" fill="none" stroke="#fff" stroke-width="3"/>`),
  mail: app("#4b8ff0", `<rect x="13" y="19" width="38" height="27" rx="4" fill="#fff"/><path d="M14 21l18 14 18-14" fill="none" stroke="#4b8ff0" stroke-width="3.2" stroke-linejoin="round"/>`),
  music: app("#e0465a", `<path d="M26 44V20l18-4v24" fill="none" stroke="#fff" stroke-width="4" stroke-linejoin="round"/><circle cx="21.5" cy="44" r="5.5" fill="#fff"/><circle cx="39.5" cy="40" r="5.5" fill="#fff"/>`),
  chat: app("#7b5cd6", `<path d="M14 22a7 7 0 0 1 7-7h22a7 7 0 0 1 7 7v13a7 7 0 0 1-7 7H28l-9 7v-7.6A7 7 0 0 1 14 35z" fill="#fff"/>`),
  claude: tile(`<circle cx="32" cy="32" r="10" fill="#d9774f"/>`),
  codex: tile(`<rect x="22" y="22" width="20" height="20" rx="6" fill="none" stroke="#e4e4e6" stroke-width="3.5"/>`),
};

/** A session's state on its app's icon, as Tutto draws it: a grey disc with a raised hand (needs you)
 *  or a small spinner (working). Drawn for this page. */
export const badges = {
  hand: `<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="#3a82f7" d="M5 8.2V3.4a1 1 0 0 1 2 0V7h.3V2.3a1 1 0 0 1 2 0V7h.3V2.9a1 1 0 0 1 2 0V7.6h.3V4.7a1 1 0 0 1 2 0v5.1c0 3-1.9 4.9-4.7 4.9-1.8 0-3-.8-4-2.4L2.4 9.4a1 1 0 0 1 1.6-1.2z"/></svg>`,
  spin: `<svg viewBox="0 0 16 16" aria-hidden="true">${[0, 1, 2, 3, 4, 5, 6, 7].map((k) => `<path d="M8 2.4v2.7" transform="rotate(${k * 45} 8 8)" stroke="#ececec" stroke-opacity="${(0.3 + k * 0.1).toFixed(2)}" stroke-width="1.4" stroke-linecap="round"/>`).join("")}</svg>`,
};
