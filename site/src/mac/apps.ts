// The model Mac's own artwork: an original wallpaper, original app icons and real window content.
// The apps go by the names macOS gives them, in text only; every icon here is drawn for this page and
// none is Apple's (or anyone's) artwork.

/** A night ridge over water: three soft layers of dusk blue, one warm band of light. */
export function wallpaper(variant = 0): string {
  const skies = [
    ["#0b1630", "#1d3157", "#3d4f7c", "#c9876f"],
    ["#0d1a1f", "#183a3f", "#2f5c5a", "#d2a46b"],
    ["#160f24", "#2c1f45", "#4b3a6b", "#d58a7a"],
  ][variant % 3];
  return `<svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="sky${variant}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${skies[0]}"/><stop offset=".55" stop-color="${skies[1]}"/><stop offset=".82" stop-color="${skies[2]}"/><stop offset="1" stop-color="${skies[3]}"/>
      </linearGradient>
      <radialGradient id="glow${variant}" cx=".72" cy=".78" r=".55"><stop offset="0" stop-color="${skies[3]}" stop-opacity=".55"/><stop offset="1" stop-color="${skies[3]}" stop-opacity="0"/></radialGradient>
      <linearGradient id="far${variant}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${skies[2]}" stop-opacity=".9"/><stop offset="1" stop-color="${skies[1]}"/></linearGradient>
      <linearGradient id="mid${variant}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${skies[1]}"/><stop offset="1" stop-color="${skies[0]}"/></linearGradient>
      <linearGradient id="near${variant}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${skies[0]}"/><stop offset="1" stop-color="#05070d"/></linearGradient>
    </defs>
    <rect width="1440" height="900" fill="url(#sky${variant})"/>
    <rect width="1440" height="900" fill="url(#glow${variant})"/>
    <path d="M0 610 C 180 540, 300 575, 430 520 S 700 470, 860 535 S 1150 590, 1270 520 S 1400 500, 1440 512 V900 H0Z" fill="url(#far${variant})" opacity=".85"/>
    <path d="M0 690 C 140 640, 330 660, 470 620 S 760 600, 930 660 S 1230 700, 1440 640 V900 H0Z" fill="url(#mid${variant})"/>
    <path d="M0 780 C 210 740, 420 770, 640 735 S 1060 720, 1240 770 S 1390 780, 1440 772 V900 H0Z" fill="url(#near${variant})"/>
    <path d="M0 812 C 360 800, 720 822, 1080 806 S 1380 814, 1440 810" stroke="${skies[3]}" stroke-opacity=".18" stroke-width="1.5" fill="none"/>
  </svg>`;
}

/** App icons in macOS 26's dark look: a near-black squircle with a soft top light, the glyph in colour. */
const sq = "M582.4 96c121 0 181.5 0 227.7 23.5a216 216 0 0 1 94.4 94.4c23.5 46.2 23.5 106.7 23.5 227.7L928 582.4c0 121 0 181.5 -23.5 227.7a216 216 0 0 1 -94.4 94.4c-46.2 23.5 -106.7 23.5 -227.7 23.5L441.6 928c-121 0 -181.5 0 -227.7 -23.5a216 216 0 0 1 -94.4 -94.4c-23.5 -46.2 -23.5 -106.7 -23.5 -227.7L96 441.6c0 -121 0 -181.5 23.5 -227.7a216 216 0 0 1 94.4 -94.4c46.2 -23.5 106.7 -23.5 227.7 -23.5z";
const sqA = "M584.8 100c118.7 0 178.1 0 223.4 23.1a212 212 0 0 1 92.6 92.6c23.1 45.3 23.1 104.7 23.1 223.4L924 584.8c0 118.7 0 178.1 -23.1 223.4a212 212 0 0 1 -92.6 92.6c-45.3 23.1 -104.7 23.1 -223.4 23.1L439.2 924c-118.7 0 -178.1 0 -223.4 -23.1a212 212 0 0 1 -92.6 -92.6c-23.1 -45.3 -23.1 -104.7 -23.1 -223.4L100 439.2c0 -118.7 0 -178.1 23.1 -223.4a212 212 0 0 1 92.6 -92.6c45.3 -23.1 104.7 -23.1 223.4 -23.1z";
const sqB = "M589.6 108c114.3 0 171.4 0 215 22.2a204 204 0 0 1 89.2 89.2c22.2 43.6 22.2 100.8 22.2 215L916 589.6c0 114.3 0 171.4 -22.2 215a204 204 0 0 1 -89.2 89.2c-43.6 22.2 -100.8 22.2 -215 22.2L434.4 916c-114.3 0 -171.4 0 -215 -22.2a204 204 0 0 1 -89.2 -89.2c-22.2 -43.6 -22.2 -100.8 -22.2 -215L108 434.4c0 -114.3 0 -171.4 22.2 -215a204 204 0 0 1 89.2 -89.2c43.6 -22.2 100.8 -22.2 215 -22.2z";
/** The squircle every dark icon sits on (measured off real ones): grey 52 at the top to 16 at the
 *  bottom, and inside its edge a light rim, 29 % white on the outer half point and 17 % on the inner. */
