import { chromium } from "playwright-core";
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage();
await p.setContent("<html><body></body></html>");
const words = JSON.parse(process.argv[2]);
const res = await p.evaluate((words) => {
  const c = document.createElement("canvas").getContext("2d");
  const out = {};
  for (const [w, fonts] of words) for (const f of fonts) {
    c.font = f; const m = c.measureText(w);
    out[`${f} | ${w}`] = [+(m.actualBoundingBoxRight + m.actualBoundingBoxLeft).toFixed(2), +m.width.toFixed(2), +m.actualBoundingBoxAscent.toFixed(2)];
  }
  return out;
}, words);
for (const [k, v] of Object.entries(res)) console.log(v.join("\t"), k);
await b.close();
