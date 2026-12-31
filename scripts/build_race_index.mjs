#!/usr/bin/env node
/* The Race Centre keeps every season apart:
     data/race-centre-<year>.json  that season's weekends (sessions, circuit outline, winner, headline and facts), "start here"
                                   suggestions and, for a season under way, the races still to come
     data/race-centre.json         the list of seasons, newest first, and which one opens by default
   Round numbers and names come from that season's own calendar (data/season-<year>.json or data/calendar-<year>.json), so
   two seasons can't get mixed up. A finished season is locked: its file is left alone (--rebuild makes it again).
   Sessions themselves are data/<session>.json, data/deep and data/tel, named by OpenF1's session number, which is never reused.
   Worked out with the page's own analysis (assets/race-centre/stats.js).   Run from the repo root: node scripts/build_race_index.mjs */
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
import "../assets/race-centre/stats.js";
const DATA = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "data"), S = globalThis.PWStats;
const read = f => JSON.parse(fs.readFileSync(path.join(DATA, f), "utf8"));
const has = f => fs.existsSync(path.join(DATA, f)), rebuild = process.argv.includes("--rebuild");
const calendar = y => { // [{rd, gp, name, short, race}] for one season
  const c = has(`season-${y}.json`) ? read(`season-${y}.json`) : has(`calendar-${y}.json`) ? read(`calendar-${y}.json`) : { rounds: [] };
  return c.rounds.map(r => ({ rd: r.rd, gp: r.gp, name: r.name || r.gp.replace(/ Grand Prix$/, " GP"), short: r.short, race: r.sessions ? r.sessions.at(-1).t : r.race, first: r.sessions?.[0].t, from: r.from, track: r.track }));
};
const roundOf = (cal, date) => { const t = new Date(date); return cal.filter(r => { const d = new Date(r.race) - t; return d > -6 * 36e5 && d < 4 * 864e5; }).sort((a, b) => new Date(a.race) - new Date(b.race))[0]; };
const all = read("index.json"), years = new Set(all.map(s => new Date(s.date).getUTCFullYear()));
for (const f of fs.readdirSync(DATA)) { const m = f.match(/^(?:season|calendar)-(\d{4})\.json$/); if (m) years.add(+m[1]); }
const seasons = [];
for (const year of [...years].sort((a, b) => b - a)) {
const file = `race-centre-${year}.json`;
if (!rebuild && has(file) && read(file).locked) { const o = read(file); seasons.push({ year, done: o.races.length, total: o.total, last: o.races.at(-1)?.date }); console.log(year, "is finished and locked"); continue; }
const cal = calendar(year), W = [];
for (const s of all.filter(s => new Date(s.date).getUTCFullYear() === year).sort((a, b) => a.date < b.date ? -1 : 1)) {
  const d = read(`${s.sk}.json`); let w = W[W.length - 1]; // sessions of one weekend: same place, a few days apart
  if (!w || w.loc !== d.loc || new Date(s.date) - new Date(w.date) > 5 * 864e5) { const c = roundOf(cal, s.date); if (!c) { console.log("no round for", s.sk, s.date); continue; } W.push(w = { loc: d.loc, rd: c.rd, gp: c.gp, name: c.name, short: c.short, ses: {}, r: null }); } w.ses[s.type] = s.sk; w.date = s.date;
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
const total = cal.length || races.length, locked = R.length === total && total > 0, O = has("outlines.json") ? read("outlines.json") : {}, last = races.at(-1)?.rd || 0;
const next = locked ? [] : cal.filter(c => c.rd > last).map(c => ({ rd: c.rd, gp: c.gp, name: c.name, short: c.short, from: c.from, race: c.race, first: c.first, o: O[c.track] ? [240, 150, O[c.track].d] : null }));
fs.writeFileSync(path.join(DATA, file), JSON.stringify({ year, total, locked, races, picks, next }));
seasons.push({ year, done: R.length, total, last: races.at(-1)?.date });
console.log(year, races.length, "weekends,", next.length, "to come,", fs.statSync(path.join(DATA, file)).size, "bytes", locked ? "(now locked)" : "");
}
const open = seasons.find(s => s.last) || seasons[0];
fs.writeFileSync(path.join(DATA, "race-centre.json"), JSON.stringify({ open: open.year, seasons: seasons.map(s => ({ year: s.year, done: s.done, total: s.total })) }));
console.log("opens on", open.year);