export const ICON_BASE = `<path d="${sq}" fill="url(#ibg)"/>`;
export const ICON_RIM = `<path d="${sqA}" fill="none" stroke="#fff" stroke-opacity=".29" stroke-width="8"/><path d="${sqB}" fill="none" stroke="#fff" stroke-opacity=".17" stroke-width="8"/>`;
let iconDefs = `<linearGradient id="ibg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#343434"/><stop offset="1" stop-color="#101010"/></linearGradient>`;
function icon(id: string, c1: string, c2: string, body: string): string {
  // The gradients live once in a sprite (ensureIconDefs): an id repeated in every copy resolves to
  // the first copy in the page, and a first copy inside a hidden element paints nothing.
  iconDefs += `    <linearGradient id="f-${id}" gradientUnits="userSpaceOnUse" x1="0" y1="200" x2="0" y2="820"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>
    <clipPath id="c-${id}"><path d="${sq}"/></clipPath>`;
  return `<svg viewBox="0 0 1024 1024" aria-hidden="true">
    ${ICON_BASE}<g clip-path="url(#c-${id})" fill="url(#f-${id})" stroke="url(#f-${id})">${body}</g>${ICON_RIM}</svg>`;
}
/** Puts the icons' gradients in the page once, outside anything that hides. Safe to call again. */
export function ensureIconDefs() {
  if (document.getElementById("icon-defs")) return;
  document.body.insertAdjacentHTML("afterbegin", `<svg id="icon-defs" aria-hidden="true" focusable="false" style="position:absolute;width:0;height:0;overflow:hidden"><defs>${iconDefs}</defs></svg>`);
}

