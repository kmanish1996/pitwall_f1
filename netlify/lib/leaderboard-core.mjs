// The reaction test's leaderboard: the 20 fastest players, and how everyone else compares.
// One document ("board") holds the top 20 and a count of players per millisecond, so a percentage is always a real one.
// Each player is a random number their browser made up (stored here only as a hash) and counts once, with their best time.
import { createHmac, createHash, randomBytes } from "node:crypto";
import { checkName, REMOVED } from "./names.mjs";

export const TOP = 20, MAX_MS = 3000;   // any tap after the lights go out counts, however quick
const BIN0 = 150, BINS = 1000, LIGHTS_MS = 5000, SLACK = 2500, START_TTL = 10 * 6e4, CLAIM_TTL = 15 * 6e4, ACTIVE = 10 * 6e4; // "playing now" = finished a go in the last ten minutes

const json = (o, status = 200, extra = {}) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extra } });
const fresh = () => ({ v: 1, secret: randomBytes(24).toString("hex"), top: [], bins: Array(BINS).fill(0), players: 0, plays: 0, used: {} });
// Saved counts: b.bins starts at 150 ms (its places must never move, or every saved rank would shift); b.low, added later, holds 0-149 ms.
const bin = (ms) => Math.min(BINS - 1, Math.floor(ms) - BIN0);
const count = (b, ms, by) => { const lo = ms < BIN0, a = lo ? (b.low ||= Array(BIN0).fill(0)) : b.bins, i = lo ? Math.floor(ms) : bin(ms); a[i] = Math.max(0, a[i] + by); };
const sum = (a) => a.reduce((x, y) => x + y, 0);
const quicker = (b, ms) => ms < BIN0 ? sum((b.low || []).slice(0, Math.floor(ms))) : sum(b.low || []) + sum(b.bins.slice(0, bin(ms)));
// Times the old 0.150 s limit turned away, given back once to a player already on the board. Nobody else's row or any total changes.
export const GIVEN_BACK = [{ key: "majin-0113", name: "majin", ms: 113, t: "2026-12-27" }];
async function giveBack(store, b) {
  for (const g of GIVEN_BACK) {
    if ((b.given || []).includes(g.key)) continue; const row = b.top.find((r) => r.name === g.name); if (!row) continue;
    const p = await store.get("p/" + row.id, { type: "json" }), old = Math.min(row.ms, p && p.b != null ? p.b : Infinity);
    if (g.ms < old) { count(b, old, -1); count(b, g.ms, 1); row.ms = g.ms; row.t = g.t; b.top.sort((x, y) => x.ms - y.ms); }
    (b.given ||= []).push(g.key);
  }
}
const sign = (secret, text) => createHmac("sha256", secret).update(text).digest("base64url").slice(0, 27);
const hashId = (id) => createHash("sha256").update("pw-rx:" + id).digest("hex").slice(0, 20);
const seal = (b, parts) => { const t = parts.join("~"); return t + "~" + sign(b.secret, t); };
const open = (b, token) => { const p = String(token || "").split("~"), s = p.pop(); return p.length && s === sign(b.secret, p.join("~")) ? p : null; };
/** The list people see: real players, with computer rivals in the places nobody has taken yet. Only real players are stored. */
export const listed = (b, rivals) => [...rivals, ...b.top].sort((x, y) => x.ms - y.ms).slice(0, TOP);
export const publicBoard = (b, rivals = [], now = Date.now()) => ({ top: listed(b, rivals).map(({ name, ms, t, cpu }) => ({ name, ms, ...(cpu ? { cpu } : { t }) })), players: b.players, plays: b.plays, active: Object.values(b.recent || {}).filter((t) => now - t < ACTIVE).length });

async function load(store) {
  const r = await store.getWithMetadata("board", { type: "json" });
  if (!r || !r.data) return { b: fresh(), etag: null };
  const gone = new Set(REMOVED.map((n) => n.toLowerCase())); r.data.top = r.data.top.filter((x) => !gone.has(x.name.toLowerCase()));
  await giveBack(store, r.data);
  return { b: r.data, etag: r.etag };
}
/** Reads the board, changes it, and saves it only if nobody else saved in between; otherwise starts over. */
async function change(store, fn) {
  for (let i = 0; i < 8; i++) {
    const { b, etag } = await load(store), out = await fn(b);
    if (out.stop) return out.stop;
    const w = await store.setJSON("board", b, etag ? { onlyIfMatch: etag } : { onlyIfNew: true });
    if (w.modified) return out;
    await new Promise((ok) => setTimeout(ok, 20 + Math.random() * 60 * (i + 1)));
  }
  throw new Error("busy");
}
/** Where a time would go: 1-20, or 0 if it doesn't make the list. A player holds one row, their fastest. */
export function place(top, pid, ms) {
  const mine = top.find((r) => r.id === pid); if (mine && mine.ms <= ms) return 0;
  const pos = top.filter((r) => r.id !== pid && r.ms <= ms).length + 1; return pos <= TOP ? pos : 0;
}

