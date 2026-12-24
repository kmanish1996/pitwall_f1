/* Merry Christmas from Pit Wall F1: festive decorations that switch themselves off.
   Shown until the end of Sunday 27 December 2026 (India time); after that this script does nothing.
   Adds: fairy lights under the header, snow over the whole screen, Santa in a racing sleigh (the lights go red one
   group at a time, then out, and he launches), a greeting banner with a pit-board countdown, snow on the cards,
   a Santa hat on the logo and a snowy scene at the foot of the page.
   Visitors can turn the moving parts off with the corner button; "reduce motion" gets a still version.
   Snow and Santa stay off the reaction test and the 3D data journey, where they would get in the way.
   Preview any time with ?xmas=1, hide with ?xmas=0. Original artwork. */
(function () {
  "use strict";
  var END = Date.parse("2026-12-28T00:00:00+05:30");
  var q = location.search;
  if (/[?&]embed=/.test(q) || /[?&]xmas=0\b/.test(q)) return;
  var forced = /[?&]xmas=1\b/.test(q);
  if (Date.now() >= END && !forced) return;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var QUIET = /^\/(games|f1-reaction-test|learn-f1\/data-journey)(\/|$)/;
  var root = document.documentElement, dead = false;
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function put(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  var on = !reduce && get("pw_xmas_motion") !== "off";
  var svgUrl = function (s) { return 'url("data:image/svg+xml,' + encodeURIComponent(s) + '")'; };
  var COL = ["#FF3B30", "#FFC93C", "#2FD480", "#5CC8FF", "#FF8AD0"];

  /* ================= artwork ================= */
  var CAP = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" width="260" height="22" viewBox="0 0 260 22">' +
    '<path d="M0 0H260V9C250 9 247 15 238 15C229 15 228 10 219 10C209 10 207 19 197 19C187 19 187 11 177 11C167 11 165 14 156 14C147 14 146 9 137 9C127 9 126 21 115 21C104 21 105 12 95 12C86 12 84 16 75 16C66 16 65 10 56 10C46 10 44 18 34 18C24 18 24 11 15 11C8 11 6 9 0 9Z" fill="#A9C6DF"/>' +
    '<path d="M0 0H260V7C250 7 247 12 238 12C229 12 228 8 219 8C209 8 207 16 197 16C187 16 187 9 177 9C167 9 165 11 156 11C147 11 146 7 137 7C127 7 126 18 115 18C104 18 105 10 95 10C86 10 84 13 75 13C66 13 65 8 56 8C46 8 44 15 34 15C24 15 24 9 15 9C8 9 6 7 0 7Z" fill="#F7FBFF"/></svg>');
  var CAPL = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" width="260" height="22" viewBox="0 0 260 22">' +
    '<path d="M0 0H260V9C250 9 247 15 238 15C229 15 228 10 219 10C209 10 207 19 197 19C187 19 187 11 177 11C167 11 165 14 156 14C147 14 146 9 137 9C127 9 126 21 115 21C104 21 105 12 95 12C86 12 84 16 75 16C66 16 65 10 56 10C46 10 44 18 34 18C24 18 24 11 15 11C8 11 6 9 0 9Z" fill="#86AFD0"/>' +
    '<path d="M0 0H260V7C250 7 247 12 238 12C229 12 228 8 219 8C209 8 207 16 197 16C187 16 187 9 177 9C167 9 165 11 156 11C147 11 146 7 137 7C127 7 126 18 115 18C104 18 105 10 95 10C86 10 84 13 75 13C66 13 65 8 56 8C46 8 44 15 34 15C24 15 24 9 15 9C8 9 6 7 0 7Z" fill="#DDEBF7"/></svg>');

  function pine(x, y, s, c1, c2) { // base centre x,y
    return '<g transform="translate(' + x + " " + y + ") scale(" + s + ')"><rect x="-4" y="-12" width="8" height="14" fill="#4A3324"/>' +
      '<path d="M0-104 L20-70 L11-72 L30-42 L18-45 L38-10 L-38-10 L-18-45 L-30-42 L-11-72 L-20-70Z" fill="' + c1 + '"/>' +
      '<path d="M0-104 L-20-70 L-11-72 L-30-42 L-18-45 L-38-10 L0-10Z" fill="' + c2 + '"/>' +
      '<path d="M0-106 L13-83 Q5-88 0-82 Q-5-88-13-83Z M-11-72 Q-3-62 3-69 Q8-62 11-72 L20-55 Q8-62 0-54 Q-8-62-20-55Z M-18-45 Q-7-33 1-41 Q9-33 18-45 L30-24 Q14-33 1-23 Q-13-33-30-24Z" fill="#F2F8FD"/></g>';
  }
  function gift(x, y, w, h, c, r) {
    return '<g transform="translate(' + x + " " + y + ')"><rect width="' + w + '" height="' + h + '" rx="1.5" fill="' + c + '"/><rect x="' + (w / 2 - 2) + '" width="4" height="' + h + '" fill="' + r + '"/><rect y="' + (h * 0.36) + '" width="' + w + '" height="3.4" fill="' + r + '"/>' +
      '<path d="M' + w / 2 + " 0 q-9-10-10-3 q0 4 10 3 q9-10 10-3 q0 4-10 3z" + '" fill="' + r + '"/></g>';
  }
  function deer(x, y, lead, d) {
    return '<g transform="translate(' + x + " " + y + ')"><g class="xm-gal" style="animation-delay:' + d + 's">' +
      '<g fill="none" stroke="#6B4226" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">' +
      '<g class="xm-lf" style="transform-origin:82px 58px;animation-delay:' + d + 's"><path d="M82 56 L102 72 L116 70"/></g><g class="xm-lb" style="transform-origin:26px 56px;animation-delay:' + d + 's"><path d="M26 54 L8 70 L-8 80"/></g></g>' +
      '<path d="M10 40 Q0 32 2 25 Q12 27 17 36Z" fill="#F3E3CF"/>' +
      '<path d="M8 48 Q10 34 30 34 L66 35 Q80 34 87 22 L93 9 Q98 1 108 4 L122 11 Q129 14 127 20 Q124 25 116 24 L107 25 Q104 42 92 55 Q84 64 70 62 L28 63 Q10 63 8 48Z" fill="#9A6238"/>' +
      '<path d="M24 60 Q46 68 74 61 Q60 54 24 60Z" fill="#D9B48C"/>' +
      '<g fill="none" stroke="#8A5630" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round">' +
      '<g class="xm-lf b" style="transform-origin:78px 58px;animation-delay:' + d + 's"><path d="M78 56 L92 78 L108 82"/></g><g class="xm-lb b" style="transform-origin:22px 54px;animation-delay:' + d + 's"><path d="M22 52 L12 74 L-4 88"/></g></g>' +
      '<path d="M95 8 Q86 2 84-4 Q94-4 100 5Z" fill="#7C4D2A"/>' +
      '<g fill="none" stroke="#E7CFA6" stroke-width="3.2" stroke-linecap="round"><path d="M101 3 Q95-10 101-24 M98-8 Q88-11 86-20 M99-15 Q107-18 108-27"/><path d="M106 3 Q105-9 114-20 M107-8 Q117-9 121-17" opacity=".75"/></g>' +
      '<circle cx="110" cy="11" r="2.2" fill="#1A0F08"/>' +
      (lead ? '<circle cx="126" cy="15" r="13" fill="#FF3B30" opacity=".3"/><circle class="xm-nose" cx="126" cy="15" r="5.2" fill="#FF2A20"/><circle cx="124.6" cy="13.4" r="1.4" fill="#FFD6D2"/>' : '<circle cx="126" cy="15" r="3.4" fill="#2A1A10"/>') +
      '<path d="M84 30 Q92 38 100 36" fill="none" stroke="#E10600" stroke-width="5.5"/><path d="M70 35 Q66 48 72 62" fill="none" stroke="#E10600" stroke-width="5"/><g fill="#FFD54A"><circle cx="86" cy="36" r="2.6"/><circle cx="92" cy="39.5" r="2.6"/><circle cx="68.5" cy="48" r="2.6"/></g></g></g>';
  }
  /* Santa's racing sleigh: single-seater nose, rear wing and rain light, on runners instead of wheels. Faces right. */
  var SANTA = '<svg viewBox="0 0 700 210" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
    '<g class="xm-lines" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".55"><path d="M-6 74H-74M-2 112H-128M4 140H-60M10 44H-40"/></g>' +
    deer(520, 62, 1, 0) + deer(364, 68, 0, -0.16) +
    '<path d="M196 96 Q300 128 432 106 M432 106 Q520 122 590 98" fill="none" stroke="#7A1712" stroke-width="3"/>' +
    '<path d="M262 142 Q320 138 432 122" fill="none" stroke="#C9871F" stroke-width="3.4"/>' +
    // runners
    '<g fill="none" stroke="#C9871F" stroke-linecap="round"><path d="M34 178H268Q322 178 326 146Q327 126 311 126Q302 127 304 136" stroke-width="7"/><path d="M34 176H268Q318 175 323 146" stroke="#FFE08A" stroke-width="2"/><path d="M84 150V176M196 150V176" stroke-width="6"/></g>' +
    // gifts in the sack behind him
    gift(66, 56, 30, 30, "#2FA866", "#FFE08A") + gift(93, 55, 22, 26, "#5CC8FF", "#fff") +
    '<path d="M52 118 Q44 78 74 74 Q104 66 122 84 Q134 104 126 120Z" fill="#7B4B2A"/><path d="M60 82 Q88 92 122 86" fill="none" stroke="#FFD54A" stroke-width="4"/><path d="M52 118 Q44 78 74 74 Q66 96 72 119Z" fill="#5F381E"/>' +
    // rear wing
    '<path d="M22 72 L30 72 L52 118 L42 118Z" fill="#14181F"/><path d="M4 58 H62 Q66 66 58 70 H4Z" fill="#E10600"/><path d="M4 58H62L61 61H4Z" fill="#FF6A5E"/><rect x="2" y="52" width="6" height="34" rx="2" fill="#14181F"/>' +
    // body
    '<path d="M40 112 Q42 104 56 106 L116 108 Q134 122 168 122 L196 118 Q246 120 296 146 Q302 152 292 155 L66 160 Q42 156 40 112Z" fill="#E10600"/>' +
    '<path d="M46 134 L70 160 L292 155 Q302 152 296 147 Q220 146 46 134Z" fill="#A30500"/>' +
    '<path d="M56 106 L116 108 Q134 122 168 122 L196 118 Q220 119 248 127 Q190 128 164 130 Q124 130 108 115 L44 111Q46 105 56 106Z" fill="#FF5A4C"/>' +
    '<path d="M70 146 Q180 152 288 151" fill="none" stroke="#FFD54A" stroke-width="3"/>' +
    '<circle cx="92" cy="133" r="15" fill="#fff"/><text class="xm-no" x="92" y="139.5" text-anchor="middle" font-family="Saira Condensed,Arial Narrow,sans-serif" font-weight="900" font-style="italic" font-size="19" fill="#E10600">25</text>' +
    '<rect class="xm-rain" x="30" y="118" width="10" height="16" rx="2" fill="#FF2A20"/>' +
    // Santa
    '<path d="M130 122 Q124 84 150 74 Q176 70 184 94 Q188 110 184 122Z" fill="#D5140C"/><path d="M128 112 Q156 122 185 112 L185 119 Q156 129 129 119Z" fill="#14181F"/><rect x="154" y="112" width="12" height="11" rx="2" fill="none" stroke="#FFD54A" stroke-width="2.6"/>' +
    '<path d="M156 84 Q176 104 200 98" fill="none" stroke="#B80F08" stroke-width="15" stroke-linecap="round"/><path d="M156 82 Q176 101 196 96" fill="none" stroke="#E8261C" stroke-width="11" stroke-linecap="round"/><path d="M191 90 L189 104" stroke="#fff" stroke-width="7" stroke-linecap="round"/><circle cx="201" cy="97" r="7.5" fill="#1F7A45"/>' +
    '<circle cx="163" cy="54" r="17" fill="#F6C9A4"/>' +
    '<path d="M148 54 Q142 76 156 90 Q176 98 186 78 Q188 66 180 62 Q170 68 162 60 Q154 62 152 50Z" fill="#fff"/><path d="M168 62 Q178 58 186 64 Q178 70 168 62Z" fill="#EAF1F7"/>' +
    '<circle cx="181" cy="57" r="4.6" fill="#EFA98A"/><path d="M168 50 q4-3.5 7 0" fill="none" stroke="#3A2418" stroke-width="2.2" stroke-linecap="round"/><path d="M166 45 q5-4 11-1" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>' +
    '<path class="xm-hatfly" d="M147 41 Q142 18 118 20 Q100 22 88 34 Q104 32 112 40 Q128 34 147 47 L181 38 Q172 16 146 14 Q124 12 112 22" fill="#E10600"/>' +
    '<path d="M144 46 Q160 32 183 37" fill="none" stroke="#fff" stroke-width="9.5" stroke-linecap="round"/><circle cx="87" cy="36" r="8.5" fill="#fff"/>' +
    '</svg>';

  var HAT = '<svg viewBox="0 0 44 32" aria-hidden="true"><path d="M6 24 Q10 4 25 4 Q38 4 40 17 Q33 12 30 14 Q34 19 34 24Z" fill="#E10600"/><path d="M25 4 Q38 4 40 17 Q33 12 30 14 Q29 8 25 4Z" fill="#A30500"/><rect x="2" y="21" width="35" height="9" rx="4.5" fill="#fff"/><circle cx="40" cy="19" r="4" fill="#fff"/></svg>';

  function tyre(x, y, c) { return '<g transform="translate(' + x + " " + y + ')"><circle r="7" fill="#12161D"/><circle r="4.9" fill="none" stroke="' + c + '" stroke-width="1.8"/><circle r="2" fill="#4B5563"/></g>'; }
  function star(x, y, r) { var p = ""; for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r * 0.45 : r; p += (x + k * Math.cos(a)).toFixed(1) + "," + (y + k * Math.sin(a)).toFixed(1) + " "; } return '<polygon points="' + p + '" fill="#FFD54A"/>'; }
  function scene() {
    var s = "", i, r = 7;
    function rnd() { r = (r * 16807) % 2147483647; return r / 2147483647; }
    for (i = 0; i < 60; i++) s += '<circle cx="' + (rnd() * 1180).toFixed(0) + '" cy="' + (rnd() * 120).toFixed(0) + '" r="' + (0.5 + rnd() * 1.1).toFixed(1) + '" fill="#fff" opacity="' + (0.25 + rnd() * 0.6).toFixed(2) + '"/>';
    s += '<circle cx="690" cy="52" r="44" fill="#FFF3CF" opacity=".08"/><circle cx="690" cy="52" r="25" fill="#FFF3CF"/><circle cx="682" cy="46" r="4" fill="#E9D9AC"/><circle cx="698" cy="60" r="5.5" fill="#E9D9AC"/>';
    s += '<path d="M0 176 Q160 118 330 160 T640 142 T930 150 T1180 128 V240 H0Z" fill="#1C4A5C"/><path d="M0 196 Q220 150 460 182 T860 172 T1180 160 V240 H0Z" fill="#2F6C7F"/>';
    s += pine(520, 194, 0.55, "#12463B", "#0E382F") + pine(556, 198, 0.75, "#155445", "#104337") + pine(618, 192, 0.5, "#12463B", "#0E382F") + pine(1010, 184, 0.62, "#12463B", "#0E382F") + pine(746, 194, 0.72, "#155445", "#104337");
    // pit garage
    s += '<path d="M800 120 H990 V212 H800Z" fill="#232D3B"/><path d="M822 142 H926 V212 H822Z" fill="#FFC56B"/><path d="M822 142H926V160H822Z" fill="#FFE2A8"/><path d="M822 142H926V148H822Z" fill="#10151D"/>' +
      '<g stroke="#D99A3E" stroke-width="1.5"><path d="M848 160V206M874 160V206M900 160V206"/></g>' +
      '<g transform="translate(0 -11)"><path d="M832 204 Q836 192 850 192 L862 184 Q872 180 878 190 L908 197 Q918 199 916 206 H832Z" fill="#E10600"/><circle cx="847" cy="204" r="8" fill="#12161D"/><circle cx="903" cy="204" r="8" fill="#12161D"/><circle cx="847" cy="204" r="3" fill="#FFC93C"/><circle cx="903" cy="204" r="3" fill="#FFC93C"/><path d="M826 184H842V189H826Z" fill="#12161D"/></g>' +
      '<rect x="940" y="146" width="36" height="26" fill="#FFC56B"/><path d="M958 146V172M940 159H976" stroke="#232D3B" stroke-width="3"/>' +
      '<text x="874" y="135" text-anchor="middle" font-family="Saira Condensed,Arial Narrow,sans-serif" font-weight="900" font-style="italic" font-size="15" letter-spacing="2" fill="#F1F3F7">SANTA GP</text>' +
      '<path d="M790 122 Q792 104 812 106 Q860 96 900 104 Q950 94 984 106 Q1002 106 1000 122 Q992 130 984 122 Q972 136 960 122 Q930 128 916 121 Q900 134 888 121 Q852 126 838 121 Q824 134 812 122 Q800 132 790 122Z" fill="#F7FBFF"/>';
    // front snow
    s += '<path d="M0 226 Q180 196 420 214 T820 206 T1180 208 V240 H0Z" fill="#F2F8FD"/><path d="M420 214 Q640 226 820 206 Q700 232 420 214Z" fill="#CFE0EE"/>';
    // the big tree with tyre baubles
    s += pine(1092, 218, 1.72, "#1B6A4E", "#14533D") + star(1092, 34, 13);
    s += '<g fill="none" stroke="#FFD54A" stroke-width="2" opacity=".85"><path d="M1074 84 Q1092 100 1112 88M1062 126 Q1094 148 1126 130M1048 176 Q1094 202 1142 178"/></g>';
    s += tyre(1086, 92, "#FF3B30") + tyre(1105, 112, "#FFC93C") + tyre(1076, 124, "#fff") + tyre(1118, 154, "#2FD480") + tyre(1066, 164, "#FF3B30") + tyre(1094, 152, "#5CC8FF") + tyre(1132, 188, "#FFC93C") + tyre(1090, 190, "#fff") + tyre(1056, 190, "#2FD480");
    s += gift(1034, 200, 26, 20, "#E10600", "#FFE08A") + gift(1122, 198, 30, 22, "#5CC8FF", "#fff") + gift(1066, 206, 20, 15, "#FFC93C", "#E10600");
    // snowman race engineer with a pit board
    s += '<g transform="translate(716 0)"><ellipse cx="0" cy="196" rx="25" ry="22" fill="#fff"/><ellipse cx="6" cy="200" rx="19" ry="17" fill="#DCE9F4"/><ellipse cx="-2" cy="196" rx="22" ry="20" fill="#fff"/><circle cx="0" cy="163" r="17" fill="#fff"/><circle cx="0" cy="136" r="13" fill="#fff"/>' +
      '<path d="M-13 134 A13.5 13.5 0 0 1 13 134" fill="none" stroke="#12161D" stroke-width="3.4"/><rect x="-17" y="130" width="7" height="12" rx="3" fill="#E10600"/><rect x="10" y="130" width="7" height="12" rx="3" fill="#E10600"/><path d="M-13 141 Q-12 149-4 147" fill="none" stroke="#12161D" stroke-width="2"/>' +
      '<circle cx="-5" cy="133" r="1.7" fill="#12161D"/><circle cx="4" cy="133" r="1.7" fill="#12161D"/><path d="M-1 137 L-14 140 L-1 141Z" fill="#FF8C1A"/><path d="M-12 148 Q0 155 13 148 L12 154 Q0 160-12 154Z" fill="#1F7A45"/><path d="M6 152 L15 172 L9 174 L2 155Z" fill="#17613A"/><circle cx="-1" cy="166" r="1.8" fill="#12161D"/><circle cx="-1" cy="174" r="1.8" fill="#12161D"/>' +
      '<path d="M-14 160 L-40 150 M14 160 L34 172" stroke="#5B3A22" stroke-width="3.6" stroke-linecap="round"/></g>' +
      '<path d="M676 126 V204" stroke="#4B5563" stroke-width="5" stroke-linecap="round"/><rect x="630" y="82" width="70" height="80" rx="4" fill="#0B0E15" stroke="#E5EAF1" stroke-width="2.4"/><path d="M632 108H698M632 134H698" stroke="#39424F" stroke-width="1.5"/>' +
      '<g text-anchor="middle" font-family="Saira Condensed,Arial Narrow,sans-serif" font-weight="900" font-size="20"><text x="665" y="102" fill="#FFC93C">XMAS</text><text x="665" y="129" fill="#fff" font-size="18" class="xm-pb1"></text><text x="665" y="155" fill="#2FD480" class="xm-pb2"></text></g>';
    return '<svg class="xm-scene" viewBox="0 0 1180 240" preserveAspectRatio="xMaxYMax slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' + s + "</svg>";
  }
  function foot() {
    var t = "", X = [60, 128, 176, 300, 372, 560, 760, 822, 980, 1052, 1240, 1300, 1402, 1530], S = [1, .7, 1.15, .6, .95, .7, 1.05, .65, .8, 1.2, .7, 1, .6, 1.1];
    for (var i = 0; i < X.length; i++) t += pine(X[i], 142 + (i % 3) * 5, S[i], i % 2 ? "#175A45" : "#1B6A4E", i % 2 ? "#114537" : "#14533D");
    return '<svg viewBox="0 0 1600 180" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg"><path d="M0 120 Q260 74 560 112 T1120 100 T1600 108 V180 H0Z" fill="#8FB4CF" opacity=".55"/>' + t + '<path d="M0 156 Q220 126 480 148 T980 142 T1600 146 V180 H0Z" fill="#F2F8FD"/><path d="M480 148 Q760 166 980 142 Q800 176 480 148Z" fill="#CFE0EE"/></svg>';
  }

  /* ================= styles ================= */
  var CSS = "" +
    ".xm-cv{position:fixed;inset:0;width:100%;height:100%;z-index:48;pointer-events:none}" +
    ".xm-santa{position:fixed;left:0;top:0;width:clamp(290px,36vw,560px);z-index:49;pointer-events:none;visibility:hidden;will-change:transform}" +
    ".xm-santa svg{display:block;width:100%;height:auto;overflow:visible;filter:drop-shadow(0 10px 14px rgba(0,0,0,.35))}" +
    ".xm-santa.go .xm-lf{animation:xmLf .32s ease-in-out infinite alternate}.xm-santa.go .xm-lb{animation:xmLb .32s ease-in-out infinite alternate}.xm-santa.go .xm-gal{animation:xmGal .32s ease-in-out infinite alternate}" +
    "@keyframes xmLf{from{transform:rotate(-24deg)}to{transform:rotate(56deg)}}@keyframes xmLb{from{transform:rotate(26deg)}to{transform:rotate(-58deg)}}@keyframes xmGal{from{transform:translateY(3px) rotate(1.6deg)}to{transform:translateY(-5px) rotate(-2deg)}}" +
    ".xm-santa.go .xm-lines{animation:xmLn .18s linear infinite alternate}@keyframes xmLn{to{transform:translateX(-26px);opacity:.2}}" +
    ".xm-no{transform-origin:92px 133px}.xm-santa.rev .xm-no{transform:scaleX(-1)}.xm-rain,.xm-nose{animation:xmBl .26s steps(2,jump-none) infinite}@keyframes xmBl{from{opacity:1}to{opacity:.35}}" +
    // fairy lights
    ".xm-l{position:absolute;left:0;right:0;top:100%;height:44px;pointer-events:none;overflow:hidden;z-index:1}.xm-l svg{display:block}" +
    ".xm-l .b{color:var(--c)}.xm-l .b .g{opacity:.4}.xm-l .b,.xm-l .b .g{transition:opacity .16s}" +
    ".xm-mo .xm-l .b{animation:xmTw 2.6s ease-in-out infinite;animation-delay:var(--d)}@keyframes xmTw{0%,55%,100%{opacity:1}75%{opacity:.28}}" +
    ".xm-l.arm .b{animation:none!important;opacity:.22}.xm-l.arm .b.lit{opacity:1;color:#FF1E12}.xm-l.arm .b.lit .g{opacity:.85}" +
    "header.top{position:relative}" +
    // hat and snow on cards
    ".brand{position:relative}.xm-hat{position:absolute;left:-11px;top:-10px;width:25px;transform:rotate(-34deg);filter:drop-shadow(0 0 1px #fff);pointer-events:none;z-index:2}.xm-hat svg{display:block}@media (max-width:440px){.xm-hat{width:22px;left:-9px;top:-8px}}" +
    ".pulse-card,.off-ex,.off-calw,.last-race{position:relative}" +
    ".next::before,.pulse-card::after,.off-ex::after,.off-calw::after,.last-race::after{content:\"\";position:absolute;left:0;right:0;top:0;height:22px;background:" + CAP + " repeat-x 0 0;pointer-events:none;z-index:2;border-radius:3px 3px 0 0}" +
    "html[data-theme=light] .next::before,html[data-theme=light] .pulse-card::after,html[data-theme=light] .off-ex::after,html[data-theme=light] .off-calw::after,html[data-theme=light] .last-race::after{background-image:" + CAPL + "}" +
    ".pulse-card::after{background-position:-70px 0}.off-ex::after{background-position:-150px 0}.off-calw::after{background-position:-30px 0}" +
    // banner
    ".xm-banner{position:relative;overflow:hidden;margin:30px 0 4px;min-height:240px;border-radius:8px;color:#F4F8FC;background:linear-gradient(180deg,#0A1B33 0%,#123A57 58%,#2B6A80 100%);isolation:isolate;display:flex;align-items:center;box-shadow:0 16px 40px -20px rgba(0,0,0,.6)}" +
    ".xm-scene{position:absolute;inset:0;width:100%;height:100%;z-index:-1}" +
    ".xm-tx{padding:20px 28px 34px;max-width:470px;text-shadow:0 1px 8px rgba(8,22,40,.55)}.xm-tx h2{margin:0;font:italic 900 clamp(33px,3.5vw,46px)/.98 var(--f-display,'Saira Condensed',sans-serif);text-transform:uppercase;letter-spacing:-.005em;color:#fff;text-wrap:balance}" +
    ".xm-tx p{margin:8px 0 14px;font-size:15px;line-height:1.45;color:#E4EFF8;max-width:36ch}" +
    ".xm-go{font:800 14px var(--f-display,'Saira Condensed',sans-serif);letter-spacing:.08em;text-transform:uppercase;color:#fff;background:#E10600;border:0;border-radius:4px;padding:11px 18px;cursor:pointer;box-shadow:0 3px 0 #8E0400;transition:transform .1s,box-shadow .1s}.xm-go:hover{background:#F01B12}.xm-go:active{transform:translateY(3px);box-shadow:none}.xm-go:focus-visible,.xm-x:focus-visible,.xm-sw:focus-visible{outline:3px solid #FFC93C;outline-offset:2px}.xm-go[disabled]{opacity:.65;cursor:default}" +
    ".xm-x{position:absolute;right:8px;top:8px;width:32px;height:32px;border:0;border-radius:50%;background:rgba(6,14,26,.55);color:#fff;font:400 20px/1 sans-serif;cursor:pointer}" +
    "@media (max-width:980px){.xm-banner{align-items:flex-start;min-height:0;padding-bottom:160px;margin-top:34px}.xm-scene{top:auto;height:148px}.xm-tx{padding:20px 18px 0;max-width:none}}" +
    // corner switch and footer
    ".xm-sw{position:fixed;left:14px;bottom:calc(14px + env(safe-area-inset-bottom,0px));z-index:50;display:inline-flex;align-items:center;gap:7px;border:1px solid rgba(255,255,255,.25);border-radius:999px;background:#0E2238;color:#fff;font:600 13px/1 var(--f-body,Barlow,sans-serif);padding:9px 13px;cursor:pointer;opacity:.88}.xm-sw:hover{opacity:1}" +
    ".xm-foot{display:block;height:150px;margin-top:26px;pointer-events:none;overflow:hidden}.xm-foot svg{display:block;width:100%;height:100%}" +
    "@media (max-width:640px){.xm-foot{height:104px}.xm-sw span{display:none}.xm-sw{padding:10px 11px}}" +
    "@media print{.xm-cv,.xm-santa,.xm-l,.xm-banner,.xm-sw,.xm-foot,.xm-hat{display:none!important}}";

  /* ================= fairy lights ================= */
  var lights = null, bulbs = [], litW = 0;
  function drawLights() {
    if (!lights) return;
    var W = lights.clientWidth; if (!W || W === litW) return; litW = W;
    var n = Math.max(3, Math.round(W / (W < 600 ? 98 : 148))), span = W / n, sag = W < 600 ? 10 : 14, per = W < 600 ? 4 : 6, wire = "M0 1", out = "", k = 0, total = n * per;
    for (var i = 0; i < n; i++) {
      wire += " Q" + ((i + 0.5) * span).toFixed(1) + " " + (1 + sag * 2) + " " + ((i + 1) * span).toFixed(1) + " 1";
      for (var j = 0; j < per; j++, k++) {
        var u = (j + 0.5) / per, x = (i + u) * span, y = 1 + sag * 4 * u * (1 - u), tilt = (u - 0.5) * -26;
        out += '<g class="b" data-g="' + Math.min(5, 1 + Math.floor(k / total * 5)) + '" style="--c:' + COL[k % 5] + ";--d:-" + ((k * 0.73) % 2.6).toFixed(2) + 's"><g transform="translate(' + x.toFixed(1) + " " + y.toFixed(1) + ") rotate(" + tilt.toFixed(0) + ')">' +
          '<circle class="g" cy="10" r="13" fill="url(#xmG)"/><rect x="-2.4" y="0" width="4.8" height="4.6" rx="1" fill="#2C5A43"/><path d="M-4 5 Q-5.6 10 0 17 Q5.6 10 4 5Z" fill="currentColor"/><path d="M-1.8 7 Q-2.6 9.5-.8 12" stroke="#fff" stroke-width="1.3" stroke-linecap="round" fill="none" opacity=".75"/></g></g>';
      }
    }
    lights.innerHTML = '<svg width="' + W + '" height="44" aria-hidden="true"><defs><radialGradient id="xmG"><stop offset="0" stop-color="currentColor"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></radialGradient></defs><path d="' + wire + '" fill="none" stroke="#2C5A43" stroke-width="1.8"/>' + out + "</svg>";
    bulbs = lights.querySelectorAll(".b");
  }

  /* ================= snow, sparks and falling gifts (one canvas) ================= */
  var cv, cx, W = 0, H = 0, dpr = 1, flakes = [], sparks = [], drops = [], sprites = [], raf = 0, last = 0, wind = 14, windTo = 14, windT = 0, slow = 0, want = 0, light = false, quiet = false, quietT = 0;
  function sprite(kind, col) { // six-armed crystals, drawn once
    var c = document.createElement("canvas"), s = 64; c.width = c.height = s; var g = c.getContext("2d");
    g.translate(s / 2, s / 2); g.strokeStyle = col; g.lineCap = "round"; g.lineWidth = 3;
    for (var i = 0; i < 6; i++) {
      g.save(); g.rotate(i * Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -27);
      var b = kind === 0 ? [[-12, 7], [-20, 6]] : kind === 1 ? [[-9, 5], [-16, 8], [-23, 4]] : [[-15, 9]];
      b.forEach(function (p) { g.moveTo(0, p[0]); g.lineTo(-p[1], p[0] - p[1] * 0.75); g.moveTo(0, p[0]); g.lineTo(p[1], p[0] - p[1] * 0.75); });
      g.stroke(); g.restore();
    }
    if (kind === 2) { g.lineWidth = 2.4; g.beginPath(); for (i = 0; i < 7; i++) { var a = i * Math.PI / 3; g[i ? "lineTo" : "moveTo"](Math.sin(a) * 8, -Math.cos(a) * 8); } g.stroke(); }
    return c;
  }
  function theme() { light = root.getAttribute("data-theme") === "light"; var c = light ? "#4F86B8" : "#FFFFFF"; sprites = [sprite(0, c), sprite(1, c), sprite(2, c)]; }
  function flake(anyY) {
    var z = Math.pow(Math.random(), 1.8), crystal = Math.random() < 0.24; // z: 0 far, 1 near
    return { x: Math.random() * (W + 80) - 40, y: anyY ? Math.random() * H : -30, z: z, k: crystal ? (Math.random() * 3) | 0 : -1, r: crystal ? 5 + z * 11 : 0.9 + z * 2.5,
      v: 26 + z * 78, p: Math.random() * 6.28, w: 0.5 + Math.random(), a: Math.random() * 6.28, s: (Math.random() - 0.5) * 1.4, o: 0.35 + z * 0.5, gx: 0, gy: 0 };
  }
  function resize() {
    drawLights(); if (!cv) return;
    W = innerWidth; H = innerHeight; dpr = Math.min(1.5, window.devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr;
    want = Math.round(Math.max(46, Math.min(190, W * H / 7600))); while (flakes.length > want) flakes.pop(); while (flakes.length < want) flakes.push(flake(true));
  }
  var GC = [["#E10600", "#FFE08A"], ["#2FA866", "#fff"], ["#5CC8FF", "#fff"], ["#FFC93C", "#E10600"]];
  function step(dt, t) {
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
    if (t > windT) { windTo = (Math.random() - 0.4) * 60; windT = t + 5000 + Math.random() * 6000; }
    wind += (windTo - wind) * Math.min(1, dt * 0.5);
    var i, f, sx = santa.live ? santa.x + santa.w / 2 : 0, sy = santa.live ? santa.y + santa.h * 0.55 : 0, R = santa.w * 0.62;
    cx.fillStyle = light ? "#5B92C2" : "#fff";
    for (i = 0; i < flakes.length; i++) {
      f = flakes[i]; f.p += dt * f.w; f.a += dt * f.s;
      if (santa.live) { var dx = f.x - sx, dy = f.y - sy, d2 = dx * dx + dy * dy; if (d2 < R * R) { var d = Math.sqrt(d2) || 1, m = (1 - d / R) * 900 * dt; f.gx += santa.dir * m + dx / d * m * 0.5; f.gy += dy / d * m * 0.8; } }
      f.gx *= 1 - Math.min(1, dt * 1.6); f.gy *= 1 - Math.min(1, dt * 1.6);
      f.x += (wind * (0.4 + f.z) + Math.sin(f.p) * 14 * (0.4 + f.z) + f.gx) * dt; f.y += (f.v + f.gy) * dt;
      if (f.y > H + 20 || f.y < -260) { flakes[i] = flake(false); continue; }
      if (f.x > W + 40) f.x = -40; else if (f.x < -40) f.x = W + 40;
      cx.globalAlpha = f.o;
      if (f.k < 0) { cx.beginPath(); cx.arc(f.x, f.y, f.r, 0, 6.283); cx.fill(); }
      else { cx.save(); cx.translate(f.x, f.y); cx.rotate(f.a); cx.drawImage(sprites[f.k], -f.r, -f.r, f.r * 2, f.r * 2); cx.restore(); }
    }
    for (i = sparks.length - 1; i >= 0; i--) {
      f = sparks[i]; f.l -= dt * f.q; if (f.l <= 0) { sparks.splice(i, 1); continue; }
      f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 60 * dt; cx.globalAlpha = Math.min(1, f.l * 1.6); cx.fillStyle = f.c;
      var r = f.r * (0.5 + f.l * 0.5); cx.beginPath(); cx.moveTo(f.x, f.y - r * 2.4); cx.lineTo(f.x + r * 0.6, f.y - r * 0.6); cx.lineTo(f.x + r * 2.4, f.y); cx.lineTo(f.x + r * 0.6, f.y + r * 0.6); cx.lineTo(f.x, f.y + r * 2.4); cx.lineTo(f.x - r * 0.6, f.y + r * 0.6); cx.lineTo(f.x - r * 2.4, f.y); cx.lineTo(f.x - r * 0.6, f.y - r * 0.6); cx.fill();
    }
    cx.globalAlpha = 1;
    for (i = drops.length - 1; i >= 0; i--) {
      f = drops[i]; f.vy += 420 * dt; f.vx *= 1 - dt * 0.7; f.x += f.vx * dt; f.y += f.vy * dt; f.a += f.s * dt; if (f.y > H + 60) { drops.splice(i, 1); continue; }
      cx.save(); cx.translate(f.x, f.y); cx.rotate(f.a); var z = f.r; cx.fillStyle = f.c[0]; cx.fillRect(-z, -z, z * 2, z * 2); cx.fillStyle = f.c[1]; cx.fillRect(-z * 0.2, -z, z * 0.4, z * 2); cx.fillRect(-z, -z * 0.2, z * 2, z * 0.4);
      cx.beginPath(); cx.ellipse(-z * 0.45, -z * 1.18, z * 0.45, z * 0.24, 0.5, 0, 6.283); cx.ellipse(z * 0.45, -z * 1.18, z * 0.45, z * 0.24, -0.5, 0, 6.283); cx.fill(); cx.restore();
    }
  }
  function frame() {
    var t = performance.now(); raf = 0; if (dead || !on || document.hidden) { last = 0; return; }
    raf = requestAnimationFrame(frame);
    if (t > quietT) { quietT = t + 400; var nq = QUIET.test(location.pathname); if (nq !== quiet) { quiet = nq; if (quiet) { endSanta(); cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height); sparks = []; drops = []; } } }
    if (quiet) { last = 0; return; }
    var ms = last ? t - last : 16; last = t;
    // a struggling device gets fewer flakes, not a slow page
    if (ms < 250) { slow = slow * 0.96 + ms * 0.04; if (slow > 27 && flakes.length > 24) { flakes.length = Math.max(24, Math.round(flakes.length * 0.7)); slow = 16; } }
    var dt = Math.min(0.05, ms / 1000);
    if (santa.live) moveSanta(t, dt); else if (!santa.arming && t > santa.next) launch();
    step(dt, t);
  }
  function kick() { if (on && !raf && !document.hidden && !dead && cv) { last = 0; raf = requestAnimationFrame(frame); } }

  /* ================= Santa ================= */
  var santa = { el: null, live: false, arming: false, dir: 1, x: 0, y: 0, w: 0, h: 0, t0: 0, dur: 2600, next: 0, gifts: 0, n: 0, timers: [] };
  function launch() { // five red lights, a held breath, lights out, and away he goes
    if (santa.live || santa.arming || !on || quiet) return;
    santa.arming = true; var b = document.querySelector(".xm-go"); if (b) b.disabled = true;
    lights.classList.add("arm");
    for (var g = 1; g <= 5; g++) (function (g) { santa.timers.push(setTimeout(function () { for (var i = 0; i < bulbs.length; i++) if (+bulbs[i].getAttribute("data-g") === g) bulbs[i].classList.add("lit"); }, 250 + g * 330)); })(g);
    santa.timers.push(setTimeout(function () {
      for (var i = 0; i < bulbs.length; i++) bulbs[i].classList.remove("lit");
      santa.w = santa.el.offsetWidth; santa.h = santa.el.offsetHeight; santa.dir = santa.n++ % 2 ? -1 : 1; santa.y0 = H * (0.2 + Math.random() * 0.3); santa.t0 = performance.now(); santa.dur = 1500 + W * 0.95; santa.gifts = 0;
      santa.arming = false; santa.live = true; santa.el.classList.add("go"); santa.el.classList.toggle("rev", santa.dir < 0); kick();
      santa.timers.push(setTimeout(function () { lights.classList.remove("arm"); }, 700));
    }, 250 + 5 * 330 + 650));
  }
  function placeSanta(p) {
    var run = W + santa.w * 1.5, k = p * p * 0.35 + p * 0.65; // he pulls away
    santa.x = santa.dir > 0 ? -santa.w * 1.05 + run * k : W + santa.w * 0.05 - run * k;
    santa.y = santa.y0 - Math.sin(p * Math.PI) * H * 0.1 + Math.sin(p * 15) * 5;
    var tilt = (-Math.cos(p * Math.PI) * 5) * santa.dir;
    santa.el.style.visibility = "visible"; santa.el.style.transform = "translate3d(" + santa.x.toFixed(1) + "px," + santa.y.toFixed(1) + "px,0) rotate(" + tilt.toFixed(2) + "deg) scaleX(" + santa.dir + ")";
  }
  function moveSanta(t, dt) {
    var p = (t - santa.t0) / santa.dur; if (p >= 1) { endSanta(); santa.next = t + 34000 + Math.random() * 14000; return; }
    placeSanta(Math.max(0, p));
    var tx = santa.dir > 0 ? santa.x : santa.x + santa.w, ty = santa.y + santa.h * 0.74, n = Math.round(dt * 110);
    while (n-- > 0 && sparks.length < 260) sparks.push({ x: tx - santa.dir * Math.random() * 30, y: ty + (Math.random() - 0.5) * 26, vx: -santa.dir * (30 + Math.random() * 90), vy: (Math.random() - 0.6) * 46, l: 1, q: 0.7 + Math.random() * 0.9, r: 1.2 + Math.random() * 2.2, c: Math.random() < 0.7 ? "#FFD54A" : Math.random() < 0.5 ? "#FF5A4C" : light ? "#5C9BD1" : "#fff" });
    if (p > 0.2 + santa.gifts * 0.16 && santa.gifts < 4) { santa.gifts++; drops.push({ x: tx + santa.dir * santa.w * 0.12, y: ty - 10, vx: santa.dir * 170, vy: -90, a: 0, s: santa.dir * (2 + Math.random() * 4), r: 9 + Math.random() * 6, c: GC[(Math.random() * 4) | 0] }); }
  }
  function endSanta() {
    santa.timers.forEach(clearTimeout); santa.timers = []; santa.live = santa.arming = false;
    if (santa.el) { santa.el.classList.remove("go"); santa.el.style.visibility = "hidden"; }
    if (lights) { lights.classList.remove("arm"); for (var i = 0; i < bulbs.length; i++) bulbs[i].classList.remove("lit"); }
    var b = document.querySelector(".xm-go"); if (b) b.disabled = false;
  }

  /* ================= banner ================= */
  function words() {
    var now = new Date(), x = new Date(now.getFullYear(), 11, 25), end = new Date(now.getFullYear(), 11, 26), ms = x - now;
    if (ms > 0 && ms < 40 * 864e5) { var d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5), m = Math.floor(ms % 36e5 / 6e4); return ["Merry Christmas, race fans", d ? d + "D " + h + "H" : h + "H " + m + "M", "PUSH"]; }
    if (now < end) return ["Merry Christmas, race fans", "P1", "BOX BOX"];
    return ["Happy holidays, race fans", "P1", "COOL DOWN"];
  }
  function tell() { var w = words(), a = document.querySelector(".xm-pb1"), b = document.querySelector(".xm-pb2"), h = document.querySelector(".xm-tx h2"); if (!a) return; a.textContent = w[1]; b.textContent = w[2]; b.setAttribute("font-size", w[2].length > 7 ? 13 : w[2].length > 5 ? 17 : 20); if (h.textContent !== w[0]) h.textContent = w[0]; }
  document.addEventListener("pw:home", function () { if (!dead && root.contains(document.querySelector("main")) && !document.querySelector(".xm-banner") && document.getElementById("xm-style")) banner(); });
  function banner() {
    try { if (sessionStorage.getItem("pw_xm_closed") === "1") return; } catch (e) {}
    var main = document.querySelector("main"); if (!main || !main.querySelector(".hero") || QUIET.test(location.pathname)) return;
    var b = document.createElement("section"); b.className = "xm-banner"; b.setAttribute("aria-label", "Christmas greeting");
    b.innerHTML = scene() + '<div class="xm-tx"><h2></h2><p>' + (reduce ? "Wishing you a warm garage, full stockings and a fast 2027." : "Five red lights, then Santa is away. Watch the string of lights at the top.") + "</p>" + (reduce ? "" : '<button type="button" class="xm-go">Send Santa for a lap</button>') + '</div><button type="button" class="xm-x" aria-label="Close the Christmas greeting">×</button>';
    var at = main.querySelector(".xm-slot") || main.querySelector(".hero"); at.parentNode.insertBefore(b, at); if (at.className === "xm-slot") at.remove(); root.classList.remove("xm-hold"); tell(); setInterval(tell, 30000);
    b.querySelector(".xm-x").addEventListener("click", function () { b.remove(); try { sessionStorage.setItem("pw_xm_closed", "1"); } catch (e) {} });
    var g = b.querySelector(".xm-go"); if (g) g.addEventListener("click", function () { if (!on) setOn(true); quiet = false; launch(); });
  }

  /* ================= switch ================= */
  function setOn(v) {
    on = v; put("pw_xmas_motion", v ? "on" : "off"); root.classList.toggle("xm-mo", v); label();
    if (v) { santa.next = performance.now() + 9000; kick(); } else { endSanta(); sparks = []; drops = []; cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height); }
  }
  function label() { var s = document.querySelector(".xm-sw"); if (s) { s.innerHTML = '<i aria-hidden="true" style="font-style:normal">' + (on ? "❄️" : "☃️") + "</i><span>" + (on ? "Stop the snow" : "Let it snow") + "</span>"; s.setAttribute("aria-label", on ? "Stop the snow and Santa" : "Turn on the snow and Santa"); } }

  function add(tag, cls, html, to) { var e = document.createElement(tag); e.className = cls; if (html) e.innerHTML = html; (to || document.body).appendChild(e); return e; }
  function build() {
    var st = add("style", "", "", document.head); st.id = "xm-style"; st.textContent = CSS;
    var hd = document.querySelector("header.strip,header.top"), br = document.querySelector(".brand");
    if (hd) { lights = add("div", "xm-l", "", hd); lights.setAttribute("aria-hidden", "true"); drawLights(); } else lights = document.createElement("div");
    if (br) add("span", "xm-hat", HAT, br).setAttribute("aria-hidden", "true");
    banner();
    var ft = add("div", "xm-foot", foot()), bs = getComputedStyle(document.body); ft.setAttribute("aria-hidden", "true");
    ft.style.marginLeft = "-" + bs.paddingLeft; ft.style.marginRight = "-" + bs.paddingRight; ft.style.marginBottom = "-" + bs.paddingBottom;
    addEventListener("resize", resize);
    if (reduce) return;
    cv = add("canvas", "xm-cv"); cv.setAttribute("aria-hidden", "true"); cx = cv.getContext("2d"); if (!cx) return;
    santa.el = add("div", "xm-santa", SANTA); santa.el.setAttribute("aria-hidden", "true");
    var sw = add("button", "xm-sw"); sw.type = "button"; sw.addEventListener("click", function () { setOn(!on); }); label();
    theme(); new MutationObserver(theme).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    resize(); root.classList.toggle("xm-mo", on); santa.next = performance.now() + 1800;
    document.addEventListener("visibilitychange", kick); kick();
    if (forced) window.__xmas = { santa: santa, place: function (p, dir, y) { santa.w = santa.el.offsetWidth; santa.h = santa.el.offsetHeight; santa.dir = dir || 1; santa.y0 = y == null ? H * 0.3 : y; placeSanta(p); }, launch: launch, count: function () { return flakes.length; } };
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build); else build();

  // take everything down at the deadline if the page is still open
  var leftMs = END - Date.now();
  if (leftMs > 0 && leftMs < 2147483647) setTimeout(function () {
    dead = true; endSanta(); var x = document.querySelectorAll(".xm-banner,.xm-l,.xm-hat,.xm-foot,.xm-cv,.xm-santa,.xm-sw,#xm-style"); for (var i = 0; i < x.length; i++) x[i].remove(); root.classList.remove("xm-mo");
  }, leftMs);
})();
