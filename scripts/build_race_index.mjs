#!/usr/bin/env node
/* data/race-centre.json: what the Race Centre shows before a session is opened. One entry per race weekend (sessions,
   circuit outline, winner, headline and facts) and "start here" suggestions. Worked out with the page's own analysis
   (assets/race-centre/stats.js) from data/<session>.json.   Run from the repo root: node scripts/build_race_index.mjs */
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
import "../assets/race-centre/stats.js";
const DATA = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "data"), S = globalThis.PWStats;
const read = f => JSON.parse(fs.readFileSync(path.join(DATA, f), "utf8"));
const W = [];
for (const s of read("index.json").sort((a, b) => a.date < b.date ? -1 : 1)) {
  const d = read(`${s.sk}.json`); let w = W[W.length - 1]; // sessions of one weekend: same place, a few days apart
  if (!w || w.loc !== d.loc || new Date(s.date) - new Date(w.date) > 5 * 864e5) W.push(w = { loc: d.loc, ses: {}, r: null }); w.ses[s.type] = s.sk; w.date = s.date;
  if (d.track?.path) { // about 70 points are plenty for a small drawing
    const P = d.track.path, k = 100 / Math.max(d.track.w, d.track.h), step = Math.max(1, Math.floor(P.length / 70));
    w.o = [Math.round(d.track.w * k), Math.round(d.track.h * k), "M" + P.filter((_, i) => i % step === 0).map(p => (p[0] * k).toFixed(1).replace(/\.0$/, "") + " " + (p[1] * k).toFixed(1).replace(/\.0$/, "")).join("L") + "Z"];
  }
  if (d.type !== "Race" || !d.result?.length) continue;
  const A = S.analyse(d), h = S.headline(A), c = A.climb[0], x = A.dm[A.win];
  w.r = { sk: s.sk, win: x.c, name: x.l, col: x.col, h: h.h, f: h.facts, passes: A.passes.length, lead: A.leadChanges, sc: A.count.SC, vsc: A.count.VSC, red: A.count.RED, out: A.outs.length, margin: A.margin, climb: c ? { n: A.name(c.n), up: c.up, from: c.from, to: c.to } : null };
}
const races = W, R = races.filter(w => w.r), top = f => R.slice().sort((a, b) => f(b.r) - f(a.r))[0];
const picks = [];
if (R.length > 2) {
  // every line is the real season best; a race already suggested is left out rather than handing its record to the next one
  const seen = new Set(), add = (k, h, w, p) => { if (w && !seen.has(w)) { seen.add(w); picks.push({ k, h, sk: w.r.sk, p }); } };
  let w = top(r => r.margin == null ? -1e9 : -r.margin); add("close", "The closest finish", w, `${w.r.name} by ${w.r.margin.toFixed(3)} seconds`);
  w = top(r => r.climb && r.climb.to === 1 ? r.climb.from : 0); if (w.r.climb?.to === 1 && w.r.climb.from > 5) add("win", "The win from the back", w, `${w.r.name}, ${S.ord(w.r.climb.from)} to ${S.ord(1)}`);
  w = top(r => r.climb ? r.climb.up : 0); add("climb", "The biggest climb", w, `${w.r.climb.n}, ${S.ord(w.r.climb.from)} to ${S.ord(w.r.climb.to)}`);
  w = top(r => r.passes); add("pass", "The most overtaking", w, `${w.r.passes} passes on track, ${w.r.lead} lead changes`);
  w = top(r => r.out * 2 + r.red * 3 + r.sc * 2 + r.vsc); add("wild", "The most chaos", w, [[w.r.sc + w.r.vsc, "safety car"], [w.r.red, "red flag"], [w.r.out, "retirement"]].filter(x => x[0]).map(x => `${x[0]} ${x[1]}${x[0] > 1 ? "s" : ""}`).join(", "));
}
fs.writeFileSync(path.join(DATA, "race-centre.json"), JSON.stringify({ races, picks }));
console.log(races.length, "weekends,", fs.statSync(path.join(DATA, "race-centre.json")).size, "bytes"); console.log(picks);
