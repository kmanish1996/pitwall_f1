/* Race Centre analysis: everything the page says about a session is worked out here from data/<session>.json.
   Used in the browser (PWStats) and by scripts/build_race_index.mjs, so the race cards and the page always agree.
   Laps 1, in-laps, out-laps, safety car laps and laps with an estimated time never count as pace. */
globalThis.PWStats = (function () {
  "use strict";
  var med = function (a) { if (!a.length) return null; var s = a.slice().sort(function (x, y) { return x - y; }), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  var quant = function (s, p) { var i = (s.length - 1) * p, l = Math.floor(i); return s[l] + (s[Math.min(l + 1, s.length - 1)] - s[l]) * (i - l); };
  var ord = function (n) { var s = ["th", "st", "nd", "rd"], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };
  var WORD = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
  var num = function (n) { return WORD[n] || String(n); };
  var many = function (n, w, p) { return num(n) + " " + (n === 1 ? w : p || w + "s"); };
  var TY = { S: "softs", M: "mediums", H: "hards", I: "intermediates", W: "wets", U: "unknown tyres" };

  function base(d) {
    // the weather feed sometimes drops to zero for a reading
    var tm = med((d.weather || []).map(function (w) { return w[2]; }).filter(function (v) { return v; })), ta = med((d.weather || []).map(function (w) { return w[1]; }).filter(function (v) { return v; })); (d.weather || []).forEach(function (w) { if (w[2] != null && (w[2] < 1 && tm > 8 || Math.abs(w[2] - tm) > 28)) w[2] = null; if (w[1] != null && w[1] < 1 && ta > 8) w[1] = null; });
    var A = { d: d, race: d.type === "Race" || d.type === "Sprint", dm: {}, L: {}, by: {}, res: {} };
    d.drivers.forEach(function (x) { A.dm[x.n] = x; });
    Object.keys(d.laps).forEach(function (k) {
      A.L[k] = d.laps[k].filter(function (r) { return r[1] != null && r[2] != null; }).map(function (r) { return { n: r[0], st: r[1], du: r[2], s: [r[3], r[4], r[5]], sp: r[6], po: !!r[7], est: r[8] === 1, end: r[1] + r[2] }; });
      A.by[k] = {}; A.L[k].forEach(function (l) { A.by[k][l.n] = l; });
    });
    (d.result || []).forEach(function (r) { A.res[r[1]] = { pos: r[0], laps: r[2], gap: r[3], out: r[4], pts: r[5], t: r[6] }; });
    // lap times race control deleted
    (d.rc || []).forEach(function (m) { var g = /CAR (\d+)\b.*DELETED.*\bLAP (\d+)\b/.exec(m[4] || ""); if (g && A.by[g[1]] && A.by[g[1]][+g[2]]) A.by[g[1]][+g[2]].del = m[0]; });
    A.pits = {}; (d.pits || []).forEach(function (p) { (A.pits[p[1]] = A.pits[p[1]] || []).push(p); });
    A.total = Math.max.apply(null, [0].concat((d.result || []).map(function (r) { return r[2] || 0; })));
    A.neutral = (d.status || []).map(function (s) { return [s[1], s[2] == null ? 1e9 : s[2], s[0]]; });
    A.isNeutral = function (a, b) { return A.neutral.some(function (s) { return a < s[1] && b > s[0]; }); };
    A.name = function (n) { return A.dm[n] ? A.dm[n].l : "Car " + n; };
    A.ids = d.drivers.map(function (x) { return x.n; });
    return A;
  }

  function race(A) {
    var d = A.d, by = A.by, i, k;
    // the order across the line at the end of every lap, and the gap to the car in front of everyone
    A.grid = {}; var P = {}; (d.pos || []).forEach(function (p) { (P[p[1]] = P[p[1]] || []).push(p); });
    Object.keys(P).forEach(function (n) { var g = P[n][0]; P[n].forEach(function (p) { if (p[0] <= .5) g = p; }); A.grid[n] = g[2]; });
    var feed = function (n, t) { var q = null; (P[n] || []).forEach(function (p) { if (p[0] <= t) q = p[2]; }); return q; };
    A.order = []; A.lead = []; A.gap = {}; A.pos = {}; A.lapEnd = [0];
    A.ids.forEach(function (n) { A.pos[n] = {}; A.gap[n] = {}; if (A.grid[n]) A.pos[n][0] = A.grid[n]; });
    for (k = 1; k <= A.total; k++) {
      var run = A.ids.filter(function (n) { return by[n] && by[n][k]; }).map(function (n) { return [by[n][k].end, n]; }).sort(function (a, b) { return a[0] - b[0]; });
      if (k === A.total) run = run.sort(function (a, b) { return ((A.res[a[1]] || {}).pos || 99) - ((A.res[b[1]] || {}).pos || 99); });
      else if (run.length > 4) { // a stopped car's last time can be wrong; where it disagrees with the live positions, those win
        var odd = run.filter(function (r, j) { var f = feed(r[1], r[0] + 2); return f && Math.abs(f - j - 1) >= 4; }).map(function (r) { return [r, feed(r[1], r[0] + 2)]; }).filter(function (o) { return o[1] - run.indexOf(o[0]) - 1 >= 4; });
        run = run.filter(function (r) { return !odd.some(function (o) { return o[0] === r; }); });
        odd.sort(function (a, b) { return a[1] - b[1]; }).forEach(function (o) { var l = by[o[0][1]][k]; if (!by[o[0][1]][k + 1]) { l.ord = 1e9; return; } var at = Math.min(o[1] - 1, run.length); l.ord = at ? run[at - 1][0] + .01 : l.end; run.splice(at, 0, [l.ord, o[0][1]]); });
      }
      A.order[k] = run.map(function (r) { return r[1]; }); A.lead[k] = run.length ? run[0][1] : A.lead[k - 1];
      var t0 = Math.min.apply(null, run.map(function (r) { return r[0]; })); A.lapEnd[k] = run.length ? t0 : A.lapEnd[k - 1];
      run.forEach(function (r, j) { A.pos[r[1]][k] = j + 1; A.gap[r[1]][k] = r[0] - t0; });
    }
    A.lapAt = function (t) { for (var q = 1; q <= A.total; q++) if (t < A.lapEnd[q]) return q; return A.total; };
    A.led = {}; for (k = 1; k <= A.total; k++) A.led[A.lead[k]] = (A.led[A.lead[k]] || 0) + 1;
    A.leadChanges = 0; for (k = 2; k <= A.total; k++) if (A.lead[k] !== A.lead[k - 1]) A.leadChanges++;
    A.finish = (d.result || []).map(function (r) { return r[1]; }).filter(function (n) { return A.dm[n]; });
    A.finish = A.finish.concat(A.ids.filter(function (n) { return A.finish.indexOf(n) < 0; }));
    A.win = A.finish[0]; A.outs = (d.result || []).filter(function (r) { return r[4] && r[4] !== "DNS" && A.dm[r[1]]; });
    // clean racing laps
    A.clean = {}; A.ids.forEach(function (n) {
      var c = (A.L[n] || []).filter(function (l) { return l.n > 1 && !l.est && !l.po && !(A.pits[n] || []).some(function (p) { return p[2] === l.n || p[2] + 1 === l.n; }) && !A.isNeutral(l.st, l.end); });
      var m = med(c.map(function (l) { return l.du; })); A.clean[n] = c.filter(function (l) { return l.du < m * 1.07; });
    });
    A.pace = A.ids.filter(function (n) { return A.clean[n].length >= Math.min(12, A.total * .3); }).map(function (n) {
      var s = A.clean[n].map(function (l) { return l.du; }).sort(function (a, b) { return a - b; });
      return { n: n, med: med(s), lo: quant(s, .25), hi: quant(s, .75), min: s[0], max: s[s.length - 1], c: s.length };
    }).sort(function (a, b) { return a.med - b.med; });
    // stints
    // Tyres. The pit lane log says when a car came in, the tyre feed says what it ran on. Where the two disagree the
    // driver is left out of anything said about tyres (A.sure). Same rules as scripts/replay_pages.py.
    A.stints = {}; A.sure = {}; A.nstops = {}; var redLaps = (d.rc || []).filter(function (m) { return /^RED FLAG/.test(m[4] || ""); }).map(function (m) { return m[1]; });
    A.ids.forEach(function (n) {
      var last = (A.L[n] || []).length ? A.L[n][A.L[n].length - 1].n : 0; if (A.res[n] && A.res[n].laps) last = Math.min(last || 999, A.res[n].laps);
      var raw = (d.stints[n] || []).filter(function (z) { return z[0] != null && z[0] <= last; }).sort(function (a, b) { return a[0] - b[0]; }), visit = [], parked = [];
      (A.pits[n] || []).forEach(function (p) { if (p[0] <= 0 || !p[2]) return; if (p[3] > 90 || redLaps.indexOf(p[2]) >= 0) parked.push(p[2]); else if (visit.indexOf(p[2]) < 0) visit.push(p[2]); });
      var has = function (l) { return raw.some(function (z, i) { return i && (z[0] === l || z[0] === l + 1); }); };
      if (raw.length > 1 && raw[0][0] === 1 && (raw[0][1] || 1) === 1 && raw[1][0] === 2 && visit.concat(parked).every(function (l) { return l > 2; })) { // the feed moved the first change to lap 2: put it back at the stop
        var v = visit.filter(function (l) { return l >= 2 && l < (raw[1][1] || last) && !has(l); })[0]; if (v) { raw[0][1] = v; raw[1][0] = v + 1; }
      }
      var ok = raw.length > 0 && raw[0][0] <= 2, cuts = [];
      visit.sort(function (a, b) { return a - b; }).forEach(function (l) {
        if (l >= last) return; var i = -1; raw.forEach(function (z, j) { if (j && (z[0] === l + 1 || (i < 0 && z[0] === l))) i = j; });
        if (i > 0) { var P1 = raw[i - 1], N1 = raw[i]; if (P1[2] === N1[2] && N1[3] === (P1[3] || 0) + (P1[1] || P1[0]) - P1[0] + 1) return; } else ok = false; // same set: he only drove through
        cuts.push([l, false]);
      });
      A.nstops[n] = cuts.length;
      redLaps.concat(parked).forEach(function (l) { if (l < last && !cuts.some(function (c) { return c[0] === l; }) && has(l)) cuts.push([l, true]); });
      raw.forEach(function (z, i) { if (i && z[0] > 1 && !cuts.some(function (c) { return c[0] === z[0] - 1 || c[0] === z[0]; }) && !(z[2] === raw[i - 1][2] && z[3] === (raw[i - 1][3] || 0) + (raw[i - 1][1] || raw[i - 1][0]) - raw[i - 1][0] + 1)) ok = false; });
      cuts.sort(function (a, b) { return a[0] - b[0]; }); A.sure[n] = ok; var at = 1, red = false, list = [];
      cuts.concat([[last, null]]).forEach(function (c) { if (c[0] < at) return; var probe = at === 1 ? 1 : Math.min(at + 1, c[0]), z = raw.filter(function (q) { return q[0] <= probe && probe <= Math.max(q[1] || last, q[0]); }).pop(); list.push([at, c[0], z ? z[2] : "U", z ? (z[3] || 0) + Math.max(0, at - z[0]) : 0, red]); at = c[0] + 1; red = !!c[1]; });
      if (!list.length || !ok && raw.length > list.length) list = raw;
      A.stints[n] = list.map(function (s) {
        var a = Math.max(1, s[0] || 1), b = s[1] || a, L = A.clean[n].filter(function (l) { return l.n >= a && l.n <= b; }), o = { a: a, b: b, c: s[2] || "U", age: s[3] || 0, laps: b - a + 1, clean: L.length, avg: null, deg: null, red: s[4] === true };
        if (L.length >= 3) o.avg = L.reduce(function (x, l) { return x + l.du; }, 0) / L.length;
        if (L.length >= 8) { var mx = 0, my = 0, sx = 0, sy = 0; L.forEach(function (l) { mx += l.n; my += l.du; }); mx /= L.length; my /= L.length; L.forEach(function (l) { sx += (l.n - mx) * (l.n - mx); sy += (l.n - mx) * (l.du - my); }); o.deg = sy / sx; }
        return o;
      });
    });
    // passes made on the track: not on lap 1, not under yellow, not while either car is stopping or retiring
    var grids = (d.rc || []).filter(function (m) { return m[4] === "STANDING START"; }).map(function (m) { return m[0]; }), reds = A.neutral.filter(function (s) { return s[2] === "RED"; });
    var restart = function (t) { return reds.some(function (s) { var g = grids.filter(function (x) { return x > s[1] - 5 && x < s[1] + 420; }).pop() || s[1]; return t >= s[1] && t < g + 90; }); }; // a restart from the grid is another lap one
    var near = function (n, t) { return (A.pits[n] || []).some(function (p) { return t > p[0] - (p[3] || 22) - 4 && t < p[0] + 6; }); };   // a stop is logged as the car leaves the pit lane
    A.passes = (d.ovt || []).filter(function (o) {
      var q = A.L[o[2]] && A.L[o[2]][A.L[o[2]].length - 1], r = A.res[o[2]] || {};
      return A.dm[o[1]] && A.dm[o[2]] && o[0] > A.lapEnd[1] && !restart(o[0]) && !near(o[1], o[0]) && !near(o[2], o[0]) && !A.isNeutral(o[0] - 1, o[0] + 1) && !(r.out && q && o[0] > q.end - 5);
    });
    A.passBy = {}; A.passes.forEach(function (o) { A.passBy[o[1]] = (A.passBy[o[1]] || 0) + 1; });
    // longest spell within a second of the same car
    A.fight = null; var cur = {}; for (k = 2; k <= A.total; k++) {
      var now = {}, o = A.order[k], neu = A.isNeutral(A.lapEnd[k - 1], A.lapEnd[k]);
      for (i = 1; i < o.length; i++) { var g = by[o[i]][k].end - by[o[i - 1]][k].end, key = Math.min(o[i], o[i - 1]) + "-" + Math.max(o[i], o[i - 1]); if (g < 1.05 && g >= 0) now[key] = neu ? (cur[key] || { a: k, c: 0 }) : { a: (cur[key] || { a: k }).a, c: ((cur[key] || { c: 0 }).c) + 1, x: o[i - 1], y: o[i], pos: i }; }
      Object.keys(now).forEach(function (q) { if (now[q].x && (!A.fight || now[q].c * (now[q].pos <= 10 ? 1.6 : 1) > A.fight.c * (A.fight.pos <= 10 ? 1.6 : 1))) A.fight = { a: now[q].a, b: k, c: now[q].c, x: now[q].x, y: now[q].y, pos: now[q].pos }; }); cur = now;
    }
    A.climb = A.finish.filter(function (n) { return A.res[n] && A.res[n].pos && !A.res[n].out && A.grid[n]; }).map(function (n) { return { n: n, from: A.grid[n], to: A.res[n].pos, up: A.grid[n] - A.res[n].pos }; }).sort(function (a, b) { return b.up - a.up || a.to - b.to; });
    A.count = { SC: 0, VSC: 0, RED: 0 }; (d.status || []).forEach(function (s) { A.count[s[0]]++; });
    var g2 = d.result && d.result[1] ? d.result[1][3] : null; A.margin = typeof g2 === "number" ? g2 : null;
  }

  function timed(A) { // the page may already have turned the phases into objects
    var d = A.d; A.phases = (d.phases || []).map(function (p) { return p.length ? { q: p[0], a: p[1], b: p[2] } : p; }); A.sq = d.type === "Sprint Qualifying" ? "SQ" : "Q";
    A.finish = (d.result || []).map(function (r) { return r[1]; }).filter(function (n) { return A.dm[n]; });
    A.finish = A.finish.concat(A.ids.filter(function (n) { return A.finish.indexOf(n) < 0; }));
    A.win = A.finish[0];
    A.ids.forEach(function (n) { (A.L[n] || []).forEach(function (l) { l.ph = 0; A.phases.forEach(function (p, i) { if (l.st >= p.a - 90 && l.st <= p.b + 5) l.ph = i + 1; }); }); });
    A.bestIn = function (n, ph) { var b = null; (A.L[n] || []).forEach(function (l) { if (!l.est && l.del == null && !l.po && (!ph || l.ph === ph) && (!b || l.du < b.du)) b = l; }); return b; };
    // the time each driver is classified on, and which part of qualifying it came from
    A.best = {}; A.ids.forEach(function (n) {
      var r = A.res[n], T = r && r.t, ph = 0, t = null;
      if (Array.isArray(T)) { for (var i = T.length - 1; i >= 0; i--) if (T[i]) { t = T[i]; ph = i + 1; break; } } else if (T) t = T;
      var L = (A.L[n] || []).filter(function (l) { return t != null && Math.abs(l.du - t) < .0015; })[0] || A.bestIn(n, ph);
      A.best[n] = { t: t != null ? t : L ? L.du : null, ph: ph, lap: L || null };
    });
    A.outIn = function (n) { var T = A.res[n] && A.res[n].t; if (!Array.isArray(T) || !A.phases.length) return 0; return T[2] != null ? 0 : T[1] != null ? 2 : 1; };
    // who was fastest as the session went on
    A.tops = []; var ev = []; A.ids.forEach(function (n) { (A.L[n] || []).forEach(function (l) { if (!l.est && !l.po && l.del == null) ev.push([l.end, n, l]); }); });
    ev.sort(function (a, b) { return a[0] - b[0]; }); var top = {};
    ev.forEach(function (e) { var ph = A.phases.length ? e[2].ph : 0; if (A.phases.length && !ph) return; if (A.outIn(e[1]) && ph > A.outIn(e[1])) return; if (top[ph] == null || e[2].du < top[ph] - 1e-6) { A.tops.push({ t: e[0], n: e[1], du: e[2].du, ph: ph, lap: e[2].n, by: top[ph] == null ? null : top[ph] - e[2].du }); top[ph] = e[2].du; } });
    A.count = { SC: 0, VSC: 0, RED: 0 }; (d.status || []).forEach(function (s) { A.count[s[0]]++; });
    // long runs: five or more laps in a row within 107% of the run's own best, practice only
    A.runs = []; if (/Practice/.test(d.type)) A.ids.forEach(function (n) {
      (d.stints[n] || []).forEach(function (s) {
        var L = (A.L[n] || []).filter(function (l) { return l.n >= (s[0] || 1) && l.n <= (s[1] || 0) && !l.po && !l.est && !A.isNeutral(l.st, l.end); }); if (L.length < 6) return;
        var m = med(L.map(function (l) { return l.du; })), run = L.filter(function (l) { return l.du < m * 1.03 && l.du > m * .97; }); if (run.length < 6) return;
        A.runs.push({ n: n, c: s[2] || "U", laps: run.length, avg: run.reduce(function (x, l) { return x + l.du; }, 0) / run.length, L: run });
      });
    });
    A.runs.sort(function (a, b) { return a.avg - b.avg; });
  }

  function common(A) {
    var d = A.d; A.trap = A.ids.map(function (n) { var b = null; (A.L[n] || []).forEach(function (l) { if (l.sp && (!b || l.sp > b.v)) b = { n: n, v: l.sp, lap: l.n, t: l.end }; }); return b; }).filter(Boolean).sort(function (a, b) { return b.v - a.v; });
    A.sect = A.ids.map(function (n) { var o = { n: n, s: [null, null, null], best: null }; (A.L[n] || []).forEach(function (l) { if (l.est || l.del != null) return; l.s.forEach(function (v, i) { if (v && v > 5 && (o.s[i] == null || v < o.s[i])) o.s[i] = v; }); if (!l.po && (o.best == null || l.du < o.best)) o.best = l.du; }); if (!A.race && A.best[n].t) o.best = A.best[n].t; o.ideal = o.s[0] && o.s[1] && o.s[2] ? o.s[0] + o.s[1] + o.s[2] : null; if (o.ideal && o.best && o.ideal > o.best) o.ideal = o.best; return o; }).filter(function (o) { return o.best; }).sort(function (a, b) { return a.best - b.best; });
    A.stops = (d.pits || []).filter(function (p) { return A.dm[p[1]] && p[3] && p[3] < 60 && !A.isNeutralRed(p[0]); }).map(function (p) { return { t: p[0] - p[3], n: p[1], lap: p[2], lane: p[3], stop: p[4] || null }; });
    A.hasStop = A.stops.filter(function (p) { return p.stop; }).length >= 5;
    A.stops.sort(function (a, b) { return A.hasStop ? (a.stop || 99) - (b.stop || 99) : a.lane - b.lane; });
    if (A.race) { A.fl = A.sect[0] ? (function (n) { var b = null; A.L[n].forEach(function (l) { if (!l.est && (!b || l.du < b.du)) b = l; }); return { n: n, lap: b }; })(A.sect[0].n) : null; }
  }

  var f3 = function (v) { return v.toFixed(3); };
  var lapT = function (s) { if (s == null) return "–"; var m = Math.floor(s / 60), r = (s - m * 60).toFixed(3); return m ? m + ":" + (r.length < 6 ? "0" + r : r) : r; };

  /* One sentence that says what happened, and the facts under it */
  function headline(A) {
    var d = A.d, N = A.name;
    if (d.note) return { h: d.note, facts: [] };
    if (!A.win || !A.dm[A.win]) return { h: "", facts: [] };
    if (A.race) {
      var g = A.grid[A.win], from = g === 1 ? " from pole" : g ? " from " + ord(g) + " on the grid" : "", s = A.finish[1], h = N(A.win) + " won" + from + (A.margin != null ? ", " + (A.margin < 10 ? f3(A.margin) : A.margin.toFixed(1)) + " seconds ahead of " + N(s) + "." : ".");
      var F = [[A.passes.length, "passes on track"], [A.leadChanges, A.leadChanges === 1 ? "lead change" : "lead changes"]];
      var sc = A.count.SC + A.count.VSC; if (sc) F.push([sc, sc === 1 ? "safety car period" : "safety car periods"]); if (A.count.RED) F.push([A.count.RED, A.count.RED === 1 ? "red flag" : "red flags"]); F.push([A.outs.length, A.outs.length === 1 ? "retirement" : "retirements"]);
      return { h: h, facts: F };
    }
    var a = A.best[A.finish[0]], b = A.finish[1] && A.best[A.finish[1]], q = /Qualifying/.test(d.type), dif = b && a.t && b.t ? b.t - a.t : null;
    var hh = N(A.win) + (q ? (d.type === "Qualifying" ? " took pole" : " took sprint pole") : " was fastest") + " with a " + lapT(a.t) + (dif != null ? (dif < .0005 ? ", the same time as " + N(A.finish[1]) : ", " + f3(dif) + " ahead of " + N(A.finish[1])) : "") + ".";
    var laps = 0; A.ids.forEach(function (n) { laps += (A.L[n] || []).length; });
    var del = (d.rc || []).filter(function (m) { return /TIME .*DELETED/.test(m[4] || ""); }).length, F2 = [[laps, "laps driven"]];
    if (q && a.t) F2.push([A.finish.filter(function (n) { return A.best[n].t && A.best[n].t - a.t < 1; }).length, "cars within a second"]);
    if (del) F2.push([del, del === 1 ? "lap deleted" : "laps deleted"]); if (A.count.RED) F2.push([A.count.RED, A.count.RED === 1 ? "red flag" : "red flags"]);
    return { h: hh, facts: F2 };
  }

  /* The big moments: {t, k (kind), h (title), p (one line), n (driver), w (weight 1-3)} */
  function moments(A) {
    var d = A.d, N = A.name, M = [], add = function (t, k, w, h, p, n) { M.push({ t: t, k: k, w: w, h: h, p: p || "", n: n || null }); }, k;
    if (A.race) {
      var pole = A.ids.filter(function (n) { return A.grid[n] === 1; })[0], l1 = A.lead[1], up = A.order[1] ? A.order[1].map(function (n, i) { return [A.grid[n] - i - 1, n, i + 1]; }).sort(function (a, b) { return b[0] - a[0]; })[0] : null;
      add(0, "start", 3, "Lights out", (pole ? N(pole) + " starts from pole. " : "") + (l1 && l1 !== pole ? N(l1) + " leads after one lap." : "He keeps the lead on lap one.") + (up && up[0] >= 3 ? " " + N(up[1]) + " gains " + num(up[0]) + " places to " + ord(up[2]) + "." : ""), l1);
      for (k = 2; k <= A.total; k++) if (A.lead[k] !== A.lead[k - 1]) {
        var a = A.lead[k], b = A.lead[k - 1], pb = (A.pits[b] || []).filter(function (p) { return p[2] === k || p[2] === k - 1; })[0], tp = null, bEnd = A.L[b][A.L[b].length - 1];
        (d.ovt || []).forEach(function (o) { if (o[1] === a && o[3] === 1 && o[0] > A.lapEnd[k - 2] && o[0] <= A.lapEnd[k] + 2) tp = o[0]; });
        var why = A.res[b] && A.res[b].out && bEnd.n <= k ? N(b) + " is out." : pb ? N(b) + " makes a pit stop, so the lead changes hands." : tp != null ? N(a) + " gets past " + N(b) + "." : N(a) + " crosses the line ahead of " + N(b) + ".";
        var at = tp != null ? tp : A.lapEnd[k], Z = M[M.length - 1];
        if (Z && Z.k === "lead" && !pb && Z.duel && Z.duel.indexOf(a) >= 0 && Z.duel.indexOf(b) >= 0 && at - Z.last < 420) { Z.c++; Z.last = at; Z.n = a; Z.w = 3; Z.h = N(Z.duel[0]) + " and " + N(Z.duel[1]) + " fight for the lead"; Z.p = "It changes hands " + (Z.c === 2 ? "twice" : num(Z.c) + " times") + " between lap " + Z.lp + " and lap " + k + ". " + N(a) + " comes out ahead."; }
        else { add(at, "lead", pb ? 2 : 3, N(a) + " takes the lead", why, a); if (!pb && !(A.res[b] && A.res[b].out)) { Z = M[M.length - 1]; Z.duel = [a, b]; Z.c = 1; Z.last = at; Z.lp = k; } }
      }
      var told = {}; (d.status || []).forEach(function (s) {
        var lp = A.lapAt(s[1]), who = A.outs.filter(function (r) { var L = A.L[r[1]]; var e = L && L.length ? L[L.length - 1].end : 0; return s[1] > e - 5 && s[1] < e + 150; }).map(function (r) { return N(r[1]); }).filter(function (x) { if (told[x]) return false; told[x] = 1; return true; });
        add(s[1], s[0], s[0] === "VSC" ? 2 : 3, s[0] === "SC" ? "Safety car" : s[0] === "VSC" ? "Virtual safety car" : "Red flag", (who.length ? who.join(" and ") + (who.length > 1 ? " are" : " is") + " out of the race. " : "") + (s[0] === "RED" ? (A.race ? "The race is stopped on lap " + lp + "." : "") : "The field slows down on lap " + lp + "."));
      });
      A.outs.forEach(function (r) { var L = A.L[r[1]], e = L && L.length ? L[L.length - 1] : null, t = e ? e.end : 20; if (t >= A.lapEnd[A.total] || (d.status || []).some(function (s) { return s[1] > t - 5 && s[1] < t + 150; })) return; var p = e && A.pos[r[1]][e.n]; add(t, "out", p && p <= 6 ? 3 : 1, N(r[1]) + (r[4] === "DSQ" ? " is disqualified" : " retires"), e ? "He was " + ord(p || 20) + " after lap " + e.n + "." : "He doesn't complete a lap.", r[1]); });
      var duels = []; A.passes.forEach(function (o) { // two cars swapping places again and again are one moment
        if (!(o[3] && o[3] <= 3 && o[3] > 1)) return;
        var D = duels.filter(function (q) { return ((q.a === o[1] && q.b === o[2]) || (q.a === o[2] && q.b === o[1])) && o[0] - q.last < 120; })[0];
        if (D) { D.c++; D.last = o[0]; D.win = o[1]; } else duels.push({ a: o[1], b: o[2], t: o[0], last: o[0], c: 1, win: o[1], p: o[3] });
      });
      duels.forEach(function (q) { var lp = A.lapAt(q.t), l2 = A.lapAt(q.last); if (q.c === 1) add(q.t, "pass", 2, N(q.a) + " passes " + N(q.b), "For " + ord(q.p) + " place, on lap " + lp + ".", q.a); else add(q.t, "pass", 3, N(q.a) + " and " + N(q.b) + " trade places", (q.c === 2 ? "Twice" : num(q.c).replace(/^./, function (x) { return x.toUpperCase(); }) + " times") + (l2 > lp ? " between lap " + lp + " and lap " + l2 : " on lap " + lp) + ", fighting over " + ord(q.p) + ". " + N(q.win) + " comes out ahead.", q.win); });
      (d.pits || []).forEach(function (p) { if (!A.dm[p[1]] || !p[2]) return; var q = A.pos[p[1]][p[2] - 1]; if (q && q <= 3 && p[2] > 1 && (p[3] || 0) < 60) { var st = A.stints[p[1]].filter(function (s) { return s.a > p[2] - 1 && s.a <= p[2] + 2; })[0]; add(p[0] - (p[3] || 22), "pit", 1, N(p[1]) + " pits from " + ord(q), (p[4] ? "Stationary for " + p[4].toFixed(1) + " seconds" : "In the pit lane for " + (p[3] || 0).toFixed(1) + " seconds") + (st && A.sure[p[1]] ? ", out on " + TY[st.c] : "") + ".", p[1]); } });
      (d.rc || []).forEach(function (m) { var g = /(\d+ SECOND(?: TIME)? PENALTY|DRIVE THROUGH PENALTY|STOP.{0,4}GO PENALTY) FOR CAR (\d+)(?: \([A-Z]+\))?(?: - (.+?))?(?: \(|$)/.exec(m[4] || ""); if (g && !/SERVED/.test(m[4]) && A.dm[+g[2]]) { var q = A.pos[g[2]][Math.max(0, A.lapAt(m[0]) - 1)]; add(m[0], "pen", q && q <= 6 ? 2 : 1, g[1].replace(/ TIME/, "").toLowerCase().replace("second penalty", "seconds").replace(/^(\d+) seconds$/, "$1-second penalty") + " for " + N(+g[2]), g[3] ? g[3].charAt(0) + g[3].slice(1).toLowerCase() + "." : "", +g[2]); } });
      if (A.fl && A.fl.lap) add(A.fl.lap.st, "fl", 1, N(A.fl.n) + " sets the fastest lap", lapT(A.fl.lap.du) + " on lap " + A.fl.lap.n + ".", A.fl.n);
      var we = A.by[A.win] && A.by[A.win][A.total]; if (we) add(we.end, "flag", 3, N(A.win) + " wins", (A.finish[1] ? N(A.finish[1]) + " is second" + (A.margin != null ? ", " + f3(A.margin) + " behind" : "") + ", " + N(A.finish[2]) + " third." : ""), A.win);
    } else {
      var ph = function (i) { return A.sq + i; };
      A.tops.forEach(function (x, i) { var next = A.tops[i + 1], last = !next || next.ph !== x.ph, final = last && (!A.phases.length || x.ph === A.phases.length); add(x.t, final ? "flag" : "top", final ? 3 : last ? 2 : 1, final && x.n === A.win ? N(x.n) + (A.phases.length ? " takes pole" : " sets the best time") : N(x.n) + " goes fastest", lapT(x.du) + (x.by ? ", " + f3(x.by) + " quicker than the old best" : "") + (x.ph ? ", in " + ph(x.ph) : "") + ".", x.n); });
      A.phases.forEach(function (p, i) { add(p.a, "start", 2, ph(p.q) + " begins", i === 0 ? "All " + A.ids.length + " cars can go out." : "The " + A.finish.filter(function (n) { var o = A.outIn(n); return !o || o > i; }).length + " fastest go again. Times start from zero."); if (i < 2) { var ko = A.finish.filter(function (n) { return A.outIn(n) === i + 1; }); if (ko.length) add(p.b + 100, "out", 2, "Out in " + ph(p.q), ko.map(N).join(", ") + "."); } });
      if (!A.phases.length) add(d.start || 0, "start", 2, "Green light", "The pit lane opens.");
      (d.status || []).forEach(function (s) { add(s[1], s[0], 3, s[0] === "RED" ? "Red flag" : "Virtual safety car", "The session is stopped."); });
    }
    M.sort(function (a, b) { return a.t - b.t; }); return M;
  }

  /* What the data says: cards that open the matching chart. {k, tab, big, h, p, n:[drivers], t} */
  function insights(A, deep) {
    var d = A.d, N = A.name, C = [], add = function (o) { C.push(o); };
    if (d.note) return C;
    if (A.race) {
      var P = A.pace, w = A.win, pi = P.findIndex ? P.findIndex(function (p) { return p.n === w; }) : -1, c = A.climb[0], f = P[0];
      if (f && f.n !== w && A.res[f.n]) add({ tab: "pace", big: lapT(f.med), h: N(f.n) + " had the quickest typical lap", p: f3(P[Math.max(pi, 1)].med - f.med) + " better than " + N(pi > 0 ? w : P[1].n) + (pi > 0 ? ", who won" : "") + ". " + (A.res[f.n].out ? "He didn't finish." : "He came home " + ord(A.res[f.n].pos) + "."), n: [f.n, w] });
      else if (f && P[1]) add({ tab: "pace", big: f3(P[1].med - f.med) + "s", h: N(f.n) + " had the pace", p: "His typical lap was that much quicker than " + N(P[1].n) + "'s, the next best car on clean laps.", n: [f.n, P[1].n] });
      if (c && c.up >= 3) add({ tab: "positions", big: "+" + c.up, h: N(c.n) + "'s climb", p: "From " + ord(c.from) + " on the grid to " + ord(c.to) + " at the flag, the biggest gain in the race.", n: [c.n] });
      if (A.fight && A.fight.c >= 4) add({ tab: "gaps", big: A.fight.c + " laps", h: N(A.fight.y) + " and " + N(A.fight.x) + ", nose to tail", p: "Within a second of each other from lap " + A.fight.a + " to lap " + A.fight.b + ", for " + ord(A.fight.pos) + " place.", n: [A.fight.x, A.fight.y], lap: A.fight.a });
      var s = A.stops[0]; if (s) add({ tab: "stops", big: (A.hasStop ? s.stop.toFixed(1) : s.lane.toFixed(1)) + "s", h: "Fastest pit stop", p: (A.dm[s.n].t || "") + " " + (A.hasStop ? "had " + N(s.n) + " stationary for that long" : "got " + N(s.n) + " through the pit lane in that time") + " on lap " + s.lap + ".", n: [s.n], t: s.t });
      var ls = null; A.ids.filter(function (n) { return A.sure[n]; }).forEach(function (n) { A.stints[n].forEach(function (z) { if (z.c !== "U" && (!ls || z.laps > ls.laps)) ls = { n: n, laps: z.laps, c: z.c, a: z.a, b: z.b }; }); }); if (ls && A.ids.filter(function (n) { return A.sure[n] && A.stints[n].some(function (z) { return z.laps === ls.laps; }); }).length < 3 && A.ids.filter(function (n) { return !A.sure[n]; }).length < 8) add({ tab: "tyres", big: ls.laps + " laps", h: "One set of " + TY[ls.c], p: N(ls.n) + " made them last from lap " + ls.a + " to lap " + ls.b + ", the longest stint of the race.", n: [ls.n] });
      var tb = A.finish.map(function (n) { return [A.passBy[n] || 0, n]; }).sort(function (a, b) { return b[0] - a[0]; })[0]; if (tb && tb[0] >= 3) add({ tab: "passes", big: tb[0] + " passes", h: N(tb[1]) + " did the most overtaking", p: "All on track. Pit stops, safety cars and lap one are not counted.", n: [tb[1]] });
      if (deep && deep.champ) { var ch = deep.champ.filter(function (x) { return x[1] && x[2] && A.dm[x[0]]; }), up = ch.slice().sort(function (a, b) { return (b[1] - b[2]) - (a[1] - a[2]) || a[2] - b[2]; })[0], ld = ch.filter(function (x) { return x[2] === 1; })[0], old = ch.filter(function (x) { return x[1] === 1; })[0]; if (ld && old && ld[0] !== old[0]) add({ tab: "title", big: "P1", h: N(ld[0]) + " takes the title lead", p: "He goes past " + N(old[0]) + " in the championship, with " + ld[4] + " points.", n: [ld[0], old[0]] }); else if (up && up[1] - up[2] > 0 && up[2] <= 10) add({ tab: "title", big: "P" + up[1] + " → P" + up[2], h: N(up[0]) + " moves up the championship", p: "He leaves with " + up[4] + " points" + (up[4] - up[3] ? ", " + (up[4] - up[3]) + " of them from this race" : "") + ".", n: [up[0]] }); else if (ld) { var se = ch.filter(function (x) { return x[2] === 2; })[0]; if (se) { var nowG = ld[4] - se[4], wasG = ld[3] - ch.filter(function (x) { return x[0] !== ld[0]; }).sort(function (a, b) { return b[3] - a[3]; })[0][3]; add({ tab: "title", big: nowG + " points", h: N(ld[0]) + " leads the championship", p: (nowG > wasG ? "Up from " : nowG < wasG ? "Down from " : "Still ") + (nowG === wasG ? nowG : wasG) + " before this " + (d.type === "Sprint" ? "sprint" : "race") + ". " + N(se[0]) + " is second.", n: [ld[0], se[0]] }); } } }
    } else {
      var a = A.finish, b0 = A.best[a[0]], I = A.sect.filter(function (x) { return x.n === a[0]; })[0], q = A.phases.length;
      if (b0 && b0.t && A.best[a[1]] && A.best[a[1]].t) add({ tab: "gap", big: f3(A.best[a[1]].t - b0.t) + "s", h: q ? "The gap to pole" : "The gap at the top", p: "At this circuit's average speed that is about " + metres(A, A.best[a[1]].t - b0.t) + " on the road.", n: [a[0], a[1]] });
      var bestI = A.sect.filter(function (x) { return x.ideal; }).sort(function (x, y) { return x.ideal - y.ideal; })[0];
      if (bestI && b0 && b0.t) { if (bestI.n !== a[0] && bestI.ideal < b0.t - .0005) add({ tab: "sectors", big: lapT(bestI.ideal), h: N(bestI.n) + " had more in the car", p: "His three best sectors add up to a lap " + f3(b0.t - bestI.ideal) + " faster than " + N(a[0]) + "'s best. He never put them together.", n: [bestI.n, a[0]] }); else if (I && I.ideal && b0.t - I.ideal > .0005) add({ tab: "sectors", big: f3(b0.t - I.ideal) + "s", h: N(a[0]) + " left time on the table", p: "That is how much faster he would have gone with his three best sectors in one lap.", n: [a[0]] }); else if (I) add({ tab: "sectors", big: "3 / 3", h: "A perfect lap", p: N(a[0]) + " set all three of his best sectors on the same lap.", n: [a[0]] }); }
      if (q) [1, 2].forEach(function (ph) { var inn = a.filter(function (n) { var o = A.outIn(n); return A.res[n] && A.res[n].t[ph - 1] && (!o || o > ph); }).map(function (n) { return [A.res[n].t[ph - 1], n]; }).sort(function (x, y) { return x[0] - y[0]; }), ko = a.filter(function (n) { return A.outIn(n) === ph && A.res[n].t[ph - 1]; }).map(function (n) { return [A.res[n].t[ph - 1], n]; }).sort(function (x, y) { return x[0] - y[0]; }); if (inn.length && ko.length) { var l = inn[inn.length - 1], m = ko[0]; if (m[0] - l[0] >= 0) add({ tab: "gap", big: f3(m[0] - l[0]) + "s", h: N(m[1]) + " just missed " + A.sq + (ph + 1), p: N(l[1]) + " took the last place by that much.", n: [m[1], l[1]], _m: m[0] - l[0] }); } });
      if (A.runs[0]) { var r = A.runs[0]; add({ tab: "runs", big: lapT(r.avg), h: N(r.n) + "'s long run", p: "The quickest average over a run of " + r.laps + " laps on " + TY[r.c] + ", a hint of race pace.", n: [r.n] }); }
      var mx = A.ids.map(function (n) { return [(A.L[n] || []).length, n]; }).sort(function (x, y) { return y[0] - x[0]; })[0]; if (mx && !q) add({ tab: "progress", big: mx[0] + " laps", h: N(mx[1]) + " did the most driving", p: "More laps than anyone else in the session.", n: [mx[1]] });
      if (A.tops.length > 3) { var lt = A.tops.filter(function (x) { return !q || x.ph === q; }); if (lt.length > 1) add({ tab: "progress", big: lt.length + " times", h: "The top spot kept changing", p: "That is how often the best time " + (q ? "in " + A.sq + q : "of the session") + " was beaten. The last to do it was " + N(lt[lt.length - 1].n) + ".", n: lt.slice(-3).map(function (x) { return x.n; }).filter(function (x, i, z) { return z.indexOf(x) === i; }) }); }
    }
    var v = A.trap[0]; if (v) add({ tab: "speed", big: v.v + " km/h", h: "Top speed", p: N(v.n) + " was quickest through the speed trap, on lap " + v.lap + "." + (A.race ? "" : ""), n: [v.n], t: v.t - 20 });
    return C;
  }
  function metres(A, dt) { var tot = A.d.track && A.d.track.len; var L = A.len || tot || 5200, t = A.best[A.finish[0]].t, m = L / t * dt; return m < 1.5 ? Math.round(m * 100) + " centimetres" : m < 10 ? m.toFixed(1) + " metres" : Math.round(m) + " metres"; }

  function analyse(d, len) { var A = base(d); A.isNeutralRed = function (t) { return A.neutral.some(function (s) { return s[2] === "RED" && t >= s[0] - 5 && t <= s[1] + 5; }); }; if (len) A.len = len; if (A.race) race(A); else timed(A); common(A); return A; }
  return { analyse: analyse, headline: headline, moments: moments, insights: insights, lapT: lapT, ord: ord, num: num, TY: TY, med: med };
})();