export const icons: Record<string, string> = {
  files: icon("files", "#6cc0ff", "#2a7fff", `<path stroke="none" d="M250 360h190l52 52h282a40 40 0 0 1 40 40v262a40 40 0 0 1-40 40H250a40 40 0 0 1-40-40V400a40 40 0 0 1 40-40z" opacity=".55"/><path stroke="none" d="M210 470h604v244a40 40 0 0 1-40 40H250a40 40 0 0 1-40-40z"/>`),
  web: icon("web", "#8fa0ff", "#5161f0", `<g fill="none"><circle cx="512" cy="512" r="250" stroke-width="40"/><ellipse cx="512" cy="512" rx="110" ry="250" stroke-width="34"/><path d="M262 512h500M300 390h424M300 634h424" stroke-width="34"/></g>`),
  notes: icon("notes", "#ffd860", "#f0a92c", `<rect stroke="none" x="252" y="232" width="520" height="560" rx="70" opacity=".3"/><rect stroke="none" x="252" y="232" width="520" height="120" rx="60"/><path fill="none" d="M332 470h360M332 570h360M332 670h230" stroke-width="40" stroke-linecap="round"/>`),
  text: icon("text", "#f4f5f7", "#b7bec8", `<path stroke="none" d="M330 230h270l130 130v434H330z" opacity=".9"/><path stroke="none" d="M600 230v130h130" fill="#3a3a3e"/><path fill="none" stroke="#3a3a3e" d="M410 470h240M410 560h240M410 650h160" stroke-width="30" stroke-linecap="round"/>`),
  term: icon("term", "#e9eaee", "#bfc3ca", `<path fill="none" d="M300 380l150 132-150 132" stroke-width="56" stroke-linecap="round" stroke-linejoin="round"/><path fill="none" d="M500 660h230" stroke-width="56" stroke-linecap="round"/>`),
  music: icon("music", "#ff7d98", "#f0284f", `<path fill="none" d="M430 690V350l300-62v330" stroke-width="52" stroke-linejoin="round"/><circle stroke="none" cx="360" cy="690" r="82"/><circle stroke="none" cx="660" cy="620" r="82"/>`),
  chat: icon("chat", "#b8a0ff", "#7c55f0", `<path stroke="none" d="M260 360a90 90 0 0 1 90-90h324a90 90 0 0 1 90 90v196a90 90 0 0 1-90 90H460l-134 110v-110h24a90 90 0 0 1-90-90z"/>`),
  settings: icon("settings", "#c9cdd4", "#8a9099", `<g fill="none"><circle cx="512" cy="512" r="210" stroke-width="64" stroke-dasharray="70 40"/><circle cx="512" cy="512" r="150" stroke-width="40"/></g><circle stroke="none" cx="512" cy="512" r="60"/>`),
  mail: icon("mail", "#7cc4ff", "#2f86f6", `<rect stroke="none" x="232" y="322" width="560" height="380" rx="60"/><path fill="none" stroke="#18181b" d="M262 362l250 190 250-190" stroke-width="40" stroke-linejoin="round"/>`),
  photos: icon("photos", "#ffd35c", "#ff6b8b", `<g stroke="none">${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<ellipse cx="512" cy="372" rx="70" ry="140" opacity=".78" transform="rotate(${a} 512 512)"/>`).join("")}</g>`),
  calendar: icon("calendar", "#ff6a5f", "#e8433a", `<rect stroke="none" x="252" y="262" width="520" height="130" rx="40"/><g stroke="none" fill="#e9eaee" opacity=".85">${[0, 1, 2, 3].flatMap((r) => [0, 1, 2, 3, 4].map((c) => `<circle cx="${312 + c * 100}" cy="${460 + r * 82}" r="20"/>`)).join("")}</g>`),
  maps: icon("maps", "#8be08a", "#2fb24b", `<path stroke="none" d="M262 312l160-60 180 60 160-60v460l-160 60-180-60-160 60z" opacity=".5"/><path fill="none" d="M300 640c120-40 140-180 260-200s130-120 180-150" stroke="#5aa8ff" stroke-width="44" stroke-linecap="round"/>`),
  preview: icon("preview", "#9fd0ff", "#4f8fe0", `<rect stroke="none" x="282" y="262" width="400" height="500" rx="40" opacity=".55"/><rect stroke="none" x="342" y="322" width="400" height="460" rx="40"/><path fill="none" stroke="#18181b" d="M392 692l100-120 80 80 60-60 60 100" stroke-width="30" stroke-linejoin="round"/>`),
  code: icon("code", "#a8b4ff", "#6070f0", `<path fill="none" d="M420 352L270 512l150 160M604 352l150 160-150 160" stroke-width="56" stroke-linecap="round" stroke-linejoin="round"/>`),
  claude: icon("claude", "#e08a6a", "#c2603f", `<circle stroke="none" cx="512" cy="512" r="150"/>`),
  codex: icon("codex", "#f2f2f4", "#c9ccd2", `<rect fill="none" x="352" y="352" width="320" height="320" rx="80" stroke-width="56"/>`),
  trash: `<svg viewBox="0 0 1024 1024" aria-hidden="true"><defs><linearGradient id="tr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9ecf1" stop-opacity=".75"/><stop offset="1" stop-color="#9aa1ab" stop-opacity=".6"/></linearGradient></defs>
    <path d="M250 250h524l-46 610a40 40 0 0 1-40 36H336a40 40 0 0 1-40-36z" fill="url(#tr)" stroke="#fff" stroke-opacity=".55" stroke-width="10"/>
    <ellipse cx="512" cy="250" rx="262" ry="34" fill="#cfd5dd" fill-opacity=".8"/><path d="M380 340l22 470M512 340v470M644 340l-22 470" stroke="#fff" stroke-opacity=".5" stroke-width="18"/></svg>`,
};

export const appName: Record<string, string> = {
  text: "TextEdit", files: "Finder", web: "Safari", notes: "Notes", term: "Terminal", music: "Music", chat: "Messages", settings: "System Settings",
  mail: "Mail", photos: "Photos", calendar: "Calendar", maps: "Maps", preview: "Preview", code: "Script Editor", trash: "Trash",
};

const s = (d: string, w = 1.6) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const glyphs = {
  back: s(`<path d="M14.5 5.5 8 12l6.5 6.5"/>`, 1.8), fwd: s(`<path d="M9.5 5.5 16 12l-6.5 6.5"/>`, 1.8),
  grid: s(`<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>`),
  list: s(`<path d="M8.5 6.5h11M8.5 12h11M8.5 17.5h11"/><circle cx="4.8" cy="6.5" r=".9" fill="currentColor"/><circle cx="4.8" cy="12" r=".9" fill="currentColor"/><circle cx="4.8" cy="17.5" r=".9" fill="currentColor"/>`),
  share: s(`<path d="M12 3.5v11M8 7.5l4-4 4 4"/><path d="M7 10.5H6a1.5 1.5 0 0 0-1.5 1.5v7A1.5 1.5 0 0 0 6 20.5h12a1.5 1.5 0 0 0 1.5-1.5v-7a1.5 1.5 0 0 0-1.5-1.5h-1"/>`),
  search: s(`<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/>`, 1.8),
  clock: s(`<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>`), app: s(`<path d="M12 4 4.5 18.5h15z"/><path d="M8 13h8"/>`),
  desk: s(`<rect x="3.5" y="5" width="17" height="11.5" rx="1.5"/><path d="M9 20h6"/>`),
  shared: s(`<path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/><circle cx="17.5" cy="6.5" r="3" fill="currentColor" stroke="none"/>`, 1.5),
  apps: s(`<path d="M8 19l4-8 4 8M9.6 15.7h4.8M10.7 8.6 9.3 6M13.3 8.6l1.4-2.6"/><path d="M5.5 19h13"/>`, 1.6),
  drive: s(`<rect x="3.5" y="7" width="17" height="10" rx="2"/><path d="M3.5 13h17"/><circle cx="16.5" cy="15" r=".8" fill="currentColor" stroke="none"/>`, 1.5),
  home: s(`<path d="M4 11.5 12 5l8 6.5M6.5 9.5v9.5h4v-5h3v5h4V9.5"/>`, 1.5),
  window: s(`<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M3.5 9h17"/>`, 1.5), doc: s(`<path d="M7 3.5h7l4.5 4.5v12.5H7z"/><path d="M14 3.5V8h4.5"/>`),
  dl: s(`<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v8M8.5 12.5 12 16l3.5-3.5"/>`), cloud: s(`<path d="M7 18.5h10a4 4 0 0 0 .5-7.97A5.5 5.5 0 0 0 7 11a3.75 3.75 0 0 0 0 7.5z"/>`),
  compose: s(`<path d="M4.5 19.5h4l10-10-4-4-10 10z"/><path d="M13 7l4 4"/>`), tabs: s(`<rect x="3.5" y="5.5" width="13" height="13" rx="2.5"/><path d="M8 3.5h10a2.5 2.5 0 0 1 2.5 2.5v10"/>`),
  plus: s(`<path d="M12 5v14M5 12h14"/>`, 1.8), sidebar: s(`<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M9.5 5v14"/>`),
  lock: s(`<rect x="6" y="10.5" width="12" height="9" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>`, 1.5),
  check: s(`<path d="M5 12.5l4.5 4.5L19 7.5"/>`, 3), chev: s(`<path d="M9 5l7 7-7 7"/>`, 2.2),
  x: s(`<path d="M7 7l10 10M17 7 7 17"/>`, 3), minus: s(`<path d="M6 12h12"/>`, 3), full: s(`<path d="M8 16l8-8M9 7.5h7.5V15"/>`, 2.4),
  wifi: `<svg width="18" height="13" viewBox="0 0 18 13" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M1.6 4.7a10.8 10.8 0 0 1 14.8 0M4.2 7.6a7 7 0 0 1 9.6 0M6.8 10.4a3.1 3.1 0 0 1 4.4 0"/></svg>`,
  battery: `<svg width="25.5" height="12" viewBox="0 0 25.5 12" fill="none" aria-hidden="true"><rect x=".5" y=".5" width="22" height="11" rx="3.4" stroke="currentColor" stroke-opacity=".47"/><rect x="2" y="2" width="9" height="8" rx="1.7" fill="currentColor" fill-opacity=".9"/><path d="M24 4.2c.9.3 1.5.9 1.5 1.8s-.6 1.5-1.5 1.8z" fill="currentColor" fill-opacity=".55"/></svg>`,
  toggles: `<svg width="17" height="15" viewBox="0 0 17 15" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="1" y="1" width="15" height="5.4" rx="2.7"/><circle cx="12.6" cy="3.7" r="1.4" fill="currentColor"/><rect x="1" y="8.6" width="15" height="5.4" rx="2.7"/><circle cx="4.4" cy="11.3" r="1.4" fill="currentColor"/></svg>`,
  play: `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><circle cx="8" cy="8" r="6.6"/><path d="M6.6 5.4v5.2L10.6 8z" fill="currentColor" stroke="none"/></svg>`,
  moon: `<svg width="15" height="15" viewBox="0 0 15 15" aria-hidden="true"><path d="M9.6 1.2a6.6 6.6 0 1 0 4.2 9.6A5.6 5.6 0 0 1 9.6 1.2z" fill="currentColor"/></svg>`,
  bt: `<svg width="11" height="16" viewBox="0 0 11 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.5 4.6l8 6.6-4 3.6V1.2l4 3.6-8 6.6"/></svg>`,
  updown: s(`<path d="M8.5 9.5 12 6l3.5 3.5M8.5 14.5 12 18l3.5-3.5"/>`, 1.7), down: s(`<path d="M7 10l5 5 5-5"/>`, 1.9),
  group: s(`<rect x="3.5" y="5" width="4.6" height="4" rx="1"/><rect x="9.7" y="5" width="4.6" height="4" rx="1"/><rect x="15.9" y="5" width="4.6" height="4" rx="1"/><rect x="3.5" y="15" width="4.6" height="4" rx="1"/><rect x="9.7" y="15" width="4.6" height="4" rx="1"/><rect x="15.9" y="15" width="4.6" height="4" rx="1"/><path d="M3.5 12h17"/>`, 1.4),
  tag: s(`<path d="M12.5 3.5h7v7l-9 9-7-7z"/><circle cx="16" cy="8" r="1.3"/>`, 1.6), more: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5.5" cy="12" r="1.7" fill="currentColor"/><circle cx="12" cy="12" r="1.7" fill="currentColor"/><circle cx="18.5" cy="12" r="1.7" fill="currentColor"/></svg>`,
  compass: s(`<circle cx="12" cy="12" r="8.5"/><path d="M15.5 8.5 13 13l-4.5 2.5L11 11z"/>`, 1.5), reload: s(`<path d="M18.5 12a6.5 6.5 0 1 1-2-4.7M18.5 4.5v3.5H15"/>`, 1.6),
  xcirc: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor"/><path d="M8.5 8.5l7 7M15.5 8.5l-7 7" stroke="#1b1b1b" stroke-width="2.2" stroke-linecap="round"/></svg>`,
  trash: s(`<path d="M5 7h14M9.5 7V4.5h5V7M7 7l1 13h8l1-13"/>`, 1.6), aa: s(`<path d="M3.5 18 8 6l4.5 12M5 14h6M15 18v-6.5M15 12.5c1-1.5 4.5-1.8 4.5 1v4.5M19.5 15c-2.5-.5-4.6.3-4.5 1.6.1 1.4 3.2 1.6 4.5-.6"/>`, 1.5),
  checklist: s(`<path d="M4 6.5l1.5 1.5L8 5.5M4 13.5 5.5 15 8 12.5M11 7h9M11 14h9"/>`, 1.6), table: s(`<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M3.5 10h17M3.5 14.5h17M9.5 10v9M15 10v9"/>`, 1.4),
  attach: s(`<path d="M17 11.5 11 17.5a4 4 0 0 1-5.7-5.7l7-7a2.7 2.7 0 0 1 3.8 3.8l-6.8 6.8a1.3 1.3 0 0 1-1.9-1.9l6.2-6.2"/>`, 1.5),
  folder: `<svg viewBox="0 0 16 13" aria-hidden="true"><path d="M1 2.2A1.2 1.2 0 0 1 2.2 1h3.6l1.4 1.4h6.6A1.2 1.2 0 0 1 15 3.6V11a1.2 1.2 0 0 1-1.2 1.2H2.2A1.2 1.2 0 0 1 1 11z" fill="#3d7fb8"/><path d="M1 4.4h14V11a1.2 1.2 0 0 1-1.2 1.2H2.2A1.2 1.2 0 0 1 1 11z" fill="#4f95cf"/></svg>`,
  txtdoc: `<svg viewBox="0 0 13 16" aria-hidden="true"><path d="M1 1h7.5L12 4.5V15H1z" fill="#e4e6ea"/><path d="M8.5 1v3.5H12" fill="#b6bbc2"/><path d="M3 6.5h7M3 8.5h7M3 10.5h7M3 12.5h4.5" stroke="#8a8f96" stroke-width=".7"/></svg>`,
  warn: s(`<path d="M12 4 3 19.5h18z"/><path d="M12 10v4.5"/><circle cx="12" cy="17" r=".6" fill="currentColor"/>`, 1.4),
  eject: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6 5.5 13h13z" fill="currentColor"/><rect x="5.5" y="15.5" width="13" height="2.5" rx="1" fill="currentColor"/></svg>`,
  globe: s(`<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c-3 3.3-3 13.7 0 17M12 3.5c3 3.3 3 13.7 0 17"/>`),
  cube: `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" aria-hidden="true"><path d="M8 1.6 14 5v6L8 14.4 2 11V5z"/><path d="M2 5l6 3.4L14 5M8 8.4v6"/></svg>`,
  wave: `<svg width="16" height="14" viewBox="0 0 16 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M1.5 6v2M4.5 3.5v7M7.5 1.5v11M10.5 4v6M13.5 5.5v3"/></svg>`,
  spot: `<svg width="15" height="15" viewBox="0 0 15 15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="6.3" cy="6.3" r="4.8"/><path d="m9.9 9.9 3.6 3.6"/></svg>`,
};