export async function handle(req, store, now = Date.now(), rivals = []) {
  if (req.method === "GET") { const { b } = await load(store); return json(publicBoard(b, rivals, now), 200, { "cache-control": "public, max-age=0, must-revalidate", "netlify-cdn-cache-control": "public, s-maxage=10" }); }
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const text = await req.text(); if (text.length > 2000) return json({ error: "too_large" }, 413);
  let q; try { q = JSON.parse(text); } catch { return json({ error: "bad_json" }, 400); }
  if (!q || typeof q !== "object") return json({ error: "bad_json" }, 400);

  if (q.a === "start") { // a ticket for one go, so a time can't arrive without the lights having run
    let { b, etag } = await load(store); if (!etag) { await store.setJSON("board", b, { onlyIfNew: true }); ({ b } = await load(store)); }
    return json({ k: seal(b, ["s", randomBytes(9).toString("base64url"), now]) });
  }
  if (q.a === "result") {
    const ms = Math.round(+q.ms * 10) / 10, hold = +q.hold;
    if (typeof q.ms !== "number" || !(ms >= 0 && ms <= MAX_MS) || !(hold >= 0 && hold <= 6000)) return json({ error: "bad_time" }, 400);
    if (!/^[\w-]{16,64}$/.test(String(q.id || ""))) return json({ error: "bad_id" }, 400);
    const pid = hashId(q.id), before = await store.get("p/" + pid, { type: "json" }), kept = before ? before.b : null; let old = null;
    const out = await change(store, (b) => {
      const p = open(b, q.k); if (!p || p[0] !== "s") return { stop: { error: "bad_ticket" } };
      const age = now - +p[2]; if (age > START_TTL) return { stop: { error: "expired" } };
      if (age < LIGHTS_MS + hold + ms - SLACK) return { stop: { error: "too_soon" } };
      for (const k in b.used) if (b.used[k] < now) delete b.used[k];
      if (b.used[p[1]]) return { stop: { error: "used" } };
      b.used[p[1]] = now + START_TTL; b.plays++;
      b.recent = { ...Object.fromEntries(Object.entries(b.recent || {}).filter(([, t]) => now - t < ACTIVE)), [pid]: now };
      const row = b.top.find((x) => x.id === pid), had = [kept, row && row.ms].filter((x) => x != null); old = had.length ? Math.min(...had) : null;
      if (old === null) { b.players++; count(b, ms, 1); } else if (ms < old) { count(b, old, -1); count(b, ms, 1); }
      const rank = Math.min(b.players, quicker(b, ms) + 1), pos = place(listed(b, rivals), pid, ms);
      return { rank, players: b.players, pct: Math.max(0.01, Math.round((rank / b.players) * 10000) / 100), pos, ...(pos ? { claim: seal(b, ["c", ms, pid, now]) } : {}), board: publicBoard(b, rivals, now) };
    });
    if (out.error) return json(out, 409);
    const best = old === null ? ms : Math.min(old, ms); if (best !== kept) await store.setJSON("p/" + pid, { b: best });
    return json(out);
  }
  if (q.a === "name") {
    const name = checkName(q.name); if (name.error) return json(name, 422);
    const out = await change(store, (b) => {
      const p = open(b, q.claim); if (!p || p[0] !== "c") return { stop: { error: "bad_ticket" } };
      if (now - +p[3] > CLAIM_TTL) return { stop: { error: "expired" } };
      const ms = +p[1], pid = p[2], mine = b.top.find((r) => r.id === pid), key = (s) => s.toLocaleLowerCase("en").replace(/[^\p{L}\p{N}]/gu, "");
      if ([...rivals, ...b.top].some((r) => r.id !== pid && key(r.name) === key(name.ok))) return { stop: { error: "name_taken" } };
      if (mine && mine.ms === ms) mine.name = name.ok; // the same go again: only the name changes
      else { if (!place(listed(b, rivals), pid, ms)) return { stop: { error: "beaten" } }; b.top = b.top.filter((r) => r.id !== pid).concat({ id: pid, name: name.ok, ms, t: new Date(now).toISOString().slice(0, 10) }).sort((x, y) => x.ms - y.ms).slice(0, TOP); }
      return { pos: listed(b, rivals).findIndex((r) => r.id === pid) + 1, name: name.ok, board: publicBoard(b, rivals, now) };
    });
    return json(out, out.error ? 409 : 200);
  }
  return json({ error: "unknown" }, 400);
}
