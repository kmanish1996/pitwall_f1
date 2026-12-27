// Pit Wall F1, Head to head (/head-to-head and /head-to-head/<driver>-vs-<driver>).
// Numbers: data/h2h.json, written by scripts/build_pages.py after every session. Driver pictures: drivers/, placed with fit.js.
import FIT from "./fit.js";
const mix = (a, b, k) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("");
const A = () => window.PWH2HApp, still = matchMedia("(prefers-reduced-motion: reduce)");
let D, root, el = {}, pair = [], raf = 0, on = false, seen = true, side = 0, last = 0, clock = 0, hit = false, sparks = [], io, t0 = 0;
const $ = (q, r = root) => r.querySelector(q), $$ = (q, r = root) => [...r.querySelectorAll(q)], isN = (v) => typeof v === "number";
const sl = (c) => D.drivers[c].l.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z]+/g, "-");
const bySlug = (s) => Object.keys(D.drivers).find((c) => sl(c) === s), face = (c, s, k = "-s") => `/assets/h2h/drivers/${c.toLowerCase()}-${s ? "r" : "l"}${k}.webp`;
const ALT = { "Haas F1 Team": "#E8354C", Audi: "#F50537" }, short = (t) => t.replace(" F1 Team", "").replace(" Racing", "");
const near = (a, b) => { const n = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), x = n(a), y = n(b); return Math.hypot(...x.map((v, i) => v - y[i])) < 70; };
const colours = (a, b) => { const x = D.drivers[a], y = D.drivers[b], same = near(x.c, y.c); return [x.c, same ? ALT[y.t] || "var(--hh-alt)" : y.c, same]; };

/** How two pictures meet: hair may overlap a little, faces may not. In picture widths: g = back edge to back edge, l = left edge to the touching point, y = its height. */
function meet(a, b) { const L = FIT[a].l, R = FIT[b].r; let g = 0, y = 0; for (let i = 3; i < 58; i++) { const v = L[i + 1] < 0 || R[i + 1] < 0 ? 0 : L[i + 1] + R[i + 1] - (i < 28 ? 0.055 : 0.008); if (v > g) { g = v; y = i; } } return { g, y: (y + 0.5) / 64, l: L[y + 1] - (L[y + 1] + R[y + 1] - g) / 2 }; }

/** What the two seasons say. Same rules as h2h_score in build_pages.py: only rounds both took part in, and a finish beats a retirement. */
export function compare(a, b) {
  const X = D.drivers[a], Y = D.drivers[b], n = D.rounds.length, out = { q: [0, 0], r: [0, 0], s: [0, 0], rounds: [] }, gaps = [];
  for (let i = 0; i < n; i++) {
    const qa = X.q[i], qb = Y.q[i], fa = X.r[i], fb = Y.r[i], sa = X.s[i], sb = Y.s[i];
    const w = (p, z) => (p === null || z === null || (!isN(p) && !isN(z)) ? -1 : !isN(z) || (isN(p) && p < z) ? 0 : 1);
    const qw = isN(qa) && isN(qb) ? (qa < qb ? 0 : 1) : -1, rw = w(fa, fb), sw = w(sa, sb);
    if (qw >= 0) out.q[qw]++; if (rw >= 0) out.r[rw]++; if (sw >= 0) out.s[sw]++;
    const ta = X.qt[i], tb = Y.qt[i]; if (ta && tb) for (let k = 2; k >= 0; k--) if (ta[k] && tb[k]) { gaps.push(ta[k] - tb[k]); break; }
    out.rounds.push({ ...D.rounds[i], qa, qb, fa, fb, qw, rw });
  }
  gaps.sort((p, q) => p - q); const m = gaps.length >> 1; out.gap = gaps.length ? (gaps.length % 2 ? gaps[m] : (gaps[m - 1] + gaps[m]) / 2) : null;
  const sum = (d) => { const f = d.r.filter(isN); return { pts: d.pts, wins: f.filter((v) => v === 1).length, pods: f.filter((v) => v < 4).length, poles: d.q.filter((v) => v === 1).length, best: f.length ? Math.min(...f) : null, avg: f.length ? f.reduce((p, q) => p + q, 0) / f.length : null, scored: f.filter((v) => v < 11).length, dnf: d.r.filter((v) => v === "DNF").length }; };
  out.a = sum(X); out.b = sum(Y); return out;
}

