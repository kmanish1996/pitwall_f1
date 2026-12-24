/* Race Travel (/travel): pick a race by budget and mood, then plan the trip on a boarding pass.
   Data: /data/travel.json (races, 2027 tickets). Pictures: scenes.js. Looks: travel.css.
   PWTravel.mount(element) is called by the app each time the section opens; ?race=monza opens one trip. */
(function () {
  "use strict";
  // 1 US dollar in each currency, late October 2026 (x-rates.com; EUR checked against poundsterlinglive). AED is pegged.
  var FX = { USD: 1, EUR: .8953, GBP: .7477, BRL: 5.419, CNY: 6.662, AUD: 1.4207, CAD: 1.3969, MXN: 18.81, INR: 95.17, AED: 3.6725 };
  var HOMES = [["in", "Delhi", "DEL", "INR", "en-IN", 28.56, 77.10, "India"], ["in-bom", "Mumbai", "BOM", "INR", "en-IN", 19.09, 72.87, "India"], ["in-blr", "Bengaluru", "BLR", "INR", "en-IN", 13.20, 77.71, "India"], ["in-maa", "Chennai", "MAA", "INR", "en-IN", 12.99, 80.17, "India"], ["in-hyd", "Hyderabad", "HYD", "INR", "en-IN", 17.24, 78.43, "India"], ["in-ccu", "Kolkata", "CCU", "INR", "en-IN", 22.65, 88.45, "India"],
    ["ae", "Dubai", "DXB", "AED", "en-AE", 25.25, 55.36, "UAE"], ["gb", "London", "LHR", "GBP", "en-GB", 51.47, -.45, "United Kingdom"], ["us", "New York", "JFK", "USD", "en-US", 40.64, -73.78, "United States"], ["au", "Sydney", "SYD", "AUD", "en-AU", -33.94, 151.18, "Australia"], ["ca", "Toronto", "YYZ", "CAD", "en-CA", 43.68, -79.63, "Canada"], ["de", "Frankfurt", "FRA", "EUR", "de-DE", 50.03, 8.57, "Germany"], ["fr", "Paris", "CDG", "EUR", "fr-FR", 49.01, 2.55, "France"], ["it", "Rome", "FCO", "EUR", "it-IT", 41.80, 12.25, "Italy"], ["br", "São Paulo", "GRU", "BRL", "pt-BR", -23.43, -46.47, "Brazil"], ["mx", "Mexico City", "MEX", "MXN", "es-MX", 19.44, -99.07, "Mexico"], ["cn", "Shanghai", "PVG", "CNY", "zh-CN", 31.14, 121.80, "China"]]
    .map(function (h) { return { id: h[0], hub: h[1], air: h[2], cur: h[3], loc: h[4], ll: [h[5], h[6]], land: h[7] }; });
  var HOTEL = [0, 120, 190, 300, 550], DAILY = [0, 45, 65, 90, 130], MULT = { budget: .55, mid: 1, premium: 2.2 }; // US$ a night / a day, by how expensive the city is (1-4)
  var STYLE = { save: { t: "ga", h: "budget", n: "keep it cheap" }, comfy: { t: "cheap", h: "mid", n: "be comfortable" }, treat: { t: "main", h: "premium", n: "treat myself" } };
  var TIER = { ga: "General admission", cheap: "Grandstand", main: "Main grandstand" };
  var MOODS = [["all", "All 24"], ["night", "Night races"], ["street", "City streets"], ["legend", "Legends"], ["party", "Big party"], ["nature", "Mountains and coast"], ["easy", "Easy to reach"], ["sprint", "Sprint weekends"], ["onsale", "On sale now"]];
  var SALE = { on: ["2027 tickets on sale", "on"], part: ["Some tickets sold out", "part"], out: ["First batches sold out", "out"], soon: ["2027 tickets not out yet", "soon"], wait: ["Join the waitlist", "soon"] };
  var PACK = [["Ear protection", "Foam plugs or ear defenders. Essential for kids."], ["Sun and rain kit", "Sunscreen, a hat and a rain jacket. Umbrellas block views and some stands ban them."], ["Comfortable shoes", "Expect 15,000 steps or more a day, often on grass or gravel."], ["Power bank", "Your tickets, maps and live timing are all on your phone."], ["The bag rules", "Many circuits limit bag size and ban glass, drones and large cameras."], ["The circuit's app", "For maps, gates, shuttle times and the schedule."], ["Live timing", "So you know what's happening beyond your corner."], ["A bank card", "Most circuits no longer take cash."], ["Refillable bottle", "Most circuits have free water points."], ["Your way out", "Leaving can take hours. Stay for the podium, the track walk or a concert."], ["A marker and a cap", "Or a flag. Anything a driver can sign."], ["Bookings you can cancel", "Hotels near popular races sell out months ahead, and plans change."]];
  var WEEK = [["Thu", "AUS", "Meet the drivers", "Many circuits hold signings and open the pit lane to fans. Places are limited, so check the circuit's app and get there early."], ["Fri", "GBR", "Walk it all", "The quietest day. Watch practice from a few different corners and find your favourite before the crowds arrive."], ["Sat", "MIA", "Qualifying", "The fastest laps of the weekend. Drivers often visit the Fan Zone stage afterwards."], ["Sun", "ABU", "Race day", "Get in early for the drivers' parade. At some tracks, including Monza, fans walk onto the track for the podium."]];
  var ICON = { seat: '<path d="M6 4v9h9l3 7M6 13l-1 7M6 9h7"/>', go: '<path d="M5 17V6a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v11zM5 11h14M8 20l1.5-3M16 20l-1.5-3M9 14h.01M15 14h.01"/>', tip: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>', warn: '<path d="M12 4l9 16H3zM12 10v4M12 17h.01"/>', chat: '<path d="M4 20l1.3-4A8 8 0 1 1 8.3 18.8z"/>', cal: '<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/>', plane: '<path d="M21 4l-7.5 7.5L4 9l-1.5 1.5 7 4-3 3H4L3 18.5l4 1.5 1.5 4 1-1v-2.5l3-3 4 7L18 23l-2.5-9.5L23 6c.8-.8.8-1.6.3-2.1S21.8 3.2 21 4z" transform="scale(.92) translate(0 -.5)"/>' };
  var ico = function (n) { return '<svg class="tx-i" viewBox="0 0 24 24" aria-hidden="true">' + ICON[n] + "</svg>"; };

  var D = null, R = [], el = null, home = null, S = { style: "comfy", mood: "all", sort: "date", budget: null, people: 2, nights: 3 }, trip = null, T = null, winTimer = 0, pushed = false, io = null;
  var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (q, r) { return (r || el).querySelector(q); }, $$ = function (q, r) { return Array.prototype.slice.call((r || el).querySelectorAll(q)); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); };
  var LS = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  var track = function (n) { try { if (window.pwTrack) pwTrack(n); } catch (e) {} };
  function round(v) { var st = v >= 100000 ? 1000 : v >= 10000 ? 100 : v >= 1000 ? 10 : v >= 100 ? 5 : 1; return Math.round(v / st) * st; }
  function money(usd) { var v = round(usd * FX[home.cur]); try { return new Intl.NumberFormat(home.loc, { style: "currency", currency: home.cur, maximumFractionDigits: 0 }).format(v); } catch (e) { return home.cur + " " + v.toLocaleString(); } }
  function km(a, b) { var r = Math.PI / 180, x = Math.pow(Math.sin((b[0] - a[0]) * r / 2), 2) + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.pow(Math.sin((b[1] - a[1]) * r / 2), 2); return 12742 * Math.asin(Math.sqrt(x)); }
  function fly(r) { var d = km(home.ll, r.ll); return d < 500 ? 120 : d < 3000 ? 60 + .11 * d : 300 + .065 * d; } // a planning guess for a return economy fare
  function tierOf(r, t) { return r[t] ? t : t === "main" && r.cheap ? "cheap" : t === "ga" && r.cheap ? "cheap" : null; }
  function cost(r, o) { var t = tierOf(r, o.tier), P = o.people, rooms = Math.ceil(P / 2); var c = { tickets: t ? r[t].usd * P : 0, flights: (o.fare != null ? o.fare / FX[home.cur] : fly(r)) * P, hotel: HOTEL[r.cost] * MULT[o.hotel] * o.nights * rooms, food: DAILY[r.cost] * (o.nights + 1) * P, tier: t }; c.total = c.tickets + c.flights + c.hotel + c.food; c.each = c.total / P; return c; }
  function each(r) { var s = STYLE[S.style]; return cost(r, { tier: s.t, hotel: s.h, people: 2, nights: 3 }).each; }
  function days(r) { return Math.ceil((new Date(r.from + "T00:00:00Z") - Date.now()) / 864e5); }

  // ------------------------------------------------ the page
  function shell() {
    var by = {}; HOMES.forEach(function (h) { (by[h.land] = by[h.land] || []).push(h); });
    $("[data-t=plan]").innerHTML = '<p class="tx-say">I\'m flying from <span class="tx-sel"><select id="txHome" aria-label="Your nearest city">' + Object.keys(by).map(function (l) { return by[l].length > 1 ? '<optgroup label="' + l + '">' + by[l].map(opt).join("") + "</optgroup>" : opt(by[l][0]); }).join("") + '</select></span>, I want to <span class="tx-sel"><select id="txStyle" aria-label="How you like to travel">' + Object.keys(STYLE).map(function (k) { return '<option value="' + k + '"' + (k === S.style ? " selected" : "") + ">" + STYLE[k].n + "</option>"; }).join("") + '</select></span>, and I can spend</p><div class="tx-bud"><output id="txBud" for="txRange"></output><input type="range" id="txRange" min="0" max="100" step="1" aria-label="Budget per person"><p class="tx-ans" id="txAns" role="status"></p></div><p class="tx-fine">Per person, for a ticket, return flight, three nights sharing a room, and food. These are estimates to help you choose, not quotes.</p>';
    $("[data-t=moods]").innerHTML = MOODS.map(function (m) { return '<button type="button" data-m="' + m[0] + '" aria-pressed="' + (m[0] === S.mood) + '">' + m[1] + "</button>"; }).join("");
    $("[data-t=wall]").innerHTML = R.map(card).join("");
    $("[data-t=week]").innerHTML = WEEK.map(function (w) { return '<li><div class="tx-port" data-scene="' + w[1] + '"></div><b class="tx-day">' + w[0] + "</b><div><h4>" + w[2] + "</h4><p>" + w[3] + "</p></div></li>"; }).join("");
    pack(); windows(); lazy(); update(); fitSel(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitSel); addEventListener("resize", fitSel);
    $("#txHome").onchange = function (e) { home = HOMES.find(function (h) { return h.id === e.target.value; }); LS.set("pw-home", home.id); S.budget = null; fitSel(); update(); track("travel/home/" + home.id); };
    $("#txStyle").onchange = function (e) { S.style = e.target.value; S.budget = null; save(); fitSel(); update(); };
    $("#txRange").oninput = function (e) { S.budget = scale(+e.target.value); update(true); }; $("#txRange").onchange = function () { track("travel/budget"); };
    $("[data-t=moods]").onclick = function (e) { var b = e.target.closest("[data-m]"); if (!b) return; S.mood = b.dataset.m; $$("[data-m]").forEach(function (x) { x.setAttribute("aria-pressed", x === b); }); update(); };
    $("#txSort").onchange = function (e) { S.sort = e.target.value; update(); };
    el.addEventListener("click", function (e) { var a = e.target.closest("[data-race]"); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); e.stopPropagation(); show(a.dataset.race, true); });
  }
  function opt(h) { return '<option value="' + h.id + '"' + (h === home ? " selected" : "") + ">" + (h.land === "India" ? h.hub : h.hub + ", " + h.land) + "</option>"; }
  function fitSel() { var c = fitSel.c || (fitSel.c = document.createElement("canvas").getContext("2d")); $$(".tx-sel select").forEach(function (s) { var g = getComputedStyle(s); c.font = g.fontWeight + " " + g.fontSize + " " + g.fontFamily; s.style.width = Math.ceil(c.measureText(s.options[s.selectedIndex].text).width + 32) + "px"; }); } // as wide as the chosen words
  function save() { LS.set("pw-trip", JSON.stringify({ style: S.style, people: S.people, nights: S.nights })); }
  function card(r) { var s = SALE[r.sale]; return '<li data-k="' + r.k + '"><a class="tx-card" href="/travel?race=' + r.id + '" data-race="' + r.id + '"><span class="tx-art" data-scene="' + r.k + '"><b class="tx-name">' + esc(r.name) + '</b><span class="tx-date">' + r.dates + "</span>" + (r.sprint ? '<i class="tx-spr">Sprint</i>' : "") + '</span><span class="tx-sub"><span class="tx-price"></span><span class="tx-sale" data-s="' + s[1] + '">' + s[0] + "</span></span></a></li>"; }
  function lazy() { // pictures are drawn as they come near the screen
    var draw = function (n) { n.insertAdjacentHTML("afterbegin", PWScene(n.dataset.scene)); n.removeAttribute("data-scene"); };
    var L = $$("[data-scene]"); if (!("IntersectionObserver" in window)) { L.forEach(draw); return; }
    if (io) io.disconnect(); io = new IntersectionObserver(function (E) { E.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); draw(e.target); } }); }, { rootMargin: "500px 0px" }); L.forEach(function (n) { io.observe(n); });
  }
  var lim = [0, 1]; function scale(v) { return lim[0] + (lim[1] - lim[0]) * Math.pow(v / 100, 1.35); } function unscale(b) { return 100 * Math.pow(Math.max(0, (b - lim[0]) / (lim[1] - lim[0])), 1 / 1.35); }
  function update(live) {
    var E = {}; R.forEach(function (r) { E[r.k] = each(r); }); var v = Object.keys(E).map(function (k) { return E[k]; }).sort(function (a, b) { return a - b; });
    lim = [v[0] * .9, v[23] * 1.02]; if (S.budget == null) S.budget = v[11] * 1.01;
    if (!live) $("#txRange").value = unscale(S.budget); $("#txRange").style.setProperty("--v", unscale(S.budget) + "%"); $("#txBud").textContent = money(S.budget);
    var ok = R.filter(function (r) { return E[r.k] <= S.budget; }), low = R.slice().sort(function (a, b) { return E[a.k] - E[b.k]; })[0];
    $("#txAns").innerHTML = ok.length ? "<b>" + ok.length + (ok.length === 1 ? " race" : " races") + "</b> in reach" + (ok.length < 24 ? "" : ". Pick any seat you like.") : "The lowest is <b>" + esc(low.name) + "</b>, at about " + money(E[low.k]) + ".";
    var shown = R.filter(function (r) { return S.mood === "all" || (S.mood === "sprint" ? r.sprint : S.mood === "onsale" ? r.sale === "on" || r.sale === "part" : r.moods.indexOf(S.mood) >= 0); });
    R.forEach(function (r) { var li = $('[data-k="' + r.k + '"]'), over = E[r.k] - S.budget; li.hidden = shown.indexOf(r) < 0; li.classList.toggle("far", over > 0); $(".tx-price", li).innerHTML = (r.cheap ? "About <b>" : "<b>") + money(E[r.k]) + "</b>" + (r.cheap ? "" : " plus ticket"); });
    if (!live) { var by = { date: function (a, b) { return a.rd - b.rd; }, cost: function (a, b) { return E[a.k] - E[b.k]; }, near: function (a, b) { return km(home.ll, a.ll) - km(home.ll, b.ll); } }[S.sort], w = $("[data-t=wall]"); R.slice().sort(by).forEach(function (r) { w.appendChild($('[data-k="' + r.k + '"]')); }); }
  }

  // ------------------------------------------------ the window seats
  var SEATS = ["JPN", "MON", "SGP", "ITA", "LVG"], spare = ["AUT", "TUR", "MIA", "BEL", "POR", "ABU", "HUN", "MEX", "AUS", "QAT"];
  function pane(k) { var r = R.find(function (x) { return x.k === k; }); return '<a href="/travel?race=' + r.id + '" data-race="' + r.id + '" aria-label="' + esc(r.gp) + ', ' + r.dates + '"><span class="tx-glass">' + PWScene(k) + '<i class="tx-shade"></i></span><span class="tx-seat">' + esc(r.name) + "</span></a>"; }
  function windows() {
    var w = $("[data-t=win]"); w.innerHTML = SEATS.map(function (k, i) { return '<div class="tx-win" style="--i:' + i + '">' + pane(k) + "</div>"; }).join(""); requestAnimationFrame(function () { setTimeout(function () { w.classList.add("open"); }, 60); });
    clearInterval(winTimer); if (still) return; var n = 0; winTimer = setInterval(function () { // every few seconds one shade closes and opens on another race
      if (!el || !el.offsetParent || document.hidden || trip || w.matches(":hover,:focus-within")) return; var P = $$(".tx-win", w), i = [1, 3, 0, 4, 2][n++ % 5], d = P[i]; d.classList.add("shut");
      setTimeout(function () { var old = SEATS[i], k = spare.shift(); spare.push(old); SEATS[i] = k; d.innerHTML = pane(k); void d.offsetWidth; d.classList.remove("shut"); }, 750); }, 4800);
  }

  // ------------------------------------------------ one trip
  function show(id, push) {
    var r = R.find(function (x) { return x.id === id; }); if (!r) return; var first = !trip; trip = r; var s = STYLE[S.style];
    T = { tier: tierOf(r, s.t), hotel: s.h, people: S.people, nights: S.nights, fare: null };
    if (push) { history[first ? "pushState" : "replaceState"](null, "", "/travel?race=" + r.id); if (first) pushed = true; } track("travel/race/" + r.id);
    var i = R.indexOf(r), prev = R[(i + 23) % 24], next = R[(i + 1) % 24], n = days(r), dl = $("dialog") || el.appendChild(document.createElement("dialog"));
    dl.className = "tx-trip"; dl.setAttribute("aria-labelledby", "txTitle");
    dl.innerHTML = '<div class="tx-topbar"><button type="button" class="tx-x" aria-label="Close">✕</button></div><div class="tx-top">' + PWScene(r.k) + '<div class="tx-arr"><button type="button" data-go="' + prev.id + '" aria-label="Previous race: ' + esc(prev.name) + '">←</button><button type="button" data-go="' + next.id + '" aria-label="Next race: ' + esc(next.name) + '">→</button></div><div class="tx-head"><h2 id="txTitle" tabindex="-1" autofocus>' + esc(r.name) + "</h2><p><b>" + esc(r.gp) + "</b> · " + r.dates + " 2027" + (n > 0 ? " · in " + n + " days" : "") + '</p></div></div><div class="tx-body"><div class="tx-tell"><p class="tx-why">' + esc(r.why) + '</p><ul class="tx-tags">' + (r.sprint ? "<li>Sprint weekend: two races</li>" : "") + (r.moods.indexOf("night") >= 0 ? "<li>Night race</li>" : "") + (r.moods.indexOf("new") >= 0 ? "<li>Back after six years</li>" : "") + "</ul>"
      + '<dl class="tx-dl"><div>' + ico("seat") + "<dt>Where to sit</dt><dd>" + esc(r.sit) + "</dd></div><div>" + ico("go") + "<dt>Getting there</dt><dd>" + esc(r.go) + "</dd></div><div>" + ico("tip") + "<dt>Good to know</dt><dd>" + esc(r.tip) + "</dd></div>" + (r.gulf ? '<div class="tx-warn">' + ico("warn") + "<dt>Book what you can cancel</dt><dd>F1 says this race depends on the situation in the Middle East. In 2026 the Saudi race was cancelled and Bahrain's moved to Malaysia.</dd></div>" : "") + "</dl>"
      + '<h3>Pick your ticket <span class="tx-sale" data-s="' + SALE[r.sale][1] + '">' + SALE[r.sale][0] + '</span></h3><div class="tx-tix" role="radiogroup" aria-label="Ticket"></div><p class="tx-fine">' + tixNote(r) + '</p><p class="tx-links"><a href="/tracks/' + r.id + '">See the circuit in 3D</a><a href="' + r.page + '">All session times</a>' + (home.land === "India" ? '<a href="/watch-f1-in-india/">Watching from India instead?</a>' : "") + '</p></div><div class="tx-pass"></div></div>';
    tix(); pass();
    if (first) { if (dl.showModal) dl.showModal(); else dl.setAttribute("open", ""); document.documentElement.classList.add("tx-lock"); } dl.scrollTop = 0;
    dl.onclick = function (e) { if (e.target === dl || e.target.closest(".tx-x")) { close(); return; } var g = e.target.closest("[data-go]"); if (g) { show(g.dataset.go, true); var h = $("#txTitle"); h.tabIndex = -1; h.focus(); return; } if (e.target.closest("a[href]:not([target]):not([download])")) leave(); };
    dl.oncancel = function (e) { e.preventDefault(); close(); };
  }
  function tixNote(r) { if (!r.cheap) return "Tickets aren't on sale yet. You can join the waitlist at Formula 1's <a href=\"https://tickets.formula1.com/en\" target=\"_blank\" rel=\"noopener\">official ticket store</a>."; var old = ["ga", "cheap", "main"].some(function (t) { return r[t] && r[t].yr === 2026; }); return "Lowest official price for " + (r.days || 3) + " days, before fees, checked in December 2026. " + (old ? "Where it says 2026 price, the 2027 one isn't confirmed. " : "") + (r.sale === "out" ? "The first tickets have sold out" + (r.k === "POR" ? ", and more are due in early 2027" : "") + ". " : "") + 'Buy from the circuit or Formula 1\'s <a href="https://tickets.formula1.com/en" target="_blank" rel="noopener">official ticket store</a>.'; }
  function tix() { $(".tx-tix").innerHTML = ["ga", "cheap", "main"].map(function (t) { var x = trip[t]; return '<button type="button" role="radio" data-tier="' + t + '" aria-checked="' + (T.tier === t) + '"' + (x ? "" : " disabled") + "><span>" + TIER[t] + "</span><b>" + (x ? money(x.usd) : t === "ga" && trip.noga ? "Not sold" : "Not out yet") + "</b><small>" + (x ? x.yr + " price" : "&nbsp;") + "</small></button>"; }).join(""); $(".tx-tix").onclick = function (e) { var b = e.target.closest("[data-tier]"); if (!b || b.disabled) return; T.tier = b.dataset.tier; tix(); pass(); $('[data-tier="' + T.tier + '"]').focus(); }; }
  function step(k, l, v) { return '<div class="tx-step"><span>' + l + '</span><div><button type="button" data-st="' + k + ',-1" aria-label="Fewer ' + l.toLowerCase() + '">−</button><output>' + v + '</output><button type="button" data-st="' + k + ',1" aria-label="More ' + l.toLowerCase() + '">+</button></div></div>'; }
  function pass() {
    var r = trip, c = cost(r, T), near = km(home.ll, r.ll) < 500, fare = T.fare != null ? T.fare : Math.round(fly(r) * FX[home.cur]), bars = ""; for (var i = 0, h = 7 * r.rd + 11; i < 46; i++) { h = (h * 73 + 41) % 97; bars += '<i style="width:' + (1 + h % 4) + "px;margin-right:" + (1 + h % 3) + 'px"></i>'; }
    var L = [["Tickets", c.tickets, "#E10600"], [near ? "Local travel there" : "Flights", c.flights, "#2B63D9"], ["Hotel", c.hotel, "#0B9C8A"], ["Food and local travel", c.food, "#E08A00"]], b = $(".tx-pass");
    b.innerHTML = '<div class="tx-bp"><div class="tx-bph"><span>Your trip</span><span>Pit Wall F1</span></div><div class="tx-route"><div><b>' + home.air + "</b><span>" + esc(home.hub) + "</span></div>" + ico("plane") + "<div><b>" + r.air + "</b><span>" + esc(r.name) + '</span></div></div><div class="tx-steps">' + step("people", "Travellers", T.people) + step("nights", "Nights", T.nights) + '</div><div class="tx-seg" role="group" aria-label="Hotel">' + [["budget", "Budget hotel"], ["mid", "Mid-range"], ["premium", "Premium"]].map(function (x) { return '<button type="button" data-h="' + x[0] + '" aria-pressed="' + (T.hotel === x[0]) + '">' + x[1] + "</button>"; }).join("") + '</div><label class="tx-fare"><span>Return fare each, ' + home.cur + '</span><input type="number" inputmode="numeric" min="0" step="1" id="txFare" value="' + fare + '"></label><p class="tx-hint">' + (T.fare != null ? '<button type="button" data-est>Go back to our estimate</button>' : "Our estimate. Found a real fare? Type it in.") + '</p></div><div class="tx-bp tx-stub"><p class="tx-tot"><span>' + (T.people > 1 ? "Total for " + T.people : "Total for one") + "</span><b>" + money(c.total) + "</b>" + (T.people > 1 ? "<span>" + money(c.each) + " each</span>" : "") + '</p><div class="tx-bar" aria-hidden="true">' + L.map(function (x) { return '<i style="flex:' + Math.max(x[1], .001) + ";background:" + x[2] + '"></i>'; }).join("") + '</div><ul class="tx-sum">' + L.map(function (x, i) { return '<li><i style="background:' + x[2] + '"></i><span>' + x[0] + "</span><b>" + (i === 0 && !c.tier ? "Not out yet" : money(x[1])) + "</b></li>"; }).join("") + '</ul><div class="tx-code" aria-hidden="true">' + bars + '</div></div><div class="tx-acts"><a class="tx-wa" target="_blank" rel="noopener">' + ico("chat") + 'Plan it with friends</a><a class="tx-cal" download href="/ics/' + r.page.split("/")[2] + '.ics">' + ico("cal") + "Add to calendar</a></div>";
    share(c);
    b.onclick = function (e) { var s = e.target.closest("[data-st]"), h = e.target.closest("[data-h]"), q; if (s) { q = s.dataset.st.split(","); T[q[0]] = Math.max(1, Math.min(q[0] === "people" ? 8 : 10, T[q[0]] + +q[1])); S[q[0]] = T[q[0]]; save(); pass(); $('[data-st="' + s.dataset.st + '"]').focus(); } if (h) { T.hotel = h.dataset.h; pass(); $('[data-h="' + T.hotel + '"]').focus(); } if (e.target.closest("[data-est]")) { T.fare = null; pass(); $("#txFare").focus(); } if (e.target.closest(".tx-wa")) track("share/travel/whatsapp"); if (e.target.closest(".tx-cal")) track("travel/calendar"); };
    $("#txFare").onchange = function (e) { var n = parseFloat(e.target.value); T.fare = isFinite(n) && n >= 0 ? n : null; pass(); };
  }
  function share(c) { var r = trip; $(".tx-wa").href = "https://wa.me/?text=" + encodeURIComponent("Shall we go? 🏁 " + r.gp + ", " + r.dates + " 2027. " + (c.tier ? "About " + money(c.each) + " each from " + home.hub + ", with the ticket, flight, hotel and food." : "Tickets aren't out yet, but we can start planning.") + " https://pitwallf1.in/travel?race=" + r.id); }
  function leave() { var dl = $("dialog"); if (dl && dl.open) dl.close ? dl.close() : dl.removeAttribute("open"); trip = null; pushed = false; document.documentElement.classList.remove("tx-lock"); }
  function close() { var back = pushed, id = trip && trip.id; leave(); if (back) history.back(); else history.replaceState(null, "", "/travel"); var a = id && $('.tx-card[data-race="' + id + '"]'); if (a) a.focus({ preventScroll: true }); }

  // ------------------------------------------------ packing list
  function pack() {
    var on = {}; try { on = JSON.parse(LS.get("pw-check") || "{}") || {}; } catch (e) {}
    $("[data-t=pack]").innerHTML = PACK.map(function (p, i) { return '<label><input type="checkbox" data-i="' + i + '"' + (on[i] ? " checked" : "") + "><span><b>" + p[0] + "</b><small>" + p[1] + "</small></span></label>"; }).join("");
    var count = function () { var n = PACK.filter(function (_, i) { return on[i]; }).length; $("[data-t=count]").textContent = n === PACK.length ? "All packed. Enjoy the race!" : n + " of " + PACK.length + " packed"; }; count();
    $("[data-t=pack]").onchange = function (e) { on[e.target.dataset.i] = e.target.checked; LS.set("pw-check", JSON.stringify(on)); count(); };
  }

  function pickHome() {
    var s = LS.get("pw-home"), h = HOMES.find(function (x) { return x.id === s; }), z = ""; if (h) return h; try { z = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}
    var m = { "Europe/Rome": "it", "Europe/London": "gb", "Europe/Berlin": "de", "America/Sao_Paulo": "br", "Asia/Shanghai": "cn", "Australia/Sydney": "au", "Australia/Melbourne": "au", "Europe/Paris": "fr", "America/Toronto": "ca", "America/Vancouver": "ca", "America/Mexico_City": "mx", "Asia/Kolkata": "in", "Asia/Calcutta": "in", "Asia/Dubai": "ae" }, id = m[z] || (z.indexOf("America/") === 0 ? "us" : z.indexOf("Europe/") === 0 ? "de" : "in");
    return HOMES.find(function (x) { return x.id === id; });
  }
  function fromUrl() { var id = new URLSearchParams(location.search).get("race"); if (id && R.some(function (r) { return r.id === id; })) { if (!trip || trip.id !== id) show(id, false); } else if (trip) leave(); }
  window.PWTravel = {
    mount: function (e) {
      if (el === e && D) { fromUrl(); return; } el = e; home = pickHome(); try { var o = JSON.parse(LS.get("pw-trip") || "null"); if (o && STYLE[o.style]) { S.style = o.style; S.people = Math.min(8, Math.max(1, o.people | 0 || 2)); S.nights = Math.min(10, Math.max(1, o.nights | 0 || 3)); } } catch (x) {}
      fetch("/data/travel.json").then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { D = d; R = d.races; shell(); fromUrl(); el.classList.add("ready"); }).catch(function () { el = null; $("[data-t=plan]", e).innerHTML = '<p class="tx-say">The trip planner didn\'t load. Check your connection and refresh the page.</p>'; });
    },
    leave: function () { if (trip) leave(); }
  };
})();