// ---------- Window content ----------

export const notes = {
  list: [
    ["Launch checklist", "9:41 AM", "Screens for the README, one per tool"],
    ["Strip widths", "Yesterday", "25, 33, 50, 66 and 75 percent"],
    ["Ideas", "Monday", "A tour that plays until you move"],
    ["Groceries", "Sunday", "Oats, lemons, coffee"],
  ],
  body: `<h1>Launch checklist</h1>
    <p class="meta">December 8, 2026 at 9:41 AM</p>
    <ul class="chk"><li class="on">Screens for the README, one per tool</li><li class="on">Check the panel over a white page</li><li>Ask about the strip widths before Friday</li><li>Record the tour clip</li></ul>
    <p>Paste below with ⌃⇧V:</p><p class="paste-target"></p>`,
};

export const terminal = `<div><span class="pr">app</span> <span class="dim">on</span> <span class="br">main</span> <span class="dim">❯</span> swift test</div>
<div class="dim">Building for debugging...</div><div class="dim">[412/412] Linking TuttoPackageTests</div>
<div>Test Suite 'All tests' passed at 2026-12-08 09:41:07.</div><div>&nbsp;&nbsp;&nbsp;&nbsp; Executed <b>570</b> tests, with <b class="ok">0 failures</b> in 16.2 seconds</div>
<div><span class="pr">app</span> <span class="dim">on</span> <span class="br">main</span> <span class="dim">❯</span> <span class="cur"></span></div>`;