const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h12.5l-3-3L15 3.500 20.500 9 15 14.500 13.500 13l3-3H4zM20 16H7.500l3 3L9 20.500 3.500 15 9 9.500 10.500 11l-3 3H20z" fill="currentColor"/></svg>';
const DICE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm3 3.500A1.500 1.500 0 1 0 8 9.500 1.500 1.500 0 0 0 8 6.500Zm8 0a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3Zm-4 4a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3Zm-4 4a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3Zm8 0a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3Z" fill="currentColor"/></svg>';
const SHARE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500 17 7.500 15.600 8.900 13 6.300V15h-2V6.300L8.400 8.900 7 7.500 12 2.500ZM5 11h3v2H6v7h12v-7h-2v-2h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1Z" fill="currentColor"/></svg>';

function shell() {
  root.innerHTML = `<div class="hh">
  <header class="hh-top"><h2>Head to head</h2><p>Pick any two drivers from ${D.year} and see who came out on top.</p></header>
  <section class="hh-arena" aria-label="Face-off">
    <div class="hh-half a"></div><div class="hh-half b"></div><svg class="hh-rays" viewBox="-100 -100 200 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${[...Array(44)].map((_, i) => { const t = (i / 44) * 6.2832 + Math.sin(i * 7) * 0.05, w = 0.006 + 0.016 * Math.abs(Math.sin(i * 3.1)), r = 34 + 14 * Math.abs(Math.sin(i * 5.3)); return `<path d="M${(Math.cos(t) * r).toFixed(1)} ${(Math.sin(t) * r).toFixed(1)}L${(Math.cos(t - w) * 190).toFixed(1)} ${(Math.sin(t - w) * 190).toFixed(1)}L${(Math.cos(t + w) * 190).toFixed(1)} ${(Math.sin(t + w) * 190).toFixed(1)}Z"/>`; }).join("")}</svg>
    <div class="hh-stage"><div class="hh-fig a"></div><div class="hh-fig b"></div><canvas aria-hidden="true"></canvas></div>
    <button type="button" class="hh-name a" data-pick="0"></button><button type="button" class="hh-name b" data-pick="1"></button>
    <div class="hh-score" aria-live="polite"></div>
  </section>
  <div class="hh-tools"><button type="button" data-do="swap">${PLAY}<span>Swap sides</span></button><button type="button" data-do="dice">${DICE}<span>Surprise me</span></button><button type="button" class="pri" data-do="share">${SHARE}<span>Share this battle</span></button></div>
  <p class="hh-verdict"></p>
  <section class="hh-sec"><h3>Teammate battles</h3><p class="hh-sub">Same car, so there's nowhere to hide. Tap one to load it.</p><div class="hh-mates"></div></section>
  <section class="hh-sec"><h3>Tale of the tape</h3><div class="hh-key"></div><div class="hh-tape"></div></section>
  <section class="hh-sec"><h3>Points through the season</h3><div class="hh-chart"></div></section>
  <section class="hh-sec"><h3>Round by round</h3><p class="hh-sub">Q is qualifying, R is the race. The bold number was ahead.</p><ol class="hh-rounds"></ol></section>
  <dialog class="hh-pick" aria-labelledby="hhPickT"><div class="hh-pick-h"><h3 id="hhPickT">Pick a driver</h3><button type="button" class="hh-x" aria-label="Close">×</button></div><div class="hh-grid"></div></dialog>
  <div class="hh-toast" role="status"></div></div>`;
  el = { arena: $(".hh-arena"), figs: $$(".hh-fig"), cv: $("canvas"), names: $$(".hh-name"), score: $(".hh-score"), dlg: $("dialog"), toast: $(".hh-toast") };
  $(".hh-mates").innerHTML = D.pairs.map(([a, b]) => { const c = compare(a, b), X = D.drivers[a], Y = D.drivers[b], [ca, cb] = colours(a, b), bar = (n, [p, q]) => `<span class="hh-mb"><b class="${p >= q ? "w" : ""}">${p}</b><i><s style="width:${(p / (p + q || 1)) * 100}%"></s></i><b class="${q >= p ? "w" : ""}">${q}</b><em>${n}</em></span>`;
    return `<button type="button" class="hh-mate" data-pair="${a} ${b}" style="--a:${ca};--b:${cb};--t:${X.c}" aria-label="${esc(X.l)} against ${esc(Y.l)}: ${c.r[0]} to ${c.r[1]} in races, ${c.q[0]} to ${c.q[1]} in qualifying"><span class="hh-mt">${esc(short(X.t))}</span><span class="hh-mf"><img src="${face(a)}" alt="" loading="lazy" width="116" height="116"><img src="${face(b, 1)}" alt="" loading="lazy" width="116" height="116" style="margin-left:${Math.round((meet(a, b).g - 2) * 116)}px"></span><span class="hh-mn"><b>${esc(X.l)}</b><b>${esc(Y.l)}</b></span>${bar("Races", c.r)}${bar("Qualifying", c.q)}</button>`; }).join("") +
    `<button type="button" class="hh-mate hh-any" data-do="dice"><span class="hh-mt">Any two drivers</span>${DICE}<b>Surprise me</b><em>A random battle from the ${D.year} grid</em></button>`;
  const teams = [...new Set(D.pairs.map(([a]) => D.drivers[a].t))];
  $(".hh-grid").innerHTML = teams.map((t) => `<div class="hh-tm" style="--t:${D.drivers[D.pairs.find(([a]) => D.drivers[a].t === t)[0]].c}"><h4>${esc(short(t))}</h4><div>${Object.keys(D.drivers).filter((c) => D.drivers[c].t === t).map((c) => { const d = D.drivers[c]; return `<button type="button" data-c="${c}"><img src="${face(c)}" alt="" loading="lazy" width="62" height="62"><span><small>${esc(d.f)}</small><b>${esc(d.l)}</b><em>${d.pts} pts</em></span></button>`; }).join("")}</div></div>`).join("");
  root.onclick = click; el.dlg.addEventListener("click", (e) => { if (e.target === el.dlg) el.dlg.close(); });
  io = new IntersectionObserver((x) => { seen = x[0].isIntersecting; run(); }, { threshold: 0.05 }); io.observe(el.arena);
}
const esc = (s) => A().esc(String(s));

