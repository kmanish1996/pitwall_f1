/* The Drivers section: tooltips, the views, and the share card. Pages are written by scripts/driver_pages.py and read without this file. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var track = function (p) { try { if (window.goatcounter && goatcounter.count) goatcounter.count({ path: p, title: p, event: true }); } catch (e) {} };
  var press = function (box, b) { $$("button", box).forEach(function (x) { x.setAttribute("aria-pressed", x === b); }); };
  var still = matchMedia("(prefers-reduced-motion:reduce)").matches;

  // ---- tooltips: data-t="Title|text"
  var tip = null, on = null;
  function show(el, x, y) {
    if (!tip) { tip = document.createElement("div"); tip.id = "dvTip"; document.body.append(tip); }
    if (on !== el) { on = el; var t = el.dataset.t.split("|"); tip.textContent = ""; var b = document.createElement("b"); b.textContent = t[0]; tip.append(b, t.slice(1).join("|")); }
    tip.hidden = false; var r = tip.getBoundingClientRect(); tip.style.left = Math.max(8, Math.min(innerWidth - r.width - 8, x - r.width / 2)) + "px"; tip.style.top = (y - r.height - 18 < 6 ? y + 22 : y - r.height - 18) + "px";
  }
  function hide() { if (tip) tip.hidden = true; on = null; }
  document.addEventListener("pointermove", function (e) { var t = e.target.closest && e.target.closest("[data-t]"); if (t) show(t, e.clientX, e.clientY); else if (on) hide(); });
  document.addEventListener("pointerdown", function (e) { var t = e.target.closest("[data-t]"); if (t) show(t, e.clientX, e.clientY); else hide(); });
  addEventListener("scroll", hide, { passive: true });

  // ---- one driver: everything / Grands Prix / sprints, and the driver picker
  var dv = $(".dv");
  if (dv) {
    $$(".dv-bar .dv-seg button").forEach(function (b) { b.addEventListener("click", function () { dv.dataset.v = b.dataset.v; press(b.parentNode, b); }); });
    $(".dv-nav select").addEventListener("change", function (e) { location.href = e.target.value; });
  }
  // ---- all drivers: by standings (the order in the page) or by team
  var all = $("#dkAll"), teams = $("#dkTeams");
  if (all) {
    var cards = $$(".dk", all), by = function (m, b) {
      var T = m === "teams"; press(b.parentNode, b); all.hidden = T; teams.hidden = !T;
      $$(".dk-team", teams).forEach(function (s) { s.hidden = false; var g = $(".dk-g", s); if (T) cards.forEach(function (c) { if (c.dataset.team === s.dataset.team) g.append(c); }); });
      if (!T) cards.forEach(function (c) { all.append(c); });
      history.replaceState(null, "", T ? "#teams" : location.pathname + location.search);
    };
    $$(".dk-h .dv-seg button").forEach(function (b) { b.addEventListener("click", function () { by(b.dataset.by, b); track("drivers/" + b.dataset.by); }); });
    if (location.hash === "#teams") by("teams", $('[data-by="teams"]'));
  }

  // ---- the share card. draw() is also used to film the videos (o.frame, o.k) so all three look the same.
  var D = '"Saira Condensed","Arial Narrow",sans-serif', B = "Barlow,system-ui,sans-serif", mix = function (h, k, z) { var a = [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); z = z || [7, 8, 12]; return "rgb(" + a.map(function (v, i) { return Math.round(v * k + z[i] * (1 - k)); }).join(",") + ")"; };
  var img = function (u) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = u; }); };
  function draw(g, W, H, d, m, o) {
    o = o || {}; var k = o.k === undefined ? 1 : o.k, year = o.year, story = H > 1500, ease = function (a) { a = Math.max(0, Math.min(1, a)); return 1 - Math.pow(1 - a, 3); };
    var q = g.createRadialGradient(W * .3, H * .22, 40, W * .4, H * .36, H * .85); q.addColorStop(0, d.c); q.addColorStop(.42, mix(d.c, .5)); q.addColorStop(1, "#07090F"); g.fillStyle = q; g.fillRect(0, 0, W, H);
    g.save(); g.globalAlpha = .07; g.strokeStyle = "#fff"; g.lineWidth = 3; for (var x = -H; x < W + H; x += 62) { g.beginPath(); g.moveTo(x, H); g.lineTo(x + H * .4, 0); g.stroke(); } g.restore();
    var T = function (s, x, y, f, c, al, max, sk) { g.save(); g.font = f; var w = g.measureText(s).width; if (max && w > max) { f = f.replace(/(\d+)px/, function (_, n) { return Math.floor(n * max / w) + "px"; }); g.font = f; } g.translate(x, y); if (sk) g.transform(1, 0, -.17, 1, 0, 0); g.textAlign = al || "left"; g.fillStyle = c; g.fillText(s, 0, 0); w = g.measureText(s).width; g.restore(); return w; };
    var X = 76, top = story ? 250 : 76, R = W - 76;
    g.save(); g.globalAlpha = .1; T(String(d.no), W + 20, top + 640, "900 760px " + D, "#fff", "right", 0, 1); g.restore();
    // names and place
    var champ = o.over && d.pos === 1, y = top;
    if (m.logo) { g.save(); g.beginPath(); g.roundRect(R - 74, y, 74, 74, 16); g.clip(); g.drawImage(m.logo, R - 74, y, 74, 74); g.restore(); T("PIT WALL F1", R - 90, y + 50, "900 40px " + D, "#fff", "right", 0, 1); }
    var tag = champ ? year + " WORLD CHAMPION" : year + " SEASON"; g.font = "800 34px " + D; var tw = g.measureText(tag).width + 40; g.fillStyle = champ ? "#FFC93C" : "rgba(5,7,11,.55)"; g.beginPath(); g.roundRect(X, y + 8, tw, 58, 9); g.fill(); T(tag, X + 20, y + 50, "800 34px " + D, champ ? "#231800" : "#fff");
    y += story ? 170 : 148; T(d.f.toUpperCase(), X, y - (/[À-ÿ]/.test(d.l) ? 20 : 0), "800 74px " + D, "#fff", "left", 0, 1); T(d.l.toUpperCase(), X, y + 128, "900 158px " + D, "#fff", "left", W - 2 * X, 1); T(d.t + "  ·  " + d.nat, story ? X : R, y + (story ? 188 : 194), "600 38px " + B, "rgba(255,255,255,.95)", story ? "left" : "right", story ? 900 : 440);
    // the driver
    var S = story ? 800 : 700, py = story ? 1392 : 1020; g.save(); g.shadowColor = "rgba(0,0,0,.5)"; g.shadowBlur = 40; g.shadowOffsetY = 14; var pic = o.frame || m.pic; g.drawImage(pic, story ? (W - S) / 2 : -14, py - S, S, S); g.restore();
    var place = "P" + d.pos; if (!story) { T(place, R, 760, "900 230px " + D, "#FFC93C", "right", 0, 1); T(d.pts + (d.pts === 1 ? " POINT" : " POINTS"), R, 830, "800 62px " + D, "#fff", "right"); }
    // the panel
    var ph = story ? 330 : 330, pt = py; g.fillStyle = "rgba(6,8,13,.9)"; g.fillRect(0, pt, W, story ? 330 : H - pt); g.fillStyle = d.c; g.fillRect(0, pt, W, 7);
    // three facts that say something about this driver: wins, podiums and poles where he has them
    var one = function (n, w, m) { return [n, n === 1 ? w : m || w + "s"]; }, F = [];
    if (d.w) F.push(one(d.w, "Win")); if (d.pod) F.push(one(d.pod, "Podium")); if (d.pol) F.push(one(d.pol, "Pole")); if (d.best && F.length < 3 && d.best > 1) F.push(["P" + d.best, "Best finish"]); if (d.pf && F.length < 3) F.push([d.pf, "In the points"]); if (F.length < 3) F.push(one(d.st, "Race"));
    F = F.slice(0, 3); var st = story ? [[place, "Standings"], [Math.round(d.pts * ease(k * 1.4)), d.pts === 1 ? "Point" : "Points"]].concat(F) : F;
    var cw = (W - 2 * X) / (story ? 5 : 6.2); st.forEach(function (s, i) { T(String(s[0]), X + i * cw, pt + 104, "900 88px " + D, i || !story ? "#fff" : "#FFC93C", "left", cw - 12, 1); T(s[1], X + i * cw, pt + 142, "600 28px " + B, "#C3CAD8", "left", cw - 8); });
    // points at every round
    var bx = story ? X : X + 3 * cw + 24, bw = R - bx, bh = 92, by = story ? pt + 270 : pt + 138, n = d.p.length, mx = Math.max.apply(0, d.p.concat([8])), w = bw / n;
    d.p.forEach(function (v, i) { var h = v ? v / mx * bh * ease(k * 2.2 - i / n) : 0; g.fillStyle = v ? mix(d.c, .8, [255, 255, 255]) : "rgba(255,255,255,.2)"; g.fillRect(bx + i * w, by - Math.max(4, h), w - 5, Math.max(4, h)); });
    T("Points at every race weekend", bx, by + (story ? 38 : 38), "600 26px " + B, "#C3CAD8");
    T("pitwallf1.in", story ? W / 2 : X, story ? 1800 : H - 62, "700 46px " + B, "#fff", story ? "center" : "left"); if (!story) T("Every F1 driver's season in charts", R, H - 62, "500 32px " + B, "#C3CAD8", "right", 560);
  }
  var fonts = function () { return Promise.all(["900 100px " + D, "800 40px " + D, "600 30px Barlow", "700 30px Barlow", "500 30px Barlow"].map(function (f) { return document.fonts.load(f).catch(function () {}); })); };
  var data = null, get = function () { return data || (data = fetch("/data/driver-cards.json").then(function (r) { return r.json(); })); };
  var mats = function (code) { return Promise.all([img("/assets/drivers/" + code.toLowerCase() + "-s.webp"), img("/assets/logo.svg").catch(function () { return null; }), fonts()]).then(function (a) { return { pic: a[0], logo: a[1] }; }); };
  window.PWCard = { draw: draw, get: get, mats: mats };

  var dl = null, C = {};
  function build() {
    dl = document.createElement("dialog"); dl.className = "sc"; dl.setAttribute("aria-labelledby", "scT");
    dl.innerHTML = '<div class="sc-in"><div class="sc-pic"><canvas></canvas><video muted loop playsinline hidden></video></div><div class="sc-tx"><h2 id="scT"></h2><div class="dv-seg" role="group" aria-label="Format"><button type="button" data-m="mp4">Video</button><button type="button" data-m="story">Story</button><button type="button" data-m="post">Post</button></div><p class="tp"></p><button type="button" class="sc-b p go"></button><button type="button" class="sc-b sv"></button><button type="button" class="sc-b cp">Copy link</button><p class="say" role="status"></p></div><button type="button" class="sc-x" aria-label="Close">×</button></div>';
    document.body.append(dl);
    dl.addEventListener("click", function (e) {
      if (e.target === dl || e.target.closest(".sc-x")) return dl.close(); var b = e.target.closest("[data-m]"); if (b) return mode(b.dataset.m);
      var say = function (t) { $(".say", dl).textContent = t; }, f = C.F[C.m], url = "https://pitwallf1.in/drivers/" + C.d.slug + "/", txt = C.d.f + " " + C.d.l + "'s " + C.y + " season: P" + C.d.pos + ", " + C.d.pts + (C.d.pts === 1 ? " point" : " points") + ".";
      if (e.target.closest(".sv") && f) { var a = document.createElement("a"), u = URL.createObjectURL(f); a.href = u; a.download = f.name; a.click(); setTimeout(function () { URL.revokeObjectURL(u); }, 8000); track("driver-card-download-" + C.m); say(/iP(hone|ad)/.test(navigator.userAgent) ? "Saved to Files. To put it in Photos, tap Share, then Save." : "Saved to your downloads."); }
      else if (e.target.closest(".go")) { var p = f && navigator.canShare && navigator.canShare({ files: [f] }) ? navigator.share({ files: [f], text: txt + " " + url }) : navigator.share ? navigator.share({ title: txt, text: txt, url: url }) : navigator.clipboard.writeText(url).then(function () { say("Link copied. Paste it to a friend."); return 1; }); track("driver-card-share-" + C.m); p.then(function (r) { if (r !== 1) say("Shared. Thank you!"); }).catch(function (x) { if (x.name !== "AbortError") say(url); }); }
      else if (e.target.closest(".cp")) navigator.clipboard.writeText(url).then(function () { say("Link copied. Paste it to a friend."); track("driver-card-copy"); }).catch(function () { say(url); });
    });
    dl.addEventListener("close", function () { $("video", dl).pause(); });
  }
  function ready() { var f = C.F[C.m], go = $(".go", dl); $(".sv", dl).disabled = !f; $(".sv", dl).textContent = C.m === "mp4" ? "Download video" : "Download picture"; go.textContent = !f ? "Getting it ready…" : navigator.canShare && navigator.canShare({ files: [f] }) ? "Share " + (C.m === "mp4" ? "video" : "picture") : "Share link"; go.disabled = !f; }
  function mode(m) {
    C.m = m; press($(".dv-seg", dl), $('[data-m="' + m + '"]', dl)); var c = $("canvas", dl), v = $("video", dl), n = C.n, name = C.d.slug + "-" + C.y; $(".say", dl).textContent = "";
    $(".tp", dl).textContent = { mp4: "He waves, the bars grow. Made for Instagram Stories, WhatsApp Status and Shorts.", story: "Tall picture for Stories and WhatsApp Status.", post: "Picture for Instagram posts, WhatsApp and X." }[m];
    v.hidden = m !== "mp4"; c.hidden = m === "mp4"; if (m === "mp4") { if (!still) v.play().catch(function () {}); else v.controls = true; } else v.pause();
    if (C.F[m]) { if (m !== "mp4") mats(C.code).then(function (a) { c.width = 1080; c.height = m === "story" ? 1920 : 1350; draw(c.getContext("2d"), 1080, c.height, C.d, a, { year: C.y, over: C.over }); }); return ready(); }
    if (m === "mp4") fetch("/assets/drivers/video/" + C.code.toLowerCase() + "-" + C.y + ".mp4").then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) { if (n !== C.n) return; C.F.mp4 = new File([b], name + ".mp4", { type: "video/mp4" }); v.src = URL.createObjectURL(b); if (C.m === "mp4") { if (!still) v.play().catch(function () {}); ready(); } }).catch(function () { if (n === C.n) mode("story"); });
    ready();
    if (m !== "mp4") paint(m, name, n);
    else ["story", "post"].forEach(function (k) { paint(k, name, n, 1); });
  }
  function paint(m, name, n, quiet) { // drawn in the browser, so the numbers are always today's
    mats(C.code).then(function (a) {
      if (n !== C.n) return; var c = quiet ? document.createElement("canvas") : $("canvas", dl); c.width = 1080; c.height = m === "story" ? 1920 : 1350; draw(c.getContext("2d"), 1080, c.height, C.d, a, { year: C.y, over: C.over });
      c.toBlob(function (b) { if (n !== C.n || !b) return; C.F[m] = new File([b], name + "-" + m + ".jpg", { type: "image/jpeg" }); if (C.m === m) { if (quiet) { var v = $("canvas", dl); v.width = c.width; v.height = c.height; v.getContext("2d").drawImage(c, 0, 0); } ready(); } }, "image/jpeg", .92);
    });
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-share]"); if (!b) return; e.preventDefault(); if (!dl) build();
    get().then(function (J) {
      var d = J.drivers[b.dataset.share]; if (!d) return; C = { code: b.dataset.share, d: d, y: J.year, over: J.over, F: {}, n: (C.n || 0) + 1 }; var v = $("video", dl); v.removeAttribute("src"); v.load();
      $("#scT", dl).textContent = d.f + " " + d.l; $('[data-m="mp4"]', dl).hidden = !d.vid; dl.showModal(); mode(d.vid ? "mp4" : "story"); track("driver-card-open");
    });
  });
})();