export const files = [
  ["Projects", "folder"], ["Screenshots", "folder"], ["Downloads", "folder"], ["Notes.txt", "txt"],
  ["Tour.mp4", "mov"], ["Panel.png", "img"], ["Invoice.pdf", "pdf"], ["Archive.zip", "zip"],
];

export function fileIcon(kind: string): string {
  if (kind === "folder") return `<svg viewBox="0 0 64 52" aria-hidden="true"><path d="M4 8a5 5 0 0 1 5-5h15l5 5h26a5 5 0 0 1 5 5v4H4z" fill="#5fb2ff"/><path d="M4 14h56v31a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z" fill="#8cc8ff"/><path d="M4 14h56v3H4z" fill="#b5dcff" opacity=".6"/></svg>`;
  const tint = { txt: "#e9ecf1", mov: "#ff7a90", img: "#7fd1a0", pdf: "#ff6b5e", zip: "#c9c3b4" }[kind] ?? "#ddd";
  const label = { txt: "TXT", mov: "MP4", img: "PNG", pdf: "PDF", zip: "ZIP" }[kind] ?? "";
  return `<svg viewBox="0 0 64 52" aria-hidden="true"><path d="M16 1h22l12 12v37H16z" fill="#f4f5f7"/><path d="M38 1v12h12" fill="#d7dade"/><rect x="18" y="30" width="30" height="12" rx="3" fill="${tint}"/><text x="33" y="39.2" font-size="8" font-family="system-ui, sans-serif" font-weight="700" text-anchor="middle" fill="#fff">${label}</text></svg>`;
}