function click(e) {
  const b = e.target.closest("button"); if (!b) { if (e.target.closest(".hh-arena") && !still.matches) { clock = 1.15; hit = false; } return; }
  if (b.dataset.pick) { side = +b.dataset.pick; $("#hhPickT").textContent = side ? "Pick the driver on the right" : "Pick the driver on the left"; $$(".hh-grid [data-c]").forEach((x) => { x.setAttribute("aria-pressed", x.dataset.c === pair[side]); x.classList.toggle("other", x.dataset.c === pair[1 - side]); }); el.dlg.showModal(); return; }
  if (b.classList.contains("hh-x")) return el.dlg.close();
  if (b.dataset.c) { const p = [...pair]; if (b.dataset.c === p[1 - side]) p.reverse(); else p[side] = b.dataset.c; el.dlg.close(); set(p, "pick"); el.names[side].focus({ preventScroll: true }); return; }
  if (b.dataset.pair) { set(b.dataset.pair.split(" "), "mates"); el.arena.scrollIntoView({ behavior: still.matches ? "auto" : "smooth", block: "center" }); return; }
  if (b.dataset.do === "swap") return set([pair[1], pair[0]], "swap");
  if (b.dataset.do === "dice") { const k = Object.keys(D.drivers).filter((c) => D.drivers[c].r.filter((v) => v !== null).length > 5); let x, y; do { x = k[(Math.random() * k.length) | 0]; y = k[(Math.random() * k.length) | 0]; } while (x === y || (pair.includes(x) && pair.includes(y))); set([x, y], "dice"); el.arena.scrollIntoView({ behavior: still.matches ? "auto" : "smooth", block: "center" }); return; }
  if (b.dataset.do === "share") share();
}
async function share() {
  const [a, b] = pair, c = compare(a, b), X = D.drivers[a], Y = D.drivers[b], url = `https://pitwallf1.in/head-to-head/${sl(a)}-vs-${sl(b)}`, text = `${X.l} vs ${Y.l}, F1 ${D.year}: races ${c.r[0]}–${c.r[1]}, qualifying ${c.q[0]}–${c.q[1]}, points ${X.pts}–${Y.pts}. Who's your pick?`;
  A().pwTrack("h2h/share");
  try { if (navigator.share) return await navigator.share({ title: `${X.l} vs ${Y.l}`, text, url }); await navigator.clipboard.writeText(text + " " + url); say("Copied. Paste it to a friend."); } catch (e) { if (e.name !== "AbortError") say(url); }
}
let sayT; function say(t) { el.toast.textContent = t; el.toast.classList.add("on"); clearTimeout(sayT); sayT = setTimeout(() => el.toast.classList.remove("on"), 2600); }

