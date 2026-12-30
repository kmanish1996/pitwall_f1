/* The F1 reaction test, on /games/reaction-test (in the app) and /f1-reaction-test/ (its own page).
   PWReaction.mount(element) draws the game and the leaderboard; PWReaction.stop() cancels a go when the visitor leaves.
   Scores: /api/leaderboard (netlify/lib/leaderboard-core.mjs). The game also works when that can't be reached. */
(function () {
  "use strict";
  var API = "/api/leaderboard", URL_ = "https://pitwallf1.in/f1-reaction-test/", BOTTAS = 201, PCT_FROM = 100;
  var LS = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  var S = { st: "ready", timers: [], t0: 0, hold: 0, last: null, best: null, hist: [], ticket: null, board: null, res: null, claim: null, pic: null, n: 0, began: 0 }, el = null, live = false;
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); };
  var sec = function (ms) { return (ms / 1000).toFixed(3); };
  var $ = function (q) { return el.querySelector(q); };
  var track = function (p) { try { if (window.pwTrack) pwTrack(p); else if (window.goatcounter && goatcounter.count) goatcounter.count({ path: p, title: p, event: true }); } catch (e) {} };
  var nth = function (n) { var s = ["th", "st", "nd", "rd"], v = n % 100; return n.toLocaleString() + (s[(v - 20) % 10] || s[v] || s[0]); };
  var touch = window.matchMedia && matchMedia("(pointer:coarse)").matches;
  function pid() { var i = LS.get("pw_rx_id"); if (!/^[\w-]{16,64}$/.test(i || "")) { var a = new Uint8Array(16); crypto.getRandomValues(a); i = Array.prototype.map.call(a, function (b) { return ("0" + b.toString(16)).slice(-2); }).join(""); LS.set("pw_rx_id", i); } return i; }
  function post(b) { return fetch(API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b) }).then(function (r) { return r.json(); }); }

  var CSS = `
.rxg{--rr:#E10600;--gold:#FFC93C;--ink:#F4F6FA;--dim:#AEB7C8;--ln:rgba(255,255,255,.13);--fdx:"Saira Condensed","Arial Narrow",sans-serif;--fbx:"Barlow",system-ui,sans-serif;display:grid;grid-template-columns:minmax(0,1fr) 372px;gap:16px;align-items:start;margin-top:16px;color:var(--ink);font-family:var(--fbx)}
.rxg *{box-sizing:border-box}.rxg button,.rxg input{font-family:inherit}.rxg [hidden]{display:none!important}
.rxg-stage{position:relative;min-height:590px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;padding:26px 20px;border:1px solid var(--ln);border-radius:12px;background:radial-gradient(120% 90% at 50% 0%,#1b2130,#07090f 70%);text-align:center;outline:none;overflow:hidden;-webkit-tap-highlight-color:transparent}
.rxg-stage.run{cursor:pointer;user-select:none;-webkit-user-select:none;touch-action:none}.rxg-stage:focus-visible{box-shadow:0 0 0 3px var(--rr)}
.rxg-stage[data-s="go"]{background:#00C853;border-color:#00C853}
.rxg-l{display:flex;gap:clamp(7px,1.6vw,14px);padding:clamp(9px,1.6vw,14px);background:#05070a;border:1px solid #1d2230;border-radius:12px}
.rxg-l>div{display:grid;gap:clamp(6px,1.2vw,10px);padding:clamp(5px,1vw,8px);background:#0d1017;border-radius:8px}
.rxg-l i{display:block;width:clamp(34px,6.4vw,60px);aspect-ratio:1;border-radius:50%;background:#2a0b0b;box-shadow:inset 0 -4px 8px rgba(0,0,0,.6)}
.rxg-l .on i{background:radial-gradient(circle at 40% 35%,#ff6a5e,#e10600 55%,#8a0300);box-shadow:0 0 26px 4px rgba(225,6,0,.55)}
.rxg-stage[data-s="done"] .rxg-l,.rxg-stage[data-s="early"] .rxg-l{display:none}
.rxg-big{font:italic 900 clamp(64px,11vw,124px)/.9 var(--fdx);text-transform:uppercase;letter-spacing:-.005em}.rxg-sub{font-size:clamp(17px,2vw,21px);line-height:1.4;color:var(--dim);max-width:34ch}
.rxg-stage[data-s="arm"] .rxg-big{color:var(--gold)}.rxg-stage[data-s="go"] :is(.rxg-big,.rxg-sub){color:#04220F}.rxg-stage[data-s="go"] .rxg-sub{font-weight:700}
.rxg-how{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(3,1fr);gap:12px;width:min(760px,100%);text-align:left}
.rxg-how li{display:flex;flex-direction:column;gap:12px;background:rgba(255,255,255,.055);border-radius:10px;padding:14px 16px 16px}
.rxg-pic{height:46px;display:flex;align-items:center;gap:6px}.rxg-pic u{width:15px;height:15px;border-radius:50%;background:#E10600;box-shadow:0 0 9px rgba(225,6,0,.75)}.rxg-pic u.off{background:#39141a;box-shadow:none}
.rxg-pic .b{display:inline-block;background:var(--rr);color:#fff;font:800 16px/1 var(--fdx);letter-spacing:.08em;padding:9px 13px;border-radius:6px}.rxg-pic svg{width:42px;height:42px;fill:none;stroke:#00E676;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;margin-left:4px}
.rxg-how b{display:block;font:800 22px/1.1 var(--fdx);letter-spacing:.01em;color:#fff}.rxg-how span{display:block;margin-top:5px;font-size:15px;line-height:1.4;color:var(--dim)}
.rxg-b{min-height:52px;padding:10px 24px;border-radius:8px;border:1px solid rgba(255,255,255,.28);background:transparent;color:#fff;font:800 19px/1 var(--fdx)!important;letter-spacing:.05em;cursor:pointer;transition:background .15s,transform .1s}.rxg-b:hover{background:rgba(255,255,255,.1)}.rxg-b:active{transform:translateY(1px)}
.rxg-b.p{background:var(--rr);border-color:var(--rr)}.rxg-b.p:hover{background:#FF1E12}.rxg-b.start{min-height:72px;min-width:min(320px,100%);font-size:32px!important}
.rxg-b:focus-visible,.rxg-in:focus-visible{outline:3px solid #fff;outline-offset:2px}
.rxg-key{font-size:14px;color:var(--dim);margin-top:-8px}.rxg-key kbd{font:700 13px var(--fbx);padding:2px 8px;border:1px solid rgba(255,255,255,.35);border-radius:5px;color:#fff}
.rxg-res{display:grid;grid-template-columns:minmax(0,1fr);gap:14px;justify-items:center;width:min(560px,100%)}.rxg-time{font:italic 900 clamp(88px,14vw,150px)/.85 var(--fdx);font-variant-numeric:tabular-nums}.rxg-time small{font-size:.42em;margin-left:.08em}
.rxg-res h3{margin:0;font:800 clamp(28px,3.4vw,38px)/1.05 var(--fdx);color:#fff}.rxg-res p{margin:0;font-size:18px;line-height:1.45;color:#D5DBE6;max-width:42ch}.rxg-res p b{color:#fff}
.rxg-res.gold :is(.rxg-time,h3){color:var(--gold)}.rxg-res.quick .rxg-time{color:#2FE08A}.rxg-act{display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:6px}
.rxg-form{width:min(430px,100%);display:grid;grid-template-columns:minmax(0,1fr);gap:9px;background:rgba(255,201,60,.1);border:1px solid rgba(255,201,60,.5);border-radius:10px;padding:16px;text-align:left}.rxg-form label{font-weight:700;font-size:16px}
.rxg-row{display:flex;gap:8px}.rxg-in{flex:1 1 0;width:100%;min-width:0;height:52px;padding:0 14px;border-radius:8px;border:1px solid rgba(255,255,255,.35);background:#0A0D15;color:#fff;font-size:19px;font-weight:600}
.rxg-form small{font-size:13.5px;color:var(--dim);line-height:1.4}.rxg-err{color:#FF9A92;font-weight:600;font-size:14.5px}
.rxg-share{width:min(560px,100%);display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.rxg-share button{display:flex;align-items:center;gap:10px;min-height:52px;padding:8px 12px;border:1px solid var(--ln);border-radius:8px;background:rgba(255,255,255,.06);color:#fff;font-size:15.5px;font-weight:600;text-align:left;cursor:pointer}.rxg-share button:hover{border-color:rgba(255,255,255,.45)}
.rxg-share i{flex:none;width:28px;height:28px;border-radius:8px;display:grid;place-items:center}.rxg-share svg{width:18px;height:18px;fill:none;stroke:#fff;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.rxg-note{grid-column:1/-1;font-size:14.5px;color:#D5DBE6;text-align:center;min-height:1.4em}
.rxg-main{display:grid;gap:16px;min-width:0}.rxg-info{display:grid;grid-template-columns:1fr 1fr;gap:16px}
.rxg-card{background:#10141D;border:1px solid var(--ln);border-radius:12px;padding:18px 20px}.rxg-card h3{margin:0 0 10px;font:800 22px/1.1 var(--fdx);color:#fff}.rxg-card p{margin:0;font-size:15px;line-height:1.55;color:#C5CCD9}.rxg-card p+p{margin-top:8px;font-size:13.5px;color:var(--dim)}
.rxg-me{display:flex;gap:26px;margin-bottom:12px}.rxg-me b{display:block;font:800 30px/1 var(--fdx);font-variant-numeric:tabular-nums}.rxg-me span{font-size:13.5px;color:var(--dim)}
.rxg-hist{display:flex;flex-wrap:wrap;gap:6px;margin:0;padding:0;list-style:none}.rxg-hist li{flex:none;width:auto;padding:4px 10px;border-radius:6px;background:rgba(255,255,255,.07);font-size:14px;font-variant-numeric:tabular-nums}.rxg-hist .bad{color:#FF9A92}.rxg-hist .rxg-pb{color:#2FE08A}
.rxg-lb{padding:0;overflow:hidden}.rxg-lb header{display:flex;justify-content:space-between;align-items:baseline;gap:10px;padding:18px 20px 12px}.rxg-lb h3{margin:0;font-size:26px}.rxg-lb header{flex-wrap:wrap}.rxg-lb header p{flex:1 0 100%;display:flex;align-items:center;gap:7px;margin:0;font-size:15px;line-height:1.3;color:#D5DBE6}.rxg-lb header b{color:#FFB347;font-weight:700}.rxg-fire{width:20px;height:20px;flex:none;transform-origin:50% 90%;animation:rxgFire 1.1s ease-in-out infinite alternate}@keyframes rxgFire{0%{transform:scale(1) rotate(-2deg)}50%{transform:scale(1.05,1.12) rotate(2deg)}100%{transform:scale(.97,1.04) rotate(-1deg)}}
.rxg-lb ol{list-style:none;margin:0;padding:0 10px 12px}.rxg-lb li{display:grid;grid-template-columns:34px minmax(0,1fr) auto;gap:8px;align-items:center;min-height:38px;padding:4px 10px;border-radius:7px;font-size:16px}
.rxg-lb li+li{margin-top:2px}.rxg-lb li>i{font:800 17px var(--fdx);color:var(--dim)}.rxg-lb li>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}.rxg-lb li>b{font:700 18px var(--fdx);font-variant-numeric:tabular-nums;letter-spacing:.02em}
.rxg-lb .first{min-height:74px;margin-bottom:8px;color:#2B1D00;background:linear-gradient(110deg,#FFE28A,#F5B921 45%,#FFD95E 70%,#D99A0B);grid-template-columns:46px minmax(0,1fr) auto}.rxg-lb .first>i{color:#2B1D00}.rxg-lb .first svg{display:block;width:36px;height:36px;fill:#2B1D00}.rxg-lb .first>span{font:800 26px/1.1 var(--fdx)}.rxg-lb .first>b{font-size:30px;font-weight:900}
.rxg-lb .me:not(.first){background:rgba(225,6,0,.22);box-shadow:inset 0 0 0 1px rgba(255,80,70,.6)}.rxg-lb em{font:700 12px var(--fbx);padding:1px 7px;border-radius:4px;margin-left:7px;vertical-align:2px}.rxg-lb .you{background:#fff;color:#111}.rxg-lb .cpu{font-size:11px;padding:0 5px;border:1px solid rgba(255,255,255,.3);color:var(--dim)}.rxg-lb .first .cpu{border-color:rgba(43,29,0,.5);color:#2B1D00}
.rxg-lb .bot{min-height:32px;margin:3px 0;border-radius:0;border-block:1px dashed rgba(255,201,60,.45);color:var(--gold);font-size:14px}.rxg-lb .bot>b{font-size:16px}.rxg-lb .open{color:var(--dim);display:block;padding:10px;font-size:15px;line-height:1.5}
.rxg-bo{display:flex;align-items:center;gap:6px;text-align:left}.rxg-bo picture{line-height:0;flex:none}.rxg-bo img{display:block;width:150px;height:auto;transform-origin:50% 100%}.rxg-say{position:relative;margin-left:8px;max-width:190px;padding:11px 15px;border-radius:14px;background:#fff;color:#0A0C11;font:700 18px/1.25 var(--fbx)}.rxg-say::before{content:"";position:absolute;left:-10px;top:50%;margin-top:-8px;border:8px solid transparent;border-left:0;border-right:11px solid #fff}
.rxg-go{display:flex;align-items:center;justify-content:center;gap:14px 30px}.rxg-go .rxg-bo{flex:none}.rxg-go .rxg-say{width:170px;flex:none;box-sizing:border-box}.rxg-go .rxg-bo img{width:128px}.rxg-stage[data-s="arm"] .rxg-bo img,.rxg-stage[data-s="go"] .rxg-bo img{width:128px}.rxg-stage[data-s="go"] .rxg-say{background:#04220F;color:#fff}.rxg-stage[data-s="go"] .rxg-say::before{border-right-color:#04220F}
.rxg-res .rxg-bo{margin-bottom:-6px}.rxg-bo[data-k="beat"] img,.rxg-bo[data-k="same"] img{animation:rxgJump .5s cubic-bezier(.3,0,.4,1) 6 alternate}.rxg-bo[data-k="beat"] .rxg-say,.rxg-bo[data-k="same"] .rxg-say{background:#FFC93C}.rxg-bo[data-k="beat"] .rxg-say::before,.rxg-bo[data-k="same"] .rxg-say::before{border-right-color:#FFC93C}.rxg-bo[data-k="close"] img{animation:rxgNod .28s ease-in-out 6 alternate}.rxg-bo[data-k="early"] img{animation:rxgShake .13s linear 7 alternate}
@keyframes rxgJump{from{transform:none}to{transform:translateY(-20px) scale(1.04)}}@keyframes rxgNod{from{transform:rotate(-4deg)}to{transform:rotate(4deg)}}@keyframes rxgShake{from{transform:translateX(-4px)}to{transform:translateX(4px)}}
.rxg-cf{position:absolute;inset:0;overflow:hidden;pointer-events:none}.rxg-cf i{position:absolute;top:-16px;width:9px;height:14px;border-radius:2px;opacity:0;animation:rxgFall 2.5s linear forwards}@keyframes rxgFall{0%{opacity:1;transform:none}85%{opacity:1}100%{opacity:0;transform:translateY(720px) rotate(620deg)}}
@keyframes rxgIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}.rxg-res{animation:rxgIn .3s ease-out}
@media (prefers-reduced-motion:reduce){.rxg-res,.rxg-fire,.rxg-bo img{animation:none!important}}
@media (max-width:1020px){.rxg{grid-template-columns:minmax(0,1fr)}.rxg-main{display:contents}.rxg-lb{order:1}.rxg-info{order:2}}
@media (max-width:640px){.rxg-lb .first{grid-template-columns:36px minmax(0,1fr) auto}.rxg-lb .first svg{width:30px;height:30px}.rxg-lb .first>span{font-size:22px;white-space:normal}.rxg-lb .first>b{font-size:26px}.rxg-stage{min-height:min(620px,calc(100svh - 96px));padding:18px 12px;gap:15px;margin-inline:-8px}.rxg-how{grid-template-columns:1fr;gap:8px}.rxg-how li{flex-direction:row;align-items:center;gap:14px;padding:9px 13px}.rxg-pic{width:92px;height:36px;flex:none;gap:4px}.rxg-pic u{width:12px;height:12px}.rxg-pic svg{width:32px;height:32px;margin-left:0}.rxg-pic .off:nth-child(n+4){display:none}.rxg-how b{font-size:19px}.rxg-how span{font-size:14px;margin-top:2px}.rxg-key{display:none}.rxg-b.start{width:100%}.rxg-go{width:100%;gap:14px;flex-direction:column-reverse}.rxg-go .rxg-say{width:auto}.rxg-bo img{width:104px}.rxg-stage[data-s="arm"] .rxg-bo img,.rxg-stage[data-s="go"] .rxg-bo img{width:104px}.rxg-say{font-size:16px;padding:9px 13px}.rxg-info{grid-template-columns:1fr}.rxg-share{grid-template-columns:1fr 1fr}.rxg-res p{font-size:17px}.rxg-l i{width:clamp(34px,10.6vw,48px)}}`;
  var HAND = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M13 17V7.5a2.2 2.2 0 0 1 4.4 0V15l6 1.3a2.6 2.6 0 0 1 2 3l-1 5.2A4 4 0 0 1 20.5 28h-5a4 4 0 0 1-3.2-1.6L7.7 20a2 2 0 0 1 3-2.6z"/><path d="M8.5 9A6.8 6.8 0 0 1 22 9"/></svg>';
  var CUP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v2h3v3a4 4 0 0 1-4.1 4A5.2 5.2 0 0 1 13 14.9V17h3v3H8v-3h3v-2.1A5.2 5.2 0 0 1 7.1 12 4 4 0 0 1 3 8V5h3zm0 4H5v1a2 2 0 0 0 1.2 1.8zm12 0v2.8A2 2 0 0 0 19 8V7z"/></svg>';

  var FIRE = '<svg class="rxg-fire" viewBox="0 0 24 24" aria-hidden="true"><path fill="#FF5A1F" d="M12.5 1.5c.6 3.600 4.200 5.600 5.700 9.200 1.900 4.700-.900 11.300-6.200 11.300S4 17.600 4.600 13.300c.3-2.300 1.600-3.700 2.600-5.300.5 1.300 1.100 2 2 2.500.1-3.500 1-6.600 3.300-9z"/><path fill="#FFC93C" d="M12.300 11c.4 2 2.900 3.200 2.900 6.200 0 2.200-1.400 3.800-3.200 3.800s-3.300-1.400-3.300-3.500c0-1.500.8-2.500 1.500-3.300.3.700.7 1.100 1.200 1.300 0-1.700.2-3.200.9-4.500z"/></svg>';

  // Bottas in the box: cheers before and during a go, then reacts to the time. (A cartoon with our own words, not quotes.)
  var SAY = { ready: ["Come on! Beat my 0.201!", "Think you're quicker than me?", "Ready? Show me your start!"], arm: ["Come on!", "You got this!", "Wait for it…"], go: ["Go! Go! Go!"],
    beat: ["You beat me! Wow!", "Faster than me? Respect!", "0.201 is history. Well done!"], same: ["We're level! What a start!"], close: ["So close! One more go!", "Nearly had me there!", "Just behind me. Again!"],
    good: ["Quick hands! Keep going.", "Nice one. You're getting close."], ok: ["Good start. You've got more in you!", "Not bad! Now go again."], far: ["Don't give up. Go again!", "Shake it off. You can do this!", "Eyes on the last light. Try again!"],
    early: ["Easy! Wait for the lights."], miss: ["Hello? Tap when it goes green!"] };
  function pick(k) { var a = SAY[k], i = Math.floor(Math.random() * a.length); if (a.length > 1 && a[i] === S.said) i = (i + 1) % a.length; return (S.said = a[i]); }
  function bottas(k, say) { return '<div class="rxg-bo" data-k="' + k + '"><picture><source media="(prefers-reduced-motion:reduce)" srcset="/assets/drivers/bot-s.webp"><img src="/assets/drivers/bot.webp" alt="" width="150" height="150"></picture><span class="rxg-say">' + esc(say) + "</span></div>"; }
  function talk(k, t) { var b = $(".rxg-bo"); if (!b) return; b.dataset.k = k; b.querySelector(".rxg-say").textContent = t; }
  function grade(ms) { ms = Math.round(ms); return ms === BOTTAS ? "same" : ms < BOTTAS ? "beat" : ms < 230 ? "close" : ms < 260 ? "good" : ms < 330 ? "ok" : "far"; }
  function confetti() { if (matchMedia("(prefers-reduced-motion:reduce)").matches) return ""; var h = "", c = ["#FFC93C", "#E10600", "#2FE08A", "#4EA8FF", "#fff"]; for (var i = 0; i < 46; i++) h += '<i style="left:' + (Math.random() * 100).toFixed(1) + "%;background:" + c[i % 5] + ";animation-delay:" + (Math.random() * .9).toFixed(2) + "s;animation-duration:" + (1.8 + Math.random() * 1.6).toFixed(2) + 's"></i>'; return '<div class="rxg-cf" aria-hidden="true">' + h + "</div>"; }

  function draw() {
    el.innerHTML = '<div class="rxg"><div class="rxg-main"><div class="rxg-stage" tabindex="0" data-s="ready" aria-label="F1 reaction test"></div><div class="rxg-info"><section class="rxg-card" data-r="me"></section><section class="rxg-card"><h3>The time to beat: 0.201</h3><p>At the 2017 Austrian Grand Prix, Valtteri Bottas got away so fast that rivals called it a jump start. The FIA checked, found he had reacted in 0.201 seconds, and let his win stand.</p><p>His time ran until the car moved. Yours runs until your tap. Most people take about 0.25 seconds.</p></section></div></div><section class="rxg-card rxg-lb" aria-label="Leaderboard"></section></div>';
    var st = $(".rxg-stage"); st.addEventListener("click", click); ready(); mine(); boardDraw();
  }
  function lamps(n) { var h = ""; for (var i = 0; i < 5; i++) h += '<div class="' + (i < n ? "on" : "") + '"><i></i><i></i></div>'; return '<div class="rxg-l" aria-hidden="true">' + h + "</div>"; }
  function stage(s, h) { S.st = s; var st = $(".rxg-stage"); st.dataset.s = s; st.classList.toggle("run", s === "arm" || s === "go"); st.innerHTML = h; }
  function lit(n) { el.querySelectorAll(".rxg-l>div").forEach(function (c, i) { c.classList.toggle("on", i < n); }); }
  function ready() {
    stage("ready", lamps(0) + '<ol class="rxg-how"><li><div class="rxg-pic"><em class="b" style="font-style:normal">START</em></div><div><b>1. Press Start</b><span>Five red lights come on, one by one.</span></div></li>'
      + '<li><div class="rxg-pic"><u></u><u></u><u></u><u></u><u></u></div><div><b>2. Wait</b><span>Don\'t tap while the lights are red.</span></div></li>'
      + '<li><div class="rxg-pic"><u class="off"></u><u class="off"></u><u class="off"></u><u class="off"></u><u class="off"></u>' + HAND + '</div><div><b>3. Lights out? Tap!</b><span>Tap anywhere on the screen' + (touch ? "" : ", or press Space") + ", as fast as you can.</span></div></li></ol>"
      + '<div class="rxg-go">' + bottas("ready", pick("ready")) + '<button type="button" class="rxg-b p start" data-a="start">Start</button></div><div class="rxg-key">or press <kbd>Space</kbd></div>');
  }

  // ------------------------------------------------ one go
  function clear() { S.timers.forEach(clearTimeout); S.timers = []; }
  function start() {
    clear(); S.res = S.claim = S.pic = null; S.n++; S.began = performance.now(); var n = S.n;
    S.ticket = post({ a: "start" }).then(function (r) { return r.k || null; }).catch(function () { return null; });
    stage("arm", lamps(0) + '<div class="rxg-big" role="status">Wait</div><div class="rxg-sub">Don\'t tap yet. When all the red lights go out, tap anywhere.</div>' + bottas("arm", SAY.arm[0]));
    var st = $(".rxg-stage"), r = st.getBoundingClientRect(); var hd = document.querySelector("header,.strip"), top = 14 + (hd && /sticky|fixed/.test(getComputedStyle(hd).position) ? hd.offsetHeight + 24 : 0);
    if (r.top < top || r.bottom > innerHeight) scrollTo(0, scrollY + r.top - top); // the whole box, just below the menu
    for (var i = 1; i <= 5; i++) (function (i) { S.timers.push(setTimeout(function () { lit(i); if (i === 3) talk("arm", SAY.arm[1]); if (i === 5) { talk("arm", SAY.arm[2]); S.hold = 200 + Math.random() * 2800; S.timers.push(setTimeout(function () { requestAnimationFrame(function () { if (S.st !== "arm" || S.n !== n) return; go(); }); }, S.hold)); } }, i * 1000)); })(i);
  }
  function go() {
    lit(0); S.st = "go"; var st = $(".rxg-stage"); st.dataset.s = "go"; $(".rxg-big").textContent = "Tap now!"; $(".rxg-sub").textContent = "Lights out!"; talk("go", SAY.go[0]); S.t0 = performance.now();
    S.timers.push(setTimeout(function () { if (S.st === "go") foul("Did you miss it?", "The lights went out and the box turned green. That's when you tap, anywhere on the screen.", false); }, MAXWAIT));
  }
  var MAXWAIT = 3000;
  function foul(h, p, count) {
    clear(); if (count) { S.hist.unshift({ js: 1 }); S.hist = S.hist.slice(0, 8); mine(); }
    stage("early", '<div class="rxg-res">' + bottas(count ? "early" : "miss", pick(count ? "early" : "miss")) + '<div class="rxg-big" style="color:#FF5A4F">' + esc(h) + "</div><p>" + p + '</p><div class="rxg-act"><button type="button" class="rxg-b p" data-a="start">Try again</button></div></div>'); S.lock = performance.now() + 350;
  }
  function tap(at) {
    var now = at || performance.now();
    if (S.st === "arm") { if (now - S.began < 450) return; foul("Too early!", "You tapped while the lights were still on. Wait until <b>all five go out</b> and the box turns green, then tap.", true); return; }
    if (S.st !== "go") return;
    var ms = now - S.t0; clear();
    if (ms < 0) { foul("Too early!", "You tapped just before the lights went out. That's a jump start.", true); return; }
    var pb = S.best === null || ms < S.best; if (pb) { S.best = ms; LS.set("pw_rx_best", ms.toFixed(1)); }
    S.last = ms; S.hist.unshift({ ms: ms, pb: pb }); S.hist = S.hist.slice(0, 8); mine(); S.lock = performance.now() + 350; S.g = grade(ms); S.line = pick(S.g); S.party = S.g === "beat" || S.g === "same" ? confetti() : ""; result(pb); track("play/reaction-test");
    var n = S.n, hold = S.hold; S.ticket.then(function (k) { if (!k) throw 0; return post({ a: "result", k: k, id: pid(), ms: ms, hold: Math.round(hold) }); }).then(function (r) {
      if (r.error) throw 0; S.board = r.board; boardDraw(); if (S.n !== n || S.st !== "done") return; S.res = r; S.claim = r.claim || null; result(pb); }).catch(function () { if (S.n === n && S.st === "done") { S.res = { off: 1 }; result(pb); } });
  }
  function words(pb) { // [headline, text, class]
    var ms = Math.round(S.last), r = S.res, gap = Math.abs(ms - BOTTAS), beat = ms <= BOTTAS, vs = beat ? (gap < 0.5 ? "exactly as fast as" : "<b>" + sec(gap) + " seconds quicker</b> than") + " Bottas's famous start" : "<b>" + sec(gap) + " seconds</b> slower than Bottas's famous start", rank = "";
    if (r && r.players) {
      if (r.players >= PCT_FROM) rank = r.pct <= 50 ? "You're in the <b>top " + r.pct.toFixed(2) + "%</b> of everyone in the world who has taken this test (" + r.players.toLocaleString() + " people)." : "You're quicker than " + Math.max(0, 100 - r.pct).toFixed(0) + "% of the " + r.players.toLocaleString() + " people who have taken this test.";
      else if (r.players > 1) rank = "That's the <b>" + (r.rank === 1 ? "fastest" : nth(r.rank) + " fastest") + "</b> of the " + r.players + " people who have taken this test so far.";
    }
    if (r && r.pos === 1) return [beat ? "Number 1, and you beat Bottas!" : "You're number 1!", "The fastest reaction on the leaderboard, " + vs + ".", "gold"];
    if (r && r.pos) return [beat ? "Top 20, and you beat Bottas!" : "You're in the top 20!", "Your time is " + nth(r.pos) + " on the leaderboard, " + vs + ".", "gold"];
    if (beat) return ["That's amazing! You beat Bottas.", (gap < 0.5 ? "You matched" : "You were " + sec(gap) + " seconds quicker than") + " his famous 0.201. " + rank, "quick"];
    if (ms < 230) return ["F1 driver pace", "You're " + vs + ". " + rank, "quick"];
    if (ms < 260) return ["Quick!", "You're " + vs + ". " + rank, "quick"];
    if (ms < 330) return [pb ? "New personal best" : "Solid start", "You're " + vs + ". " + rank, ""];
    return ["Slow off the line", "You're " + vs + ". Watch the last light, and keep your finger close. " + rank, ""];
  }
  function result(pb) {
    var w = words(pb), form = S.claim ? '<form class="rxg-form" novalidate><label for="rxgName">Add your name to the leaderboard</label><div class="rxg-row"><input class="rxg-in" id="rxgName" name="nickname" maxlength="16" autocomplete="nickname" autocapitalize="words" spellcheck="false" enterkeyhint="done" placeholder="Your racing name" value="' + esc(LS.get("pw_rx_name") || "") + '"><button class="rxg-b p" type="submit">Save</button></div><div class="rxg-err" role="alert" hidden></div><small>Everyone can see it, so use a nickname, not your full name.</small></form>' : "";
    stage("done", S.party + '<div class="rxg-res ' + w[2] + '">' + bottas(S.g, S.line) + '<div class="rxg-time">' + sec(S.last) + "<small>s</small></div><h3>" + w[0] + '</h3><p aria-live="polite">' + w[1] + "</p>" + form + '<div class="rxg-act"><button type="button" class="rxg-b' + (S.claim ? "" : " p") + '" data-a="start">Try again</button><button type="button" class="rxg-b" data-a="share">Share</button></div><div data-r="share" class="rxg-share" hidden></div></div>');
    var f = $(".rxg-form"); if (f) f.addEventListener("submit", save);
  }
  var ERR = { name_short: "Use at least 2 letters.", name_long: "Use 16 letters or fewer.", name_chars: "Use letters, numbers, spaces and . _ - only.", name_private: "Leave out phone numbers and links.", name_blocked: "Please choose a different name.", name_taken: "That name is already on the list. Add a letter or number.", expired: "This took too long to save. Play again to get on the list.", beaten: "Someone just took the last place with a quicker time. Have another go!" };
  function save(e) {
    e.preventDefault(); var i = $(".rxg-in"), b = $(".rxg-form button"), er = $(".rxg-err"), n = S.n, name = i.value; b.disabled = true; er.hidden = true;
    post({ a: "name", claim: S.claim, name: name }).then(function (r) {
      if (S.n !== n || S.st !== "done") { if (r.board) { S.board = r.board; boardDraw(); } return; }
      if (r.error) { er.textContent = ERR[r.error] || "That didn't save. Please try again."; er.hidden = false; b.disabled = false; i.focus(); return; }
      LS.set("pw_rx_name", r.name); LS.set("pw_rx_row", r.name); S.board = r.board; S.claim = null; S.saved = r.pos; if (S.res) S.res.pos = r.pos; S.pic = null; track("leaderboard/saved"); boardDraw();
      var d = document.createElement("p"); d.innerHTML = "<b>Saved.</b> " + esc(r.name) + " is " + (r.pos === 1 ? "number 1" : nth(r.pos)) + " on the leaderboard. Dare your friends to beat it."; d.setAttribute("role", "status"); $(".rxg-form").replaceWith(d); share(true);
      var row = $(".rxg-lb .me"); if (row && innerWidth > 1020) row.scrollIntoView({ block: "nearest" });
    }).catch(function () { er.textContent = "No connection. Please try again."; er.hidden = false; b.disabled = false; });
  }

  // ------------------------------------------------ share
  var IC = { chat: '<path d="M4 20l1.3-4A8 8 0 1 1 8.3 18.8z"/>', cam: '<rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="12" r="3.7"/><path d="M16.8 7.3v.01"/>', people: '<circle cx="9" cy="8.5" r="3.3"/><path d="M3 19c.4-3.3 2.7-5 6-5s5.6 1.7 6 5M16 5.5a3.3 3.3 0 0 1 0 6M18 14.3c1.8.7 2.8 2.3 3 4.7"/>', x: '<path d="M5 5l14 14M19 5L5 19"/>', send: '<path d="M21 4L3 11l6 2.5L11.5 20z"/>', link: '<path d="M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>' };
  function text() { var p = S.saved && S.res && S.res.pos ? " I'm " + (S.saved === 1 ? "number 1" : nth(S.saved)) + " on the leaderboard." : ""; return (Math.round(S.last) < BOTTAS ? "I beat Bottas! My F1 start reaction: " + sec(S.last) + "s, quicker than his famous 0.201s." : "My F1 start reaction: " + sec(S.last) + "s. Bottas did 0.201s.") + p + " Can you beat me? 🏁"; }
  function share(on) {
    var b = $('[data-r="share"]'); if (!b) return; if (!on && !b.hidden) { b.hidden = true; return; } b.hidden = false;
    var it = [["wa", "WhatsApp", "#1FAF54", "chat"], ["ig", "Instagram", "#C13584", "cam"], ["fb", "Facebook", "#1877F2", "people"], ["x", "X", "#222831", "x"], ["tg", "Telegram", "#229ED9", "send"], ["cp", "Copy link", "#5A6478", "link"]];
    b.innerHTML = it.map(function (i) { return '<button type="button" data-k="' + i[0] + '"><i style="background:' + i[2] + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + IC[i[3]] + "</svg></i>" + i[1] + "</button>"; }).join("") + '<div class="rxg-note" role="status"></div>';
    if (!S.pic) S.pic = picture().catch(function () { return null; }); // drawn now, so the phone's share sheet can open straight from the tap
    S.pic.then(function (f) { S.file = f; });
  }
  function send(k) {
    var t = text(), full = t + " " + URL_, e = encodeURIComponent, note = $(".rxg-note"), open_ = function (u) { window.open(u, "_blank", "noopener"); };
    track("share/reaction-test/" + { wa: "whatsapp", ig: "instagram", fb: "facebook", x: "x", tg: "telegram", cp: "copy" }[k]);
    if (k === "wa") open_("https://wa.me/?text=" + e(full)); if (k === "fb") open_("https://www.facebook.com/sharer/sharer.php?u=" + e(URL_)); if (k === "x") open_("https://x.com/intent/post?text=" + e(t) + "&url=" + e(URL_)); if (k === "tg") open_("https://t.me/share/url?url=" + e(URL_) + "&text=" + e(t));
    if (k === "cp") (navigator.clipboard ? navigator.clipboard.writeText(full) : Promise.reject()).then(function () { note.textContent = "Copied. Paste it anywhere."; }).catch(function () { prompt("Copy this:", full); });
    if (k === "ig") { var f = S.file; if (!f) { note.textContent = "Drawing your picture. Tap Instagram again in a second."; return; }
      if (touch && navigator.canShare && navigator.canShare({ files: [f] })) { note.textContent = "Choose Instagram, then Story."; navigator.share({ files: [f] }).catch(function () {}); return; }
      var a = document.createElement("a"), u = URL.createObjectURL(f); a.href = u; a.download = f.name; a.click(); setTimeout(function () { URL.revokeObjectURL(u); }, 5000); note.textContent = "Picture saved. Add it to your Instagram story."; }
  }
  async function picture() { // 1080 x 1920, made for a story
    var W = 1080, H = 1920, c = document.createElement("canvas"); c.width = W; c.height = H; var g = c.getContext("2d"), D = '"Saira Condensed","Arial Narrow",sans-serif', B = "Barlow,sans-serif", ms = S.last, pos = S.res && S.res.pos ? S.saved || S.res.pos : 0, gold = pos > 0, col = gold ? "#FFC93C" : ms <= 260 ? "#2FE08A" : "#FFFFFF";
    await Promise.all(["900 100px " + D, "800 40px " + D, "500 40px Barlow", "700 40px Barlow"].map(function (f) { return document.fonts.load(f).catch(function () {}); }));
    var q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, "#1A0709"); q.addColorStop(0.4, "#0A0D15"); q.addColorStop(1, "#07090F"); g.fillStyle = q; g.fillRect(0, 0, W, H);
    var fit = function (s, f, max) { g.font = f; var w = g.measureText(s).width; return w > max ? f.replace(/(\d+)px/, function (_, n) { return Math.floor(n * max / w) + "px"; }) : f; };
    var T = function (s, x, y, f, k, sk) { g.save(); g.translate(x, y); if (sk) g.transform(1, 0, -0.17, 1, 0, 0); g.font = fit(s, f, 900); g.fillStyle = k; g.textAlign = "center"; g.fillText(s, 0, 0); g.restore(); };
    for (var i = 0; i < 5; i++) for (var j = 0; j < 2; j++) { g.beginPath(); g.arc(W / 2 + (i - 2) * 158, 400 + j * 150, 62, 0, 7); g.fillStyle = "#3A1014"; g.fill(); g.lineWidth = 8; g.strokeStyle = "#151A26"; g.stroke(); }
    T("MY F1 REACTION TIME", W / 2, 760, "800 64px " + D, "#C9D1DF"); T(sec(ms), W / 2 - 22, 1060, "900 360px " + D, col, 1); T("SECONDS", W / 2, 1140, "800 54px " + D, "#C9D1DF");
    var l = pos === 1 ? "NUMBER 1 ON THE LEADERBOARD" : pos ? "NO. " + pos + " ON THE LEADERBOARD" : ms <= BOTTAS ? "QUICKER THAN BOTTAS" : S.res && S.res.players >= PCT_FROM && S.res.pct <= 50 ? "TOP " + S.res.pct.toFixed(2) + "% IN THE WORLD*" : sec(ms - BOTTAS) + " OFF BOTTAS";
    var lf = fit(l, "900 74px " + D, 820); g.font = lf; var w = g.measureText(l).width + 90; g.fillStyle = gold ? "#FFC93C" : "#E10600"; g.beginPath(); g.roundRect((W - w) / 2, 1206, w, 122, 14); g.fill(); T(l, W / 2, 1292, lf, gold ? "#231800" : "#fff");
    if (/\*/.test(l)) T("*of everyone who has taken this test", W / 2, 1372, "500 32px " + B, "#8E98AB"); else T("Bottas, Austria 2017: 0.201", W / 2, 1390, "500 40px " + B, "#C9D1DF");
    T("Can you beat me?", W / 2, 1530, "800 92px " + D, "#fff"); T("pitwallf1.in", W / 2, 1610, "700 52px " + B, "#FF4A3D");
    return new Promise(function (ok, no) { c.toBlob(function (b) { b ? ok(new File([b], "my-f1-reaction-time.jpg", { type: "image/jpeg" })) : no(); }, "image/jpeg", 0.92); });
  }

  // ------------------------------------------------ side panels
  function mine() {
    var ok = S.hist.filter(function (h) { return !h.js; }), av = ok.slice(0, 5).reduce(function (a, h) { return a + h.ms; }, 0) / Math.min(5, ok.length || 1);
    $('[data-r="me"]').innerHTML = '<h3>Your times</h3><div class="rxg-me"><div><b>' + (S.best === null ? "–" : sec(S.best)) + "</b><span>Your best</span></div><div><b>" + (ok.length ? sec(av) : "–") + '</b><span>Average of last 5</span></div></div><ul class="rxg-hist">' + (S.hist.length ? S.hist.map(function (h) { return h.js ? '<li class="bad">Too early</li>' : "<li" + (h.pb ? ' class="rxg-pb"' : "") + ">" + sec(h.ms) + "</li>"; }).join("") : '<li style="background:none;padding-left:0;color:#AEB7C8">Your goes will show up here.</li>') + "</ul>";
  }
  function boardDraw() {
    var b = S.board, h = $(".rxg-lb"), mineName = LS.get("pw_rx_row"), own = b && mineName && b.top.filter(function (r) { return r.name === mineName; })[0], rows = "", bot = false, B = '<li class="bot"><i></i><span>Bottas, Austria 2017</span><b>0.201</b></li>';
    if (!b) { h.innerHTML = "<header><h3>Top 20</h3></header><ol><li class=\"open\">" + (S.boardErr ? "The leaderboard can't be reached right now. You can still play." : "Loading the fastest times…") + "</li></ol>"; return; }
    if (own && S.best !== null && own.ms < S.best) { S.best = own.ms; LS.set("pw_rx_best", own.ms.toFixed(1)); mine(); } // the board knows a quicker go of yours
    b.top.forEach(function (r, i) { if (!bot && r.ms > BOTTAS) { rows += B; bot = true; } var me = mineName && r.name === mineName; rows += '<li class="' + (i ? "" : "first") + (me ? " me" : "") + '"><i>' + (i ? i + 1 : CUP) + "</i><span>" + esc(r.name) + (me ? '<em class="you">You</em>' : r.cpu ? '<em class="cpu">CPU</em>' : "") + "</span><b>" + sec(r.ms) + "</b></li>"; });
    if (!bot) rows += B; var left = 20 - b.top.length; if (left) rows += '<li class="open">' + (b.top.length ? left + (left === 1 ? " place is" : " places are") + " still open." : "Nobody is on the list yet. Play now and you could be number 1.") + "</li>";
    if (b.top.some(function (r) { return r.cpu; })) rows += '<li class="open">CPU rivals are computer drivers. Beat their times to take their places.</li>';
    // a true number: who finished a go in the last ten minutes, or everyone so far when it's quiet
    var hot = b.active > 1 ? "<b>" + b.active.toLocaleString() + " players</b> trying to beat " + sec(b.top[0] ? b.top[0].ms : BOTTAS) + " now" : b.players > 1 ? "<b>" + b.players.toLocaleString() + " players</b> have tried so far" : "";
    h.innerHTML = "<header><h3>Top 20</h3>" + (hot ? "<p>" + FIRE + "<span>" + hot + "</span></p>" : "") + "</header><ol>" + rows + "</ol>";
  }
  function refresh() { fetch(API, { cache: "no-store" }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (b) { if (!b || !b.top) throw 0; S.board = b; if (el) boardDraw(); }).catch(function () { S.boardErr = 1; if (el && !S.board) boardDraw(); }); }

  // ------------------------------------------------ input
  function click(e) { var a = e.target.closest("[data-a]"), k = e.target.closest("[data-k]"); if (k) { send(k.dataset.k); return; } if (!a || performance.now() < (S.lock || 0)) return; if (a.dataset.a === "start") start(); if (a.dataset.a === "share") share(); }
  var running = function () { return live && (S.st === "arm" || S.st === "go"); };
  document.addEventListener("pointerdown", function (e) { // while a go is on, the whole screen is the button
    if (!running() || e.button > 0) return; if (e.target.closest("a,button,input,select")) { stop(); return; }
    e.preventDefault(); var t = e.timeStamp, n = performance.now(); tap(t > n - 80 && t <= n ? t : n);
  }, { capture: true, passive: false });
  document.addEventListener("keydown", function (e) {
    if (!live || e.repeat || (e.key !== " " && e.key !== "Enter")) return;
    if (running()) { e.preventDefault(); var t = e.timeStamp, n = performance.now(); tap(t > n - 80 && t <= n ? t : n); return; }
    if (e.target.closest && e.target.closest("button,a,input,select,textarea,[contenteditable]")) return;
    if (performance.now() < (S.lock || 0) || S.claim) return; var r = $(".rxg-stage").getBoundingClientRect(); if (r.bottom < 80 || r.top > innerHeight - 80) return; e.preventDefault(); start();
  });
  document.addEventListener("visibilitychange", function () { if (document.hidden && running()) stop(); });
  setInterval(function () { if (live && !document.hidden && !running() && !S.claim) refresh(); }, 60000); // keeps the count and the list current
  function stop() { if (S.st === "arm" || S.st === "go") { clear(); ready(); } }

  window.PWReaction = {
    mount: function (e) { live = true; if (el === e && e.firstElementChild) { refresh(); return; } el = e; if (!document.getElementById("rxgCss")) { var s = document.createElement("style"); s.id = "rxgCss"; s.textContent = CSS; document.head.appendChild(s); } var b = parseFloat(LS.get("pw_rx_best")); S.best = b >= 0 ? b : null; draw(); refresh(); },
    stop: function () { if (el) stop(); live = false; }
  };
  var auto = document.querySelector("[data-reaction-test]"); if (auto) window.PWReaction.mount(auto);
})();
