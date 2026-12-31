/* Race Centre (/race-centre): pick a session, watch it on the map and timing tower, then open the numbers behind it.
   stats.js works out what happened, charts.js draws "Dig deeper" and the data room, centre.css is the look.
   Data: /data/race-centre.json (which seasons there are), /data/race-centre-<year>.json (that season's race cards), /data/<session>.json (timing), /data/deep and /data/tel (mini-sectors, telemetry).
   Shared helpers (RCX, rcLoad, carState, orderAt ...) come from the app script in index.html, through window.PWApp.
   Address: /race-centre?replay=<session>&lap=32&view=pace&d=VER,NOR or /race-centre?season=2027 */
window.PWCentre = (function () {
  "use strict";
  const { RCX, rcLoad, rcLoadIndex, carState, orderAt, trackPoint, inPit, pitCount, bs, fmtLap, fmtClock, tyreChip, helmet, FLAG, GP_FLAG, YEAR_NOW, hlFor, hlLink, esc, SITE, pwTrack } = window.PWApp;
  const C = { el: null, I: null, S: {}, W: null, A: null, M: [], deep: null, ses: null, w: null, follow: null, tour: null, full: false, feed: "rc", want: null, seen: true, wasOn: false, active: false };
  const $ = (q, r) => (r || C.el).querySelector(q), $$ = (q, r) => [...(r || C.el).querySelectorAll(q)], R = k => $(`[data-r="${k}"]`);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches, narrow = () => innerWidth < 900;
  const TABS = ["Practice 1", "Practice 2", "Practice 3", "Sprint Qualifying", "Sprint", "Qualifying", "Race"], TN = { "Practice 1": "Practice 1", "Practice 2": "Practice 2", "Practice 3": "Practice 3", "Sprint Qualifying": "Sprint qualifying", Sprint: "Sprint", Qualifying: "Qualifying", Race: "Race" };
  const I = { play: '<path d="M7 4.5v15l12-7.5z"/>', pause: '<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/>', prev: '<path d="M11 6v12l-8-6zM20 6v12l-8-6z"/>', next: '<path d="M13 6v12l8-6zM4 6v12l8-6z"/>', share: '<path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M5 12v8h14v-8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>', x: '<path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>', read: '<path d="M5 4h14v16H5zM9 9h6M9 13h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' };
  const ico = k => `<svg class="wl-i" viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
  const gp = r => r.gp;
  const nm = n => C.A.name(n), sw = n => `<i class="wl-sw" style="--c:${C.A.dm[n].col}"></i>`;

  // ------------------------------------------------------------------ choosing a session
  async function mount(el) {
    C.active = true; const hd = document.querySelector("header.top,body>header,header"); el.style.setProperty("--hdr", (hd && getComputedStyle(hd).position === "sticky" ? hd.offsetHeight : 0) + "px");
    if (C.el !== el) { C.el = el; wire(); }
    const q = C.want || {}; C.want = null; const ask = +new URLSearchParams(location.search).get("season");
    let sk = RCX.pending || null; RCX.pending = null;
    try {
      await rcLoadIndex(); if (!C.I) C.I = await (await fetch("/data/race-centre.json", { cache: "no-cache" })).json();
      const y = sk ? yearOf(sk) : has(ask) ? ask : C.W ? C.W.year : C.I.open; await season(has(y) ? y : C.I.open);
    } catch (e) { fail("The replays couldn't load. Check your connection and reload the page."); return; }
    if (!C.active) return;
    if (!C.W.races.length) return soon();
    if (!sk && !(RCX.d && inSeason(RCX.d.sk))) sk = lastOf(C.W);
    if (sk) open(sk, q); else if (C.wasOn) play();
  }
  // ------------------------------------------------------------------ seasons: each has its own file, so they never mix
  const fail = t => { R("load").hidden = false; R("load").textContent = t; };
  const has = y => C.I.seasons.some(s => s.year === y), yearOf = sk => { const s = RCX.all.find(x => x.sk === +sk); return s ? new Date(s.date).getUTCFullYear() : C.I.open; };
  const inSeason = sk => C.W.races.some(w => Object.values(w.ses).includes(sk));
  const lastOf = W => { const w = W.races[W.races.length - 1]; return w.ses.Race || w.r?.sk || Object.values(w.ses).pop(); };
  async function season(y) {
    if (!C.S[y]) {
      const W = C.S[y] = await (await fetch(`/data/race-centre-${y}.json`, { cache: "no-cache" })).json();
      W.races.forEach(w => { w.round = { rd: w.rd, name: w.name, gp: w.gp, short: w.short, year: W.year }; });
    }
    if (C.W === C.S[y] && R("rail").children.length) return;
    C.W = C.S[y]; C.railed = false; R("soon").hidden = true; C.el.classList.remove("soon");
    R("yr").innerHTML = C.I.seasons.map(s => `<button type="button" data-y="${s.year}" aria-pressed="${s.year === y}">${s.year}</button>`).join("");
    R("say").textContent = C.W.races.length ? `Watch any ${y} session again from the pit wall. Pick a race, jump to the big moments, then open up the numbers that decided it.` : `Every ${y} session will be here to watch again, from first practice to the last race. Earlier seasons are one tap away.`;
    rail(); picks();
  }
  async function pickSeason(y) {
    if (C.W && C.W.year === y) return; pwTrack("race-centre/season/" + y);
    endTour(); pause(); stopRadio(); C.wasOn = false; C.req = (C.req || 0) + 1;
    try { await season(y); } catch (e) { return fail("That season couldn't load. Check your connection and try again."); }
    if (C.W.races.length) open(lastOf(C.W)); else soon();
  }
  function soon() { // nothing raced yet: say when it starts
    const n = C.W.next[0], b = R("soon"); C.el.classList.add("soon"); b.hidden = false; R("load").hidden = true; C.el.classList.remove("busy"); C.w = null; RCX.d = null; R("rail").scrollLeft = 0;
    if (location.pathname === "/race-centre") try { history.replaceState(history.state, "", "/race-centre?season=" + C.W.year); } catch (e) {}
    if (!n) { b.innerHTML = `<h3>The ${C.W.year} calendar isn't out yet</h3>`; return; }
    const t = new Date(n.first || n.race), days = Math.max(0, Math.ceil((t - Date.now()) / 864e5)), back = C.I.seasons.find(s => s.year < C.W.year && s.done);
    b.innerHTML = `<div class="wl-sn"><b>${days}</b><span>${days === 1 ? "day" : "days"}</span></div><div><h3>${days ? `Until the first ${C.W.year} session` : `The first ${C.W.year} session is today`}</h3>
      <p>${FLAG(GP_FLAG[n.short], 20)} ${esc(n.gp)}, Practice 1: ${esc(t.toLocaleString(undefined, { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" }))} your time. Each session appears here about half an hour after it ends.</p>
      <div class="wl-sb">${back ? `<button type="button" class="wl-big" data-y="${back.year}">${ico("play")}<span><b>Watch ${back.year} again</b><small>All ${back.done} races are still here</small></span></button>` : ""}<a href="/schedule">${C.W.year} schedule</a><button type="button" data-alerts>Get race alerts</button></div></div>`;
  }
  function leave() { if (!C.active) return; C.active = false; C.wasOn = RCX.playing && !C.tour; endTour(); pause(); stopRadio(); }
  function rail() {
    R("rail").innerHTML = C.W.races.map((w, i) => `<button type="button" class="wl-card" data-w="${i}" aria-pressed="false"><span class="wl-rd">R${w.round ? w.round.rd : i + 1}</span>${w.o ? `<svg class="wl-out" viewBox="-6 -6 ${w.o[0] + 12} ${w.o[1] + 12}" aria-hidden="true"><path d="${w.o[2]}"/></svg>` : ""}
      <span class="wl-cn">${w.round ? FLAG(GP_FLAG[w.round.short], 18) : ""}<b>${esc(w.round ? w.round.name.replace(/ GP$/, "") : w.loc)}</b></span><span class="wl-win">${w.r ? `<i class="wl-sw" style="--c:${w.r.col}"></i>${esc(w.r.name)}` : "In progress"}</span></button>`).join("") + (C.W.next || []).map(n => `<div class="wl-card wl-later"><span class="wl-rd">R${n.rd}</span>${n.o ? `<svg class="wl-out" viewBox="-6 -6 ${n.o[0] + 12} ${n.o[1] + 12}" aria-hidden="true"><path d="${n.o[2]}"/></svg>` : ""}
      <span class="wl-cn">${FLAG(GP_FLAG[n.short], 18)}<b>${esc(n.name.replace(/ GP$/, ""))}</b></span><span class="wl-win">${esc(new Date(n.race).toLocaleDateString(undefined, { day: "numeric", month: "short" }))}</span></div>`).join("");
  }
  function picks() {
    const f = sk => C.W.races.find(w => Object.values(w.ses).includes(sk)); $(".wl-start").hidden = !C.W.picks.length;
    R("picks").innerHTML = C.W.picks.map(p => { const w = f(p.sk); return `<button type="button" data-sk="${p.sk}" data-pick="${p.k}"><b>${esc(p.h)}</b><span>${esc(w.round.name)} · ${esc(p.p)}</span></button>`; }).join("");
  }
  function mark() {
    const w = C.w; $$("[data-w]").forEach((b, i) => { const on = C.W.races[i] === w; b.setAttribute("aria-pressed", on); if (on) { const r = R("rail"); r.scrollTo({ left: b.offsetLeft - (r.clientWidth - b.offsetWidth) / 2, behavior: still || !C.railed ? "auto" : "smooth" }); C.railed = true; } });
    $$("[data-pick]").forEach(b => b.setAttribute("aria-pressed", +b.dataset.sk === RCX.d.sk));
    R("ses").innerHTML = TABS.filter(t => w.ses[t]).map(t => `<button type="button" data-sk="${w.ses[t]}" aria-pressed="${w.ses[t] === RCX.d.sk}">${TN[t]}</button>`).join(""); const on = $('[aria-pressed="true"]', R("ses")); if (on) R("ses").scrollLeft = on.offsetLeft - 60;
  }

  async function open(sk, q = {}) {
    sk = +sk; const my = C.req = (C.req || 0) + 1; R("load").hidden = true; C.el.classList.add("busy");
    if (!inSeason(sk)) { try { await season(yearOf(sk)); } catch (e) {} if (my !== C.req || !C.active) return; if (!inSeason(sk)) { C.el.classList.remove("busy"); return fail("That session isn't in the Race Centre yet."); } }
    C.el.classList.remove("soon"); R("soon").hidden = true;
    let d; try { d = await rcLoad(sk); } catch (e) { if (my === C.req) { R("load").hidden = false; R("load").textContent = "That session couldn't load. Check your connection and pick it again."; C.el.classList.remove("busy"); } return; }
    if (my !== C.req || !C.active) return;
    endTour(); stopRadio(); RCX.d = d; C.w = C.W.races.find(w => Object.values(w.ses).includes(sk)); C.follow = null; C.deep = null; C.tel = null; C.lastFeed = ""; RCX.audioOK = true;
    C.A = PWStats.analyse(d); for (const n in C.A.by) for (const k in C.A.by[n]) if (C.A.by[n][k].ord != null && d.byLap[n] && d.byLap[n][k]) d.byLap[n][k].ord = C.A.by[n][k].ord;
    C.M = PWStats.moments(C.A); mark(); head(); shell(); C.el.classList.remove("busy"); C.el.classList.toggle("timed", !!d.timed);
    RCX.t = d.timed ? Math.max(d.tMin, (d.start || 0)) : 0; RCX.speed = 8; speed();
    if (q.lap) seekLap(+q.lap); if (q.t) RCX.t = +q.t;
    render(true); insights(); PWDig.open(C, q); url();
    if (q.view) requestAnimationFrame(() => R("dig").scrollIntoView({ block: "start" })); else if (!still && !d.note) play(); if (!RCX.playing) btn();
    fetch(`/data/deep/${sk}.json`).then(r => r.ok ? r.json() : null).catch(() => null).then(x => { if (my !== C.req || !x) return; C.deep = x; insights(); PWDig.deep(); });
  }
  function head() {
    const d = RCX.d, w = C.w, r = w.round, h = PWStats.headline(C.A), A = C.A, pod = d.note ? [] : A.finish.slice(0, 3);
    R("head").innerHTML = `<div class="wl-hl"><p class="wl-where">${FLAG(GP_FLAG[r.short], 24)}<b>${esc(gp(r))}</b><span>${esc(TN[d.type])}, ${new Date(d.start_date || idx().date).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })}</span></p>
      <h3>${esc(h.h)}</h3><div class="wl-sum">${pod.length ? `<ol class="wl-pod">${pod.map((n, i) => `<li><b>${i + 1}</b>${sw(n)}<strong>${esc(A.dm[n].l)}</strong></li>`).join("")}</ol>` : ""}<ul class="wl-facts">${h.facts.map(f => `<li><b>${f[0]}</b>${esc(f[1])}</li>`).join("")}</ul></div></div>
      <div class="wl-go">${d.note ? "" : `<button type="button" class="wl-big" data-a="tour">${ico("play")}<span><b>Watch the big moments</b><small>${tourList().length} of them, in ${tourList().length * 6.5 <= 60 ? "under a minute" : "under two minutes"}</small></span></button>`}
      <div class="wl-links"><span data-r="hl"></span>${d.type === "Race" && r.year <= YEAR_NOW ? `<a href="${storyUrl(r)}">${ico("read")}<span>Race story</span></a>` : ""}<button type="button" data-a="share">${ico("share")}<span>Share</span></button></div></div>`;
    highlights();
  }
  const idx = () => RCX.all.find(s => s.sk === RCX.d.sk) || {};
  const storyUrl = r => "/races/" + (gp(r) + " " + r.year).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-") + "/replay/";
  const HLY = {}; // highlights of earlier seasons, by year
  function highlights() {
    const b = R("hl"); if (!b || !RCX.d || !C.w) return; const r = C.w.round, k = idx().type; let from = null;
    if (r.year !== YEAR_NOW) { if (!HLY[r.year]) { HLY[r.year] = { rounds: {} }; fetch(`/data/highlights-${r.year}.json`).then(x => x.ok ? x.json() : null).then(x => { if (x) { HLY[r.year] = x; highlights(); } }).catch(() => {}); } from = HLY[r.year].rounds[r.rd] || {}; }
    b.innerHTML = (from || hlFor(r.rd))[k] ? hlLink(r.rd, k, "wl-yt", "Highlights", from) : "";
  }

  // ------------------------------------------------------------------ the stage: map, tower, controls
  function shell() {
    const d = RCX.d, A = C.A, pad = 70, turn = d.track.h > d.track.w * 1.15 && !narrow(), W = turn ? d.track.h : d.track.w, H = turn ? d.track.w : d.track.h;
    C.xy = turn ? p => [p[1], d.track.w - p[0]] : p => [p[0], p[1]]; const at = f => C.xy(trackPoint(d, f)), svg = R("map"); C.at = at;
    svg.setAttribute("viewBox", `${-pad} ${-pad} ${W + pad * 2} ${H + pad * 2}`);
    const line = d.trk.pts.map(p => C.xy(p).map(v => v.toFixed(1)).join(",")).join(" ") + " " + C.xy(d.trk.pts[0]).map(v => v.toFixed(1)).join(","), a = at(.001), b = at(.012), ang = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI, r = C.rad = Math.max(W, H) / (narrow() ? 42 : 62);
    svg.innerHTML = `<defs><pattern id="wlChk" width="${r * .7}" height="${r * .7}" patternUnits="userSpaceOnUse"><rect width="${r * .7}" height="${r * .7}" fill="#fff"/><rect width="${r * .35}" height="${r * .35}" fill="#111"/><rect x="${r * .35}" y="${r * .35}" width="${r * .35}" height="${r * .35}" fill="#111"/></pattern></defs>
      <polyline points="${line}" class="wl-t1"/><polyline points="${line}" class="wl-t2"/><g transform="translate(${a[0]},${a[1]}) rotate(${ang})"><rect x="${-r * .35}" y="${-r * 1.7}" width="${r * .7}" height="${r * 3.4}" fill="url(#wlChk)"/></g>
      ${d.track.sec.map((f, i) => { const p = at(f); return `<g class="wl-sec" transform="translate(${p[0]},${p[1]})"><circle r="${r * .5}"/><text y="${-r * 1.1}" font-size="${r * 1.15}" text-anchor="middle">S${i + 1}</text></g>`; }).join("")}<g data-r="cars"></g>`;
    R("cars").innerHTML = d.drivers.map(x => `<g class="wl-car" data-n="${x.n}"><circle class="ring" r="${r * 1.75}"/><circle class="hit" r="${r * 2.2}"/><circle class="dot" r="${r}" fill="${x.col}" stroke-width="${r * .28}"/><text y="${-r * 1.55}" text-anchor="middle" font-size="${r * 1.7}">${esc(x.c)}</text></g>`).join("");
    C.cars = {}; $$(".wl-car").forEach(e => { C.cars[e.dataset.n] = e; });
    // tower
    const q = d.timed; R("thead").innerHTML = `<span>Pos</span><span>Driver</span><span class="x">${q ? "Status" : "+/−"}</span><span class="x">Best lap</span><span>${q ? "Best" : "Gap"}</span><span class="x">${q ? "To car ahead" : "To car ahead"}</span><span>${q ? "Gap" : "Last lap"}</span><span class="x">S1</span><span class="x">S2</span><span class="x">S3</span><span>Tyre</span><span class="x">${q ? "Laps" : "Stops"}</span><span class="x">Trap</span>`;
    const body = R("tbody"); body.style.setProperty("--rows", d.drivers.length);
    body.innerHTML = d.drivers.map(x => `<button type="button" class="wl-row" data-n="${x.n}" style="--c:${x.col}" aria-pressed="false" title="Follow ${esc(x.f)} ${esc(x.l)}"><span class="p"></span><span class="d"><i class="wl-sw"></i><b>${esc(x.c)}</b></span><span class="x ch"></span><span class="x m be"></span><span class="m ga"></span><span class="x m in"></span><span class="m la"></span><span class="x m s"></span><span class="x m s"></span><span class="x m s"></span><span class="ty"></span><span class="x m st"></span><span class="x m sp"></span></button>`).join("");
    C.rows = {}; $$(".wl-row").forEach(e => { C.rows[e.dataset.n] = [e, [...e.children], []]; });
    // timeline
    const span = d.tMax - d.tMin, pc = t => ((t - d.tMin) / span * 100).toFixed(2); C.pc = pc;
    R("bands").innerHTML = d.status.map(([k, x, y]) => `<i class="${k}" style="left:${pc(x)}%;width:${(((y ?? d.tMax) - x) / span * 100).toFixed(2)}%" title="${k === "SC" ? "Safety car" : k === "VSC" ? "Virtual safety car" : "Red flag"}"></i>`).join("") + C.M.filter(m => m.w > 1).map(m => `<b class="${m.k}" style="left:${pc(m.t)}%"></b>`).join("");
    const g = R("range"); g.min = d.tMin; g.max = d.tMax; g.step = 1;
    R("moms").innerHTML = C.M.filter(m => m.w > 1).map(m => `<li><button type="button" class="${m.k}" data-m="${C.M.indexOf(m)}"><span>${d.timed ? clockOf(m.t) : m.t <= 0 ? "Start" : m.k === "flag" ? "Finish" : "Lap " + A.lapAt(m.t)}</span><b>${esc(m.h)}</b></button></li>`).join(""); C.mi = null;
    R("prev").querySelector("span").textContent = d.timed ? "5 min" : "Lap"; R("next").querySelector("span").textContent = d.timed ? "5 min" : "Lap";
    C.lastTower = 0; follow(null, true);
  }
  const clockOf = t => { const d = RCX.d, p = C.A.phases && C.A.phases.filter(p => t >= p.a - 60).pop(); return (p ? C.A.sq + p.q + " " : "") + fmtClock(Math.max(0, t - (p ? p.a : d.start || 0))); };
  const put = (row, i, html, cls) => { const k = html + "|" + (cls || ""); if (row[2][i] === k) return; row[2][i] = k; row[1][i].innerHTML = html; if (cls != null) row[1][i].className = cls; };
  const mark3 = (v, pb, ob) => v == null ? "" : ob != null && v <= ob + 1e-6 ? " pu" : pb != null && v <= pb + 1e-6 ? " gr" : " yl";

  function bests(t) { // everybody's best sectors and lap so far, and the overall bests
    const d = RCX.d, ei = bs(d.ev, t), ob = [null, null, null, null], pb = {};
    for (let i = 0; i <= ei; i++) { const e = d.ev[i]; if (e[5] != null && e[5] <= t) continue; const k = e[2]; if (ob[k] == null || e[3] < ob[k]) ob[k] = e[3]; const P = pb[e[1]] = pb[e[1]] || [null, null, null, null]; if (P[k] == null || e[3] < P[k]) P[k] = e[3]; }
    return { ob, pb, fast: ob[3] != null ? Object.keys(pb).find(n => pb[n][3] === ob[3]) : null };
  }
  function secs(n, s, last, B, put3) {
    const cur = s.cur, P = B.pb[n] || []; let v = [null, null, null], from = last, t = RCX.t;
    if (cur) { let c = cur.st; const live = cur.s.map(x => { if (x == null) return null; c += x; return c <= t ? x : null; }); if (live[0] != null) { v = live; from = null; } }
    if (from) v = from.s; for (let k = 0; k < 3; k++) put3(k, v[k] != null ? v[k].toFixed(3) : "", v[k] != null ? mark3(v[k], P[k], B.ob[k]) : "");
  }
  function tyre(n, lap) { const z = (RCX.d.stints[n] || []).filter(q => (q[0] || 1) <= lap), c = z[z.length - 1]; return c ? { c: c[2], age: c[3] + (lap - (c[0] || 1)), old: z.slice(0, -1) } : null; }
  const tyHtml = x => x ? tyreChip(x.c, x.age, 20) + `<em>${x.age}</em>${x.old.length ? `<span class="x old">${x.old.map(z => tyreChip(z[2], null, 12)).join("")}</span>` : ""}` : "";

  function render(force) {
    const d = RCX.d; if (!d) return; const t = RCX.t, S = {}; d.drivers.forEach(x => { S[x.n] = carState(d, x.n, t); }); C.S = S;
    const order = d.timed ? null : orderAt(d, t, S), hot = C.tour ? C.tour.now : null, first = n => C.follow === n || (hot && hot.n === n) ? -1 : (order || C.nTop || []).indexOf(n) + 1 || 99, put_ = [];
    d.drivers.slice().sort((a, b) => first(a.n) - first(b.n)).forEach(x => {
      const e = C.cars[x.n], s = S[x.n], gone = s.out || s.garage; e.style.display = gone ? "none" : ""; if (gone) return;
      const p = C.at(s.frac); e.setAttribute("transform", `translate(${p[0].toFixed(1)},${p[1].toFixed(1)})`);
      const on = C.follow === x.n || (hot && hot.n === x.n), near = put_.some(q => Math.abs(q[0] - p[0]) < C.rad * 4.4 && Math.abs(q[1] - p[1]) < C.rad * 1.9), named = on || !near && (!hot || hot.n == null) && (order ? order.indexOf(x.n) < 3 : C.nTop && C.nTop.indexOf(x.n) < 3 || (C.outCount || 0) < 9); if (named) put_.push(p);
      e.classList.toggle("on", on); e.classList.toggle("nm", !!named); e.classList.toggle("pit", !d.timed && inPit(d, x.n, t));
    });
    C.outCount = d.drivers.filter(x => !S[x.n].garage && !S[x.n].out).length;
    const rng = R("range"); if (document.activeElement !== rng || RCX.playing) rng.value = t; rng.style.setProperty("--p", C.pc(t) + "%");
    const now = performance.now(); if (!force && now - (C.lastTower || 0) < 120) return; C.lastTower = now;
    clock(S, order); const B = bests(t); if (d.timed) towerTimed(S, B); else tower(S, order, B);
    side(S, B); feed(force); caption();
  }
  function clock(S, order) {
    const d = RCX.d, t = RCX.t, st = d.status.find(([k, a, b]) => t >= a && t < (b ?? 1e9)), w = d.weather[Math.max(0, bs(d.weather, t))]; let big, small, fl, cls = "";
    if (d.timed) {
      const ph = d.phases.filter(p => t >= p.a - 90).pop(), sq = C.A.sq, end = ph ? ph.b : /Practice/.test(d.type) ? Math.min(d.end, (d.start || 0) + 3600) : d.end, left = end - t;
      big = ph ? sq + ph.q : TN[d.type]; small = t < (ph ? ph.a : d.start || 0) ? "starts soon" : left > 0 ? fmtClock(left) + " left" : "time is up";
      if (st) { fl = "Red flag"; cls = "RED"; } else if (left <= 0) { fl = "Chequered flag"; cls = "chq"; } else { fl = "Green flag"; cls = "gr"; }
    } else {
      const ls = S[order[0]] || {}, lap = Math.min(d.total, ls.fin ? d.total : ls.lap || 0); C.lap = lap; big = t < 0 || !lap ? "Grid" : "Lap " + lap; small = "of " + d.total;
      if (t >= d.tFinish) { fl = "Chequered flag"; cls = "chq"; } else if (st) { fl = st[0] === "SC" ? "Safety car" : st[0] === "VSC" ? "Virtual safety car" : "Red flag"; cls = st[0]; } else { fl = "Green flag"; cls = "gr"; }
    }
    const k = big + small + fl; if (k !== C.ck) { C.ck = k; R("lap").innerHTML = `<b>${big}</b> ${small}`; R("flag").textContent = fl; R("flag").className = "wl-flag " + cls; R("mapbox").dataset.st = cls; }
    const wx = w ? `<span><b>${w[1] != null ? w[1].toFixed(0) + "°" : "–"}</b>air</span><span><b>${w[2] != null ? w[2].toFixed(0) + "°" : "–"}</b>track</span><span><b>${w[4] != null ? (w[4] * 3.6).toFixed(0) : "–"}</b>km/h wind</span>${w[3] ? "<span class=\"wet\"><b>Rain</b></span>" : ""}` : ""; if (wx !== C.wx) { C.wx = wx; R("wx").innerHTML = wx; }
    R("time").textContent = d.timed ? fmtClock(Math.max(0, t - (d.start || 0))) : fmtClock(Math.max(0, t));
  }
  function place(n, i, out) { const r = C.rows[n], y = `translateY(calc(${i} * var(--rh)))`; if (r.y !== y) { r.y = y; r[0].style.transform = y; } r[0].classList.toggle("out", !!out); }
  function tower(S, order, B) {
    const d = RCX.d, t = RCX.t, cross = (n, k) => { const l = d.byLap[n] && d.byLap[n][k]; return l ? l.end : null; }, ld = order[0]; let prev = null; C.near = []; C.gaps = {}; C.order = order;
    order.forEach((n, i) => {
      const r = C.rows[n], s = S[n], P = B.pb[n] || [], done = s.out || s.fin ? s.done : Math.max(0, (s.lap || 1) - 1), last = done > 0 ? d.byLap[n][done] : null; place(n, i, s.out); r[0].classList.toggle("lead", i === 0 && !s.out);
      put(r, 0, String(i + 1)); const ch = (d.grid[n] || i + 1) - (i + 1); put(r, 2, t < 0 ? "" : ch > 0 ? `<i class="up">▲${ch}</i>` : ch < 0 ? `<i class="dn">▼${-ch}</i>` : "–");
      put(r, 3, P[3] != null ? fmtLap(P[3]) : "", "x m be" + (String(n) === B.fast ? " pu" : ""));
      let gap = "", int = "", pit = false; if (s.out) gap = (d.status_[n] && d.status_[n].st) || "OUT"; else if (i === 0) gap = t < 0 ? "" : "Leader";
      else if (done > 0) { const a = cross(ld, done), b = cross(n, done); if (a != null && b != null) { let k = 0; while (k < 5 && cross(ld, done + k + 1) != null && cross(ld, done + k + 1) <= b) k++; gap = k ? `+${k} lap${k > 1 ? "s" : ""}` : "+" + Math.max(0, b - a).toFixed(1); } const c = prev != null ? cross(prev, done) : null; if (c != null && b != null) { const v = b - c; int = "+" + v.toFixed(3); C.gaps[n] = v; if (v > 0 && v < 1 && !S[prev].out) C.near.push([prev, n, v, i]); } }
      if (!s.out && inPit(d, n, t)) { pit = true; gap = "PIT"; }
      put(r, 4, gap, "m ga" + (pit ? " pit" : "") + (C.gaps[n] > 0 && C.gaps[n] < 1 && !pit ? " near" : "")); put(r, 5, int, "x m in" + (C.gaps[n] > 0 && C.gaps[n] < 1 ? " near" : ""));
      put(r, 6, last && !s.out ? fmtLap(last.du) : "", "m la" + (last && last.n > 1 ? mark3(last.du, P[3], B.ob[3]) : "")); secs(n, s, last, B, (k, v, c) => put(r, 7 + k, v, "x m s" + c));
      put(r, 10, s.out ? "" : tyHtml(tyre(n, Math.max(1, s.lap || done || 1)))); put(r, 11, String(pitCount(d, n, t) || "")); put(r, 12, last && last.sp ? String(last.sp) : ""); prev = n;
    });
  }
  function towerTimed(S, B) {
    const d = RCX.d, A = C.A, t = RCX.t, sq = A.sq, all = d.drivers.map(x => x.n), pi = d.phases.map((p, i) => t >= p.a - 90 ? i : -1).filter(i => i >= 0).pop(), ph = pi != null ? d.phases[pi] : null;
    const best = (n, p, lim) => { let b = null; (d.L[n] || []).forEach(l => { if (!l.est && l.end <= lim && !(l.delAt != null && l.delAt <= Math.max(lim, t)) && (!p || l.ph === p) && (b == null || l.du < b)) b = l.du; }); return b; };
    const rank = (ns, p, lim) => ns.map(n => ({ n, b: best(n, p, lim) })).sort((a, b) => (a.b == null) - (b.b == null) || (a.b ?? 0) - (b.b ?? 0) || a.n - b.n); let rows;
    if (ph) { let alive = all.slice(); const out = []; for (let k = 0; k < pi; k++) { const r = rank(alive, k + 1, d.phases[k].b + 150), keep = d.keep[k] ?? r.length; out.unshift(...r.slice(keep).map(x => ({ ...x, el: k + 1 }))); alive = r.slice(0, keep).map(x => x.n); } let cur = rank(alive, pi + 1, t); const keep = d.keep[pi]; if (keep != null) { if (t > ph.b + 20 && C.outCount === 0 || t > ph.b + 150) { out.unshift(...cur.slice(keep).map(x => ({ ...x, el: pi + 1 }))); cur = cur.slice(0, keep); } else cur = cur.map((x, i) => ({ ...x, ko: i >= keep && cur[0].b != null })); } rows = [...cur, ...out]; } else rows = rank(all, 0, t);
    const top = rows.find(r => !r.el && r.b != null); let pv = null, pg = null; C.nTop = rows.slice(0, 3).map(r => r.n); C.order = rows.map(r => r.n);
    rows.forEach((x, i) => {
      const n = x.n, r = C.rows[n], s = S[n], P = B.pb[n] || [], last = s.done > 0 ? d.L[n][s.done - 1] : null, g = x.el || 0; place(n, i, x.el); r[0].classList.toggle("ko", !!x.ko); r[0].classList.toggle("lead", i === 0 && x.b != null); r[0].classList.toggle("live", !s.garage && !s.out);
      put(r, 0, String(i + 1)); put(r, 2, x.el ? `Out ${sq}${x.el}` : s.garage ? "In pits" : `<i class="up">On track</i>`); put(r, 3, x.b != null ? fmtLap(x.b) : "", "x m be"); put(r, 4, x.b != null ? fmtLap(x.b) : "–", "m ga be" + (i === 0 && x.b != null ? " pu" : ""));
      put(r, 5, x.b != null && pv != null && pg === g ? "+" + (x.b - pv).toFixed(3) : "", "x m in"); put(r, 6, x.el ? "Out " + sq + x.el : x.b != null && top && top.n !== n ? "+" + (x.b - top.b).toFixed(3) : "", "m la"); if (x.b != null) { pv = x.b; pg = g; }
      secs(n, s, last, B, (k, v, c) => put(r, 7 + k, v, "x m s" + c)); put(r, 10, tyHtml(tyre(n, Math.max(1, s.lap || s.done || 1)))); put(r, 11, String(s.done || "")); put(r, 12, last && last.sp ? String(last.sp) : "");
    });
  }

  // the card beside the feed: the driver you follow, or who is fighting
  function side(S, B) {
    const d = RCX.d, t = RCX.t, b = R("side"); let h = "";
    if (C.follow != null) h = card(C.follow, S, B);
    else if (d.timed) h = `<h4>Fastest sectors so far</h4><div class="wl-sb">${[0, 1, 2].map(k => `<div><span>Sector ${k + 1}</span>${Object.keys(B.pb).filter(n => B.pb[n][k] != null).sort((x, y) => B.pb[x][k] - B.pb[y][k]).slice(0, 3).map((n, j) => `<p>${sw(n)}<b>${d.dm[n].c}</b><em class="${j ? "" : "pu"}">${B.pb[n][k].toFixed(3)}</em></p>`).join("") || "<p>No times yet</p>"}</div>`).join("")}</div><p class="wl-hint">Pick a driver in the list or on the map to follow him.</p>`;
    else { const f = (C.near || []).slice().sort((x, y) => x[3] - y[3]).slice(0, 4); h = `<h4>Fights within a second</h4>${f.length ? f.map(([a, c, v, p]) => `<button type="button" class="wl-duel" data-follow="${c}"><span>${PWStats.ord(p)}</span>${sw(a)}<b>${d.dm[a].c}</b><i><u style="width:${Math.max(6, v * 100)}%"></u></i>${sw(c)}<b>${d.dm[c].c}</b><em>${v.toFixed(3)}</em></button>`).join("") : `<p class="wl-none">${t < 5 ? "The lights are about to go out." : "Nobody is within a second of the car ahead right now."}</p>`}<p class="wl-hint">Pick a driver in the list or on the map to follow him.</p>`; }
    if (h !== C.sideH) { C.sideH = h; b.innerHTML = h; }
  }
  function card(n, S, B) {
    const d = RCX.d, A = C.A, x = d.dm[n], s = S[n], i = (C.order || []).indexOf(n), pos = i + 1, t = RCX.t, P = B.pb[n] || [], out = s.out && !s.garage, top = `<div class="wl-me" style="--c:${x.col}">${helmet("", x.n, 52, x.col)}<div><h4>${esc(x.f)} ${esc(x.l)}</h4><span>${esc(x.t || "")}</span></div><strong>${out ? "Out" : "P" + pos}</strong><button type="button" data-a="unfollow" aria-label="Stop following ${esc(x.l)}">${ico("x")}</button></div>`;
    const done = d.timed ? s.done : s.out || s.fin ? s.done : Math.max(0, (s.lap || 1) - 1), L = (d.L[n] || []).filter(l => l.n <= done).slice(-8), ref = A.race ? (A.pace.find(p => p.n === n) || {}).med : A.best[n].t, ty = tyre(n, Math.max(1, s.lap || done || 1));
    const bars = L.length ? `<p class="wl-hint">${L.length > 1 ? `His last ${PWStats.num(L.length)} laps. ` : ""}Taller is faster.</p><div class="wl-bars" aria-label="Last ${L.length} laps">${L.map(l => { const v = ref ? Math.max(.12, Math.min(1, 1 - (l.du - ref * .995) / (ref * .06))) : .5; return `<span title="Lap ${l.n}: ${fmtLap(l.du)}"><i style="height:${(v * 100).toFixed(0)}%" class="${mark3(l.du, P[3], B.ob[3]).trim()}"></i><small>${l.n}</small></span>`; }).join("")}</div>` : "";
    let facts;
    if (d.timed) { const m = Math.min(...Object.values(B.pb).map(v => v[3] ?? 1e9)); facts = [["Best lap", P[3] != null ? fmtLap(P[3]) : "–"], ["Off the best", P[3] != null ? (P[3] - m < .0005 ? "Fastest" : "+" + (P[3] - m).toFixed(3)) : "–"], ["Laps", String(done)], ["Tyre", ty ? tyreChip(ty.c, ty.age, 20) + ` ${ty.age} laps` : "–"]]; }
    else { const O = C.order || [], ah = O[i - 1], bh = O[i + 1], g = C.gaps || {}; facts = [[ah != null && !out ? "Behind " + d.dm[ah].c : "Position", out ? "Out of the race" : ah == null ? "Leading" : g[n] != null ? g[n].toFixed(3) : "–"], [bh != null && !out && !S[bh].out ? d.dm[bh].c + " behind" : "Behind", !out && bh != null && !S[bh].out && g[bh] != null ? g[bh].toFixed(3) : "–"], ["Started", d.grid[n] ? PWStats.ord(d.grid[n]) : "–"], ["Tyre", ty && !out ? tyreChip(ty.c, ty.age, 20) + ` ${ty.age} laps` : "–"]]; }
    return `${top}<dl class="wl-f4">${facts.map(f => `<div><dt>${f[0]}</dt><dd>${f[1]}</dd></div>`).join("")}</dl>${bars}<button type="button" class="wl-more" data-a="dig">See ${esc(x.l)}'s ${d.timed ? "session" : "race"} in charts</button>`;
  }
  function follow(n, quiet) { C.follow = n == null || C.follow === n && !quiet ? null : +n; $$(".wl-row").forEach(e => e.setAttribute("aria-pressed", C.follow === +e.dataset.n)); C.el.classList.toggle("following", C.follow != null); if (C.follow != null) { const e = C.cars[C.follow]; e.parentNode.appendChild(e); } if (!quiet) render(true); }

  // race control, radio, passes and stops
  function feed(force) {
    const d = RCX.d, t = RCX.t, ov = C.A.race ? C.A.passes : [], a = bs(d.rc, t), b = bs(d.radio, t), c = bs(ov, t), p = bs(d.pits, t), key = [C.feed, a, b, c, p, RCX.playingRadio, C.follow].join("|"); if (!force && key === C.lastFeed) return; const was = C.lastFeed; C.lastFeed = key;
    if (R("auto").checked && RCX.playing && !C.tour && was && RCX.playingRadio == null && b > +was.split("|")[2]) setTimeout(() => playRadio(b), 0);
    const n = { rc: a + 1, radio: b + 1, ovt: c + 1 + p + 1 }; $$("[data-f]").forEach(e => { e.setAttribute("aria-pressed", e.dataset.f === C.feed); e.querySelector("i").textContent = n[e.dataset.f]; e.hidden = e.dataset.f === "ovt" && d.timed; });
    const when = x => d.timed ? clockOf(x) : x < 0 ? "Before the start" : "Lap " + C.A.lapAt(x), F = C.follow; let h = "";
    if (C.feed === "rc") h = d.rc.slice(0, a + 1).reverse().slice(0, 40).map(m => { const f = (m[3] || "").toLowerCase(), k = /yellow/.test(f) ? "yl" : f === "red" ? "rd" : f === "green" || f === "clear" ? "gr" : f === "blue" ? "bl" : (m[2] || "") === "SafetyCar" ? "sc" : f === "chequered" ? "cq" : ""; return `<li class="${k}"><span>${when(m[0])}</span>${esc(say(m[4] || ""))}</li>`; }).join("") || "<li>Nothing from race control yet.</li>";
    else if (C.feed === "radio") h = d.radio.slice(0, b + 1).map((r, i) => [r, i]).reverse().map(([r, i]) => { const x = d.dm[r[1]] || { c: "?", col: "#888", l: "", f: "" }, on = RCX.playingRadio === i, lab = esc(x.f + " " + x.l); return `<li class="rad${on ? " on" : ""}" style="--c:${x.col}">${RCX.audioOK && SITE.radioPlayer ? `<button type="button" data-radio="${i}" aria-label="${on ? "Stop" : "Play"} radio, ${lab}">${ico(on ? "pause" : "play")}</button>` : `<a href="${esc(r[2])}" target="_blank" rel="noopener" aria-label="Open radio clip, ${lab}">${ico("play")}</a>`}<div><b>${lab}</b><span>${when(r[0])}${r[3] ? ", " + Math.round(r[3]) + " seconds" : ""}</span></div></li>`; }).join("") || `<li>${d.radio.length ? "No team radio yet." : "This session has no team radio in the data."}</li>`;
    else h = [...ov.slice(0, c + 1).map(o => [o[0], 0, o]), ...d.pits.slice(0, p + 1).map(q => [q[0], 1, q])].filter(e => F == null || e[2][1] === F || (!e[1] && e[2][2] === F)).sort((x, y) => y[0] - x[0]).slice(0, 40).map(([z, k, o]) => { const x = d.dm[o[1]], y = d.dm[o[2]]; return k ? (x ? `<li class="pt"><span>Lap ${o[2]}</span>${sw(o[1])}<b>${x.c}</b> pits${o[4] ? `, stationary ${o[4].toFixed(1)}s` : o[3] && o[3] < 90 ? `, ${o[3].toFixed(1)}s in the lane` : ""}</li>` : "") : `<li class="ov"><span>${when(z)}</span>${sw(o[1])}<b>${x.c}</b> passes ${sw(o[2])}<b>${y.c}</b>${o[3] ? " for " + PWStats.ord(o[3]) : ""}</li>`; }).join("") || "<li>No passes or pit stops yet.</li>";
    R("feed").innerHTML = h;
  }
  const say = s => s.replace(/^FIA STEWARDS: /, "Stewards: ").replace(/ \(\d\d:\d\d:\d\d\)$/, "").replace(/\b[A-Z][A-Z]+\b/g, w => /^(DRS|FIA|VSC|SC|Q[123]|SQ[123]|F1)$/.test(w) || C.A.d.drivers.some(x => x.c === w) ? w : w.toLowerCase()).replace(/(^|: |\. )([a-z])/g, (m, a, b) => a + b.toUpperCase());

  // team radio: official audio played from Formula 1's own servers
  let rt = null; const au = () => R("audio");
  function playRadio(i) { const r = RCX.d && RCX.d.radio[i]; if (!r || !r[2]) return; clearTimeout(rt); try { au().pause(); } catch (e) {} au().src = r[2]; RCX.playingRadio = i; feed(true); const p = au().play(); if (p && p.catch) p.catch(e => { if (e && e.name === "AbortError") return; RCX.audioOK = false; RCX.playingRadio = null; feed(true); }); rt = setTimeout(stopRadio, ((r[3] || 30) + 2) * 1000); }
  function stopRadio() { clearTimeout(rt); if (!C.el) return; try { au().pause(); } catch (e) {} if (RCX.playingRadio == null) return; RCX.playingRadio = null; if (RCX.d) feed(true); }

  // ------------------------------------------------------------------ time
  function tick(ts) { if (!RCX.playing) { RCX.raf = null; return; } const dt = Math.min(.25, (ts - (RCX.lastTs || ts)) / 1000); RCX.lastTs = ts; if (C.seen) { RCX.t = Math.min(RCX.d.tMax, RCX.t + dt * RCX.speed); if (C.tour) tourTick(); if (RCX.t >= RCX.d.tMax) pause(); try { render(false); } catch (e) { console.error(e); } } RCX.raf = requestAnimationFrame(tick); }
  function btn() { const b = R("play"); b.innerHTML = ico(RCX.playing ? "pause" : "play"); b.setAttribute("aria-label", RCX.playing ? "Pause" : "Play"); C.el.classList.toggle("on", RCX.playing); }
  function play() { if (!RCX.d) return; if (RCX.t >= RCX.d.tMax - 1) RCX.t = RCX.d.timed ? RCX.d.start || 0 : 0; RCX.playing = true; RCX.lastTs = 0; btn(); if (!RCX.raf) RCX.raf = requestAnimationFrame(tick); }
  function pause() { RCX.playing = false; if (C.el) btn(); }
  function speed() { $$("[data-s]").forEach(b => b.setAttribute("aria-pressed", +b.dataset.s === RCX.speed)); }
  function seekLap(k) { const A = C.A; if (!A.race) return; k = Math.max(1, Math.min(A.total, k)); RCX.t = k === 1 ? 0 : A.lapEnd[k - 1] + .5; }
  function step(n) { const d = RCX.d; endTour(); if (d.timed) RCX.t = Math.max(d.tMin, Math.min(d.tMax - 1, RCX.t + n * 300)); else { const at = C.A.lapAt(RCX.t); if (n < 0 && RCX.t - (C.A.lapEnd[at - 1] || 0) > 12 && at > 0) seekLap(at); else seekLap(at + n); } render(true); }
  function watch(o) { // called from the charts: go to a lap or a moment, bring the map into view
    endTour(); if (o.n != null) { C.follow = null; follow(o.n, true); } if (o.lap) seekLap(o.lap); if (o.t != null) RCX.t = Math.max(RCX.d.tMin, o.t); RCX.speed = Math.min(RCX.speed, 8); speed(); C.seen = true; render(true); R("stage").scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" }); if (!still) play(); url();
  }

  // the tour of big moments
  function tourList() { const M = C.M.filter(m => m.w > 1), P = M.filter(m => m.w > 2), rest = M.filter(m => m.w === 2), pick = P.slice(); if (pick.length > 14) { const s = pick[0], e = pick[pick.length - 1], mid = pick.slice(1, -1), k = mid.length / 12; pick.length = 0; pick.push(s); for (let i = 0; i < 12; i++) pick.push(mid[Math.floor(i * k)]); pick.push(e); } for (const m of rest) { if (pick.length >= 12) break; if (pick.every(q => Math.abs(q.t - m.t) > 45)) pick.push(m); } return pick.sort((a, b) => a.t - b.t); }
  function startTour(i) { const L = tourList(); if (!L.length) return; if (!C.tour) pwTrack("race-centre/tour"); C.tour = { L, i: i || 0 }; if (C.follow != null) follow(null, true); C.el.classList.add("touring"); go(C.tour.i); R("stage").scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" }); if (!still) play(); else render(true); }
  function go(i) { const T = C.tour; if (i >= T.L.length) { endTour(); pause(); return; } T.i = Math.max(0, i); const m = T.L[T.i], timed = RCX.d.timed; T.now = m; T.a = m.k === "start" ? m.t - 2 : m.t - (timed ? 14 : 12); T.b = m.k === "start" ? m.t + 50 : m.t + (m.k === "flag" ? 22 : 14); T.sp = (T.b - T.a) / 6.5; RCX.t = Math.max(RCX.d.tMin, T.a); RCX.speed = T.sp; const e = m.n != null && C.cars[m.n]; if (e) e.parentNode.appendChild(e); C.cap = null; render(true); }
  function tourTick() { const T = C.tour; R("tbar").style.setProperty("--k", Math.min(1, (RCX.t - T.a) / (T.b - T.a))); if (RCX.t >= T.b) go(T.i + 1); }
  function endTour() { if (!C.tour) return; C.tour = null; C.cap = null; C.el.classList.remove("touring"); RCX.speed = 8; speed(); if (RCX.d) render(true); }
  function caption() {
    const t = RCX.t, box = R("cap"), T = C.tour; let i = -1; C.M.forEach((m, j) => { if (m.w > 1 && m.t <= t + 1) i = j; });
    if (i !== C.mi) { C.mi = i; $$("[data-m]").forEach(b => { const on = +b.dataset.m === i; b.classList.toggle("now", on); b.classList.toggle("past", +b.dataset.m < i); if (on) { const ul = R("moms"); ul.scrollTo({ left: b.parentNode.offsetLeft - ul.clientWidth / 2 + b.offsetWidth / 2, behavior: still ? "auto" : "smooth" }); } }); }
    const m = T ? T.now : C.M[i] && t - C.M[i].t < 45 ? C.M[i] : null, k = (T ? "t" + T.i : "") + (m ? m.t + m.h : "n" + i); if (k === C.cap) return; C.cap = k;
    const nx = C.M.findIndex((q, j) => q.w > 1 && q.t > t + 8 && j > i), N = C.M[nx];
    box.className = "wl-cap" + (m ? " " + m.k : " soon");
    box.innerHTML = m ? `<b>${esc(m.h)}</b><p>${esc(m.p)}</p>${T ? `<span class="wl-n">${T.i + 1} of ${T.L.length}</span><div><button type="button" data-a="tprev">Back</button><button type="button" class="go" data-a="tnext">Next</button><button type="button" data-a="tend">Stop</button></div>` : ""}` : N ? `<p>Next big moment${RCX.d.timed ? "" : ", lap " + C.A.lapAt(N.t)}</p><b>${esc(N.h)}</b><button type="button" data-m="${nx}">Skip to it</button>` : "<p>That was the last big moment of this session.</p>";
    if (T) R("tbar").innerHTML = T.L.map((_, j) => `<i class="${j < T.i ? "done" : j === T.i ? "now" : ""}"></i>`).join("");
  }

  function insights() {
    const L = PWStats.insights(C.A, C.deep); C.ins = L; R("ins").hidden = !L.length;
    R("cards").innerHTML = L.map((c, i) => `<li><button type="button" data-ins="${i}"><span class="wl-ty">${c.n.map(n => sw(n)).join("")}</span><strong>${esc(c.big)}</strong><b>${esc(c.h)}</b><p>${esc(c.p)}</p><em>${c.t != null ? "Watch it" : "See the chart"}</em></button></li>`).join("");
  }

  // ------------------------------------------------------------------ address and sharing
  function url() { const q = new URLSearchParams(); q.set("replay", RCX.d.sk); if (window.PWDig) PWDig.query(q); const u = "/race-centre?" + q.toString().replace(/%2C/g, ","); if (location.pathname === "/race-centre") try { history.replaceState(history.state, "", u); } catch (e) {} return u; }
  function share() { let u = location.origin + url(); const A = C.A; if (A.race && RCX.t > 5) u += "&lap=" + A.lapAt(RCX.t); const txt = PWStats.headline(A).h, b = $('[data-a="share"] span'); pwTrack("race-centre/share"); if (navigator.share && matchMedia("(pointer: coarse)").matches) navigator.share({ title: gp(C.w.round) + " in the Race Centre", text: txt, url: u }).catch(() => {}); else if (navigator.clipboard) navigator.clipboard.writeText(u).then(() => { b.textContent = "Link copied"; setTimeout(() => { b.textContent = "Share"; }, 2200); }).catch(() => prompt("Copy this link", u)); else prompt("Copy this link", u); }

  function wire() {
    const el = C.el;
    el.addEventListener("click", e => {
      const b = e.target.closest("button,.wl-car"); if (!b || !el.contains(b) || b.closest('[data-r="dig"],[data-r="room"]')) return; const D = b.dataset;
      if (D.y) return void pickSeason(+D.y);
      if (D.w) { const w = C.W.races[+D.w], s = w.ses[idx().type] && RCX.d ? w.ses[idx().type] : w.ses.Race || Object.values(w.ses).pop(); if (w !== C.w) { pwTrack("race-centre/pick"); open(s); } }
      else if (D.sk) { if (+D.sk !== RCX.d.sk) open(+D.sk); if (D.pick) pwTrack("race-centre/start/" + D.pick); }
      else if (D.m) { endTour(); const m = C.M[+D.m]; RCX.t = Math.max(RCX.d.tMin, m.t - (m.k === "start" ? 1 : 8)); if (m.n != null) { C.follow = null; follow(m.n, true); } render(true); if (!RCX.playing && !still) play(); }
      else if (D.n) follow(+D.n); else if (D.follow) follow(+D.follow);
      else if (D.s) { endTour(); RCX.speed = +D.s; speed(); }
      else if (D.f) { C.feed = D.f; feed(true); }
      else if (D.radio) { const i = +D.radio; RCX.playingRadio === i ? stopRadio() : playRadio(i); }
      else if (D.ins) { const c = C.ins[+D.ins]; pwTrack("race-centre/insight/" + c.tab); if (c.t != null) watch({ t: c.t - 3, n: c.n[0] }); else PWDig.show(c.tab, c.n); }
      else if (D.r === "play") { if (!RCX.playing && RCX.d) { const m = idx(); C.cnt = C.cnt || {}; if (!C.cnt[m.sk]) { C.cnt[m.sk] = 1; pwTrack(`replay/${C.w.round.short.toLowerCase()}-${m.type.toLowerCase().replace(/\s+/g, "-")}`); } } RCX.playing ? pause() : play(); }
      else if (D.r === "prev") step(-1); else if (D.r === "next") step(1);
      else if (D.a === "tour") startTour(); else if (D.a === "tnext") go(C.tour.i + 1); else if (D.a === "tprev") go(C.tour.i - 1); else if (D.a === "tend") endTour();
      else if (D.a === "unfollow") follow(null); else if (D.a === "dig") PWDig.show(null, [C.follow]); else if (D.a === "share") share();
      else if (D.a === "full") { C.full = !C.full; el.classList.toggle("full", C.full); b.setAttribute("aria-pressed", C.full); b.textContent = C.full ? "Compact" : "All columns"; render(true); }
    });
    R("range").addEventListener("input", e => { endTour(); RCX.t = +e.target.value; render(true); });
    au().addEventListener("error", () => { if (!au().getAttribute("src")) return; RCX.audioOK = false; RCX.playingRadio = null; clearTimeout(rt); if (RCX.d) feed(true); }); au().addEventListener("ended", stopRadio);
    if ("IntersectionObserver" in window) new IntersectionObserver(E => { C.seen = E[0].isIntersecting; }, { rootMargin: "80px" }).observe(R("stage")); // off screen, the race waits
    document.addEventListener("keydown", e => { if (!C.active || !RCX.d || e.target.closest("input,select,textarea,button,a,[contenteditable]") || e.metaKey || e.ctrlKey || e.altKey) return; if (e.key === " " && C.seen) { e.preventDefault(); RCX.playing ? pause() : play(); } else if (e.key === "ArrowRight" && C.seen) step(1); else if (e.key === "ArrowLeft" && C.seen) step(-1); });
    let ww = innerWidth, rz = 0; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { if (!C.active || !RCX.d || Math.abs(innerWidth - ww) < 40) return; ww = innerWidth; const f = C.follow; shell(); if (f != null) follow(f, true); render(true); PWDig.redraw(); }, 200); });
  }
  return { mount, leave, open, highlights, watch, url, want: q => { C.want = q; }, state: C };
})();