function set(p, how) {
  pair = p; const [a, b] = p, X = D.drivers[a], Y = D.drivers[b], [ca, cb, same] = colours(a, b), c = compare(a, b);
  const path = `/head-to-head/${sl(a)}-vs-${sl(b)}`; if (how && location.pathname !== path) history.replaceState(null, "", path);
  if (how) { document.title = `${X.l} vs ${Y.l}: F1 ${D.year} head to head · Pit Wall F1`; A().pwTrack("h2h/" + how); }
  root.firstElementChild.style.cssText = `--a:${ca};--b:${cb};--ga:${mix(X.c, "#07080c", 0.34)};--gb:${same ? mix(Y.c, "#07080c", 0.66) : mix(Y.c, "#07080c", 0.34)}`;
  [[a, X], [b, Y]].forEach(([c, d], i) => { const f = el.figs[i], src = face(c, i, ""); f.innerHTML = `<div role="img" aria-label="${esc(d.f)} ${esc(d.l)}, angry, as an anime character"></div>`; const s = f.firstChild; s.style.cssText = `background:url(${face(c, i)}) 0 0/100% 100%`; const im = new Image(); im.onload = () => { if (f.firstChild === s) { s.style.cssText = `background-image:url(${src})`; s.dataset.on = 1; cel(s); } }; im.src = src; });
  fit = meet(a, b);
  el.arena.classList.remove("in"); void el.arena.offsetWidth; el.arena.classList.add("in"); clock = how ? 0.35 : 0; hit = false; sparks = [];
  [[X, 0], [Y, 1]].forEach(([d, i]) => { el.names[i].innerHTML = `<small>${esc(d.f)}</small><b>${esc(d.l)}</b><span><i>${d.no}</i>${esc(short(d.t))}</span><em>Change driver</em>`; el.names[i].setAttribute("aria-label", `${d.f} ${d.l}, ${short(d.t)}. Change driver`); });
  const tile = (n, [p, q]) => `<div><b class="${p > q ? "w" : ""}">${p}</b><span>${n}</span><b class="${q > p ? "w" : ""}">${q}</b></div>`;
  el.score.innerHTML = tile("Races", c.r) + tile("Qualifying", c.q) + tile("Points", [X.pts, Y.pts]);
  $(".hh-verdict").innerHTML = verdict(X, Y, c);
  $$(".hh-mate[data-pair]").forEach((m) => m.setAttribute("aria-pressed", m.dataset.pair.split(" ").every((x) => pair.includes(x))));
  tape(X, Y, c); chart(X, Y); rounds(X, Y, c); root.classList.toggle("hh-swapmirror", false); resize(); run();
}
function verdict(X, Y, c) {
  const met = c.r[0] + c.r[1]; if (!met) return `${esc(X.l)} and ${esc(Y.l)} never finished a ${D.year} race weekend against each other.`;
  const w = (s) => (s[0] === s[1] ? -1 : s[0] > s[1] ? 0 : 1), n = [X.l, Y.l].map((l) => `<b>${esc(l)}</b>`), rw = w(c.r), qw = w(c.q), hi = (s) => Math.max(...s), lo = (s) => Math.min(...s);
  let t = rw < 0 ? `Dead level in races, ${c.r[0]}–${c.r[1]}` : `${n[rw]} finished ahead ${hi(c.r)}–${lo(c.r)} in races`;
  t += qw < 0 ? (rw < 0 ? `, and level in qualifying too, ${c.q[0]}–${c.q[1]}.` : `. Qualifying was level, ${c.q[0]}–${c.q[1]}.`) : qw === rw ? ` and ${hi(c.q)}–${lo(c.q)} in qualifying.` : `, but ${n[qw]} won qualifying ${hi(c.q)}–${lo(c.q)}.`;
  if (c.gap !== null && Math.abs(c.gap) >= 0.0005) t += ` On a typical Saturday, ${esc((c.gap < 0 ? X : Y).l)} was quicker by <b>${Math.abs(c.gap).toFixed(3)}s</b>.`;
  return t;
}
function tape(X, Y, c) {
  const { a, b } = c, P = (v) => (v === null ? "–" : "P" + v), rows = [["Races, finished ahead", ...c.r], ["Qualifying, ahead", ...c.q], ["Points", a.pts, b.pts], ["Wins", a.wins, b.wins], ["Podiums", a.pods, b.pods], ["Poles", a.poles, b.poles], ["Finishes in the points", a.scored, b.scored], ["Best finish", a.best, b.best, P, 1], ["Average finish", a.avg, b.avg, (v) => (v === null ? "–" : v.toFixed(1)), 1], ["Retirements", a.dnf, b.dnf, null, 1]];
  if (c.s[0] + c.s[1]) rows.splice(2, 0, ["Sprints, finished ahead", ...c.s]);
  $(".hh-key").innerHTML = `<b>${esc(X.l)}</b><b>${esc(Y.l)}</b>`;
  $(".hh-tape").innerHTML = rows.map(([n, p, q, f, low], i) => { const s = p + q, x = p === null || q === null || !s ? 0.5 : low ? q / s : p / s, d = p === q || p === null || q === null ? -1 : (p > q) !== !!low ? 0 : 1; f = f || ((v) => v); return `<div class="hh-row" style="--x:${(Math.min(0.96, Math.max(0.04, x)) * 100).toFixed(1)}%;--i:${i}"><b class="${d === 0 ? "w" : ""}">${f(p)}</b><span>${n}${low ? '<small> (lower is better)</small>' : ""}</span><b class="${d === 1 ? "w" : ""}">${f(q)}</b><i aria-hidden="true"></i></div>`; }).join("");
}
function rounds(X, Y, c) {
  const v = (x) => (x === null ? "–" : isN(x) ? x : x === "DNF" ? "Out" : x), pr = (l, p, q, w) => `<span><em>${l}</em><b class="${w === 0 ? "a" : ""}">${v(p)}</b><b class="${w === 1 ? "b" : ""}">${v(q)}</b></span>`;
  $(".hh-rounds").innerHTML = c.rounds.map((r) => `<li><a href="${r.u}" class="${r.rw === 0 ? "ra" : r.rw === 1 ? "rb" : ""}" title="${esc(r.n)}"><strong>${esc(r.s)}</strong>${pr("Q", r.qa, r.qb, r.qw)}${pr("R", r.fa, r.fb, r.rw)}</a></li>`).join("");
}
function chart(X, Y) {
  const box = $(".hh-chart"), W = Math.max(300, Math.min(1180, box.clientWidth || 900)), sm = W < 560, H = sm ? 250 : 320, L = 38, Rr = sm ? 16 : 118, T = 18, B = 30, n = D.rounds.length, cum = (d) => { let s = 0; return [0, ...d.p.map((v) => (s += v))]; }, a = cum(X), b = cum(Y), mx = Math.max(10, a[n], b[n]), st = [5, 10, 20, 25, 50, 100, 200].find((v) => mx / v <= 5) || 100, top = Math.ceil(mx / st) * st, x = (i) => L + (i / n) * (W - L - Rr), y = (v) => H - B - (v / top) * (H - B - T);
  const line = (s, k) => `<path class="l ${k}" pathLength="1" d="M${s.map((v, i) => `${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join("L")}"/>`; let ya = y(a[n]), yb = y(b[n]); if (Math.abs(ya - yb) < 32) { const m = (ya + yb) / 2, u = a[n] >= b[n] ? 1 : -1; ya = m - 16 * u; yb = m + 16 * u; }
  const end = (nm, v, yy, k) => (sm ? "" : `<text x="${W - Rr + 12}" y="${yy + 1}" class="n ${k}">${esc(nm)}</text><text x="${W - Rr + 12}" y="${yy + 16}" class="v">${v} pts</text>`);
  box.innerHTML = `${sm ? `<div class="hh-leg"><span class="a">${esc(X.l)} ${a[n]}</span><span class="b">${esc(Y.l)} ${b[n]}</span></div>` : ""}<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Points after each round: ${esc(X.l)} ends on ${a[n]}, ${esc(Y.l)} on ${b[n]}">${[...Array(Math.round(top / st) + 1)].map((_, i) => `<path class="g" d="M${L} ${y(i * st)}H${W - Rr}"/><text x="${L - 8}" y="${y(i * st) + 4}" text-anchor="end">${i * st}</text>`).join("")}${D.rounds.map((r, i) => (sm ? i % 4 === 3 : i % 2 === 0) ? `<text x="${x(i + 1)}" y="${H - 8}" text-anchor="middle">${esc(r.s)}</text>` : "").join("")}${line(a, "a")}${line(b, "b")}${end(X.l, a[n], ya, "a")}${end(Y.l, b[n], yb, "b")}<g class="t" hidden><path class="c" d="M0 ${T}V${H - B}"/><circle r="5" class="a"/><circle r="5" class="b"/></g><rect x="${L}" y="0" width="${W - L - Rr}" height="${H}" fill="transparent"/></svg><div class="hh-tip" hidden></div>`;
  const svg = $("svg", box), g = $(".t", box), tip = $(".hh-tip", box), [p, q] = $$("circle", g), hide = () => { g.setAttribute("hidden", ""); tip.hidden = true; };
  svg.onpointermove = svg.onpointerdown = (e) => { const r = svg.getBoundingClientRect(), i = Math.max(1, Math.min(n, Math.round((((e.clientX - r.left) / r.width) * W - L) / ((W - L - Rr) / n)))), o = D.rounds[i - 1]; g.removeAttribute("hidden"); g.setAttribute("transform", `translate(${x(i)} 0)`); p.setAttribute("cy", y(a[i])); q.setAttribute("cy", y(b[i])); tip.hidden = false; tip.innerHTML = `<b>${esc(o.n)}</b><span class="a">${esc(X.l)} <i>${a[i]}</i> <u>+${X.p[i - 1]}</u></span><span class="b">${esc(Y.l)} <i>${b[i]}</i> <u>+${Y.p[i - 1]}</u></span>`; const px = (x(i) / W) * r.width; tip.style.left = Math.max(4, Math.min(r.width - tip.offsetWidth - 4, px + (px > r.width / 2 ? -tip.offsetWidth - 14 : 14))) + "px"; }; svg.onpointerleave = hide;
}

