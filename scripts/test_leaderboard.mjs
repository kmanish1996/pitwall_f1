// node scripts/test_leaderboard.mjs: the leaderboard's rules, against a pretend store that behaves like Netlify Blobs
import assert from "node:assert/strict";
import { handle, TOP } from "../netlify/lib/leaderboard-core.mjs";
import { RIVALS } from "../netlify/lib/rivals.mjs";
import { checkName } from "../netlify/lib/names.mjs";
export function memStore() { const m = new Map(); let n = 0; const wait = () => new Promise((r) => setTimeout(r, Math.random() * 3)); return { m,
  async get(k) { await wait(); return m.has(k) ? JSON.parse(m.get(k).v) : null; }, async getWithMetadata(k) { await wait(); return m.has(k) ? { data: JSON.parse(m.get(k).v), etag: m.get(k).e, metadata: {} } : null; },
  async setJSON(k, v, c = {}) { await wait(); if ((c.onlyIfNew && m.has(k)) || (c.onlyIfMatch && (!m.has(k) || m.get(k).e !== c.onlyIfMatch))) return { modified: false }; const e = "e" + ++n; m.set(k, { v: JSON.stringify(v), e }); return { modified: true, etag: e }; } }; }
if (process.argv[1].endsWith("test_leaderboard.mjs")) {
  const S = memStore(); let T = Date.parse("2027-01-01T00:00:00Z");
  const post = async (b, t = T) => { const r = await handle(new Request("http://x/api/leaderboard", { method: "POST", body: JSON.stringify(b) }), S, t); return { s: r.status, ...(await r.json()) }; };
  const board = async () => (await handle(new Request("http://x/api/leaderboard"), S, T)).json();
  const id = (i) => "player-number-" + String(i).padStart(6, "0");
  const go = async (i, ms) => { const { k } = await post({ a: "start" }); return post({ a: "result", k, id: id(i), ms, hold: 900 }, T + 5900 + ms); };
  assert.deepEqual(await board(), { top: [], players: 0, plays: 0, active: 0 });
  let r = await go(1, 240); assert.equal(r.pos, 1); assert.equal(r.rank, 1); assert.ok(r.claim);
  assert.equal((await post({ a: "name", claim: r.claim, name: "x" })).error, "name_short");
  let w = await post({ a: "name", claim: r.claim, name: "  Asha   K " }); assert.equal(w.pos, 1); assert.equal(w.name, "Asha K");
  assert.equal((await post({ a: "name", claim: r.claim.replace("240", "150"), name: "Cheat" })).error, "bad_ticket", "a time can't be edited");
  const c0 = r.claim; assert.equal((await post({ a: "name", claim: c0, name: "Asha B" })).board.top.length, 1, "renaming keeps one row");
  // fill the list
  for (let i = 2; i <= 30; i++) { r = await go(i, 200 + i * 5); if (r.pos) { w = await post({ a: "name", claim: r.claim, name: "Racer " + String.fromCharCode(64 + i) }); assert.equal(w.pos, r.pos); } }
  let b = await board(); assert.equal(b.top.length, TOP); assert.ok(b.top.every((x, i) => !i || x.ms >= b.top[i - 1].ms)); assert.ok(!("id" in b.top[0]), "ids stay private"); assert.equal(b.players, 30);
  r = await go(40, 330); assert.equal(r.pos, 0); assert.ok(!r.claim); assert.equal(r.rank, 26); assert.equal(r.players, 31);
  r = await go(41, 160); assert.equal(r.pos, 1); w = await post({ a: "name", claim: r.claim, name: "racer b" }); assert.equal(w.error, "name_taken"); w = await post({ a: "name", claim: r.claim, name: "Zed" }); assert.equal(w.pos, 1); assert.equal(w.board.top.length, TOP);
  r = await go(41, 170); assert.equal(r.pos, 0, "slower than your own row"); r = await go(41, 155); assert.equal(r.pos, 1); w = await post({ a: "name", claim: r.claim, name: "Zed" }); assert.equal(w.board.top.filter((x) => x.name === "Zed").length, 1);
  assert.equal((await board()).players, 32, "one player counts once");
  // tickets
  const { k } = await post({ a: "start" }); assert.equal((await post({ a: "result", k, id: id(50), ms: 160, hold: 900 }, T + 300)).error, "too_soon");
  const ok = await post({ a: "result", k, id: id(50), ms: 260, hold: 900 }, T + 6200); assert.ok(ok.rank); assert.equal((await post({ a: "result", k, id: id(50), ms: 160, hold: 900 }, T + 6300)).error, "used");
  assert.equal((await post({ a: "result", k: "s~abc~1~zzz", id: id(50), ms: 160, hold: 900 })).error, "bad_ticket"); assert.equal((await go(51, 120)).error, "bad_time");
  // forty people finishing at the same moment: nobody is lost
  const S2 = memStore(), p2 = async (q, t) => (await handle(new Request("http://x/", { method: "POST", body: JSON.stringify(q) }), S2, t)).json(); await p2({ a: "start" }, T);
  const res = await Promise.all([...Array(8)].map(async (_, i) => { const { k } = await p2({ a: "start" }, T); const r = await p2({ a: "result", k, id: id(100 + i), ms: 200 + i, hold: 900 }, T + 7000); return p2({ a: "name", claim: r.claim, name: "Pal " + String.fromCharCode(65 + i) }, T + 8000); }));
  const b2 = await (await handle(new Request("http://x/"), S2, T)).json(); assert.equal(b2.players, 8); assert.equal(b2.top.length, 8, JSON.stringify(res.map((x) => x.error)));
  // computer rivals fill the empty places and never count as players
  const S3 = memStore(), p3 = async (q, t) => (await handle(new Request("http://x/", { method: "POST", body: JSON.stringify(q) }), S3, t, RIVALS)).json(), g3 = async (i, ms) => p3({ a: "result", k: (await p3({ a: "start" }, T)).k, id: id(i), ms, hold: 900 }, T + 7000);
  assert.equal(RIVALS.length, TOP); assert.ok(RIVALS.every((x) => x.ms >= 210 && x.ms <= 345 && checkName(x.name).ok)); assert.equal(new Set(RIVALS.map((x) => x.name)).size, TOP);
  const b3 = await (await handle(new Request("http://x/"), S3, T, RIVALS)).json(); assert.equal(b3.top.length, TOP, "visitors see the rivals"); assert.equal(b3.players, 0);
  r = await g3(1, 360); assert.equal(r.pos, 0); assert.equal(r.players, 1); assert.equal(r.rank, 1); assert.equal(r.board.top.length, TOP); assert.ok(r.board.top.every((x) => x.cpu));
  r = await g3(2, 240); assert.equal(r.pos, 7); assert.equal((await p3({ a: "name", claim: r.claim, name: "turbo tara" }, T + 8000)).error, "name_taken");
  w = await p3({ a: "name", claim: r.claim, name: "Asha" }, T + 8000); assert.equal(w.pos, 7); assert.equal(w.board.top[6].name, "Asha"); assert.ok(!w.board.top[6].cpu); assert.equal(w.board.top.length, TOP); assert.ok(!w.board.top.some((x) => x.name === "Backmarker Bo"), "the slowest rival drops off");
  assert.equal((await S3.get("board")).top.length, 1, "rivals are never saved"); r = await g3(3, 205); assert.equal(r.pos, 1); assert.equal(r.players, 3);
  // "playing now" is a real count: each player once, and only for ten minutes
  const at = async (t) => (await (await handle(new Request("http://x/"), S3, t, RIVALS)).json()).active; await g3(2, 300);
  assert.equal(await at(T + 8000), 3); assert.equal(await at(T + 7000 + 9 * 6e4), 3); assert.equal(await at(T + 7000 + 10 * 6e4), 0);
  // names
  for (const n of ["Kanathil", "मनीष", "José R.", "Dickson", "Hancock", "Max_33", "O'Ward", "Scunthorpe FC", "Gandhi", "Bassi", "Lunden", "Sussex"]) assert.ok(checkName(n).ok, n + " should be fine: " + checkName(n).error);
  for (const n of ["fuck", "F u c k", "sh1t head", "b.h.e.n.c.h.o.d", "FUUUCK", "ch00tiya", "9876543210", "call 98765 43210", "bit.ly.com", "Pit Wall F1", "<b>x</b>", "a", "12345", "aVeryLongNameIndeed"]) assert.ok(checkName(n).error, n + " should be refused");
  console.log("leaderboard: all checks passed");
}
