/* Happy New Year 2027 from Pit Wall F1: fireworks and decorations that switch themselves off.
   Shown until the end of Thursday 7 January 2027 (India time); after that this script does nothing.
   Adds: a greeting banner with every driver on the grid, fireworks over the page (the first time you arrive, five red
   lights go on in the sky, then out, and 2027 is written in sparks), pennants and gold bulbs under the header, a party hat
   on the logo and a city skyline at the foot of the page. Tap the banner to launch your own rocket.
   Visitors can turn the fireworks off with the corner button; "reduce motion" gets a still version.
   Fireworks stay off the games and the 3D data journey. Preview any time with ?ny=1, hide with ?ny=0. */
(function () {
  "use strict";
  var END = Date.parse("2027-01-08T00:00:00+05:30");
  var q = location.search;
  if (/[?&]embed=/.test(q) || /[?&]ny=0\b/.test(q)) return;
  var forced = /[?&]ny=1\b/.test(q);
  if (Date.now() >= END && !forced) return;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var QUIET = /^\/(games|f1-reaction-test|learn-f1\/data-journey)(\/|$)/;
  var root = document.documentElement, dead = false, light = false;
  function get(s, k) { try { return s.getItem(k); } catch (e) { return null; } }
  function put(s, k, v) { try { s.setItem(k, v); } catch (e) {} }
  var L = window.localStorage, S = window.sessionStorage;
  var on = !reduce && get(L, "pw_ny_motion") !== "off";
  function add(tag, cls, html, to) { var e = document.createElement(tag); e.className = cls; if (html) e.innerHTML = html; (to || document.body).appendChild(e); return e; }
  var rand = function (a, b) { return a + Math.random() * (b - a); };

  /* ================= styles ================= */
  var CSS = "" +
    ".ny-cv{position:fixed;inset:0;width:100%;height:100%;z-index:48;pointer-events:none}" +
    ".ny-l{position:absolute;left:0;right:0;top:100%;height:46px;pointer-events:none;overflow:hidden;z-index:1;transition:opacity .25s}.ny-dn .ny-l{opacity:0}.ny-l svg{display:block}.ny-mo .ny-l .b{animation:nyTw 2.4s ease-in-out infinite;animation-delay:var(--d)}@keyframes nyTw{0%,55%,100%{opacity:1}78%{opacity:.3}}header.top{position:relative}" +
    ".brand{position:relative}.ny-hat{position:absolute;left:-7px;top:-15px;width:22px;transform:rotate(-24deg);pointer-events:none;z-index:2}.ny-hat svg{display:block}" +
    ".ny-b{position:relative;overflow:hidden;margin:32px 0 6px;border-radius:12px;color:#fff;background:radial-gradient(90% 130% at 0% 100%,#5A1138 0%,rgba(90,17,56,0) 62%),radial-gradient(80% 120% at 45% -10%,#27348F 0%,rgba(39,52,143,0) 65%),#0B1030;display:grid;grid-template-columns:minmax(0,1fr) 507px;align-items:center;box-shadow:0 18px 44px -22px rgba(0,0,0,.7);cursor:pointer;isolation:isolate;-webkit-tap-highlight-color:transparent}" +
    ".ny-b::after{content:\"\";position:absolute;inset:0;border-radius:inherit;border:1px solid rgba(255,201,60,.42);pointer-events:none}" +
    ".ny-t{padding:26px 30px 26px 34px}.ny-t h2{margin:0;font:italic 900 clamp(44px,5.2vw,74px)/.86 var(--f-display,'Saira Condensed',sans-serif);text-transform:uppercase;color:#fff;letter-spacing:-.01em}.ny-t h2 b{display:block;font-size:1.72em;line-height:.82;margin-top:.05em;color:#FFC93C}" +
    ".ny-t p{margin:16px 0 18px;font-size:17px;line-height:1.45;color:#DDE2F5;max-width:40ch}.ny-t p b{color:#fff}" +
    ".ny-a{display:flex;flex-wrap:wrap;gap:10px}.ny-a button{min-height:46px;padding:0 20px;border-radius:8px;border:0;font:800 17px/1 var(--f-display,'Saira Condensed',sans-serif);letter-spacing:.02em;cursor:pointer;background:#E10600;color:#fff;transition:transform .12s,background .15s}.ny-a button:hover{background:#F81D12}.ny-a button:active{transform:scale(.96)}.ny-a button+button{background:rgba(255,255,255,.1);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.5)}.ny-a button+button:hover{background:rgba(255,255,255,.2)}.ny-b button:focus-visible,.ny-sw:focus-visible{outline:3px solid #FFC93C;outline-offset:2px}" +
    ".ny-p{display:block;width:507px;max-width:none;height:380px;object-fit:cover;-webkit-mask:linear-gradient(90deg,transparent 0,#000 13%);mask:linear-gradient(90deg,transparent 0,#000 13%)}" +
    ".ny-x{position:absolute;right:10px;top:10px;width:36px;height:36px;border:0;border-radius:50%;background:rgba(6,9,26,.7);color:#fff;font:400 22px/1 sans-serif;cursor:pointer;z-index:2}" +
    "@media (max-width:980px){.ny-b{grid-template-columns:minmax(0,1fr);margin-top:36px}.ny-p{order:-1;width:100%;height:auto;aspect-ratio:4/3;-webkit-mask:linear-gradient(0deg,transparent 0,#000 13%);mask:linear-gradient(0deg,transparent 0,#000 13%)}.ny-t{padding:2px 20px 22px}.ny-t h2{font-size:clamp(40px,11.4vw,64px)}.ny-t h2 b{display:inline;font-size:1em}.ny-t p{margin:10px 0 16px;font-size:16px}.ny-a button{flex:1 1 auto;padding:0 14px}}" +
    ".ny-sw{position:fixed;left:14px;bottom:calc(14px + env(safe-area-inset-bottom,0px));z-index:50;display:inline-flex;align-items:center;gap:7px;border:1px solid rgba(255,255,255,.25);border-radius:999px;background:#151B45;color:#fff;font:600 13px/1 var(--f-body,Barlow,sans-serif);padding:9px 13px;cursor:pointer;opacity:.9}.ny-sw:hover{opacity:1}" +
    ".ny-f{display:block;height:150px;margin-top:26px;pointer-events:none;overflow:hidden}.ny-f svg{display:block;width:100%;height:100%}" +
    "@media (max-width:640px){.ny-f{height:104px}.ny-sw span{display:none}.ny-sw{padding:10px 11px}}" +
    "@media print{.ny-cv,.ny-l,.ny-b,.ny-sw,.ny-f,.ny-hat{display:none!important}}";

  /* ================= pennants, hat, skyline ================= */
  var HAT = '<svg viewBox="0 0 44 56" xmlns="http://www.w3.org/2000/svg"><path d="M22 9 L39 50 Q22 57 5 50Z" fill="#E10600"/><path d="M17.500 20 L29 26 L31.500 32 L14 24.500Z M11.500 34.500 L35 41 L37.500 47 L9 40.500Z" fill="#FFC93C"/><g stroke="#FFC93C" stroke-width="2.600" stroke-linecap="round"><path d="M22 9V1M22 9L15 3M22 9L29 3M22 9L13.500 9.500M22 9L30.500 9.500"/></g><circle cx="22" cy="9" r="4" fill="#fff"/></svg>';
  var line = null, lineW = 0;
  function drawLine() {
    if (!line) return; var W = line.clientWidth; if (!W || W === lineW) return; lineW = W;
    var n = Math.max(3, Math.round(W / (W < 600 ? 110 : 168))), span = W / n, sag = W < 600 ? 9 : 13, wire = "M0 1", out = "", k = 0, C = ["#E10600", "chq", "#FFC93C", "#fff", "#4EA8FF"];
    for (var i = 0; i < n; i++) {
      wire += " Q" + ((i + .5) * span).toFixed(1) + " " + (1 + sag * 2) + " " + ((i + 1) * span).toFixed(1) + " 1";
      var per = W < 600 ? 3 : 4;
      for (var j = 0; j < per; j++, k++) {
        var u = (j + .5) / per, x = (i + u) * span, y = 1 + sag * 4 * u * (1 - u), t = (u - .5) * -22, c = C[k % 5];
        out += '<g transform="translate(' + x.toFixed(1) + " " + y.toFixed(1) + ") rotate(" + t.toFixed(0) + ')">' + (c === "chq" ? '<path d="M-8 0H8L0 19Z" fill="#fff"/><path d="M-8 0H-2.700L-2.700 6H-5.500ZM2.700 0H8L5.500 6H2.700ZM-2.700 6H2.700V12H-2.700Z" fill="#0A0C11"/>' : '<path d="M-8 0H8L0 19Z" fill="' + c + '"/>') + "</g>";
        var v = (j + 1) / per; if (j < per - 1) { var bx = (i + v) * span, by = 1 + sag * 4 * v * (1 - v); out += '<g class="b" style="--d:-' + ((k * .71) % 2.4).toFixed(2) + 's"><circle cx="' + bx.toFixed(1) + '" cy="' + (by + 4).toFixed(1) + '" r="10" fill="url(#nyG)"/><circle cx="' + bx.toFixed(1) + '" cy="' + (by + 4).toFixed(1) + '" r="3.200" fill="#FFE39A"/></g>'; }
      }
    }
    line.innerHTML = '<svg width="' + W + '" height="46" aria-hidden="true"><defs><radialGradient id="nyG"><stop offset="0" stop-color="#FFC93C" stop-opacity=".75"/><stop offset="1" stop-color="#FFC93C" stop-opacity="0"/></radialGradient></defs><path d="' + wire + '" fill="none" stroke="#B98A2B" stroke-width="1.600"/>' + out + "</svg>";
  }
  function skyline() {
    var s = "", seed = 11, r = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    [["#1B2358", 52, 62, .5], ["#121840", 34, 52, 1]].forEach(function (L2, d) {
      for (var x = -10; x < 1610;) { var w = 30 + r() * 46, h = L2[1] + r() * L2[2], y = 150 - h; s += '<rect x="' + x.toFixed(0) + '" y="' + y.toFixed(0) + '" width="' + w.toFixed(0) + '" height="' + (h + 40).toFixed(0) + '" fill="' + L2[0] + '"/>'; if (r() > .8) s += '<path d="M' + (x + w / 2).toFixed(0) + " " + y.toFixed(0) + 'v-15" stroke="' + L2[0] + '" stroke-width="2.500"/>';
        for (var a = x + 6; a < x + w - 6; a += 9) for (var b = y + 8; b < 146; b += 11) if (r() > .62) s += '<rect x="' + a.toFixed(0) + '" y="' + b.toFixed(0) + '" width="4" height="5" fill="#FFD66B" opacity="' + (L2[3] * (.35 + r() * .6)).toFixed(2) + '"/>'; x += w + (d ? r() * 16 : 2); }
    });
    // the track under the lights
    s += '<path d="M0 150H1600V180H0Z" fill="#0B0E15"/><path d="M0 150H1600" stroke="#E10600" stroke-width="5" stroke-dasharray="26 26"/><path d="M26 150H1600" stroke="#F1F3F7" stroke-width="5" stroke-dasharray="26 26"/>';
    return '<svg viewBox="0 0 1600 180" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg">' + s + "</svg>";
  }

  /* ================= fireworks =================
     Rockets climb with a tail, then break into one of several real shapes: a peony (a ball), a ring, a willow (long gold
     drops), a palm, a crackle and a double. Sparks slow down in the air, fall and fade; short streaks make the trails. */
  var cv, cx, W = 0, H = 0, dpr = 1, P = [], R = [], F = [], raf = 0, last = 0, next = 0, began = 0, cap = 1500, slow = 16, quiet = false, quietT = 0, words = null, timers = [], veil = 0, veilTo = 0, lamps = 0, day = false, y0 = 0;
  var PAL = [["#FFC93C", "#FFF1C2"], ["#FF3B30", "#FFB0A8"], ["#4EA8FF", "#D6ECFF"], ["#2FE08A", "#D5FFE8"], ["#FF5FB0", "#FFD5EA"], ["#B07BFF", "#EADCFF"], ["#FF8C1A", "#FFE0BD"]], PALL = [["#D98E00", "#B06A00"], ["#E10600", "#A00400"], ["#1668D6", "#0B3F8C"], ["#0C9C57", "#086B3B"], ["#D3207E", "#8E0E52"], ["#7A3BE0", "#4B1A9C"], ["#E56A00", "#A34A00"]];
  function theme() { day = root.getAttribute("data-theme") === "light"; light = day && !veilTo && veil < .2; }
  function resize() { drawLine(); if (!cv) return; W = innerWidth; H = innerHeight; dpr = Math.min(1.5, window.devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr; cap = Math.max(900, Math.min(2600, W * H / 460)); }
  function spark(x, y, vx, vy, life, c, r, g, d, tw) { if (P.length < cap) P.push({ x: x, y: y, px: x, py: y, vx: vx, vy: vy, l: life, m: life, c: c, r: r, g: g, d: d, t: tw || 0 }); }
  function burst(x, y, size, kind, col) {
    var pal = light ? PALL : PAL, a = col == null ? pal[(Math.random() * pal.length) | 0] : pal[col], z = size * Math.min(1.12, W / 900 + .42), i, n, th, sp;
    kind = kind || ["peony", "peony", "ring", "willow", "palm", "crackle", "double"][(Math.random() * 7) | 0];
    F.push({ x: x, y: y, r: 170 * z, l: 1, c: a[0] });
    if (kind === "peony" || kind === "double" || kind === "crackle") {
      n = 118; var two = kind === "double" ? pal[(pal.indexOf(a) + 2) % pal.length] : a;
      for (i = 0; i < n; i++) { th = i * 2.39996; sp = Math.sqrt((i + .5) / n) * 440 * z * rand(.94, 1.06); spark(x, y, Math.cos(th) * sp, Math.sin(th) * sp, rand(1.3, 2.05), i % 4 ? a[0] : a[1], rand(1.9, 3.2), 62, 1.75, kind === "crackle" ? 1 : 0); }
      if (kind === "double") for (i = 0; i < 48; i++) { th = i * 2.39996; sp = Math.sqrt((i + .5) / 48) * 210 * z; spark(x, y, Math.cos(th) * sp, Math.sin(th) * sp, rand(1, 1.5), two[0], 2.6, 60, 1.6, 0); }
    } else if (kind === "ring") {
      var tilt = rand(.35, 1), rot = rand(0, 3.14); n = 60;
      for (i = 0; i < n; i++) { th = i / n * 6.283; var ex = Math.cos(th) * 380 * z, ey = Math.sin(th) * 380 * z * tilt; spark(x, y, ex * Math.cos(rot) - ey * Math.sin(rot), ex * Math.sin(rot) + ey * Math.cos(rot), rand(1.2, 1.5), a[0], 2.9, 46, 1.7, 0); }
      for (i = 0; i < 16; i++) { th = Math.random() * 6.283; sp = rand(20, 110) * z; spark(x, y, Math.cos(th) * sp, Math.sin(th) * sp, 1, a[1], 1.7, 50, 1.6, 1); }
    } else if (kind === "willow") {
      var gold = light ? PALL[0] : PAL[0]; n = 104;
      for (i = 0; i < n; i++) { th = i * 2.39996; sp = Math.sqrt((i + .5) / n) * 350 * z; spark(x, y, Math.cos(th) * sp, Math.sin(th) * sp - 40, rand(2.1, 3.2), i % 3 ? gold[0] : gold[1], rand(1.6, 2.6), 74, 1.25, i % 2); }
    } else for (i = 0; i < 11; i++) { th = -1.57 + (i - 5) * .5 + rand(-.1, .1); for (n = 0; n < 8; n++) { sp = (190 + n * 36) * z; spark(x, y, Math.cos(th) * sp, Math.sin(th) * sp, rand(1.3, 1.8), n > 5 ? a[1] : a[0], 3 - n * .15, 105, 1.5, 0); } }
  }
  function rocket(x, y, size, kind, col, from) { var fy = from == null ? H + 8 : from, t = Math.max(.45, Math.min(1.15, Math.sqrt(Math.max(60, fy - y)) / 24)); R.push({ x: x + rand(-40, 40), y: fy, tx: x, ty: y, sx: x + rand(-46, 46), sy: fy, t: 0, d: t, s: size, k: kind, c: col }); }
  function step(dt) {
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
    if (veil !== veilTo) { veil += Math.max(-dt * 1.3, Math.min(dt * 2.6, veilTo - veil)); if (!veilTo && veil < .02) veil = 0; theme(); }
    if (veil) { cx.globalAlpha = 1; cx.fillStyle = "rgba(4,6,18," + veil.toFixed(3) + ")"; cx.fillRect(0, 0, W, H); }
    cx.globalCompositeOperation = light ? "source-over" : "lighter"; cx.lineCap = "round"; var i, p, k;
    for (i = F.length - 1; i >= 0; i--) { p = F[i]; p.l -= dt * 4.2; if (p.l <= 0) { F.splice(i, 1); continue; } var rad = p.r * (1.5 - p.l * .5), gr = cx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad); cx.globalAlpha = p.l * (light ? .22 : .55); gr.addColorStop(0, light ? p.c : "#fff"); gr.addColorStop(.3, p.c); gr.addColorStop(1, "rgba(0,0,0,0)"); if (light) { gr = cx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad); gr.addColorStop(0, p.c); gr.addColorStop(1, "rgba(255,255,255,0)"); } cx.fillStyle = gr; cx.beginPath(); cx.arc(p.x, p.y, rad, 0, 6.283); cx.fill(); }
    for (i = R.length - 1; i >= 0; i--) {
      p = R[i]; p.t += dt / p.d; if (p.t >= 1) { R.splice(i, 1); burst(p.tx, p.ty, p.s, p.k, p.c); continue; }
      k = 1 - Math.pow(1 - p.t, 2.2); var ox = p.x, oy = p.y; p.x = p.sx + (p.tx - p.sx) * k; p.y = p.sy + (p.ty - p.sy) * k;
      cx.globalAlpha = 1; cx.strokeStyle = light ? "#C77A00" : "#FFE7AE"; cx.lineWidth = 2.6; cx.beginPath(); cx.moveTo(ox, oy); cx.lineTo(p.x, p.y); cx.stroke();
      spark(p.x, p.y, rand(-16, 16), rand(20, 70), rand(.25, .5), light ? "#D98E00" : "#FFC46B", 1.3, 40, 1, 0);
    }
    for (i = P.length - 1; i >= 0; i--) {
      p = P[i]; p.l -= dt; if (p.l <= 0) { P[i] = P[P.length - 1]; P.pop(); continue; }
      k = Math.exp(-p.d * dt); p.vx *= k; p.vy = p.vy * k + p.g * dt; p.px += (p.x - p.px) * Math.min(1, dt * 11); p.py += (p.y - p.py) * Math.min(1, dt * 11); p.x += p.vx * dt; p.y += p.vy * dt;
      var f = p.l / p.m, al = f > .55 ? 1 : f / .55; if (p.t && f < .6) al *= Math.random() < .5 ? .15 : 1; cx.globalAlpha = al; cx.strokeStyle = p.c; cx.lineWidth = p.r * (.55 + f * .6); cx.beginPath(); cx.moveTo(p.px, p.py); cx.lineTo(p.x + .01, p.y); cx.stroke();
    }
    if (lamps) drawLamps();
    if (words) sparkWords(dt);
    cx.globalAlpha = 1; cx.globalCompositeOperation = "source-over";
  }
  function drawLamps() { // the start lights, hung in the sky
    var gap = Math.min(150, W * .17), rad = gap * .3, y = H * (W < 700 ? .24 : .3);
    for (var i = 0; i < 5; i++) {
      var x = W / 2 + (i - 2) * gap, lit = i < lamps; cx.globalCompositeOperation = "source-over"; cx.globalAlpha = 1; cx.fillStyle = "#0B0D14"; cx.beginPath(); cx.arc(x, y, rad * 1.18, 0, 6.283); cx.fill(); cx.fillStyle = lit ? "#FF2416" : "#3A0F0C"; cx.beginPath(); cx.arc(x, y, rad, 0, 6.283); cx.fill();
      if (lit) { cx.globalCompositeOperation = "lighter"; var g = cx.createRadialGradient(x, y, rad * .2, x, y, rad * 3); g.addColorStop(0, "rgba(255,90,60,.85)"); g.addColorStop(.35, "rgba(255,30,15,.38)"); g.addColorStop(1, "rgba(255,0,0,0)"); cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, rad * 3, 0, 6.283); cx.fill(); }
    }
    cx.globalCompositeOperation = "lighter";
  }
  /* 2027, written in sparks: each one flies from the middle to its place in a number, holds, then falls */
  function write(txt, y) {
    var c = document.createElement("canvas"), g = c.getContext("2d"), fs = Math.min(230, W * .3), w; g.font = "italic 900 " + fs + "px 'Saira Condensed',Impact,sans-serif"; w = g.measureText(txt).width; c.width = w + 20; c.height = fs; g.font = "italic 900 " + fs + "px 'Saira Condensed',Impact,sans-serif"; g.textBaseline = "middle"; g.fillStyle = "#fff"; g.fillText(txt, 8, fs * .54);
    var d = g.getImageData(0, 0, c.width, c.height).data, gap = Math.max(4, Math.round(fs / 34)), A = [];
    for (var yy = 0; yy < c.height; yy += gap) for (var xx = 0; xx < c.width; xx += gap) if (d[(yy * c.width + xx) * 4 + 3] > 120) A.push({ x: W / 2 + rand(-20, 20), y: y, tx: W / 2 - w / 2 + xx + rand(-1, 1), ty: y - fs / 2 + yy + rand(-1, 1), o: rand(0, .22), s: rand(0, 6.28), v: 0 });
    words = { t: 0, a: A, r: gap * .36 };
  }
  function sparkWords(dt) {
    var w = words; w.t += dt; var t = w.t; if (t > 4.4) { words = null; return; }
    for (var i = 0; i < w.a.length; i++) {
      var p = w.a[i], k = Math.max(0, Math.min(1, (t - p.o) / .55)); k = 1 - Math.pow(1 - k, 3); var fall = Math.max(0, t - 3 - p.o * 2.4), x = p.x + (p.tx - p.x) * k + Math.cos(p.s) * fall * 26, y = p.y + (p.ty - p.y) * k + fall * fall * 90;
      cx.globalAlpha = Math.max(0, 1 - fall / 1.1) * (.72 + .28 * Math.sin(t * 13 + p.s * 5)); cx.fillStyle = light ? (i % 6 ? "#D98E00" : "#E10600") : i % 6 ? "#FFC93C" : "#FFF3CC"; cx.beginPath(); cx.arc(x, y, w.r * (i % 9 ? 1 : 1.7), 0, 6.283); cx.fill();
    }
  }
  function frame() {
    var t = performance.now(); raf = 0; if (dead || !on || document.hidden) { last = 0; return; }
    raf = requestAnimationFrame(frame);
    if (t > quietT) { quietT = t + 400; var nq = QUIET.test(location.pathname); if (nq !== quiet) { quiet = nq; if (quiet) wipe(); } }
    if (quiet) { last = 0; return; }
    var ms = last ? t - last : 16; last = t; if (ms < 250) { slow = slow * .95 + ms * .05; if (slow > 26) { cap = Math.max(260, cap * .85); slow = 16; } } // slower phones get fewer sparks
    if (t > next && !timers.length) { // now and then one goes up by itself, at the top of a page only: never over what someone is reading
      var top = scrollY < H * .7, age = (t - began) / 1000; next = t + rand(2600, 5200) + Math.min(6000, age * 60);
      if (top) rocket(rand(W * .08, W * .92), rand(H * .1, H * .42), rand(.62, 1), null, null);
    }
    if (P.length || R.length || F.length || words || lamps || veil !== veilTo || veil) { step(Math.min(.04, ms / 1000)); frame.dirty = 1; } else if (frame.dirty) { frame.dirty = 0; cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height); }
  }
  function kick() { if (on && !raf && !document.hidden && !dead && cv) { last = 0; raf = requestAnimationFrame(frame); } }
  function wipe() { timers.forEach(clearTimeout); timers = []; P = []; R = []; F = []; words = null; lamps = 0; veil = veilTo = 0; theme(); if (cx) { cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height); } }
  function later(ms, f) { timers.push(setTimeout(f, ms)); }
  function show() { // the page dims, five red lights go on, a breath, lights out: 2027
    if (!on || !cv) return; wipe(); veilTo = day ? .9 : .8; y0 = scrollY; theme(); lamps = .5; kick(); var yy = H * (W < 700 ? .27 : .32), n = 0;
    for (var i = 0; i < 5; i++) (function (i) { later(500 + i * 420, function () { lamps = i + 1; }); })(i);
    later(3300, function () { lamps = 0; write("2027", yy); burst(W * .5, yy, 1.3, "peony", 0); burst(W * .2, H * .2, 1, "peony", 1); burst(W * .8, H * .2, 1, "peony", 2); });
    [[3500, .1, .42], [3700, .9, .4], [4000, .28, .14], [4200, .72, .13], [4600, .5, .6], [4900, .14, .2], [5100, .86, .22], [5500, .36, .52], [5700, .66, .54], [6100, .5, .12], [6500, .2, .34], [6700, .8, .32], [7000, .5, .3]].forEach(function (a) { later(a[0], function () { rocket(W * a[1], H * a[2], rand(.9, 1.2), n++ % 3 === 1 ? "willow" : null, null); }); });
    later(8300, curtain);
  }
  function curtain() { timers.forEach(clearTimeout); timers = []; veilTo = 0; lamps = 0; began = performance.now(); next = began + 3000; kick(); }

  /* ================= banner ================= */
  var PIC = "/assets/home/new-year-2027";
  document.addEventListener("pw:home", function () { if (!dead && !document.querySelector(".ny-b") && document.getElementById("ny-style")) banner(); });
  function banner() {
    if (get(S, "pw_ny_closed") === "1") return;
    var main = document.querySelector("main"); if (!main || !main.querySelector(".hero") || QUIET.test(location.pathname)) return;
    var dn = new Date(), days = Math.max(0, Math.round((new Date(2027, 2, 14) - new Date(dn.getFullYear(), dn.getMonth(), dn.getDate())) / 864e5)), b = document.createElement("section"); b.className = "ny-b"; b.setAttribute("aria-label", "New Year greeting");
    b.innerHTML = '<div class="ny-t"><h2>Happy New Year <b>2027</b></h2><p><b>' + days + " days</b> until lights out in Bahrain. Everyone is back on zero points, and anyone can win it." + (reduce ? "" : " Tap anywhere here to launch a rocket.") + '</p><div class="ny-a">' + (reduce ? "" : '<button type="button" data-ny="show">Light the fireworks</button>') + '<button type="button" data-ny="wish">Send a New Year wish</button></div></div>' +
      '<img class="ny-p" src="' + PIC + '-960.webp" srcset="' + PIC + "-640.webp 640w," + PIC + '-960.webp 960w" sizes="(max-width:980px) 94vw, 507px" width="960" height="720" alt="All 22 Formula 1 drivers in party hats, cheering under a Happy New Year 2027 sign, drawn as cartoons"><button type="button" class="ny-x" aria-label="Close the New Year greeting">×</button>';
    var at = main.querySelector(".xm-slot") || main.querySelector(".hero"); at.parentNode.insertBefore(b, at); if (at.className === "xm-slot") at.remove(); root.classList.remove("xm-hold");
    b.addEventListener("click", function (e) {
      var t = e.target.closest("button"); if (!t) { if (!on || !cv) return; kick(); rocket(e.clientX, e.clientY, rand(.8, 1.1), null, null, Math.min(H, b.getBoundingClientRect().bottom + 30)); return; }
      if (t.className === "ny-x") { b.remove(); put(S, "pw_ny_closed", "1"); return; }
      if (t.getAttribute("data-ny") === "show") { if (!on) setOn(true); show(); } else wish(t);
      if (window.pwTrack) pwTrack("new-year/" + t.getAttribute("data-ny"));
    });
    fetchWish();
  }
  var card = null;
  function fetchWish() { if (!navigator.canShare) return; setTimeout(function () { fetch("/assets/share/happy-new-year-2027.jpg").then(function (r) { return r.ok ? r.blob() : null; }).then(function (x) { if (x) card = new File([x], "happy-new-year-2027.jpg", { type: "image/jpeg" }); }).catch(function () {}); }, 3500); }
  function wish(t) {
    var txt = "Happy New Year 2027! 🎆 See you at lights out.", url = location.origin + "/", old = t.textContent, say = function (x) { t.textContent = x; setTimeout(function () { t.textContent = old; }, 2400); };
    var bad = function (e) { if (!e || e.name !== "AbortError") say("Couldn't share that"); };
    if (card && navigator.canShare && navigator.canShare({ files: [card] })) navigator.share({ files: [card], text: txt + " " + url }).catch(bad);
    else if (navigator.share) navigator.share({ title: "Happy New Year 2027", text: txt, url: url }).catch(bad);
    else { var a = document.createElement("a"); a.href = "/assets/share/happy-new-year-2027.jpg"; a.download = "happy-new-year-2027.jpg"; a.click(); say("Card saved"); }
  }

  /* ================= switch ================= */
  function setOn(v) { on = v; put(L, "pw_ny_motion", v ? "on" : "off"); root.classList.toggle("ny-mo", v); label(); if (v) { began = performance.now(); next = began + 600; kick(); } else wipe(); }
  function label() { var s = document.querySelector(".ny-sw"); if (s) { s.innerHTML = '<i aria-hidden="true" style="font-style:normal">' + (on ? "🎆" : "🌙") + "</i><span>" + (on ? "Stop the fireworks" : "Start the fireworks") + "</span>"; s.setAttribute("aria-label", on ? "Stop the fireworks" : "Start the fireworks"); } }

  function build() {
    var st = add("style", "", "", document.head); st.id = "ny-style"; st.textContent = CSS;
    var hd = document.querySelector("header.strip,header.top"), br = document.querySelector(".brand");
    if (hd) { line = add("div", "ny-l", "", hd); line.setAttribute("aria-hidden", "true"); drawLine(); }
    if (br) add("span", "ny-hat", HAT, br).setAttribute("aria-hidden", "true");
    banner();
    var ft = add("div", "ny-f", skyline()), bs = getComputedStyle(document.body); ft.setAttribute("aria-hidden", "true"); ft.style.marginLeft = "-" + bs.paddingLeft; ft.style.marginRight = "-" + bs.paddingRight; ft.style.marginBottom = "-" + bs.paddingBottom;
    addEventListener("resize", resize); addEventListener("scroll", function () { root.classList.toggle("ny-dn", scrollY > 60); if (veilTo && Math.abs(scrollY - y0) > 60) { words = null; curtain(); } }, { passive: true }); if (reduce) return;
    cv = add("canvas", "ny-cv"); cv.setAttribute("aria-hidden", "true"); cx = cv.getContext("2d"); if (!cx) { cv = null; return; }
    var sw = add("button", "ny-sw"); sw.type = "button"; sw.addEventListener("click", function () { setOn(!on); }); label();
    theme(); new MutationObserver(theme).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    resize(); root.classList.toggle("ny-mo", on); began = performance.now(); next = began + 3500; document.addEventListener("visibilitychange", kick); kick();
    if (on && document.querySelector(".ny-b") && get(S, "pw_ny_seen") !== "1") { put(S, "pw_ny_seen", "1"); next = Infinity; var go = function () { setTimeout(function () { next = 0; show(); }, 900); }; if (document.readyState === "complete") go(); else addEventListener("load", go, { once: true }); }
    if (forced) window.__ny = { show: show, burst: burst, write: write, rocket: rocket, count: function () { return P.length; }, wipe: wipe };
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build); else build();

  // take everything down at the deadline if the page is still open
  var leftMs = END - Date.now();
  if (leftMs > 0 && leftMs < 2147483647) setTimeout(function () { dead = true; wipe(); var x = document.querySelectorAll(".ny-b,.ny-l,.ny-hat,.ny-f,.ny-cv,.ny-sw,#ny-style"); for (var i = 0; i < x.length; i++) x[i].remove(); root.classList.remove("ny-mo"); }, leftMs);
})();