// ---- the face-off: lean back, crash together, grind, let go. The same clock drives heads and sparks.
const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, LOOP = 3.1, HIT = 1.3;
let fit = null, cur = 0;
// how far each head is tipped from its touching angle (degrees) and pulled back (in 1/640 of the picture)
function pose(t) {
  if (t < 0.8) return [-5 + Math.sin(t * 4) * 0.6, -10]; if (t < 1.1) { const k = ease((t - 0.8) / 0.3); return [-5 - 6 * k, -10 - 34 * k]; }
  if (t < HIT) { const k = Math.pow((t - 1.1) / (HIT - 1.1), 2); return [-11 + 11 * k, -44 + 44 * k]; } if (t < 2.4) { const d = Math.exp(-(t - HIT) * 5); return [-1.5 * d + Math.sin(t * 70) * 0.3, -8 * d + Math.sin(t * 58) * 0.9]; }
  const k = ease((t - 2.4) / 0.7); return [-5 * k + Math.sin((t - LOOP) * 4) * 0.6 * k, -10 * k];
}
// which of the 12 pictures to show: winding up before the hit, grinding after it
const AFTER = [5, 6, 7, 6, 5, 6, 7, 8, 7, 8, 9, 10, 11, 0], frameAt = (t) => (t < HIT ? Math.min(5, (t / HIT) * 5.5) | 0 : AFTER[Math.min(13, ((t - HIT) / (LOOP - HIT)) * 14) | 0]);
function cel(s) { if (s.dataset.on) s.style.backgroundPosition = `${((cur % 4) / 3) * 100}% ${((cur >> 2) / 2) * 100}%`; }
let cw = 0, ch = 0, dpr = 1;
function resize() { if (!el.cv) return; const r = el.cv.getBoundingClientRect(); dpr = Math.min(1.5, devicePixelRatio || 1); cw = r.width; ch = r.height; el.cv.width = cw * dpr; el.cv.height = ch * dpr; }
function apply(t) {
  if (!fit || !cw) return; const S = el.figs[0].offsetWidth, base = cw / 2 - fit.l * S; cur = frameAt(t);
  el.figs.forEach((f, i) => { const [r, x] = pose(t + i * 0.012), d = (x * S) / 640, c = pair[i], th = FIT[c][i ? "r" : "l"][0] + r, at = i ? base + (fit.g - 1) * S - d : base + d; f.style.transform = `translateX(${at.toFixed(1)}px) rotate(${(i ? -th : th).toFixed(2)}deg)`; if (f.firstChild) cel(f.firstChild); });
}
function burst(n, p) { for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 3.6, v = (120 + Math.random() * 520) * p; sparks.push({ x: 0, y: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 0.25 + Math.random() * 0.6, t: 0, w: 1 + Math.random() * 2.4 }); } }
function draw(dt) {
  const g = el.cv.getContext("2d"), cx = cw / 2, F = el.figs[0], cy = F.offsetTop + F.offsetHeight * (fit ? fit.y : 0.4), k = clock - HIT; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, cw, ch); g.globalCompositeOperation = "lighter";
  if (k > 0 && k < 1.1) { const f = Math.exp(-k * 7), rr = ch * (0.1 + 0.32 * f), q = g.createRadialGradient(cx, cy, 0, cx, cy, rr); q.addColorStop(0, `rgba(255,236,170,${0.25 + 0.7 * f})`); q.addColorStop(0.35, `rgba(255,150,40,${0.12 + 0.35 * f})`); q.addColorStop(1, "rgba(255,90,0,0)"); g.fillStyle = q; g.fillRect(cx - rr, cy - rr, rr * 2, rr * 2);
    if (Math.random() < 0.55) { g.strokeStyle = "rgba(255,232,150,.9)"; g.lineWidth = 1.6; g.beginPath(); let x = cx, y = cy; const a = Math.random() * 6.28; g.moveTo(x, y); for (let i = 0; i < 5; i++) { x += Math.cos(a) * ch * 0.035 + (Math.random() - 0.5) * 16; y += Math.sin(a) * ch * 0.035 + (Math.random() - 0.5) * 16; g.lineTo(x, y); } g.stroke(); } if (Math.random() < 0.5) burst(1, 0.55); }
  g.lineCap = "round"; sparks = sparks.filter((s) => (s.t += dt) < s.l); for (const s of sparks) { s.vy += 620 * dt; s.x += s.vx * dt; s.y += s.vy * dt; const f = 1 - s.t / s.l; g.strokeStyle = `rgba(255,${(150 + 90 * f) | 0},${(60 + 120 * f) | 0},${f})`; g.lineWidth = s.w; g.beginPath(); g.moveTo(cx + s.x, cy + s.y); g.lineTo(cx + s.x - s.vx * 0.028, cy + s.y - s.vy * 0.028); g.stroke(); }
}
function frame(now) {
  if (!on || !seen || document.hidden || still.matches) { raf = 0; return; }
  const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now; clock += dt; if (clock >= LOOP) { clock -= LOOP; hit = false; }
  if (!hit && clock >= HIT) { hit = true; burst(46, Math.max(0.55, ch / 460)); el.arena.classList.remove("shake"); void el.arena.offsetWidth; el.arena.classList.add("shake"); }
  apply(clock); draw(dt); raf = requestAnimationFrame(frame);
}
function run() { if (!on || !el.figs) return; if (still.matches) { apply(1.7); return; } if (!raf && seen) { last = 0; raf = requestAnimationFrame(frame); } }
/** For tests and films: freeze the face-off at one moment. */
export function hold(t) { seen = false; clock = t; apply(t); sparks = []; if (t >= HIT) { burst(46, Math.max(0.55, ch / 460)); draw(0.07); } }