/** System Settings' sidebar marks: small glyphs drawn for this page, tinted by the row's colour. */
export const setGlyphs: Record<string, string> = {
  wifi: s(`<path d="M4 10a11.5 11.5 0 0 1 16 0M7 13.2a7.3 7.3 0 0 1 10 0M10 16.4a3 3 0 0 1 4 0"/><circle cx="12" cy="19" r=".9" fill="currentColor"/>`, 2),
  bt: s(`<path d="M8 8l8 8-4 3.5v-15L16 8l-8 8"/>`, 1.8),
  net: s(`<circle cx="12" cy="12" r="7.5"/><path d="M4.5 12h15M12 4.5c-2.6 2.8-2.6 12.2 0 15M12 4.5c2.6 2.8 2.6 12.2 0 15"/>`, 1.6),
  vpn: s(`<circle cx="12" cy="10" r="5.5"/><path d="M6.5 10h11M12 4.5c-1.8 2-1.8 9 0 11M12 4.5c1.8 2 1.8 9 0 11M12 15.5V20M8.5 20h7"/>`, 1.5),
  batt: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="8" width="15.5" height="8" rx="2.2" fill="none" stroke="currentColor" stroke-width="1.3"/><rect x="5" y="9.5" width="12.5" height="5" rx="1" fill="currentColor"/><path d="M20.3 10.5v3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>`,
  gear: s(`<circle cx="12" cy="12" r="3"/><path d="M12 4v2.2M12 17.8V20M4 12h2.2M17.8 12H20M6.3 6.3l1.6 1.6M16.1 16.1l1.6 1.6M6.3 17.7l1.6-1.6M16.1 7.9l1.6-1.6"/><circle cx="12" cy="12" r="6"/>`, 1.5),
  access: s(`<circle cx="12" cy="12" r="8"/><circle cx="12" cy="8" r="1.2" fill="currentColor"/><path d="M8 10.5l4 1 4-1M12 11.5v3l-2 3.5M12 14.5l2 3.5"/>`, 1.4),
  look: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M12 4.5a7.5 7.5 0 0 1 0 15z" fill="currentColor"/></svg>`,
  spark: s(`<path d="M12 4.5l1.6 4.4L18 10.5l-4.4 1.6L12 16.5l-1.6-4.4L6 10.5l4.4-1.6z"/><path d="M17.5 15.5l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z"/>`, 1.3),
  dock: s(`<rect x="4" y="5" width="16" height="13" rx="2"/><path d="M7 15.5h10"/>`, 1.5),
  disp: s(`<circle cx="12" cy="12" r="3.2"/><path d="M12 4.5v1.6M12 17.9v1.6M4.5 12h1.6M17.9 12h1.6M6.7 6.7l1.1 1.1M16.2 16.2l1.1 1.1M6.7 17.3l1.1-1.1M16.2 7.8l1.1-1.1"/>`, 1.5),
  mbar: s(`<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M4 9h16"/>`, 1.5),
  spot: s(`<circle cx="10.5" cy="10.5" r="5"/><path d="M14.3 14.3L19 19"/>`, 1.8),
  wall: s(`<circle cx="12" cy="12" r="2.2"/><path d="M12 4.5v3.3M12 16.2v3.3M4.5 12h3.3M16.2 12h3.3M6.7 6.7l2.3 2.3M15 15l2.3 2.3M6.7 17.3L9 15M15 9l2.3-2.3"/>`, 1.5),
  about: s(`<rect x="4" y="6" width="16" height="11" rx="1.5"/><path d="M9 19.5h6"/>`, 1.5),
  update: s(`<path d="M18.5 12a6.5 6.5 0 1 1-2-4.7M18.5 5v3.5H15"/>`, 1.6),
  disk: s(`<rect x="4" y="7" width="16" height="10" rx="2"/><circle cx="16.5" cy="12" r=".9" fill="currentColor"/>`, 1.5),
  care: s(`<path d="M12 19s-6.5-4-6.5-8.5A3.6 3.6 0 0 1 12 8.3a3.6 3.6 0 0 1 6.5 2.2C18.5 15 12 19 12 19z"/>`, 1.5),
  air: s(`<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/>`, 1.3),
  key: s(`<circle cx="9" cy="12" r="3.5"/><path d="M12.5 12H20M17.5 12v2.5"/>`, 1.6),
  time: s(`<circle cx="12" cy="12" r="7.5"/><path d="M12 7.5V12l3 2"/>`, 1.5),
  lang: s(`<circle cx="12" cy="12" r="7.5"/><path d="M4.5 12h15M12 4.5c-2.6 2.8-2.6 12.2 0 15M12 4.5c2.6 2.8 2.6 12.2 0 15"/>`, 1.4),
  items: s(`<path d="M8 7.5h11M8 12h11M8 16.5h11"/><circle cx="5" cy="7.5" r=".8" fill="currentColor"/><circle cx="5" cy="12" r=".8" fill="currentColor"/><circle cx="5" cy="16.5" r=".8" fill="currentColor"/>`, 1.5),
  shr: s(`<path d="M12 4.5v10M8.5 8L12 4.5 15.5 8M7 11H6v8.5h12V11h-1"/>`, 1.5),
};