function fromPath() { const m = location.pathname.match(/^\/head-to-head\/([a-z-]+)-vs-([a-z-]+?)\/?$/); if (!m) return null; const p = [bySlug(m[1]), bySlug(m[2])]; return p[0] && p[1] && p[0] !== p[1] ? p : null; }
let rw = 0; const onResize = () => { resize(); if (innerWidth !== rw && pair.length) { rw = innerWidth; chart(D.drivers[pair[0]], D.drivers[pair[1]]); } }, onVis = () => run();
export async function mount(host) {
  root = host; on = true; if (!document.querySelector("link[data-hh]")) { const l = Object.assign(document.createElement("link"), { rel: "stylesheet", href: "/assets/h2h/h2h.css" }); l.dataset.hh = 1; await new Promise((ok) => { l.onload = l.onerror = ok; document.head.append(l); }); }
  if (!D) D = await fetch("/data/h2h.json").then((r) => { if (!r.ok) throw Error("h2h data " + r.status); return r.json(); }); if (!on) return;
  if (!root.querySelector(".hh")) shell(); const p = fromPath(); rw = innerWidth; addEventListener("resize", onResize); document.addEventListener("visibilitychange", onVis);
  set(p || (pair.length ? pair : [...D.pairs[0]])); if (p) document.title = `${D.drivers[p[0]].l} vs ${D.drivers[p[1]].l}: F1 ${D.year} head to head · Pit Wall F1`;
}
export function leave() { on = false; cancelAnimationFrame(raf); raf = 0; removeEventListener("resize", onResize); document.removeEventListener("visibilitychange", onVis); if (el.dlg && el.dlg.open) el.dlg.close(); }
