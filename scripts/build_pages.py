#!/usr/bin/env python3
"""Build crawlable HTML pages for search engines, plus sitemap.xml.

Run from the repo root:  python3 scripts/build_pages.py

Writes real pages (no JavaScript needed to read them) for the 2026 standings, the calendar,
every Grand Prix, every driver, every team, every circuit and the games, plus machine-readable
JSON under /api/, llms.txt for AI assistants, robots.txt and sitemap.xml (a page's lastmod only
changes when its content does). Data comes from the same places the app uses:
the constants in index.html (standings, calendar, lap records) and the session results in data/.
Needs Node.js to read the constants from index.html.
"""
import hashlib, html, json, math, os, re, subprocess, unicodedata
from datetime import datetime, timedelta, timezone
from urllib.parse import urlencode as _ue, quote as _q
from zoneinfo import ZoneInfo

import replay_pages as RP
import data_journey_page as DJ
import make_page_og as OG
import driver_pages as DP

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = "https://pitwallf1.in"


def _years():
    """(season on show, live season). index.html holds the live season; until its first Grand Prix has a result the site shows the one before."""
    h = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read(); i = h.index("const LIVE=seasonOf(")
    y, n = int(re.search(r"const YEAR=(\d+);", h[i:]).group(1)), int(re.search(r"const COMPLETED=(\d+),", h[i:]).group(1))
    return (y if n else y - 1), y


YEAR, LIVE_YEAR = _years()   # YEAR also changes while main() goes through the finished seasons
SHOWN = YEAR
BRAND = "Pit Wall F1"
INSTAGRAM = "https://www.instagram.com/pitwall_f1_/"
NATIONS = {"ITA": "Italy", "GBR": "United Kingdom", "NED": "Netherlands", "MON": "Monaco", "AUS": "Australia", "FRA": "France",
           "NZL": "New Zealand", "ARG": "Argentina", "GER": "Germany", "BRA": "Brazil", "ESP": "Spain", "THA": "Thailand",
           "JPN": "Japan", "CAN": "Canada", "FIN": "Finland", "MEX": "Mexico"}
CIRCUIT_COUNTRY = {"bahrain": "Bahrain", "jeddah": "Saudi Arabia", "portimao": "Portugal", "istanbul": "Turkey", "imola": "Italy", "paul-ricard": "France", "sochi": "Russia"}
COUNTRY = {"AUS": "Australia", "CHN": "China", "JPN": "Japan", "MIA": "United States", "CAN": "Canada", "MON": "Monaco",
           "BCN": "Spain", "AUT": "Austria", "GBR": "United Kingdom", "BEL": "Belgium", "HUN": "Hungary", "NED": "Netherlands",
           "ITA": "Italy", "ESP": "Spain", "AZE": "Azerbaijan", "BHR": "Malaysia", "SGP": "Singapore", "USA": "United States",
           "MEX": "Mexico", "BRA": "Brazil", "LVG": "United States", "QAT": "Qatar", "ABU": "United Arab Emirates"}
SESSION_ORDER = ["Race", "Sprint", "Qualifying", "Sprint Qualifying", "Practice 3", "Practice 2", "Practice 1"]

e = html.escape


def slug(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def app_data():
    """The site's data, read from index.html with Node. Top level: the season on show (NOW in index.html). Also every season by itself:
    LIVE (the one the weekend scripts write to) and ARCHIVE {year: season} from data/archive."""
    js = r"""
const fs=require('fs'),vm=require('vm'),path=require('path');const h=fs.readFileSync(process.argv[1],'utf8'),dir=process.argv[2];
const a=h.indexOf('const TEAMS={'),b=h.indexOf('const POINTS=');const c={J:{}};vm.createContext(c);
if(fs.existsSync(dir))for(const f of fs.readdirSync(dir))if(/^\d{4}\.json$/.test(f))c.J[f.slice(0,4)]=JSON.parse(fs.readFileSync(path.join(dir,f),'utf8'));
vm.runInContext(h.slice(a,b)+';this.o={...NOW,TEAMS,LIVE,ARCHIVE:Object.fromEntries(Object.entries(J).map(([y,s])=>[y,seasonOf(s)])),LAP_RECORD,CHAMPIONS};',c);
const t0=h.indexOf('const TRACK_INFO={'),t1=h.indexOf('const TK={');
if(t0>0){vm.runInContext(h.slice(t0,t1)+';this.o.TRACK_INFO=TRACK_INFO;this.o.TRACK_SOURCES=TRACK_SOURCES;',c);
 const w=h.match(/id="wallData">(.*?)<\/script>/);c.o.WALL=w?JSON.parse(w[1]):{}}
process.stdout.write(JSON.stringify(c.o));"""
    out = subprocess.run(["node", "-e", js, os.path.join(ROOT, "index.html"), os.path.join(ROOT, "data", "archive")], capture_output=True, text=True, check=True).stdout
    A = json.loads(out)
    A["LEARN"] = learn_content()
    return A


def season_view(A, S):
    """The same data with another season at the top level."""
    rd = {t: int(r) for r, t in S["TRACK"].items()}
    return {**A, "GRID": None, **S, "TRACK_INFO": {k: {**v, "rd": rd.get(k, 0)} for k, v in (A.get("TRACK_INFO") or {}).items()}}


def learn_content():
    """The words of the Learn section (assets/learn/content.json, shared with the app), each with a picture from its 3D scene."""
    p = os.path.join(ROOT, "assets", "learn", "content.json")
    if not os.path.exists(p): return None
    L = json.load(open(p, encoding="utf-8"))
    pic = lambda name, alt: f'<img src="/assets/learn/stills/{name}.webp" alt="{html.escape(re.sub("<[^>]+>", "", alt))}" width="1200" height="750" loading="lazy">'
    for key, ep, pre in (("terms", "track", ""), ("tyres", "tyres", ""), ("tech", "tech", "t_"), ("people", "people", ""), ("sess", "weekend", ""), ("parts", "about", "")):
        for x in L[key]: x["pic"] = pic(f'{ep}-{pre}{x["id"]}', f'{x["name"]}: a 3D model')
    for x in L["limit"]: x["pic"] = pic(f'about-{x["id"]}', f'{x["t"]}: a 3D model of an F1 car')
    return L


def fmt_lap(s):
    if s is None: return "—"
    m = int(s // 60); r = s - m * 60
    return f"{m}:{r:06.3f}" if m else f"{r:.3f}"


def fmt_race(s):
    if s is None: return ""
    h = int(s // 3600); m = int(s % 3600 // 60); r = s % 60
    return f"{h}:{m:02d}:{r:06.3f}" if h else f"{m}:{r:06.3f}"


def nice_date(iso):
    d = datetime.fromisoformat(iso.replace("Z", "+00:00"))
    return f"{d.day} {d.strftime('%B')} {d.year}"


CSS = """
.hlw{margin:6px 0 18px}.hlbs{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}
.hlb{display:inline-flex;align-items:center;gap:7px;padding:7px 12px;border:1px solid var(--line);border-radius:4px;font-weight:700;font-size:14px;text-decoration:none;color:var(--fg)}
.hlb svg{width:18px;height:13px}.hlb.on{border-color:#FF2D2D;background:rgba(255,45,45,.12)}
.hlf{position:relative;display:block;width:100%;aspect-ratio:16/9;border:1px solid var(--line);border-radius:6px;background:radial-gradient(60% 80% at 50% 40%,#1c2230,#0a0c11);cursor:pointer;overflow:hidden;padding:0;color:var(--fg)}
.hlf iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
.hlp{position:absolute;left:50%;top:44%;width:84px;height:58px;margin:-29px 0 0 -42px;border-radius:14px;background:#FF2D2D;box-shadow:0 10px 30px rgba(255,45,45,.35)}
.hlp::after{content:"";position:absolute;left:34px;top:17px;border-left:22px solid #fff;border-top:12px solid transparent;border-bottom:12px solid transparent}
.hlt{position:absolute;left:0;right:0;top:62%;text-align:center;font-weight:800;font-size:18px;letter-spacing:.02em}
.h2h-win{color:#2FD480;font-weight:700}.h2h-lose{color:var(--muted)}main h3{margin:20px 0 8px;font-size:18px}
/* the page's own names for the main site's colours and fonts */
:root{--carbon:var(--bg);--panel-2:var(--panel2);--f-display:var(--fd);--f-body:var(--fb);--f-mono:var(--fm);--amber:#FFC93C;--green:#2FD480;--red-glow:rgba(225,6,0,.45);--r:4px}
:root{--bg:#0A0C11;--panel:#12161E;--panel2:#1A1F2A;--line:#262C39;--fg:#F1F3F7;--muted:#8C94A6;--red:#E10600;--purple:#B54BE8;
--fd:"Saira Condensed","Arial Narrow",Impact,sans-serif;--fb:"Barlow","Segoe UI",system-ui,sans-serif;--fm:"JetBrains Mono",ui-monospace,Menlo,Consolas,monospace;color-scheme:dark}
*{box-sizing:border-box}html{background:var(--bg);scrollbar-gutter:stable}
body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.6 var(--fb);-webkit-font-smoothing:antialiased;overflow-x:hidden;padding:0 max(16px,env(safe-area-inset-right,0px)) 32px max(16px,env(safe-area-inset-left,0px))}
.strip,.site-foot{font-size:15px;line-height:1.5}a{color:var(--fg);font-weight:600;text-decoration:none}
main :is(p,li,dd) a:not([class]),main .note a:not([class]){text-decoration:underline;text-decoration-color:var(--red);text-decoration-thickness:2px;text-underline-offset:4px}main :is(p,li,dd) a:not([class]):hover{color:var(--red)}
td a:hover,.crumbs a:hover{text-decoration:underline;text-decoration-color:var(--red);text-underline-offset:4px}:focus-visible{outline:2px solid #FFC93C;outline-offset:2px}
.w{max-width:1180px;margin:0 auto}main.w>:is(p,ul,ol):not([class]){max-width:80ch}
.who{display:inline-flex;align-items:center;gap:9px;vertical-align:middle}.who img{border-radius:50%;flex:none;display:block}td br+.who,td .who:not(:only-child){margin-block:2px}
.crumbs{font-size:13px;color:var(--muted);margin:22px 0 6px}.crumbs a{color:var(--muted);font-weight:500}
h1,h2,h3{font-family:var(--fd);text-transform:uppercase;line-height:1;margin:0;text-wrap:balance}
h1{font-size:clamp(34px,4.600vw,50px);font-weight:900;font-style:italic;margin:4px 0 8px}
h2{font-size:clamp(24px,3.4vw,32px);font-weight:900;font-style:italic;margin:36px 0 12px}
h3{font-size:20px;font-weight:800;margin:24px 0 8px}
.sub{color:var(--muted);margin:0 0 18px}
.lead{font-size:18px;max-width:72ch}
.tiles{display:flex;flex-wrap:wrap;gap:1px;background:var(--line);border:1px solid var(--line);border-radius:4px;overflow:hidden;margin:18px 0}
.tile{flex:1 1 150px;min-width:0;background:var(--panel);padding:12px 14px}.tile span{display:block;font:700 11px var(--fd);text-transform:uppercase;letter-spacing:.12em;color:var(--muted)}
.tile b{font:700 24px var(--fm)}.tile small{display:block;color:var(--muted);font-size:12px}
.tbl{overflow-x:auto;border:1px solid var(--line);border-radius:4px;background:var(--panel)}
table{width:100%;border-collapse:collapse;font-size:14px}
th{font:700 11px var(--fd);text-transform:uppercase;letter-spacing:.1em;color:var(--muted);text-align:left;padding:9px 10px;background:var(--panel2);white-space:nowrap}
td{padding:9px 12px;border-top:1px solid var(--line);white-space:nowrap}
td.n{font:700 14px var(--fm);text-align:right}th.n{text-align:right}
td.pos{font:italic 900 17px var(--fd);width:40px}
.sw{display:inline-block;width:4px;height:16px;vertical-align:-3px;margin-right:8px;background:var(--team,#888)}
button.btn{border:0;cursor:pointer}
.btn{display:inline-block;background:var(--red);color:#fff;font:800 13px var(--fd);text-transform:uppercase;letter-spacing:.08em;padding:9px 14px;border-radius:3px}
.btn:hover{text-decoration:none;filter:brightness(1.1)}
.note{color:var(--muted);font-size:14px}
.rec{border-left:3px solid var(--purple);padding:8px 12px;background:var(--panel);margin:16px 0}.rec b{color:var(--purple);font-family:var(--fm)}
.pager{display:flex;justify-content:space-between;gap:12px;margin:36px 0 0;flex-wrap:wrap}
details{margin:10px 0}summary{cursor:pointer;font:800 18px var(--fd);text-transform:uppercase}
:root[data-theme="light"]{--bg:#F3F4F7;--panel:#FFFFFF;--panel2:#EEF0F4;--line:#DCE0E7;--fg:#12151C;--muted:#5A6272;--red:#D70500;--purple:#8A32CF;color-scheme:light}
"""
THEME_HEAD = """<meta name="color-scheme" content="dark light">
<script>try{var t=localStorage.getItem("pw_theme");if(t!=="light")t="dark";document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme="dark"}</script>"""
THEME_BTN = """<button type="button" class="theme-btn" id="themeBtn" aria-label="Switch between light and dark mode" title="Light / dark mode" onclick="var r=document.documentElement,t=r.dataset.theme==='light'?'dark':'light';r.dataset.theme=t;try{localStorage.setItem('pw_theme',t)}catch(e){}"><svg class="moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" fill="currentColor"/></svg><svg class="sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.5" fill="currentColor"/><g stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></g></svg></button>"""


CHANGED = {}


def pole_at(rd, fastest=None):
    """Who started a round from pole. Penalties count (F1DB's starting grid, data/history.json); until that is in, the fastest qualifier."""
    if "g" not in POLES:
        try: g = json.load(open(os.path.join(ROOT, "data", "history.json"), encoding="utf-8")).get("grid") or {}
        except (OSError, ValueError): g = {}
        POLES["g"] = g.get("rounds", {}) if g.get("y") == YEAR else POLES.get("old") or {}
    return next((c for c, p in POLES["g"].get(str(rd), {}).items() if p == 1), fastest)


POLES = {}
FACES = {}  # "/drivers/<slug>/" -> small face picture, filled in main()

SHELL_KEYS = re.compile(r"(?:\.(?:strip|strip-in|brand|brand-txt|brand-name|brand-tag|champ-btn|troph|learn-cta|theme-btn|nav-yr|nav-news|site-foot|lg-links|ig|ig-ic)(?![\w-])|nav\.tabs)")


def css_rules(css):
    """Top-level rules of a stylesheet as (selector, whole rule)."""
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S); out, i = [], 0
    while (j := css.find("{", i)) != -1:
        d, k = 1, j + 1
        while d and k < len(css): d += {"{": 1, "}": -1}.get(css[k], 0); k += 1
        out.append((css[i:j].strip(), css[j + 1:k - 1])); i = k
    return out


def shell_css(css):
    """Only the rules that style the header, menu and footer, media queries included."""
    out = []
    for sel, body in css_rules(css):
        if sel.startswith("@media"):
            inner = shell_css(body)
            if inner: out.append(f"{sel}{{{inner}}}")
        elif sel.startswith("@keyframes"):
            if "ctaPulse" in sel: out.append(f"{sel}{{{body}}}")
        elif SHELL_KEYS.search(sel) and not re.search(r"\.(?:boot|embed|lg-body|boot-s)\b", sel): out.append(f"{sel}{{{body}}}")
    return "".join(out)


SHELL = {}


def app_source():
    """index.html, which is written for the 2026 season. Once a later season is on show, its titles, descriptions, headings and links say so."""
    s = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read(); Y = str(SHOWN)
    if SHOWN == 2026: return s
    for a, b in (("live 2026 standings", f"live {Y} standings"), ("F1 2026, F1 standings", f"F1 {Y}, F1 standings"), ("Formula 1 2026 standings, stats", f"Formula 1 {Y} standings, stats"),
                 ('<span class="nav-yr" aria-hidden="true">2026<', f'<span class="nav-yr" aria-hidden="true">{Y}<'), ('Season recap <span class="yr">2026<', f'Season recap <span class="yr">{Y}<'),
                 ('id="rpCalH">2026,', f'id="rpCalH">{Y},'), ("/formula-1-standings-2026/", f"/formula-1-standings-{Y}/"), (">2026 standings<", f">{Y} standings<"),
                 ("/f1-results-2026/", f"/f1-results-{Y}/"), (">2026 results<", f">{Y} results<")):
        if a not in s: print(f"  app_source: {a!r} isn't in index.html any more")
        s = s.replace(a, b)
    s = re.sub(r'(id="rpCalLab">)[^<]*', r"\1Winners, highlights and replays", s, count=1); s = re.sub(r'(<p class="cal-note" id="rpNote">).*?</p>', r"\1</p>", s, count=1, flags=re.S)
    def meta(m):
        M = json.loads(m.group(1))
        for k, v in M.items():
            if k.startswith("learn/"): continue
            for f in ("t", "d", "h", "c"):
                if f in v: v[f] = v[f].replace("2026", Y)
        M["replay"]["og"] = "standings"
        if SHOWN != LIVE_YEAR or re.search(r"const COMPLETED=(\d+), TOTAL=\1;", s): return "const ROUTE_META=" + json.dumps(M, ensure_ascii=False, separators=(",", ":")) + ";\n"  # the season is over
        M["standings"]["d"] = f"Live Formula 1 {Y} drivers' and constructors' standings, the next race countdown in your time zone, and every result of the season."
        M["replay"].update(t=f"F1 {Y} season so far: standings, title fight and every race", h=f"F1 {Y} season recap",
                           d=f"The {Y} Formula 1 season so far: the title fight replayed race by race, and every round's winner, highlights and replay.")
        M["title-fight"].update(t=f"F1 {Y} title fight: who can still win the championship?", d=f"The {Y} Formula 1 title maths: points still available, who can still be champion, and a what-if for the next race.")
        return "const ROUTE_META=" + json.dumps(M, ensure_ascii=False, separators=(",", ":")) + ";\n"
    return re.sub(r"const ROUTE_META=(\{.*?\});\n", meta, s, count=1)


def shell():
    """The main site's own header and footer. Taken from index.html at build time so the two can never look different."""
    if SHELL: return SHELL
    src = app_source()
    SHELL["css"] = shell_css("\n".join(re.findall(r"<style[^>]*>(.*?)</style>", src, re.S)))
    h = re.search(r'<header class="strip">.*?</header>', src, re.S).group(0)
    h = re.sub(r'<button type="button" class="champ-btn" id="champBtn"([^>]*)>(.*?)</button>', r'<a class="champ-btn" href="/formula-1-world-champions/"\1>\2</a>', h, flags=re.S)
    h = re.sub(r'<button type="button" class="theme-btn".*?</button>', lambda m: THEME_BTN, h, flags=re.S)
    SHELL["header"] = h
    SHELL["explore"] = re.search(r'<nav class="lg-links" aria-label="Explore">.*?</nav>', src, re.S).group(0)
    ig = re.search(r'instagram:"([^"]*)"', src); icon = re.search(r"const IG_ICON=`(.*?)`", src, re.S)
    SHELL["ig"] = f'<a class="ig" href="https://www.instagram.com/{ig.group(1)}/" target="_blank" rel="noopener">{icon.group(1)}<span>Follow <b>@{ig.group(1)}</b> on Instagram</span></a>' if ig and ig.group(1) else ""
    return SHELL


def nav_for(path):
    """Which menu item a page belongs to."""
    if path in ("/learn-f1/", "/how-fast-is-an-f1-car/") or path.startswith("/learn-f1/"): return "/learn"
    if path.startswith("/circuits/"): return "/tracks"
    if path.startswith("/f1-reaction-test/"): return "/games"
    if path.startswith("/drivers/"): return "/drivers/"
    if path.startswith(("/next-f1-race/", "/watch-f1-in-india/", "/subscribe/")) or path == f"/f1-calendar-{LIVE_YEAR}/" or path.endswith("-testing/") or (path.startswith("/races/") and f"-{LIVE_YEAR}/" in path): return "/schedule"
    if path.startswith(("/races/", "/formula-1-standings-", "/f1-results-", "/f1-stats-", "/f1-calendar-")) or path.endswith("-season-review/"): return "/replay"
    return ""


def header_for(path):
    n = nav_for(path); h = shell()["header"]
    return h.replace(f'href="{n}"', f'href="{n}" aria-current="page"', 1) if n else h


def with_faces(body):
    """Give every driver named in a table his face."""
    def cell(m):
        return m.group(1) + re.sub(r'<a href="(/drivers/[a-z0-9-]+/)">', lambda a: f'<a class="who" href="{a.group(1)}"><img src="{FACES[a.group(1)]}" alt="" width="28" height="28" loading="lazy" decoding="async">' if a.group(1) in FACES else a.group(0), m.group(2)) + "</td>"
    return re.sub(r"(<td[^>]*>)((?:(?!</td>).)*)</td>", cell, body, flags=re.S)


OG_BY_PREFIX = [("/circuits/", "circuits"), ("/f1-reaction-test/", "reaction"), ("/formula-1-standings-", "standings"),
                ("/f1-calendar-", "calendar"), ("/races/", "calendar"), ("/formula-1-world-champions/", "champions"), ("/drivers/", "drivers"), ("/teams/", "teams")]


def og_image(path, og):
    og = og or next((k for p, k in OG_BY_PREFIX if path.startswith(p)), None)
    y = (re.search(r"20(?:2[7-9]|[3-9]\d)", path) or [YEAR if YEAR != 2026 else ""])[0]
    if og and y and os.path.exists(os.path.join(ROOT, "assets", "og", f"{og}-{y}.jpg")): og = f"{og}-{y}"  # scripts/make_og.py
    return f"{SITE}/assets/og/{og}.jpg" if og and os.path.exists(os.path.join(ROOT, "assets", "og", f"{og}.jpg")) else f"{SITE}/assets/og-image.png"


FIA = {"@type": "Organization", "name": "FIA (Fédération Internationale de l'Automobile)", "url": "https://www.fia.com/"}


def event_extras(A, start, minutes, desc, image):
    """Fields Google's Events report asks for: end time, description, image, who takes part and who runs it."""
    st = datetime.fromisoformat(start.replace("Z", "+00:00"))
    return {"endDate": (st + timedelta(minutes=minutes)).isoformat().replace("+00:00", "Z"), "description": desc, "image": [image],
            "performer": [{"@type": "SportsTeam", "name": t} for t in A["TEAMS"]], "organizer": FIA}


def goatcounter_head():
    """GoatCounter tag when SITE.goatcounter is set in index.html (free, no cookies)."""
    try:
        m = re.search(r'goatcounter:"([a-z0-9-]*)"', open(os.path.join(ROOT, "index.html"), encoding="utf-8").read())
    except OSError:
        return ""
    return f'<script data-goatcounter="https://{m.group(1)}.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>\n' if m and m.group(1) else ""


def singular(t):
    """After the first race of a season: "1 rounds", "1 wins" -> "1 round", "1 win"."""
    t = re.sub(r"(?<![\d.,:–-])1 different drivers have", "1 driver has", t)
    return re.sub(r"(?<![\d.,:–-])1((?:</b>)? )(round|race|win|pole|podium|point|retirement)s\b(?! finish)", r"1\1\2", t)


def page(path, title, desc, body, crumbs, ld=None, extra_head="", ld_list=None, og=None):
    if YEAR == LIVE_YEAR: desc, body = singular(desc), singular(body)
    url = f"{SITE}{path}"
    trail = [{"@type": "ListItem", "position": i + 1, "name": n, "item": SITE + p} for i, (n, p) in enumerate([("Home", "/")] + crumbs)]
    blocks = [{"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": trail}] + ([ld] if ld else []) + (ld_list or [])
    crumb_html = " › ".join([f'<a href="/">Home</a>'] + [f'<a href="{p}">{e(n)}</a>' if i < len(crumbs) - 1 else e(n) for i, (n, p) in enumerate(crumbs)])
    doc = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="{BRAND}">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{og_image(path, og)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="{og_image(path, og)}">
<meta name="theme-color" content="#0A0C11">
{THEME_HEAD}
{goatcounter_head()}<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon-96.png" type="image/png" sizes="96x96">
<link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="alternate" type="application/rss+xml" title="Pit Wall F1: race stories" href="/feed.xml">
<script src="/assets/newyear.js" defer></script>
<script src="/assets/alerts.js" defer></script>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Saira+Condensed:wght@700;800;900&family=Barlow:wght@400;500;700&family=JetBrains+Mono:wght@500;700&display=swap">
<style>{CSS}{shell()["css"]}</style>
{extra_head}
{''.join(f'<script type="application/ld+json">{json.dumps(b, ensure_ascii=False)}</script>' for b in blocks)}
</head>
<body>
{header_for(path)}
<main class="w">
<div class="crumbs">{crumb_html}</div>
{with_faces(body)}
</main>
<footer class="w"><div class="site-foot">{shell()["explore"]}
<p>This website is unofficial and is not associated in any way with the Formula 1 companies. F1, FORMULA ONE, FORMULA 1, FIA FORMULA ONE WORLD CHAMPIONSHIP, GRAND PRIX and related marks are trade marks of Formula One Licensing B.V.</p>
{shell()["ig"]}
<nav class="lg-links" aria-label="Legal"><a href="/privacy">Privacy Policy</a><span aria-hidden="true">|</span><a href="/terms">Terms</a><span aria-hidden="true">|</span><a href="/contact">Contact us</a><span aria-hidden="true">|</span><a href="/about">About us</a></nav>
<p>©{YEAR} {BRAND}. Timing data from OpenF1.</p></div></footer>
<script>(function(){{var n=document.querySelector("nav.tabs"),a=n&&n.querySelector("[aria-current]");function f(){{var m=n.scrollWidth-n.clientWidth;n.classList.toggle("nav-fl",n.scrollLeft>4);n.classList.toggle("nav-fr",m>4&&n.scrollLeft<m-4)}}if(!n)return;if(a)n.scrollLeft=Math.max(0,a.offsetLeft-n.offsetLeft-(n.clientWidth-a.offsetWidth)/2);n.addEventListener("scroll",f,{{passive:true}});addEventListener("resize",f);f()}})()</script>
</body>
</html>
"""
    out = os.path.join(ROOT, path.strip("/"), "index.html")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    old = open(out).read() if os.path.exists(out) else None
    CHANGED[path] = old != doc
    if old != doc: open(out, "w").write(doc)
    return path


def main():
    """Every season in data/archive keeps its own pages (standings, races, stories, results, stats, review, drivers), made again on each
    build so the menu and look never fall behind. Then the season on show, with everything that isn't tied to one year."""
    global YEAR
    A = app_data(); feed = []; pages = []
    running = SHOWN == LIVE_YEAR and A["COMPLETED"] < A["TOTAL"]  # the live season has results: its pages take over
    for y in sorted(int(k) for k in A["ARCHIVE"] if int(k) < SHOWN):
        YEAR = y; pages += build(season_view(A, A["ARCHIVE"][str(y)]), feed, A, coming=running and y == SHOWN - 1)
    early = set() if SHOWN == LIVE_YEAR else {round_at(x["date"], A["LIVE"]["RACES"]) for x in json.load(open(os.path.join(ROOT, "data", "index.json")))} - {None}
    if early: YEAR = LIVE_YEAR; pages += build(season_view(A, A["LIVE"]), feed, races_only=True)
    YEAR = SHOWN; rest, app_urls = build(A, feed, early=early)
    pages += rest
    write_sitemap(pages, app_urls)


def write_sitemap(pages, app_urls):
    """lastmod only moves when a page actually changes"""
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    smp = os.path.join(ROOT, "sitemap.xml")
    old = dict(re.findall(r"<loc>([^<]+)</loc><lastmod>([^<]+)</lastmod>", open(smp).read())) if os.path.exists(smp) else {}
    urls = ["/"] + app_urls + pages
    def lm(u):
        if u == "/": return today if CHANGED.get(f"/formula-1-standings-{SHOWN}/") or SITE + "/" not in old else old[SITE + "/"]
        return today if CHANGED.get(u, True) or SITE + u not in old else old[SITE + u]
    sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join(
        f"  <url><loc>{SITE}{u}</loc><lastmod>{lm(u)}</lastmod></url>\n" for u in urls) + "</urlset>\n"
    open(smp, "w").write(sm)
    OG.finish()
    print(f"Built {len(pages)} pages and sitemap.xml ({sum(1 for u in urls if lm(u) == today)} updated today)")


def round_at(iso, RACES):
    """The round a session belongs to: the next race within four days."""
    t = datetime.fromisoformat(iso).timestamp(); best = None
    for r in RACES:
        diff = utc(r["race"]).timestamp() - t
        if -6 * 3600 < diff < 4 * 86400 and (best is None or diff < best[0]): best = (diff, r["rd"])
    return best[1] if best else None


def build(A, FEED, top=None, coming=False, early=(), races_only=False):
    """All pages of season YEAR. top: the data of the season on show, when this is an earlier one: then only the pages that belong to the
    year are made, and with coming=True also the live season's calendar, line-ups, testing and the races still to be run.
    early, races_only: the opening weekend, when the new season has sessions but no Grand Prix result yet."""
    T, D, C, RACES = A["TEAMS"], A["DRIVERS"], A["CONSTRUCTORS"], A["RACES"]
    done = A["COMPLETED"]; total = A["TOTAL"]
    global NAV_YEAR
    NAV_YEAR = LIVE_YEAR; POLES.clear(); POLES["old"] = A.get("GRID")
    now_codes = {d["code"] for d in top["DRIVERS"]} if top else set()
    dpath = lambda code: f"/drivers/{dslug[code]}/" + (f"{YEAR}/" if code in now_codes else "")  # a driver still racing keeps the address; old seasons get /<year>/
    by_code = {d["code"]: d for d in D}
    dslug = {d["code"]: slug(f"{d['first']} {d['last']}") for d in D}
    tslug = {t: slug(t.replace(" F1 Team", "")) for t in T}
    gp_long = lambda r: A["LONG_NAMES"].get(str(r["rd"])) or r["name"].replace(" GP", " Grand Prix")
    rslug = {r["rd"]: slug(f"{gp_long(r)} {YEAR}") for r in RACES}
    race_url = lambda rd: f"/races/{rslug[rd]}/"
    drv = lambda code: f'<a href="/drivers/{dslug[code]}/">{e(by_code[code]["first"])} {e(by_code[code]["last"])}</a>' if code in by_code else e(code)
    for c, sl in dslug.items():
        if os.path.exists(os.path.join(ROOT, "assets", "home", c.lower() + "-f.webp")): FACES[f"/drivers/{sl}/"] = f"/assets/home/{c.lower()}-f.webp"
    team_link = lambda t: f'<a href="/teams/{tslug[t]}/">{e(t)}</a>' if t in tslug else e(t)
    tc = lambda t: T.get(t, {}).get("c", "#888")
    wins = {}
    for r in RACES:
        if r.get("win"): wins[r["win"]] = wins.get(r["win"], 0) + 1
    swins = {}
    for v in A["SPRINT_WIN"].values(): swins[v[0]] = swins.get(v[0], 0) + 1

    # sessions with replay data, grouped by round
    idx = json.load(open(os.path.join(ROOT, "data", "index.json")))
    sess = {}
    for s in idx:
        rd = round_at(s["date"], RACES)
        if rd: sess.setdefault(rd, {})[s["type"]] = s["sk"]
    cache = {}
    def sdata(sk):
        if sk not in cache: cache[sk] = json.load(open(os.path.join(ROOT, "data", f"{sk}.json")))
        return cache[sk]
    def finish(rd, code, kind="Race"):
        sk = sess.get(rd, {}).get(kind)
        if not sk: return None
        d = sdata(sk); num = {x["c"]: x["n"] for x in d["drivers"]}
        for r in d["result"]:
            if r[1] == num.get(code): return r[4] or r[0]
        return None
    leader, second = D[0], D[1]
    CHL = (A.get("CHAMPIONS") or [[0, ""]])[-1]
    champ_now = CHL[0] == YEAR and CHL[1] == f"{leader['first']} {leader['last']}"
    left = (total - done) * 25
    pages = []

    # ---------- standings ----------
    if not races_only:
        board = season_finish(A, D, C, RACES, None, lambda d: dslug[d["code"]], gp_long, full=True)
        body = f"""<h1>Formula 1 standings {YEAR}</h1>
<p class="sub">Drivers' and constructors' championships after round {done} of {total}, the {e(gp_long(RACES[done-1]))}.</p>
<p class="lead">{drv(leader["code"])} {"is the " + str(YEAR) + " Formula 1 World Champion. He has" if champ_now else "leads the " + str(YEAR) + " drivers' championship with"} {leader["pts"]} points, {leader["pts"]-second["pts"]} more than {drv(second["code"])}. {f"With {total-done} races left, {left} points are still available. " if done < total else ""}{team_link(C[0][0])} {"won" if done == total else "lead"} the constructors' championship on {C[0][1]} points.</p>
{board}
<p class="note" style="margin-top:16px">Want the title maths? <a href="/title-fight">See who can still win the {YEAR} championship</a>, or <a href="/replay">replay the season round by round</a>.</p>"""
        pages.append(page(f"/formula-1-standings-{YEAR}/", f"F1 {YEAR} standings: drivers' & constructors' table | {BRAND}",
                          f"Formula 1 {YEAR} championship standings after round {done}: {leader['first']} {leader['last']} leads on {leader['pts']} points. Full drivers' and constructors' tables with wins and gaps.",
                          body, [(f"{YEAR} standings", f"/formula-1-standings-{YEAR}/")]))

    # ---------- calendar (while the season runs, build_next_season makes it, with every session time) ----------
    full_cal = not races_only and (top or done == total or not live_season())
    crow = []
    for r in RACES:
        rd = r["rd"]; res = ""
        if r.get("win"): res = f'Winner: {drv(r["win"])}'
        elif sess.get(rd): res = "Weekend under way"
        crow.append(f'<tr><td class="pos">{rd}</td><td><a href="{race_url(rd)}">{e(gp_long(r))}</a>{" · Sprint" if r["sprint"] else ""}</td><td>{e(r["circuit"])}, {e(r["place"])}</td><td>{e(r["dates"])}</td><td>{res}</td></tr>')
    ahead = "" if LIVE_YEAR == YEAR else f'<p class="note" style="margin-top:16px"><b>Looking ahead?</b> The <a href="/f1-calendar-{LIVE_YEAR}/">{LIVE_YEAR} F1 calendar</a> is out, with 24 races and pre-season testing in Bahrain.</p>'
    body = f"""<h1>F1 calendar {YEAR}</h1>
<p class="sub">All {total} rounds of the {YEAR} Formula 1 World Championship, with circuits, dates, winners and session results.</p>
<p class="lead">The {YEAR} season runs from the {e(gp_long(RACES[0]))} in March to the {e(gp_long(RACES[-1]))} in December, with {["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"][sum(1 for x in RACES if x["sprint"])]} sprint weekends.{" The Saudi Arabian Grand Prix was cancelled and the Bahrain Grand Prix moved to Sepang, Malaysia." if YEAR == 2026 else ""}</p>
<div class="tbl"><table><thead><tr><th>Rd</th><th>Grand Prix</th><th>Circuit</th><th>Dates</th><th>Result</th></tr></thead><tbody>{''.join(crow)}</tbody></table></div>
{ahead}
<p class="note" style="margin-top:8px">Session times in your own time zone, with live countdowns: <a href="/schedule">open the interactive schedule</a>. Or <a href="/subscribe/"><b>add every session to your calendar</b></a> (Google, Apple, Outlook): times update automatically.</p>"""
    if full_cal: pages.append(page(f"/f1-calendar-{YEAR}/", f"F1 {YEAR} calendar: every Grand Prix, date and result | {BRAND}",
                      f"The full {YEAR} Formula 1 calendar: all {total} Grands Prix with circuits, dates, sprint weekends, winners and results.",
                      body, [(f"{YEAR} calendar", f"/f1-calendar-{YEAR}/")]))

    # ---------- races ----------
    def result_table(sk, kind):
        d = sdata(sk); dm = {x["n"]: x for x in d["drivers"]}
        if d.get("note"):  # a session where nobody set a time: say so, and list who ran
            ran = ", ".join(drv(dm[r[1]]["c"]) if dm[r[1]]["c"] in by_code else e(f'{dm[r[1]]["f"]} {dm[r[1]]["l"]}') for r in d["result"] if r[1] in dm)
            return f'<p class="lead" style="margin:0">{e(d["note"])}</p><p class="note" style="margin-top:8px">Drivers who went out: {ran}.</p>'
        q = "Qualifying" in kind
        head = "<th class='n'>Q1</th><th class='n'>Q2</th><th class='n'>Q3</th>" if q else ("<th class='n'>Best lap</th><th class='n'>Gap</th>" if kind.startswith("Practice") else "<th class='n'>Time / gap</th><th class='n'>Points</th>")
        trs = []
        for i, r in enumerate(d["result"]):
            x = dm.get(r[1])
            if not x: continue
            name = drv(x["c"]) if x["c"] in by_code else e(f'{x["f"]} {x["l"]}')
            if q:
                qs = r[6] if isinstance(r[6], list) else []
                cells = "".join(f"<td class='n'>{fmt_lap(qs[k]) if k < len(qs) and qs[k] is not None else '—'}</td>" for k in range(3))
            elif kind.startswith("Practice"):
                cells = f"<td class='n'>{fmt_lap(r[6]) if isinstance(r[6], (int, float)) else '—'}</td><td class='n'>{'+%.3f' % r[3] if i and isinstance(r[3], (int, float)) else ''}</td>"
            else:
                g = r[4] or (fmt_race(r[6]) if i == 0 else ("+%.3f" % r[3] if isinstance(r[3], (int, float)) else (r[3] or "")))
                cells = f"<td class='n'>{e(str(g))}</td><td class='n'>{int(r[5]) if r[5] else ''}</td>"
            trs.append(f'<tr style="--team:{x["col"]}"><td class="pos">{r[0] if r[0] is not None else "–"}</td><td><span class="sw"></span>{name}</td><td>{e(x["t"])}</td>{cells}</tr>')
        return f'<div class="tbl"><table><thead><tr><th>Pos</th><th>Driver</th><th>Team</th>{head}</tr></thead><tbody>{"".join(trs)}</tbody></table></div><p style="margin:10px 0 0"><a class="btn" href="/race-centre?replay={sk}">Watch the {e(kind.lower())} replay</a></p>'

    for i, r in enumerate(RACES):
        rd = r["rd"]; name = gp_long(r); have = sess.get(rd, {})
        if not full_cal and not have and not r.get("win"): continue  # not started: the India-time page (build_india) is still at this address
        start = r["race"]
        L = A["LAP_RECORD"].get(r["track"])
        pole = None
        if have.get("Qualifying"):
            d = sdata(have["Qualifying"]); dm = {x["n"]: x["c"] for x in d["drivers"]}
            if d["result"]: pole = pole_at(rd, dm.get(d["result"][0][1]))
        if r.get("win"):
            sw = A["SPRINT_WIN"].get(str(rd))
            lead = f'{drv(r["win"])} won the {YEAR} {e(name)} for {team_link(r["winTeam"])}, in a race time of {e(r["time"])}.'
            if pole: lead += ' He started from pole position.' if pole == r["win"] else f' {drv(pole)} started from pole position.'
            if sw: lead += f' {drv(sw[0])} won the sprint.'
        else:
            lead = f'The {YEAR} {e(name)} is round {rd} of {total}, held at {e(r["circuit"])} in {e(r["place"])} on {e(r["dates"])} {YEAR}. The race starts at {datetime.fromisoformat(start.replace("Z","+00:00")).strftime("%H:%M")} UTC on {nice_date(start)}.'
            if pole: lead += f' {drv(pole)} took pole position.'
        secs = []
        for kind in SESSION_ORDER:
            if kind in have:
                tag = "h2" if kind in ("Race", "Qualifying", "Sprint") else "h3"
                block = f"<{tag}>{e(kind)} results</{tag}>{result_table(have[kind], kind)}"
                secs.append(block if tag == "h2" else f"<details><summary>{e(kind)} results</summary>{result_table(have[kind], kind)}</details>")
        rec = f'<div class="rec">Lap record: <b>{e(L[0])}</b>, {e(L[1])} ({e(L[2])}, {L[3]})</div>' if L else ""
        csl = r["track"] if r["track"] in (A.get("TRACK_INFO") or {}) else None
        wk = [x for x in A.get("SESSIONS", []) if x["rd"] == rd]
        if wk and not r.get("win"):
            trs = "".join(f'<tr><td>{e(x["n"])}</td><td>{datetime.fromisoformat(x["t"].replace("Z", "+00:00")).strftime("%A %d %B")}</td><td class="n">{datetime.fromisoformat(x["t"].replace("Z", "+00:00")).strftime("%H:%M")}</td><td class="n" data-local="{x["t"]}"></td></tr>' for x in wk)
            rec += f"""<h2>Weekend schedule</h2>
<div class="tbl"><table><thead><tr><th>Session</th><th>Day (UTC)</th><th class="n">UTC</th><th class="n">Your time</th></tr></thead><tbody>{trs}</tbody></table></div>
<script>document.querySelectorAll("[data-local]").forEach(function(el){{var d=new Date(el.getAttribute("data-local"));el.textContent=d.toLocaleString([],{{weekday:"short",hour:"2-digit",minute:"2-digit"}})}})</script>"""
        tj = os.path.join(ROOT, "data", "tracks", f"{csl}.json") if csl else None
        if tj and os.path.exists(tj):
            TJ = json.load(open(tj)); st = TJ["stats"]; src = TJ["source"]; I = A["TRACK_INFO"][csl]
            slow = min(TJ["corners"], key=lambda c: c["v"]) if TJ.get("corners") else None
            laps_n = 78 if csl == "monaco" else math.ceil(305 / I["length"])
            rec += f"""<h2>The track in numbers</h2>
<div class="tiles"><div class="tile"><span>Length</span><b>{I["length"]:.3f} km</b></div><div class="tile"><span>Corners</span><b>{I["turns"]}</b></div><div class="tile"><span>Race laps</span><b>{laps_n}</b></div><div class="tile"><span>Top speed</span><b>{st["vmax"]} km/h</b></div><div class="tile"><span>Full throttle</span><b>{st["fullThrottle"]}%</b></div></div>
<p>On the {src["year"]} pole lap, {e(src["driverName"])} ({e(src["team"])}) went round in {fmt_lap(TJ["lapTime"])}: a top speed of {st["vmax"]} km/h, flat out for {st["fullThrottle"]}% of the lap, {st["gearChanges"]} gear changes{f', and the slowest corner taken at {slow["v"]} km/h in {slow["gear"]}{"st" if slow["gear"] == 1 else "nd" if slow["gear"] == 2 else "rd" if slow["gear"] == 3 else "th"} gear' if slow else ''}. The lap climbs and falls {st["elev"]:.0f} metres from its lowest to its highest point.</p>"""
        if csl: rec += f'<p class="note">About the track: <a href="/circuits/{csl}/">{e(r["circuit"])} map, facts and pole lap telemetry</a>, or <a href="/tracks/{csl}">explore it in 3D</a>.</p>'
        SF = os.path.join(ROOT, "data", f"season-{YEAR}.json")
        SN = json.load(open(SF, encoding="utf-8")) if not r.get("win") and os.path.exists(SF) else None
        SR = next((x for x in SN["rounds"] if x.get("page") == race_url(rd)), None) if SN and SN.get("india") else None
        if SR: rec = IN_CSS + india_times(SN, SR)[0] + rec + LOCAL_JS + IN_JS
        rp_links = " ".join(f'<a class="btn" href="{race_url(rd)}{"replay" if k == "Race" else "sprint-replay"}/">{"Race" if k == "Race" else "Sprint"} story &amp; lap chart →</a>' for k in ("Race", "Sprint") if have.get(k))
        if rp_links: rp_links = f'<p style="margin:14px 0">{rp_links}</p>'
        hv = highlights_html(rd, name)
        prev = f'<a href="{race_url(RACES[i-1]["rd"])}">← {e(gp_long(RACES[i-1]))}</a>' if i else "<span></span>"
        nxt = f'<a href="{race_url(RACES[i+1]["rd"])}">{e(gp_long(RACES[i+1]))} →</a>' if i + 1 < len(RACES) else "<span></span>"
        body = f"""<h1>{e(name)} {YEAR}</h1>
<p class="sub">Round {rd} of {total} · {e(r["circuit"])}, {e(r["place"])} · {e(r["dates"])} {YEAR}{" · Sprint weekend" if r["sprint"] else ""}</p>
<p class="lead">{lead}</p>{hv}{rec}
{rp_links}
{''.join(secs) or '<p class="note">Results appear here about 30 to 45 minutes after each session ends.</p>'}
<div class="pager">{prev}<a href="/f1-calendar-{YEAR}/">Full calendar</a>{nxt}</div>"""
        desc = (f'{name} {YEAR} results: {by_code[r["win"]]["first"]} {by_code[r["win"]]["last"]} won at {r["circuit"]}. Race, qualifying and practice results, lap record and full replays.'
                if r.get("win") and r["win"] in by_code else f'{name} {YEAR} at {r["circuit"]}, {r["dates"]}: schedule, results from every session, lap record and full replays.')
        ld = {"@context": "https://schema.org", "@type": "SportsEvent", "@id": SITE + race_url(rd) + "#event", "name": f"{YEAR} {name}", "sport": "Formula 1",
              "startDate": start, "eventStatus": "https://schema.org/EventScheduled", "eventAttendanceMode": "https://schema.org/OfflineEventAttendanceMode",
              "location": {"@type": "Place", "name": r["circuit"], "address": {"@type": "PostalAddress", "addressLocality": r["place"], "addressCountry": COUNTRY.get(r["short"], "")}},
              "url": SITE + race_url(rd), **event_extras(A, start, 120, desc, og_image(race_url(rd), None))}
        if r.get("win") and r["win"] in by_code:
            ld["winner"] = {"@type": "Person", "name": f'{by_code[r["win"]]["first"]} {by_code[r["win"]]["last"]}'}
        pod = []
        if have.get("Race"):
            dd = sdata(have["Race"]); dm = {x["n"]: x for x in dd["drivers"]}
            pod = [[dm[x[1]]["c"], dm[x[1]]["col"]] for x in dd["result"][:3] if x[1] in dm]
        short_name = name.replace(" Grand Prix", " GP")
        rspec = {"kicker": f"Round {rd} · {r['dates']} {YEAR}", "title": [short_name, f"{YEAR} results" if pod else "Race preview"], "sub": r["circuit"], "track": csl,
                 "accent": pod[0][1] if pod else "#E10600"}
        if pod: rspec["podium"] = pod
        elif tj and os.path.exists(tj): rspec["stats"] = [["Race day", datetime.fromisoformat(start.replace("Z", "+00:00")).strftime("%d %b")], ["Laps", laps_n], ["Top speed", f'{st["vmax"]}']]
        rog = OG.ensure(f"race-{rslug[rd]}", rspec)
        pages.append(page(race_url(rd), f"{name} {YEAR}: results, qualifying and lap record | {BRAND}", desc, body,
                          [(f"{YEAR} calendar", f"/f1-calendar-{YEAR}/"), (name, race_url(rd))], ld, og=rog))
        for kind in ("Race", "Sprint"):
            if not have.get(kind): continue
            sk = have[kind]; d = sdata(sk)
            if not d.get("laps") or len(d.get("result", [])) < 3: continue
            S = RP.race_stats(d)
            fb = RP.fastest(d)
            fl = (fmt_lap(fb[0]), fb[1]) if fb else None
            if kind == "Race" and r.get("fl") and r.get("flBy"):
                fl = (fmt_lap(r["fl"]), next((x["n"] for x in d["drivers"] if x["c"] == r["flBy"]), None))
            paras = RP.story(d, S, kind, name, YEAR, fl, None, drv)
            word = "race" if kind == "Race" else "sprint"
            why = {}
            for head, t in RP.why(d, S, drv):
                why.setdefault(head, []).append(t)
            why_html = (f'<h2>Why the {word} went this way</h2><div class="story why">' + "".join(f"<p><b>{e(h)}.</b> {' '.join(ts)}</p>" for h, ts in why.items())
                        + "<p class=\"note\">Worked out from the lap times, pit-lane log and lap-by-lap order. Race pace is each driver's median lap, leaving out lap 1, in- and out-laps and safety car laps.</p></div>") if why else ""
            path = f"{race_url(rd)}{'replay' if kind == 'Race' else 'sprint-replay'}/"
            plain = re.sub("<[^>]+>", "", paras[0])
            rbody = f"""<h1>{e(name)} {YEAR}: {word} replay &amp; lap-by-lap story</h1>
<p class="sub">Round {rd} of {total} · {e(r["circuit"])}, {e(r["place"])} · {e(r["dates"])} {YEAR} · {S["total"]} laps</p>
<p class="lead">{paras[0]}</p>
<div class="rp-cta"><a class="btn primary" href="/race-centre?replay={sk}">▶ Watch the full {word} replay</a><span class="note">Timing tower, track map, race control messages and team radio, lap by lap.</span></div>
<h2>How the {word} unfolded</h2><div class="story">{"".join(f"<p>{x}</p>" for x in paras[1:])}</div>
{why_html}<h2>Lap by lap</h2>{RP.position_chart(d, S, f"Position of every driver on every lap of the {YEAR} {name} {word}")}
<h2>Tyre strategy</h2>{RP.tyre_chart(d, S)}
<h2>Final classification</h2>{result_table(sk, kind)}
<div class="pager"><a href="{race_url(rd)}">← All {e(name)} results</a>{"" if races_only else f'<a href="/f1-results-{YEAR}/">{YEAR} results</a><a href="/f1-stats-{YEAR}/">{YEAR} stats</a>'}<a href="/subscribe/">Get every race story (RSS)</a></div>"""
            rld = {"@context": "https://schema.org", "@type": "Article", "headline": f"{name} {YEAR} {word} replay and lap-by-lap story",
                   "description": plain, "url": SITE + path, "inLanguage": "en", "datePublished": d["date"][:10],
                   "about": {"@id": SITE + race_url(rd) + "#event"},  # the full event (with location) lives on the race page
                   "author": {"@type": "Organization", "name": BRAND, "url": SITE + "/"}, "publisher": {"@type": "Organization", "name": BRAND, "url": SITE + "/"}}
            nlead = S["changes"]; nsc = sum(1 for k, _, _ in S["neutral"] if k == "SC")
            dmr = {x["n"]: x for x in d["drivers"]}
            rpod = [[dmr[x[1]]["c"], dmr[x[1]]["col"]] for x in d["result"][:3] if x[1] in dmr]
            pog = OG.ensure(f"{word}-replay-{rslug[rd]}", {"kicker": f"{word} replay · round {rd}", "title": [name.replace(" Grand Prix", " GP"), "Lap by lap"],
                                                           "sub": f'{S["total"]} laps · {nlead} lead change{"s" if nlead != 1 else ""} · {nsc} safety car{"s" if nsc != 1 else ""}' + (f' · {len(S["reds"])} red flag' if S["reds"] else ""),
                                                           "podium": rpod, "track": csl, "accent": rpod[0][1] if rpod else "#E10600"})
            FEED.append({"path": path, "title": plain.split(",")[0],
                         "desc": plain, "date": d["date"]})
            pages.append(page(path, f"{name} {YEAR} {word} replay: lap-by-lap positions, pit stops & tyres | {BRAND}",
                              f"{plain} Lap-by-lap position chart, tyre strategy and full {word} replay with team radio.",
                              rbody, [(f"{YEAR} calendar", f"/f1-calendar-{YEAR}/"), (name, race_url(rd)), (f"{word.title()} replay", path)], rld, extra_head=RP.CSS, og=pog))

    if races_only: return pages

    # ---------- season numbers shared by driver and team pages ----------
    def season(code):
        """Per-round finish, grid and points for one driver, plus the numbers that sum them up."""
        out = []
        for r in RACES[:done]:
            f = finish(r["rd"], code); q = finish(r["rd"], code, "Qualifying")
            pts = A["PER_RACE"].get(code, [0] * done)[r["rd"] - 1] if code in A["PER_RACE"] else 0
            out.append((r, f, q, pts or 0))
        fins = [(f, r) for r, f, q, _ in out if isinstance(f, int)]
        qs = [q for _, _, q, _ in out if isinstance(q, int)]
        best = min(fins, key=lambda x: (x[0], x[1]["rd"])) if fins else None
        worst = max(fins, key=lambda x: (x[0], -x[1]["rd"])) if fins else None
        return dict(rows=out, best=best, worst=worst, podiums=sum(1 for f, _ in fins if f <= 3),
                    in_points=sum(1 for _, _, _, p in out if p > 0), dnfs=sum(1 for _, f, _, _ in out if f in ("DNF", "DNS", "DSQ")),
                    avg_fin=sum(f for f, _ in fins) / len(fins) if fins else None, avg_q=sum(qs) / len(qs) if qs else None,
                    poles=sum(1 for r in RACES[:done] if pole_at(r["rd"], code if finish(r["rd"], code, "Qualifying") == 1 else None) == code))

    def starts(code):
        """Grands Prix this driver took part in this season."""
        return sum(1 for r in RACES[:done] if finish(r["rd"], code) is not None)

    def h2h(a, b):
        """Qualifying and race head-to-head between two drivers (races where both have a result)."""
        q = [0, 0]; rc = [0, 0]
        for r in RACES[:done]:
            qa, qb = finish(r["rd"], a, "Qualifying"), finish(r["rd"], b, "Qualifying")
            if isinstance(qa, int) and isinstance(qb, int): q[0 if qa < qb else 1] += 1
            fa, fb = finish(r["rd"], a), finish(r["rd"], b)
            if fa is None or fb is None: continue  # one of them didn't race that weekend
            if isinstance(fa, int) or isinstance(fb, int):
                if not isinstance(fb, int) or (isinstance(fa, int) and fa < fb): rc[0] += 1
                else: rc[1] += 1
        return q, rc

    def points_chart(series, label):
        """Bar chart of points per round. series = [(colour, [points per round])], stacked."""
        n = done; W, H, L, B, T = 900, 190, 34, 22, 10
        tot = [sum(sv[i] for _, sv in series) for i in range(n)]; mx = max(tot + [1])
        bw = (W - L - 6) / total  # room for the whole season
        bars, ticks = [], []
        for i in range(n):
            y0 = H - B
            for col, sv in series:
                h = sv[i] / mx * (H - B - T)
                if h > 0:
                    bars.append(f'<rect x="{L + i * bw + 2:.1f}" y="{y0 - h:.1f}" width="{bw - 4:.1f}" height="{h:.1f}" fill="{col}" rx="2"><title>Round {i + 1}: {sv[i]} pts</title></rect>')
                    y0 -= h
            ticks.append(f'<text x="{L + i * bw + bw / 2:.1f}" y="{H - 6}" font-size="10" text-anchor="middle" fill="currentColor" opacity=".55">{RACES[i]["short"]}</text>')
        gl = "".join(f'<line x1="{L}" x2="{W}" y1="{H - B - v / mx * (H - B - T):.1f}" y2="{H - B - v / mx * (H - B - T):.1f}" stroke="currentColor" opacity=".1"/><text x="{L - 6}" y="{H - B - v / mx * (H - B - T) + 4:.1f}" font-size="10" text-anchor="end" fill="currentColor" opacity=".55">{v}</text>' for v in range(0, mx + 1, 10 if mx > 30 else 5))
        return f'<figure class="chart"><svg viewBox="0 0 {W} {H}" role="img" aria-label="{e(label)}" style="width:100%;height:auto;color:var(--fg)">{gl}{"".join(bars)}{"".join(ticks)}</svg><figcaption>{e(label)}, sprint points included.</figcaption></figure>'

    # ---------- careers (F1DB) ----------
    HP = os.path.join(ROOT, "data", "history.json")
    HIST = json.load(open(HP, encoding="utf-8")) if os.path.exists(HP) else None
    thru = (f'the {HIST["through"]["y"]} {e(HIST["through"]["gp"])}' if HIST else "")
    credit = (f'<p class="note" style="margin-top:8px">Career figures up to {thru}, from <a href="{HIST["url"]}" rel="nofollow">F1DB</a> (CC BY 4.0), '
              f'which updates a day or two after each race. Pole = first on the starting grid, penalties included; points include sprints.</p>') if HIST else ""
    ordn = lambda n: f"{n}{'th' if 10 <= n % 100 <= 20 else {1: 'st', 2: 'nd', 3: 'rd'}.get(n % 10, 'th')}"
    fmt_pts = lambda v: f"{v:,.1f}".rstrip("0").rstrip(".") if isinstance(v, (int, float)) else "–"
    hcode = {}  # f1db driver id -> our code (for links)
    if HIST:
        for c_, h_ in HIST["drivers"].items(): hcode[h_["id"]] = c_

    def career_html(code, full, is_champ):
        H = (HIST or {}).get("drivers", {}).get(code)
        if not H or not H["starts"]:
            return "", None
        titles = list(H["titles"]) + ([YEAR] if is_champ and YEAR not in H["titles"] else [])
        last = full.split()[-1]
        def span(a, b): return str(a) if a == b else f"{a}–{b}"
        teams = " → ".join(f"{e(t)} ({span(a, b)})" for t, a, b in H["teams"])
        first = H["first"]
        txt = (f'{e(full)} made his Formula 1 debut at the {first["y"]} {e(first["gp"])}' + (f', finishing P{first["pos"]}' if first.get("pos") else "") + '. '
               f'He has started {H["starts"]} Grands Prix, with {H["wins"]} win{"s" if H["wins"] != 1 else ""}, {H["podiums"]} podium{"s" if H["podiums"] != 1 else ""}, '
               f'{H["poles"]} pole position{"s" if H["poles"] != 1 else ""} and {fmt_pts(H["points"])} points.')
        if titles:
            txt += f' He is a {len(titles)}-time world champion ({", ".join(map(str, titles))}).' if len(titles) > 1 else f' He was world champion in {titles[0]}.'
        if H["firstWin"]:
            txt += f' First win: the {H["firstWin"]["y"]} {e(H["firstWin"]["gp"])}' + (f'; latest: the {H["lastWin"]["y"]} {e(H["lastWin"]["gp"])}.' if H["lastWin"] != H["firstWin"] else ".")
        elif H["best"]:
            txt += f' Best finish so far: P{H["best"]}' + (f' ({H["bestN"]} times)' if H["bestN"] > 1 else "") + "."
        tiles = (f'<div class="tiles"><div class="tile"><span>Starts</span><b>{H["starts"]}</b></div><div class="tile"><span>Wins</span><b>{H["wins"]}</b></div>'
                 f'<div class="tile"><span>Podiums</span><b>{H["podiums"]}</b></div><div class="tile"><span>Poles</span><b>{H["poles"]}</b></div>'
                 f'<div class="tile"><span>Titles</span><b>{len(titles)}</b></div><div class="tile"><span>Fastest laps</span><b>{H["fl"]}</b></div></div>')
        srows = "".join(f'<tr><td class="pos">{y}</td><td>{e(t)}</td><td class="n">{ordn(p) if p else "–"}</td><td class="n">{fmt_pts(pt)}</td><td class="n">{st}</td><td class="n">{w}</td><td class="n">{pd}</td></tr>'
                        for y, t, p, pt, st, w, pd in reversed(H["seasons"]))
        def mate(h):
            c_ = h.get("code"); link = drv(c_) if c_ in by_code else e(h["name"])
            q = f'{h["qa"]}–{h["qb"]}' if h["qa"] + h["qb"] else "–"
            r = f'{h["ra"]}–{h["rb"]}' if h["ra"] + h["rb"] else "–"
            lead = "win" if h["ra"] > h["rb"] else "lose" if h["rb"] > h["ra"] else ""
            return f'<tr><td>{link}</td><td>{e(next((t for t, a, b in H["teams"] if a <= h["to"] and b >= h["from"]), ""))}</td><td>{span(h["from"], h["to"])}</td><td class="n">{h["races"]}</td><td class="n">{q}</td><td class="n h2h-{lead}">{r}</td></tr>'
        mates = [h for h in H["h2h"] if h["races"] >= 2][:14]
        tot = {k: sum(h[k] for h in H["h2h"]) for k in ("qa", "qb", "ra", "rb")}
        h2h_t = (f'<h3>Head-to-head against every team-mate</h3><p>Across his career, {e(last)} has out-qualified his team-mates {tot["qa"]}–{tot["qb"]} and finished ahead {tot["ra"]}–{tot["rb"]} '
                 f'(counting races where at least one of them was classified).</p>'
                 f'<div class="tbl"><table><thead><tr><th>Team-mate</th><th>Team</th><th>Years</th><th class="n">Races</th><th class="n">Qualifying</th><th class="n">Race</th></tr></thead><tbody>{"".join(mate(h) for h in mates)}</tbody></table></div>') if mates else ""
        html = f"""<h2>Career</h2>
{tiles}
<p>{txt}</p>
<p><b>Teams:</b> {teams}.</p>
{h2h_t}
<h3>Season by season</h3>
<div class="tbl"><table><thead><tr><th>Year</th><th>Team</th><th class="n">Champ.</th><th class="n">Points</th><th class="n">Starts</th><th class="n">Wins</th><th class="n">Podiums</th></tr></thead><tbody>{srows}</tbody></table></div>
{credit}"""
        return html, {"starts": H["starts"], "wins": H["wins"], "podiums": H["podiums"], "poles": H["poles"], "titles": titles}

    c_left_now = sum(43 + (15 if x["sprint"] else 0) for x in RACES[done:])
    c_sealed = len(C) > 1 and C[0][1] - C[1][1] > c_left_now

    def team_history_html(t, ds, pos):
        if not HIST:
            return "", None
        names = {HIST["drivers"].get(x["code"], {}).get("teams", [[None]])[-1][0] for x in ds}
        T = next((v for v in HIST["teams"].values() if v["name"] in names), None)
        if not T:
            return "", None
        own = T["own"]
        titles = list(own["titles"]) + ([YEAR] if pos == 1 and c_sealed and YEAR not in own["titles"] else [])
        name = e(t)
        pl = lambda n, w, ws=None: f'{n} {w if n == 1 else (ws or w + "s")}'
        txt = f'{name} first raced in Formula 1 at the {own["first"]["y"]} {e(own["first"]["gp"])}. Under this name the team has entered {own["entries"]} Grands Prix'
        if own["podiums"]:
            txt += (f', with {pl(own["wins"], "win")}, {pl(own["podiums"], "podium")} and {pl(own["poles"], "pole position")}'
                    + (f', including {pl(own["oneTwos"], "one-two finish", "one-two finishes")}' if own["oneTwos"] else "") + ".")
        else:
            txt += " and is still chasing its first podium."
        if titles:
            txt += f' Constructors\' champions {len(titles)} time{"s" if len(titles) != 1 else ""}: {", ".join(map(str, titles))}.'
        dt = own["driverTitles"]
        if dt:
            txt += f' Drivers have won {len(dt)} world title{"s" if len(dt) != 1 else ""} in its cars, most recently {e(dt[-1][1])} in {dt[-1][0]}.'
        lin = ""
        if T.get("all") and len(T["lineage"]) > 1:
            A_ = T["all"]
            chain = " → ".join(f'{e(n)} ({a}{"–" + str(b) if b and b != a else "" if b else "–"})' for n, a, b in T["lineage"])
            lin = (f'<h3>Before it was {name}</h3><p>The same team, from the same factory, has raced under several names: {chain}. '
                   f'Counting all of them: {A_["entries"]} Grands Prix, {pl(A_["wins"], "win")}, {pl(A_["podiums"], "podium")} and {pl(A_["poles"], "pole")}'
                   + (f', and constructors\' titles in {", ".join(map(str, A_["titles"]))}' if A_["titles"] else "") + ".</p>")
        recent = [x for x in T["seasons"] if x[1]][-12:]
        srows = "".join(f'<tr><td class="pos">{y}</td><td class="n">{ordn(p_) if p_ else "–"}</td><td class="n">{fmt_pts(pt)}</td></tr>' for y, p_, pt in reversed(recent))
        tiles = (f'<div class="tiles"><div class="tile"><span>Grands Prix</span><b>{own["entries"]}</b></div><div class="tile"><span>Wins</span><b>{own["wins"]}</b></div>'
                 f'<div class="tile"><span>Poles</span><b>{own["poles"]}</b></div><div class="tile"><span>Constructors\' titles</span><b>{len(titles)}</b></div>'
                 f'<div class="tile"><span>Drivers\' titles</span><b>{len(dt)}</b></div></div>')
        html = f"""<h2>{name} in F1 history</h2>
{tiles}
<p>{txt}</p>
{lin}
<h3>Constructors' championship, recent seasons</h3>
<div class="tbl"><table><thead><tr><th>Year</th><th class="n">Position</th><th class="n">Points</th></tr></thead><tbody>{srows}</tbody></table></div>
{credit}"""
        return html, {"entries": own["entries"], "wins": own["wins"], "titles": titles}

    # ---------- drivers ----------
    A["YEAR"] = YEAR
    SEASON = DP.collect(A, RACES, done, sess, sdata, finish, gp_long, race_url, pole_at)
    ver = lambda f: hashlib.sha1(open(os.path.join(ROOT, f), "rb").read()).hexdigest()[:8]
    DHEAD = f'<link rel="stylesheet" href="/assets/drivers/drivers.css?v={ver("assets/drivers/drivers.css")}"><script defer src="/assets/drivers/drivers.js?v={ver("assets/drivers/drivers.js")}"></script>'
    for pos, d in enumerate(D, 1):
        code = d["code"]; full = f'{d["first"]} {d["last"]}'
        tm = max((x for x in D if x["team"] == d["team"] and x["code"] != code), key=lambda x: starts(x["code"]), default=None)
        rows = []
        for r in RACES[:done]:
            f = finish(r["rd"], code); q = finish(r["rd"], code, "Qualifying")
            pts = A["PER_RACE"].get(code, [None] * done)[r["rd"] - 1] if code in A["PER_RACE"] else None
            if starts(code) < done / 2 and f is None and q is None: continue  # a substitute: list only the weekends he drove
            rows.append(f'<tr><td class="pos">{r["rd"]}</td><td><a href="{race_url(r["rd"])}">{e(gp_long(r))}</a></td><td class="n">{q if q is not None else "–"}</td><td class="n">{f if f is not None else "–"}</td><td class="n">{"" if pts is None else pts}</td></tr>')
        lead = ((f'{e(full)} is the {YEAR} Formula 1 World Champion. ' if champ_now and pos == 1 else "") + f'{e(full)} drives car number {d["no"]} for {team_link(d["team"])} in the {YEAR} Formula 1 season. '
                f'After round {done}, {e(d["first"])} is P{pos} in the drivers\' championship with {d["pts"]} point{"s" if d["pts"] != 1 else ""}'
                + (f', {wins[code]} Grand Prix win{"s" if wins[code] > 1 else ""}' if wins.get(code) else "")
                + (f' and {swins[code]} sprint win{"s" if swins[code] > 1 else ""}' if swins.get(code) else "") + ".")
        if tm: lead += f' Teammate {drv(tm["code"])} has {tm["pts"]} points.'
        here = f"/drivers/{dslug[code]}/"; before = (A.get("ARCHIVE") or {}).get(str(YEAR - 1))
        if code in now_codes: lead += f' This is his {YEAR} season. <a href="{here}">See his {SHOWN} season</a>.'
        elif top: lead += f' He has no race seat in {SHOWN}.'
        elif before and SHOWN == YEAR and any(x["code"] == code for x in before["DRIVERS"]): lead += f' <a href="{here}{YEAR - 1}/">See his {YEAR - 1} season</a>.'
        NS = None if top else next_season()
        if NS:
            st27 = next(((t["team"], st) for t in NS["grid"] for n, st in t["drivers"] if plain_name(n) == plain_name(full)), None)
            if st27:
                lead += (f' For {NS["year"]}, he is confirmed at {team_link(st27[0])}.' if st27[1] == "confirmed" else f' For {NS["year"]}, he is expected to stay at {team_link(st27[0])} (not yet announced).') + f' <a href="/f1-{NS["year"]}-grid/">See the {NS["year"]} grid</a>.'
            elif any(plain_name(m["driver"]) == plain_name(full) for m in NS.get("moves", [])):
                lead += f' He has no {NS["year"]} seat announced yet. <a href="/f1-{NS["year"]}-grid/">See the {NS["year"]} grid</a>.'
        SS = season(code)
        facts = []
        if SS["best"]: facts.append(f'Best result: <b>P{SS["best"][0]}</b> at the <a href="{race_url(SS["best"][1]["rd"])}">{e(gp_long(SS["best"][1]))}</a>')
        if SS["worst"] and SS["worst"] != SS["best"]: facts.append(f'Lowest classified finish: P{SS["worst"][0]} at the {e(gp_long(SS["worst"][1]))}')
        facts.append(f'{SS["podiums"]} podium{"s" if SS["podiums"] != 1 else ""}, {SS["in_points"]} points finish{"es" if SS["in_points"] != 1 else ""} and {SS["dnfs"]} retirement{"s" if SS["dnfs"] != 1 else ""} in {starts(code)} start{"s" if starts(code) != 1 else ""}')
        if SS["avg_q"]: facts.append(f'Average grid slot P{SS["avg_q"]:.1f}' + (f', average finish P{SS["avg_fin"]:.1f}' if SS["avg_fin"] else "") + (f', {SS["poles"]} pole position{"s" if SS["poles"] != 1 else ""}' if SS["poles"] else ""))
        car_html, CAR = career_html(code, full, champ_now and pos == 1)
        table = (f'<div class="tbl"><table><thead><tr><th>Rd</th><th>Grand Prix</th><th class="n">Qualified</th><th class="n">Finished</th><th class="n">Points</th></tr></thead><tbody>{"".join(rows)}</tbody></table></div>'
                 f'<p class="note" style="margin-top:10px">Points include sprint points. <a href="/formula-1-standings-{YEAR}/">See the full {YEAR} standings</a>.</p>')
        about = f'<p>{lead}</p><ul>{"".join(f"<li>{x}.</li>" for x in facts)}</ul>{car_html}'
        body = DP.driver_body(A, SEASON, D, C, d, pos, tm, h2h, tc, dslug, tslug, NATIONS, YEAR, champ_now, CAR or {}, (HIST or {}).get("drivers", {}).get(code), about, table)
        ld = {"@context": "https://schema.org", "@type": "Person", "name": full, "nationality": NATIONS.get(d["nat"], d["nat"]),
              "jobTitle": "Racing driver", "memberOf": {"@type": "SportsTeam", "name": d["team"], "sport": "Formula 1"}, "url": f"{SITE}/drivers/{dslug[code]}/"}
        car_desc = (f" Career: {CAR['starts']} starts, {CAR['wins']} wins, {CAR['podiums']} podiums, {CAR['poles']} poles" + (f", {len(CAR['titles'])} title{'s' if len(CAR['titles']) != 1 else ''}" if CAR["titles"] else "") + ", and his record against every team-mate.") if CAR else " Race-by-race qualifying and finishing positions."
        pages.append(page(dpath(code), f"{full}: F1 {YEAR} results and career stats | {BRAND}",
                          f"{full} in the {YEAR} Formula 1 season: P{pos} with {d['pts']} point{'s' if d['pts'] != 1 else ''} for {d['team']}.{car_desc}",
                          body, [("Drivers", "/drivers/"), (full, f"/drivers/{dslug[code]}/")] + ([(str(YEAR), dpath(code))] if code in now_codes else []), ld, extra_head=DHEAD,
                          og=OG.ensure(f"driver-{dslug[code]}" + (f"-{YEAR}" if code in now_codes else ""), {"kicker": f"Driver · {YEAR} season", "title": [d["first"], d["last"]], "sub": f'{d["team"]} · #{d["no"]}',
                                                                  "number": d["no"], "accent": tc(d["team"]),
                                                                  "stats": [["Champ.", f"P{pos}"], ["Points", d["pts"]], ["Wins", wins.get(code, 0)], ["Podiums", SS["podiums"]]]})))
    if not top: pages.append(page("/drivers/", f"F1 drivers {YEAR}: standings, stats and share cards for every driver | {BRAND}",
                      f"All {len(D)} Formula 1 drivers of {YEAR} by championship place or by team, with points, wins, podiums and poles, and a page of charts for each.",
                      DP.index_body(A, SEASON, D, C, tc, dslug, tslug, lambda t: home_pic(car_name(t), 150), YEAR, champ_now),
                      [("Drivers", "/drivers/")], extra_head=DHEAD))
    if not top: write_json("data/driver-cards.json", DP.cards_json(A, SEASON, D, tc, dslug, NATIONS, YEAR, champ_now))

    # ---------- teams ----------
    for pos, (t, p) in enumerate([] if top else C, 1):
        ds = [d for d in D if d["team"] == t]
        rows = []
        for r in RACES[:done]:
            fs = " · ".join(f'{x["code"]} {finish(r["rd"], x["code"]) or "–"}' for x in ds)
            rows.append(f'<tr><td class="pos">{r["rd"]}</td><td><a href="{race_url(r["rd"])}">{e(gp_long(r))}</a></td><td>{e(fs)}</td></tr>')
        tw = sum(wins.get(x["code"], 0) for x in ds)
        lead = f'{e(t)} are P{pos} in the {YEAR} Formula 1 constructors\' championship with {p} points' + (f' and {tw} Grand Prix win{"s" if tw > 1 else ""}' if tw else "") + f'. Drivers: {" and ".join(drv(x["code"]) + f" ({x['pts']} pts)" for x in ds)}.'
        tss = {x["code"]: season(x["code"]) for x in ds}
        tpod = sum(v["podiums"] for v in tss.values()); tdnf = sum(v["dnfs"] for v in tss.values())
        bests = [(v["best"][0], v["best"][1], c) for c, v in tss.items() if v["best"]]
        tb = min(bests, key=lambda x: (x[0], x[1]["rd"])) if bests else None
        tfacts = [f'{tpod} podium{"s" if tpod != 1 else ""} and {tdnf} retirement{"s" if tdnf != 1 else ""} across both cars in {done} rounds']
        if tb: tfacts.append(f'Best result: P{tb[0]} for {drv(tb[2])} at the <a href="{race_url(tb[1]["rd"])}">{e(gp_long(tb[1]))}</a>')
        th_html, TH = team_history_html(t, ds, pos)
        tbattle = ""
        reg = sorted(sorted(ds, key=lambda x: -starts(x["code"]))[:2], key=lambda x: -x["pts"])  # the regular pair, without substitutes
        if len(reg) == 2:
            (qa, qb), (ra, rb) = h2h(reg[0]["code"], reg[1]["code"])
            tbattle = f"""<h2>Teammate battle</h2><div class="tbl"><table><thead><tr><th></th><th class="n">{e(reg[0]["code"])}</th><th class="n">{e(reg[1]["code"])}</th></tr></thead><tbody>
<tr><td>Qualified ahead</td><td class="n">{qa}</td><td class="n">{qb}</td></tr><tr><td>Finished ahead</td><td class="n">{ra}</td><td class="n">{rb}</td></tr><tr><td>Points</td><td class="n">{reg[0]["pts"]}</td><td class="n">{reg[1]["pts"]}</td></tr></tbody></table></div>"""
        shade = lambda c, k: c if k == 0 else c + "99"
        tchart = points_chart([(shade(tc(t), i), [x[3] for x in tss[x_["code"]]["rows"]]) for i, x_ in enumerate(ds)], f"{t}: points per round, " + " (solid) and ".join(x["last"] for x in ds) + " (light)")
        body = f"""<div class="hb team" style="--t:{tc(t)}"><div><h1>{e(t)}</h1>
<p class="sub">Formula 1 team · {YEAR} season</p></div>{home_pic(car_name(t) + ("-b" if os.path.exists(os.path.join(ROOT, "assets", "home", car_name(t) + "-b.webp")) else ""), 330, f"The {t} car, drawn as a cartoon")}</div>
<p class="lead">{lead}</p>
<div class="tiles"><div class="tile"><span>Constructors'</span><b>P{pos}</b></div><div class="tile"><span>Points</span><b>{p}</b></div><div class="tile"><span>GP wins</span><b>{tw}</b></div><div class="tile"><span>Podiums</span><b>{tpod}</b></div></div>
<ul>{"".join(f"<li>{x}.</li>" for x in tfacts)}</ul>
{tchart}
{tbattle}
<h2>Finishing positions by race</h2>
<div class="tbl"><table><thead><tr><th>Rd</th><th>Grand Prix</th><th>Finishes</th></tr></thead><tbody>{''.join(rows)}</tbody></table></div>
{th_html}"""
        ld = {"@context": "https://schema.org", "@type": "SportsTeam", "name": t, "sport": "Formula 1",
              "athlete": [{"@type": "Person", "name": f'{x["first"]} {x["last"]}'} for x in ds], "url": f"{SITE}/teams/{tslug[t]}/"}
        th_desc = (f" History: {TH['entries']} Grands Prix, {TH['wins']} wins" + (f", {len(TH['titles'])} constructors' titles" if TH["titles"] else "") + ".") if TH else ""
        pages.append(page(f"/teams/{tslug[t]}/", f"{t} F1 {YEAR}: results, drivers and team history | {BRAND}",
                          f"{t} in the {YEAR} Formula 1 season: P{pos} in the constructors' championship with {p} points. Drivers, wins and race-by-race results.{th_desc}",
                          body, [("Teams", "/teams/"), (t, f"/teams/{tslug[t]}/")], ld, extra_head=RP.CSS + CARDS_CSS,
                          og=OG.ensure(f"team-{tslug[t]}", {"kicker": f"F1 team · {YEAR} season", "title": [t.replace(" F1 Team", "")], "sub": " & ".join(f'{x["first"]} {x["last"]}' for x in ds),
                                                            "accent": tc(t), "stats": [["Constructors'", f"P{pos}"], ["Points", p], ["Wins", tw], ["Podiums", tpod]]})))
    cards = "".join(team_card(t, tc(t), f"/teams/{tslug[t]}/", f"P{i} · {p} points", [(f'{d["first"]} {d["last"]}', f'/drivers/{dslug[d["code"]]}/', FACES.get(f'/drivers/{dslug[d["code"]]}/'), f'<em>{d["pts"]}</em>') for d in D if d["team"] == t]) for i, (t, p) in enumerate(C, 1))
    if not top: pages.append(page("/teams/", f"F1 teams {YEAR}: every team and its drivers | {BRAND}",
                      f"All {len(C)} Formula 1 teams in {YEAR}, with their drivers and constructors' championship points.",
                      f'<h1>F1 teams {YEAR}</h1><p class="sub">Every team on the {YEAR} grid, in constructors\' championship order.</p><ol class="cg tm">{cards}</ol>',
                      [("Teams", "/teams/")], extra_head=CARDS_CSS))

    # ---------- season recap: how the title was won ----------
    CHL2 = (A.get("CHAMPIONS") or [[0, ""]])[-1]
    if CHL2[0] == YEAR and done:
        champ = next((x for x in D if f'{x["first"]} {x["last"]}' == CHL2[1]), None)
        if champ:
            cc = champ["code"]; PR = A["PER_RACE"]
            cum = {k: [sum(v[:i + 1]) for i in range(done)] for k, v in PR.items()}
            # the round the title was sealed: lead bigger than the points still available
            avail = lambda i: sum(25 + (8 if x["sprint"] else 0) for x in RACES[i + 1:])
            sealed = next((i for i in range(done) if cum[cc][i] - max(v[i] for k, v in cum.items() if k != cc) > avail(i)), done - 1)
            led_from = next((i for i in range(done) if all(cum[cc][j] == max(v[j] for v in cum.values()) for j in range(i, done))), None)
            led_rounds = sum(1 for i in range(done) if cum[cc][i] == max(v[i] for v in cum.values()))
            CS = season(cc)
            streak = best_streak = 0
            for r in RACES[:done]:
                streak = streak + 1 if r.get("win") == cc else 0; best_streak = max(best_streak, streak)
            rival = max((k for k in cum if k != cc), key=lambda k: cum[k][done - 1])
            gap = cum[cc][done - 1] - cum[rival][done - 1]
            sr = RACES[sealed]
            top5 = sorted(cum, key=lambda k: -cum[k][done - 1])[:5]
            # cumulative points chart
            Wc, Hc, Lc, Rc, Tc, Bc = 900, 340, 44, 74, 14, 26
            mx = max(cum[k][done - 1] for k in top5)
            X = lambda i: Lc + i / max(1, done - 1) * (Wc - Lc - Rc); Y = lambda v: Hc - Bc - v / mx * (Hc - Bc - Tc)
            # end labels, nudged apart so close finishes stay readable
            ly = {}
            for k in sorted(top5, key=lambda k: -cum[k][done - 1]):
                yv = Y(cum[k][done - 1]) + 4
                if ly and yv < max(ly.values()) + 15: yv = max(ly.values()) + 15
                ly[k] = yv
            lines = "".join(f'<polyline points="{" ".join(f"{X(i):.1f},{Y(v):.1f}" for i, v in enumerate(cum[k]))}" fill="none" stroke="{tc(by_code[k]["team"])}" stroke-width="{4 if k == cc else 2.5}" stroke-dasharray="{"" if k == cc or tc(by_code[k]["team"]) not in [tc(by_code[j]["team"]) for j in top5[:top5.index(k)]] else "6 4"}"><title>{e(by_code[k]["first"])} {e(by_code[k]["last"])}</title></polyline>'
                            f'<text x="{X(done - 1) + 6:.1f}" y="{ly[k]:.1f}" font-size="12" font-weight="700" fill="{tc(by_code[k]["team"])}">{k} {cum[k][done - 1]}</text>' for k in reversed(top5))
            grid_l = "".join(f'<line x1="{Lc}" x2="{Wc - Rc}" y1="{Y(v):.1f}" y2="{Y(v):.1f}" stroke="currentColor" opacity=".1"/><text x="{Lc - 6}" y="{Y(v) + 4:.1f}" font-size="10" text-anchor="end" fill="currentColor" opacity=".55">{v}</text>' for v in range(0, mx + 1, 50))
            ticks = "".join(f'<text x="{X(i):.1f}" y="{Hc - 6}" font-size="10" text-anchor="middle" fill="currentColor" opacity=".55">{RACES[i]["short"]}</text>' for i in range(done))
            seal_line = f'<line x1="{X(sealed):.1f}" x2="{X(sealed):.1f}" y1="{Tc}" y2="{Hc - Bc}" stroke="#E9C46A" stroke-width="2" stroke-dasharray="4 3"/><text x="{X(sealed) - 8:.1f}" y="{Hc - Bc - 10}" font-size="12" text-anchor="end" fill="#E9C46A">Title sealed: {e(RACES[sealed]["short"])}</text>'
            chart = f'<figure class="chart"><svg viewBox="0 0 {Wc} {Hc}" role="img" aria-label="Championship points after each round, top five drivers" style="width:100%;height:auto;color:var(--fg)">{grid_l}{ticks}{seal_line}{lines}</svg><figcaption>Championship points after every round for the top five drivers, sprint points included.</figcaption></figure>'
            wins_list = [r for r in RACES[:done] if r.get("win") == cc]
            rows = "".join(f'<tr><td class="pos">{r["rd"]}</td><td><a href="{race_url(r["rd"])}">{e(gp_long(r))}</a></td><td class="n">{q if q is not None else "–"}</td><td class="n">{f if f is not None else "–"}</td><td class="n">{pt}</td><td class="n">{cum[cc][r["rd"] - 1]}</td><td>{f'<a href="{race_url(r["rd"])}replay/">Replay story</a>' if sess.get(r["rd"], {}).get("Race") else ""}</td></tr>' for r, f, q, pt in CS["rows"])
            full_c = f'{champ["first"]} {champ["last"]}'
            first_win = wins_list[0] if wins_list else None
            # the finale: once the last round is in, the same page becomes the final review
            final = done == total
            after = "at the end of the season" if final else f"after round {done}"
            winners = [r for r in RACES[:done] if r.get("win")]
            wcount = {}
            for r in winners: wcount[r["win"]] = wcount.get(r["win"], 0) + 1
            twins = {}
            for r in winners: twins[r.get("winTeam") or ""] = twins.get(r.get("winTeam") or "", 0) + 1
            c_left = sum(43 + (15 if x["sprint"] else 0) for x in RACES[done:])
            c_done = final or C[0][1] - C[1][1] > c_left
            d_rows = "".join(f'<tr style="--team:{tc(x["team"])}"><td class="pos">{i + 1}</td><td><span class="sw"></span>{drv(x["code"])}</td><td>{team_link(x["team"])}</td><td class="n">{wcount.get(x["code"], 0)}</td><td class="n">{x["pts"]}</td></tr>' for i, x in enumerate(D[:10]))
            c_rows = "".join(f'<tr style="--team:{tc(t)}"><td class="pos">{i + 1}</td><td><span class="sw"></span>{team_link(t)}</td><td class="n">{twins.get(t, 0)}</td><td class="n">{pt}</td></tr>' for i, (t, pt) in enumerate(C[:10]))
            w_rows = "".join(f'<tr><td class="pos">{r["rd"]}</td><td><a href="{race_url(r["rd"])}">{e(gp_long(r))}</a></td><td>{drv(r["win"])}</td><td>{e(r.get("winTeam") or "")}</td><td>{f'<a href="{race_url(r["rd"])}replay/">Story</a>' if sess.get(r["rd"], {}).get("Race") else ""}</td></tr>' for r in winners)
            tw = sorted(twins.items(), key=lambda kv: -kv[1])
            numbers = (f'<p>{len(wcount)} different drivers won Grands Prix {"in " + str(YEAR) if final else "so far"}, for {len(twins)} teams: '
                       + ", ".join(f"{e(t)} {k}" for t, k in tw) + ". "
                       + (f"{team_link(C[0][0])} won the constructors' championship with {C[0][1]} points, {C[0][1] - C[1][1]} ahead of {team_link(C[1][0])}." if c_done
                          else f"{team_link(C[0][0])} lead the constructors' championship by {C[0][1] - C[1][1]} points with {c_left} still available.") + "</p>")
            standings_html = f"""<h2>{"Final standings" if final else f"Standings after round {done}"}</h2>
{numbers}
<h3>Drivers (top ten)</h3><div class="tbl"><table><thead><tr><th>Pos</th><th>Driver</th><th>Team</th><th class="n">Wins</th><th class="n">Points</th></tr></thead><tbody>{d_rows}</tbody></table></div>
<h3>Constructors</h3><div class="tbl"><table><thead><tr><th>Pos</th><th>Team</th><th class="n">Wins</th><th class="n">Points</th></tr></thead><tbody>{c_rows}</tbody></table></div>
<h2>Every {YEAR} Grand Prix winner</h2>
<div class="tbl"><table><thead><tr><th>Rd</th><th>Grand Prix</th><th>Winner</th><th>Team</th><th></th></tr></thead><tbody>{w_rows}</tbody></table></div>"""
            body = f"""<h1>How {e(full_c)} won the {YEAR} F1 title</h1>
<p class="sub">The {YEAR} Formula 1 season, told through the numbers · {"final review, all " + str(total) + " rounds" if final else f"updated after round {done} of {total}"}</p>
<p class="lead">{drv(cc)} is the {YEAR} Formula 1 World Champion. He sealed the title at the <a href="{race_url(sr["rd"])}">{e(gp_long(sr))}</a> (round {sr["rd"]}), when his lead became bigger than the {avail(sealed)} points still available, and he did it with {total - sr["rd"]} rounds to spare.{" At 20, he is the youngest world champion in Formula 1 history." if YEAR == 2026 else ""}{f' He finished the season on {champ["pts"]} points, {gap} ahead of {drv(rival)}.' if final else ""}</p>
<div class="tiles"><div class="tile"><span>Points</span><b>{champ["pts"]}</b></div><div class="tile"><span>Wins</span><b>{len(wins_list)}</b></div><div class="tile"><span>Podiums</span><b>{CS["podiums"]}</b></div><div class="tile"><span>Poles</span><b>{CS["poles"]}</b></div><div class="tile"><span>Lead over P2</span><b>+{gap}</b></div></div>
<h2>The title race, round by round</h2>
{chart}
<h2>How he did it</h2>
<ul>
<li><b>Winning often.</b> {len(wins_list)} Grand Prix win{"s" if len(wins_list) != 1 else ""} from {done} rounds{f", starting at the {e(gp_long(first_win))}" if first_win else ""}{f", including {best_streak} in a row" if best_streak > 1 else ""}.</li>
<li><b>Scoring {"every" if CS["in_points"] == done else "nearly every" if CS["in_points"] >= done - 2 else "regularly"}{" weekend" if CS["in_points"] >= done - 2 else ""}.</b> {CS["in_points"]} points finishes and {CS["podiums"]} podiums in {done} rounds, with {CS["dnfs"]} retirement{"s" if CS["dnfs"] != 1 else ""}.</li>
<li><b>Starting at the front.</b> An average grid slot of P{CS["avg_q"]:.1f} and {CS["poles"]} pole position{"s" if CS["poles"] != 1 else ""}.</li>
<li><b>Leading the table.</b> Top of the championship after {led_rounds} of {done} rounds{f", and every round since the {e(gp_long(RACES[led_from]))}" if led_from is not None else ""}.</li>
<li><b>The nearest challenger:</b> {drv(rival)}, {gap} points behind {after}.</li>
</ul>
{standings_html}
<h2>{e(champ["last"])}'s season, race by race</h2>
<div class="tbl"><table><thead><tr><th>Rd</th><th>Grand Prix</th><th class="n">Qualified</th><th class="n">Finished</th><th class="n">Points</th><th class="n">Total</th><th></th></tr></thead><tbody>{rows}</tbody></table></div>
<p class="note" style="margin-top:10px">Numbers come from official timing data via OpenF1 and update after every session. See the <a href="/f1-stats-{YEAR}/">{YEAR} F1 stats</a>, the <a href="/formula-1-standings-{YEAR}/">standings</a> and <a href="/formula-1-world-champions/">every world champion since 1950</a>.</p>"""
            faq = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
                {"@type": "Question", "name": f"Who won the {YEAR} F1 World Championship?", "acceptedAnswer": {"@type": "Answer", "text": f"{full_c} ({champ['team']}) won the {YEAR} Formula 1 World Drivers' Championship."}},
                {"@type": "Question", "name": f"When did {full_c} clinch the {YEAR} title?", "acceptedAnswer": {"@type": "Answer", "text": f"At the {gp_long(sr)}, round {sr['rd']} of {total}, with {total - sr['rd']} rounds to spare."}},
                {"@type": "Question", "name": f"How many races did {full_c} win in {YEAR}?", "acceptedAnswer": {"@type": "Answer", "text": f"{len(wins_list)} of the {total} Grands Prix." if final else f"{len(wins_list)} after {done} rounds."}}]
                + ([{"@type": "Question", "name": f"Who won the {YEAR} F1 constructors' championship?", "acceptedAnswer": {"@type": "Answer", "text": f"{C[0][0]}, with {C[0][1]} points, {C[0][1] - C[1][1]} ahead of {C[1][0]}."}}] if c_done else [])}
            path = f"/f1-{YEAR}-season-review/"
            pages.append(page(path, f"How {full_c} won the {YEAR} F1 title: season review | {BRAND}",
                              f"How {full_c} won the {YEAR} Formula 1 World Championship: sealed at the {gp_long(sr)} with {total - sr['rd']} rounds to spare. {len(wins_list)} wins, {CS['podiums']} podiums, {CS['poles']} poles and the points race, round by round.",
                              body, [(f"{YEAR} season review", path)], faq, extra_head=RP.CSS,
                              og=OG.ensure(f"season-review-{YEAR}", {"kicker": f"{YEAR} season review", "title": [f"How {champ['last']}", "won the title"], "sub": f"Sealed at the {gp_long(sr)} · round {sr['rd']} of {total}",
                                                                   "number": champ["no"], "accent": tc(champ["team"]), "stats": [["Points", champ["pts"]], ["Wins", len(wins_list)], ["Podiums", CS["podiums"]], ["Poles", CS["poles"]]]})))

    if top:  # an earlier season: its results and stats, and that's all
        pages += build_results(A, RACES, done, gp_long, race_url, drv, sess, sdata)
        pages += build_stats(A, RACES, done, gp_long, race_url, drv, team_link, sess, sdata)
        if coming:
            names = NameLinks({plain_name(f"{d['first']} {d['last']}"): f'<a href="/drivers/{slug(d["first"] + " " + d["last"])}/">{e(d["first"])} {e(d["last"])}</a>' for d in top["DRIVERS"]})
            pages += build_next_season(tc, team_link, names, top["RACES"])
            started = {r["rd"] for r in top["RACES"] if r.get("win")} | ({round_at(q["date"], top["RACES"]) for q in idx} - {None})
            pages += build_india(A, RACES, sess, sdata, drv, race_url, gp_long, started)
        return pages

    # ---------- world champions ----------
    CH = A.get("CHAMPIONS") or []
    if CH:
        counts = {}
        for c in CH: counts[c[1]] = counts.get(c[1], 0) + 1
        most = sorted(counts.items(), key=lambda x: -x[1])[:6]
        latest = CH[-1]
        name2code = {f"{d['first']} {d['last']}": d["code"] for d in D}
        trs = "".join(f'<tr><td class="pos">{c[0]}</td><td>{drv(name2code[c[1]]) if c[1] in name2code else e(c[1])}</td><td>{e(c[3])}</td></tr>' for c in reversed(CH))
        body = f"""<h1>Formula 1 world champions</h1>
<p class="sub">Every World Drivers' Champion from 1950 to {latest[0]}.</p>
<p class="lead">{e(latest[1])} is the {latest[0]} Formula 1 World Champion with {e(latest[3])}. {len(counts)} different drivers have won the title since the first championship in 1950. The most successful are {", ".join(f"{e(n)} ({k})" for n, k in most[:4])}.</p>
<h2>Most titles</h2><div class="tbl"><table><thead><tr><th>Driver</th><th class="n">Titles</th><th>Seasons</th></tr></thead><tbody>{"".join(f'<tr><td>{e(n)}</td><td class="n">{k}</td><td>{", ".join(str(c[0]) for c in CH if c[1] == n)}</td></tr>' for n, k in most)}</tbody></table></div>
<h2>Every champion</h2><div class="tbl"><table><thead><tr><th>Year</th><th>Driver</th><th>Team</th></tr></thead><tbody>{trs}</tbody></table></div>"""
        pages.append(page("/formula-1-world-champions/", f"Formula 1 world champions: every F1 champion since 1950 | {BRAND}",
                          f"Every Formula 1 World Drivers' Champion from 1950 to {latest[0]}, including {latest[1]} in {latest[0]}. Most titles, teams and seasons.",
                          body, [("World champions", "/formula-1-world-champions/")],
                          {"@context": "https://schema.org", "@type": "ItemList", "name": "Formula 1 World Drivers' Champions",
                           "itemListElement": [{"@type": "ListItem", "position": i + 1, "name": f"{c[0]}: {c[1]}"} for i, c in enumerate(reversed(CH))]}))

    # ---------- circuits ----------
    pages += build_circuits(A, RACES, race_url, gp_long, drv, by_code, total, done)
    # ---------- games and the F1 guide ----------
    pages += build_games()
    if A.get("LEARN"): pages += build_learn_pages(A["LEARN"], A, D)
    # ---------- pages people search for every weekend ----------
    pages += build_next_race(A, RACES, done, total, gp_long, race_url, drv)
    pages += build_results(A, RACES, done, gp_long, race_url, drv, sess, sdata)
    pages += build_stats(A, RACES, done, gp_long, race_url, drv, team_link, sess, sdata)
    pages += build_speed(A)
    # ---------- machine-readable data, llms.txt, robots.txt ----------
    write_api(A, D, C, RACES, wins, race_url, gp_long, dslug, tslug, done, total, champ_now)
    # ---------- /api/last-race.json: the homepage's "Last race" card ----------
    lr = RACES[done - 1] if done else None
    if lr and sess.get(lr["rd"], {}).get("Race"):
        hv = sess[lr["rd"]]; dd = sdata(hv["Race"]); dm = {x["n"]: x for x in dd["drivers"]}
        def who(n):
            x = dm.get(n, {}); b = by_code.get(x.get("c"), {})
            return {"code": x.get("c"), "name": f'{b.get("first", "")} {b.get("last", "")}'.strip() or x.get("c"), "team": b.get("team"), "col": x.get("col")}
        pod = []
        for row in dd["result"][:3]:
            g = row[3]
            pod.append({"pos": row[0], **who(row[1]), "gap": None if row[0] == 1 else (f"+{g:.3f}s" if isinstance(g, (int, float)) else str(g))})
        pole = None
        if hv.get("Qualifying"):
            qd = sdata(hv["Qualifying"]); qm = {x["n"]: x["c"] for x in qd["drivers"]}
            if qd["result"]: pole = pole_at(r["rd"], qm.get(qd["result"][0][1]))
        write_json("api/last-race.json", {"round": lr["rd"], "total": total, "name": gp_long(lr), "short": lr["name"], "circuit": lr["circuit"], "place": lr["place"],
            "date": dd["date"], "laps": max((x[2] for x in dd["result"] if isinstance(x[2], int)), default=None), "podium": pod, "pole": pole,
            "fastestLap": {"code": lr.get("flBy"), "time": fmt_lap(lr["fl"])} if lr.get("fl") else None, "time": lr.get("time"),
            "links": {"story": f"{race_url(lr['rd'])}replay/", "replay": f"/race-centre?replay={hv['Race']}", "results": race_url(lr["rd"])}})
    write_llms(A, D, C, RACES, done, total, champ_now, gp_long, race_url)
    write_robots()
    build_h2h(A, RACES, done, sess, sdata, finish, race_url, gp_long)
    app_urls = write_app_shells(A)
    pages.extend(build_next_season(tc, team_link, NameLinks({plain_name(f"{d['first']} {d['last']}"): drv(d["code"]) for d in D})))
    pages.extend(build_india(A, RACES, sess, sdata, drv, race_url, gp_long, early))
    pages.append(write_feeds(A, RACES, FEED, race_url, gp_long))

    return pages, app_urls


def ics_text(t):
    return str(t).replace("\\", "\\\\").replace(";", "\\;").replace(",", "\\,").replace("\n", "\\n")


def ics_fold(line):
    """RFC 5545: lines longer than 75 bytes continue on the next line after a space."""
    b = line.encode("utf-8"); out = []
    while len(b) > 75:
        cut = 75 if not out else 74
        while cut and (b[cut] & 0xC0) == 0x80: cut -= 1  # don't split a UTF-8 character
        out.append(b[:cut].decode("utf-8")); b = b[cut:]
    out.append(b.decode("utf-8"))
    return "\r\n ".join(out)


def plain_name(n):
    return unicodedata.normalize("NFKD", n).encode("ascii", "ignore").decode().lower().strip()


class NameLinks(dict):
    """Driver name -> linked name, matching without accents (Hulkenberg = Hülkenberg)."""
    def get(self, k, default=None):
        return super().get(plain_name(k), default)


HL_ORDER = ["Practice 1", "Practice 2", "Practice 3", "Sprint Qualifying", "Sprint", "Qualifying", "Race"]
HL_SHORT = {"Practice 1": "FP1", "Practice 2": "FP2", "Practice 3": "FP3", "Sprint Qualifying": "Sprint Quali"}


def highlights_of(year):
    """round -> session -> video. data/highlights.json is the newest season with videos; older ones are in data/highlights-<year>.json"""
    for f in ("highlights.json", f"highlights-{year}.json"):
        p = os.path.join(ROOT, "data", f)
        if os.path.exists(p):
            d = json.load(open(p, encoding="utf-8"))
            if d.get("year") == year: return d.get("rounds", {})
    return {}


def highlights_html(rd, name):
    """Official FORMULA 1 highlights for this weekend (data/highlights.json), as links that open on YouTube.
    F1 blocks its videos from playing inside other websites, so there is no player here."""
    H = highlights_of(YEAR).get(str(rd)) or {}
    ks = [k for k in HL_ORDER if k in H]
    if not ks:
        return ""
    btns = "".join(f'<a class="hlb{" on" if k == "Race" else ""}" href="https://www.youtube.com/watch?v={e(H[k]["id"])}" target="_blank" rel="noopener">'
                   f'<svg viewBox="0 0 20 14" aria-hidden="true"><rect width="20" height="14" rx="4" fill="#FF2D2D"/><path d="M8 4v6l5-3z" fill="#fff"/></svg>{e(HL_SHORT.get(k, k))} highlights <span aria-hidden="true">↗</span></a>' for k in ks)
    return f"""<h2>Highlights</h2>
<div class="hlw"><div class="hlbs">{btns}</div><p class="note">Official videos from the FORMULA 1 channel. They open on YouTube in a new tab.</p></div>"""


def live_season():
    """The live season's file: calendar, session times and line-ups. It is next season's in the winter and this season's once it has started."""
    p = os.path.join(ROOT, "data", f"season-{LIVE_YEAR}.json")
    return json.load(open(p, encoding="utf-8")) if os.path.exists(p) else None


def next_season():
    p = os.path.join(ROOT, "data", f"season-{YEAR + 1}.json")
    return json.load(open(p, encoding="utf-8")) if os.path.exists(p) else None


def dspan(a, b):
    """'12–14 Mar' / '30 Apr–2 May' from two ISO dates."""
    a, b = datetime.fromisoformat(a), datetime.fromisoformat(b)
    return f"{a.day}–{b.day} {b.strftime('%b')}" if a.month == b.month else f"{a.day} {a.strftime('%b')}–{b.day} {b.strftime('%b')}"


NAV_YEAR = YEAR  # set in main(): next year once this season is over
IST = timezone(timedelta(hours=5, minutes=30))
SESSION_FULL = {"GP": "Race"}


def urlencode(d):
    return _ue(d, quote_via=_q)


def utc(t):
    return datetime.fromisoformat(t.replace("Z", "+00:00"))


def at_track(r, x):
    """A 2027-style session's start on the circuit's own clock."""
    return utc(x["t"]).astimezone(ZoneInfo(r["tz"]))


def clock(d, day=True):
    return (d.strftime("%a ") + f"{d.day} " + d.strftime("%b, ") if day else "") + d.strftime("%H:%M")


# fills every <td data-local="ISO time"> in with the visitor's own time (static pages can't know it)
LOCAL_JS = """<script>(function(){var ist=/^Asia.(Kolkata|Calcutta)$/.test(Intl.DateTimeFormat().resolvedOptions().timeZone||"");if(ist)document.querySelectorAll("[data-yours]").forEach(function(h){h.hidden=true});document.querySelectorAll("[data-local]").forEach(function(el){var d=new Date(el.getAttribute("data-local"));if(isNaN(d))return;if(ist){el.hidden=true;return}
el.textContent=d.toLocaleString([],{weekday:"short",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})+(el.dataset.full?" your time":"")})})();</script>"""


def session_rows(r):
    return "".join(f'<tr><td>{"<b>Race</b>" if x["k"] == "GP" else e(x["n"])}</td><td class="n">{clock(utc(x["t"]).astimezone(IST))}</td><td class="n" data-local="{x["t"]}">–</td><td class="n">{clock(at_track(r, x))}</td></tr>' for x in r["sessions"])


SESSION_HEAD = '<thead><tr><th>Session</th><th class="n">India (IST)</th><th class="n" data-yours>Your time</th><th class="n">At the track</th></tr></thead>'

TYRE_NAME = {"S": "Soft", "M": "Medium", "H": "Hard", "I": "Inter", "W": "Wet"}


# ---------- race times in India ----------
def t12(d):
    """'8:30 pm'"""
    return f'{d.hour % 12 or 12}:{d.minute:02d} {"am" if d.hour < 12 else "pm"}'


def long_day(d, year=False):
    return f"{d.strftime('%A')} {d.day} {d.strftime('%B')}" + (f" {d.year}" if year else "")


def ist_of(x):
    return utc(x["t"]).astimezone(IST)


# (from hour, group, heading on the hub page, what it means for the viewer)
IN_SLOTS = [(0, "night", "After midnight"), (5, "morning", "In the morning"), (12, "day", "In the afternoon"), (17, "evening", "In the evening"), (21, "late", "Late in the evening")]


def slot(d):
    return next(s for s in reversed(IN_SLOTS) if d.hour >= s[0])


def clock_rows(rows, link=False):
    """An Indian day from midnight to midnight, one line per row: [(label, [(short name, start in IST, minutes, is race)])]"""
    out = ""
    for label, items in rows:
        blocks = "".join(f'<i class="{"gp" if gp else ""}" style="left:{(s.hour * 60 + s.minute) / 14.4:.2f}%;width:{min(m, 1440 - s.hour * 60 - s.minute) / 14.4:.2f}%"><b>{e(n)}</b></i>' for n, s, m, gp in items)
        out += f'<div class="ic-r"><span>{label}</span><div>{blocks}</div></div>'
    return f'<div class="ic{" ic-s" if link else ""}"><div class="ic-r ic-h" aria-hidden="true"><span></span><div><em style="left:0">12 am</em><em style="left:25%">6 am</em><em style="left:50%">12 pm</em><em style="left:75%">6 pm</em></div></div>{out}</div>'


IN_CSS = ("<style>.ic{border:1px solid var(--line);border-radius:4px;background:var(--panel);padding:10px 14px 12px;margin:14px 0}.ic-r{display:grid;grid-template-columns:92px 1fr;align-items:center;gap:10px}"
          ".ic-r>span{font:700 14px var(--fd);text-transform:uppercase;letter-spacing:.04em}.ic-r>div{position:relative;height:46px;border-top:1px solid var(--line);background:linear-gradient(90deg,rgba(80,110,200,.17) 0 20.8%,transparent 20.8% 70.8%,rgba(255,201,60,.10) 70.8% 87.5%,rgba(80,110,200,.10) 87.5%)}"
          ".ic-h>div{height:20px;border:0;background:none}.ic-h em{position:absolute;font:500 11px var(--fm);color:var(--muted);font-style:normal}.ic i{position:absolute;bottom:6px;height:16px;border-radius:3px;background:#6D7A96}.ic i.gp{background:var(--red)}"
          ".ic i b{position:absolute;left:0;bottom:18px;font:700 11px var(--fd);letter-spacing:.04em;white-space:nowrap;font-style:normal}.ic-s .ic-r{grid-template-columns:150px 1fr}.ic-s .ic-r>div{height:24px}.ic-s i{bottom:4px}.ic-s i b{display:none}.ic-s .ic-h>div{height:20px}"
          ".io{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:20px;align-items:center}.io svg{width:100%;height:auto}.io path{fill:none;stroke:var(--fg);stroke-width:4;stroke-linejoin:round}"
          ".btns{display:flex;flex-wrap:wrap;gap:8px;margin:16px 0}.btn.wa{background:#1FA855;color:#fff}tr.nx td{background:rgba(225,6,0,.12)}tr.nx td:first-child::after{content:'Next';margin-left:8px;font:700 10px var(--fd);letter-spacing:.08em;text-transform:uppercase;color:var(--red)}tr.gone td{opacity:.5}"
          "td.w{white-space:normal;min-width:190px}main li b{white-space:nowrap}main li b:first-child{white-space:normal}.btns .btn:not(.wa):not(.primary){background:none;box-shadow:inset 0 0 0 1px var(--muted);color:var(--fg)}"
          "@media (max-width:380px){table.ia{font-size:13px}table.ia :is(td,th):not(:first-child){padding-left:4px!important;padding-right:4px!important}table.ia th{letter-spacing:0!important;font-size:10px}table.ia td.n{font-size:12px!important}}"
          "@media (max-width:640px){table:is(.ia,.it) :is(td,th){padding:8px 6px;white-space:normal}table:is(.ia,.it) th{letter-spacing:.04em}table:is(.ia,.it) td.n{font-size:13px;white-space:nowrap}.gpx{display:none}.dy{display:block;color:var(--muted);font-weight:400}.t3 .tile b{font-size:21px;white-space:nowrap}table.ia td:nth-child(3){white-space:nowrap}table.it td:nth-child(2){white-space:nowrap}table.ia :is(td,th):first-child{display:none}table:is(.ia,.it) :is(td,th):is(:last-child){padding-right:10px}table.ia :is(td,th):nth-child(2),table.it :is(td,th):first-child{padding-left:10px}table.wr :is(td,th){white-space:normal;min-width:0;padding:8px}table.wr td:first-child{width:32%}table.wr td:last-child{width:24%}.io{grid-template-columns:1fr}.io svg{max-width:260px;margin:0 auto;display:block}.ic{padding:10px 10px 12px}.ic-r{grid-template-columns:58px 1fr;gap:8px}.ic-r>span{font-size:12px}.ic-s .ic-r{grid-template-columns:104px 1fr}.ic-s .ic-r>span{font-size:12px}}</style>")

# marks finished sessions and the next one, and runs the countdown to the race
IN_JS = """<script>(function(){var R=[].slice.call(document.querySelectorAll("tr[data-s]")),c=document.getElementById("cd"),t=c&&+new Date(c.getAttribute("data-t"));
function f(){var n=Date.now(),done=false;R.forEach(function(r){var s=+new Date(r.getAttribute("data-s")),e=s+r.getAttribute("data-m")*6e4;r.className=e<n?"gone":!done&&(done=true)?"nx":""});
if(c){var s=(t-n)/1000,d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60);c.textContent=s>0?(d?d+"d ":"")+h+"h "+m+"m":s>-7200?"Racing now":"Finished"}}f();setInterval(f,30000)})();</script>"""


def watch_in_india(N):
    """The 'where to watch' paragraph every race page shares."""
    I = N["india"]; s = I["sources"]
    return (f'<ul><li><b>Phone, laptop or smart TV:</b> <a href="{e(s["rights"])}" rel="nofollow">{e(I["streaming"])}</a> streams every practice, qualifying, sprint and race. It holds the F1 rights in India until the end of {I["until"]}.</li>'
            f'<li><b>TV channel:</b> <a href="{e(s["tv"])}" rel="nofollow">{e(I["tv"])}</a>, channel {e(I["channel"])} on Tata Play.</li>'
            f'<li><b>Cost:</b> in {I["priceYear"]} a FanCode race weekend pass was {e(I["weekend"])} and the <a href="{e(s["prices"])}" rel="nofollow">season pass {e(I["season"])}</a>. Prices for {N["year"]} have not been announced.</li>'
            f'<li><b>Free:</b> there is no free live coverage in India. F1 posts highlights on its YouTube channel after each session.</li></ul>')


def india_times(N, r):
    """The India sections for one race: timetable, the weekend on an Indian clock and where to watch. Returns (html, facts)."""
    S = {x["k"]: x for x in r["sessions"]}; G = ist_of(S["GP"]); Q = ist_of(S["Q"]); track = at_track(r, S["GP"])
    names = {"GP": "Race", "SPR": "Sprint", "SQ": "Sprint Qualifying"}
    rows = "".join(f'<tr data-s="{x["t"]}" data-m="{x["m"]}"><td>{"<b>Race</b>" if x["k"] == "GP" else e(names.get(x["k"], x["n"]))}</td><td>{ist_of(x).strftime("%a")} {ist_of(x).day} {ist_of(x).strftime("%b")}</td><td class="n">{t12(ist_of(x))}</td>'
                   f'<td class="n" data-local="{x["t"]}">–</td><td class="n"><span class="dy">{at_track(r, x).strftime("%a")}</span> {t12(at_track(r, x))}</td></tr>' for x in r["sessions"])
    days = {}
    for x in r["sessions"]: days.setdefault(ist_of(x).date(), []).append(({"SPR": "Sprint", "Q": "Quali", "GP": "Race"}.get(x["k"], x["k"]), ist_of(x), x["m"], x["k"] == "GP"))
    cl = clock_rows([(f'{d.strftime("%a")} {d.day} {d.strftime("%b")}', v) for d, v in sorted(days.items())])
    diff = int((IST.utcoffset(None) - track.utcoffset()).total_seconds() // 60); h, m = divmod(abs(diff), 60)
    gap = f'{h} hour{"s" if h != 1 else ""}' + (f" {m} minutes" if m else "")
    ahead = f"India is {gap} {'ahead of' if diff > 0 else 'behind'} {r['place']}"
    end = G + timedelta(minutes=90); prev = G - timedelta(days=1)
    if G.hour < 5: tip = f'In India that is after midnight on {long_day(G)}, so stay up on {prev.strftime("%A")} night. The flag usually falls about 90 minutes later, near {t12(end)}.'
    elif G.hour < 12: tip = f'It is a {G.strftime("%A")} morning race in India and should be over by about {t12(end)}.'
    elif G.hour < 17: tip = f'It is a {G.strftime("%A")} afternoon race in India and should be over by about {t12(end)}.'
    elif G.hour < 21: tip = f'That is a comfortable {G.strftime("%A")} evening in India, and the race should be over by about {t12(end)}.'
    else: tip = f'It is a late {G.strftime("%A")} evening in India: expect the flag at about {t12(end)}.'
    small = [names.get(x["k"], x["n"]) for x in r["sessions"] if ist_of(x).hour < 5 and x["k"] != "GP"]
    also = f' {" and ".join([", ".join(small[:-1]), small[-1]] if len(small) > 1 else small)} also start{"s" if len(small) == 1 else ""} between midnight and 5 am.' if small else ""
    share = f'{r["gp"]} {N["year"]}, India times\n' + "\n".join(f'{names.get(x["k"], x["n"])}: {ist_of(x).strftime("%a")} {ist_of(x).day} {ist_of(x).strftime("%b")}, {t12(ist_of(x))}' for x in r["sessions"]) + f'\n{SITE}{r["page"]}'
    z = lambda d: d.strftime("%Y%m%dT%H%M%SZ")
    gcal = "https://calendar.google.com/calendar/render?action=TEMPLATE&" + urlencode({"text": f'F1: {r["gp"]} {N["year"]}', "dates": f'{z(utc(S["GP"]["t"]))}/{z(utc(S["GP"]["t"]) + timedelta(hours=2))}', "location": f'{r["circuit"]}, {r["place"]}', "details": SITE + r["page"]})
    html = f"""<h2>{e(r["gp"])} {N["year"]} timetable in IST</h2>
<div class="tbl"><table class="it"><thead><tr><th>Session</th><th>Day in India</th><th class="n">India (IST)</th><th class="n" data-yours>Your time</th><th class="n">At the track</th></tr></thead><tbody>{rows}</tbody></table></div>
<div class="btns"><a class="btn wa" href="https://wa.me/?{urlencode({'text': share})}" target="_blank" rel="noopener">Share times on WhatsApp</a><a class="btn" href="{e(gcal)}" target="_blank" rel="noopener">Add race to Google Calendar</a><a class="btn" href="/subscribe/">Get all {len(N["rounds"])} races in your calendar</a></div>
<h2>The weekend on an Indian clock</h2>
<p>{e(ahead)} that weekend. {e(tip)}{e(also)}</p>
{cl}
<h2>Where to watch in India</h2>{watch_in_india(N)}<p>More on passes and devices: <a href="/watch-f1-in-india/">how to watch F1 in India</a>.</p>"""
    return html, {"race": G, "quali": Q, "tip": tip, "ahead": ahead, "track": track, "sprint": ist_of(S["SPR"]) if "SPR" in S else None}


HUB_CSS = """<style>.wi :is(h2){margin:0 0 6px}.wi section{margin-top:52px}.wi a{color:inherit}.wi .p{color:var(--muted);margin:0 0 18px;max-width:68ch;font-size:16px}
.wh{position:relative;display:grid;grid-template-columns:1.050fr 1fr;gap:20px;min-height:430px;border-radius:14px;overflow:hidden;color:#fff;isolation:isolate;background:linear-gradient(180deg,#070B1E 0,#141B47 46%,#4A2A66 74%,#C2513F 92%,#F09A4A 100%)}
.wh-t{padding:36px 0 32px 36px;display:flex;flex-direction:column;align-items:flex-start}.wh h1{margin:0;font-size:clamp(40px,5.600vw,66px);line-height:.92}.wh .a{font-size:20px;line-height:1.45;margin:18px 0 0;max-width:30em}.wh .a b{color:#FFC93C}
.wh-c{margin-top:auto;padding-top:26px}.wh-c>span{display:block;font-size:16px;margin-bottom:8px}.wh-c>span a{font-weight:700;color:#fff;text-decoration:underline;text-underline-offset:3px}.wh-c div{display:flex;gap:8px}.wh-c div b{min-width:68px;padding:9px 10px 8px;border-radius:8px;background:rgba(6,8,20,.62);text-align:center;font:italic 900 32px/1 var(--fd);font-variant-numeric:tabular-nums}.wh-c div small{display:block;margin-top:4px;font:500 14px var(--fb,Barlow,sans-serif)}
.wh>svg.sky{position:absolute;inset:0;width:100%;height:100%;z-index:-1}.wh-d{position:relative;align-self:end;margin:22px 22px 0 0}.wh-d svg{display:block;width:100%;height:auto;overflow:visible}
@keyframes wtw{50%{opacity:.25}}.sky circle{animation:wtw 3.400s infinite}.sky circle:nth-child(3n){animation-delay:-1.200s}.sky circle:nth-child(3n+1){animation-delay:-2.300s}@keyframes wrd{to{transform:translateX(-80px)}}.rd{animation:wrd .32s linear infinite}@keyframes wbg{to{transform:translateX(-400px)}}.bgm{animation:wbg 5s linear infinite}@keyframes wcr{0%,100%{transform:translate(-9px,1px)}50%{transform:translate(12px,-2px)}}.crr{animation:wcr 2.600s ease-in-out infinite}.crr.z{animation-duration:3.700s;animation-delay:-1.100s}
.wo{display:grid;grid-template-columns:repeat(2,1fr);gap:14px}.wo article{position:relative;display:grid;grid-template-columns:84px 1fr;gap:18px;padding:20px;border-radius:12px;background:var(--panel);border:1px solid var(--line)}.wo article.top{border-color:var(--red);box-shadow:inset 0 0 0 1px var(--red)}.wo svg{width:84px;height:84px}.wo h3{margin:0;font-size:25px;text-transform:none}.wo p{margin:5px 0 0;font-size:16px;line-height:1.45}.wo .c{margin-top:10px;font:700 17px var(--fd)}.wo .c span{font-weight:500;color:var(--muted)}.wo mark{display:inline-block;background:var(--red);color:#fff;border-radius:4px;padding:3px 8px;font:700 14px var(--fd);margin-bottom:7px}.wo :is(h3,p) a{text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:1px}
.wc{display:grid;grid-template-columns:1fr 1fr;gap:26px 36px;align-items:center;padding:26px 28px;border-radius:12px;background:var(--panel);border:1px solid var(--line)}.wc label{display:block;font-size:18px}.wc label b{font:italic 900 44px/1 var(--fd);color:var(--red);margin-right:6px}.wc input{width:100%;height:34px;margin:10px 0 0;accent-color:var(--red);cursor:pointer}.wc-e{display:flex;justify-content:space-between;color:var(--muted);font-size:14px}
.wb{display:grid;gap:12px}.wb div{position:relative;height:50px;border-radius:8px;background:var(--panel2);overflow:hidden;display:flex;align-items:center;justify-content:space-between;padding:0 14px;font-size:16px;gap:10px}.wb i{position:absolute;inset:0 auto 0 0;background:color-mix(in srgb,var(--muted) 26%,transparent);transition:width .25s}.wb .on i{background:color-mix(in srgb,#19B36B 42%,transparent)}.wb span,.wb b{position:relative}.wb b{font:italic 900 25px var(--fd)}.wb p{margin:0;font-size:17px;font-weight:600}
.wd{position:relative;height:var(--h);border-radius:14px;overflow:hidden;background:linear-gradient(90deg,#060A1C 0,#0B1130 15%,#3A2A5E 21%,#D9683F 25%,#F2B563 28.500%,#6FB2E2 36%,#4E9BDA 50%,#6FB2E2 66%,#F2B563 73%,#D9583F 77%,#46295F 82%,#0F1538 89%,#060A1C 100%)}.wd::after{content:"";position:absolute;inset:auto 0 0;height:34px;background:#0a0c11}.wd .hr{position:absolute;bottom:8px;z-index:2;transform:translateX(-50%);color:#dfe3ec;font-size:14px;white-space:nowrap}.wd .hr:first-of-type{transform:none}.wd .hr.z{transform:translateX(-100%)}
.wd .m{position:absolute;left:clamp(26px,var(--x),calc(100% - 26px));bottom:calc(42px + var(--l)*30px);transform:translateX(-50%);z-index:3;width:46px;height:26px;display:grid;place-items:center;border-radius:5px;background:var(--red);color:#fff;font:800 15px var(--fd);letter-spacing:.02em;text-decoration:none;box-shadow:0 0 0 1.500px rgba(6,8,20,.55);transition:transform .14s}.wd .m:is(:hover,:focus-visible){transform:translateX(-50%) scale(1.180);z-index:5;outline:2px solid #fff}.wd .bd{position:absolute;top:44px;width:46px;height:46px}.wd .now{position:absolute;top:0;bottom:34px;width:2px;background:#fff;z-index:2}.wd .now b{position:absolute;top:10px;left:8px;white-space:nowrap;font:700 15px var(--fd);color:#fff;text-shadow:0 1px 4px #000}.wd .now.r b{left:auto;right:8px}
.wf{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 16px}.wf button{border:1px solid var(--line);background:var(--panel);color:var(--fg);border-radius:22px;padding:10px 16px;font:700 16px var(--fd);cursor:pointer}.wf button span{color:var(--muted);margin-left:5px}.wf button[aria-pressed=true]{background:var(--red);border-color:var(--red);color:#fff}.wf button[aria-pressed=true] span{color:#fff}.wf button:focus-visible,.wi a:focus-visible,.wi summary:focus-visible{outline:3px solid #FFC93C;outline-offset:2px}
.wg{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}.wg a{position:relative;display:flex;flex-direction:column;height:186px;padding:14px 15px;border-radius:12px;overflow:hidden;color:#fff;text-decoration:none;background:var(--k);transition:transform .16s}.wg a[hidden]{display:none}.wg a:hover{transform:translateY(-4px);text-decoration:none}.wg svg{position:absolute;right:10px;top:56px;width:56%;height:74px;fill:none;stroke:#fff;stroke-width:5;stroke-linejoin:round;opacity:.42}.wg a:hover svg{opacity:.9}.wg b{font:800 21px/1 var(--fd);position:relative}.wg small{font-size:14px;margin-top:4px;position:relative}.wg strong{margin-top:auto;font:italic 900 33px/1 var(--fd);position:relative}.wg em{font-style:normal;font-size:14px;margin-top:4px;position:relative}.wg u{position:absolute;right:11px;top:12px;text-decoration:none;background:#FFC93C;color:#14161c;border-radius:4px;padding:2px 7px;font:700 14px var(--fd)}
.k-evening{--k:linear-gradient(170deg,#33235A,#A8402F)}.k-late{--k:linear-gradient(170deg,#0E1538,#432762)}.k-night{--k:linear-gradient(170deg,#050818,#17204F)}.k-morning{--k:linear-gradient(170deg,#1F5F96,#B4612C)}.k-day{--k:linear-gradient(170deg,#17598F,#2C7DB4)}
.wi details{margin:0;border-top:1px solid var(--line)}.wi details:last-of-type{border-bottom:1px solid var(--line)}.wi summary{display:flex;justify-content:space-between;align-items:center;gap:14px;padding:16px 4px;font:700 20px var(--fd);text-transform:none;list-style:none}.wi summary::-webkit-details-marker{display:none}.wi summary::after{content:"+";flex:none;font:700 36px/.7 var(--fd);color:var(--red);transition:transform .2s}.wi details[open] summary::after{transform:rotate(45deg)}.wi details>p{margin:0 4px 18px;font-size:17px;max-width:68ch}.wi details .tbl{margin-bottom:18px}.wt{margin-top:18px}
@media (max-width:860px){.wh{grid-template-columns:1fr;gap:0}.wh-t{padding:26px 20px 0}.wh .a{font-size:18px}.wh-d{margin:24px 14px 0}.wh-c div b{min-width:0;flex:1;font-size:28px}.wh-c,.wh-c div{width:100%}.wo{grid-template-columns:1fr}.wo article{grid-template-columns:62px 1fr;gap:14px;padding:16px}.wo svg{width:62px;height:62px}.wc{grid-template-columns:1fr;padding:20px 16px}.wg{grid-template-columns:1fr 1fr;gap:10px}.wg a{height:178px;padding:12px}.wg svg{top:54px;height:60px;width:62%}.wg u{right:9px;top:10px;padding:1px 6px}.wg b{font-size:19px}.wg strong{font-size:28px}.wf{flex-wrap:nowrap;overflow-x:auto;margin:0 -16px 14px;padding:3px 16px;scrollbar-width:none}.wf button{flex:none}.wi section{margin-top:42px}
.wd{height:var(--hm);margin:0 -8px}.wd .m{left:clamp(20px,var(--x),calc(100% - 20px));bottom:calc(40px + var(--lm)*27px);width:36px;height:23px;font-size:14px}.wd .hr.x{display:none}.wd .bd{width:34px;height:34px}}
@media (prefers-reduced-motion:reduce){.wi *{animation:none!important;transition:none!important}}</style>"""

HUB_JS = """<script>(function(){var $=function(q){return document.querySelector(q)},$$=function(q){return [].slice.call(document.querySelectorAll(q))};
var C=$$(".wg a"),F=$$(".wf button");F.forEach(function(b){b.onclick=function(){F.forEach(function(x){x.setAttribute("aria-pressed",x===b)});C.forEach(function(c){c.hidden=b.value&&c.getAttribute("data-g")!==b.value})}});
var r=$("#wr"),S=+r.getAttribute("data-s"),W=+r.getAttribute("data-w"),M=Math.max(S,W*r.max),q=function(n){return "₹"+n.toLocaleString("en-IN")};function calc(){var n=+r.value,p=n*W,a=$("#wbp"),b=$("#wbs");$("#wn").textContent=n;$("#wnl").textContent=n===1?"race":"races";a.querySelector("b").textContent=q(p);a.querySelector("i").style.width=p/M*100+"%";b.querySelector("i").style.width=S/M*100+"%";a.className=p<S?"on":"";b.className=p<S?"":"on";$("#wv").textContent=p<S?"Race passes save you "+q(S-p)+".":"The season pass saves you "+q(p-S)+"."}r.oninput=calc;calc();
var L=C.map(function(c){return{t:+new Date(c.getAttribute("data-t")),n:c.querySelector("b").textContent,h:c.getAttribute("href")}}),cd=$("#wcd"),nx=$("#wnx"),nw=$(".wd .now");function tick(){var n=Date.now(),x=L.filter(function(l){return l.t+72e5>n})[0];if(!x){cd.parentNode.hidden=true}else{nx.textContent=x.n.replace(/ GP$/," Grand Prix");nx.href=x.h;var s=Math.max(0,(x.t-n)/1000|0),v=[s/86400|0,(s%86400)/3600|0,(s%3600)/60|0,s%60];[].forEach.call(cd.children,function(b,i){b.firstChild.nodeValue=v[i]})}
var m=((n/6e4+330)%1440+1440)%1440,h=m/60|0,k=m%60|0;nw.hidden=false;nw.style.left=m/14.4+"%";nw.classList.toggle("r",m>1080);nw.firstChild.textContent="Now "+(h%12||12)+":"+(k<10?"0":"")+k+(h<12?" am":" pm")}tick();setInterval(tick,1000)})();</script>"""


def build_india_hub(A, N):
    """/watch-f1-in-india/: what shows F1, what it costs and every race on an Indian day."""
    Y, R, I = N["year"], N["rounds"], N["india"]; s = I["sources"]; T = [(r, ist_of(r["sessions"][-1])) for r in R]
    ol = json.load(open(os.path.join(ROOT, "data", "outlines.json"))); nm = lambda r: r["gp"].replace(" Grand Prix", "")
    ql = lambda r: ist_of(next(x for x in r["sessions"] if x["k"] == "Q"))
    grp = {k: [(r, g) for r, g in T if slot(g)[1] == k] for _, k, _ in IN_SLOTS}
    early = len(grp["evening"]) + len(grp["morning"]) + len(grp["day"]); rs = lambda x: int(re.sub(r"\D", "", x)); W, S = rs(I["weekend"]), rs(I["season"]); br = S // W + 1
    link = lambda r: f'<a href="{r["page"]}">{e(r["gp"])}</a>'

    # the day band: markers stack where they would overlap, worked out once for wide screens and once for phones
    def levels(width, edge=0):
        used, lv = [], {}
        for r, g in sorted(T, key=lambda t: (t[1].hour * 60 + t[1].minute, t[0]["rd"])):
            x = min(100 - edge, max(edge, (g.hour * 60 + g.minute) / 14.4)); l = 0
            while any(l == b and abs(x - a) < width for a, b in used): l += 1
            used.append((x, l)); lv[r["rd"]] = l
        return lv
    lw, lm = levels(4.7, 2.5), levels(11, 5.5)
    marks = "".join(f'<a class="m" href="{r["page"]}" title="{e(r["gp"])}, {t12(g)}" aria-label="{e(r["gp"])}, {t12(g)}" style="--x:{min(97.5, max(2.5, (g.hour * 60 + g.minute) / 14.4)):.2f}%;--l:{lw[r["rd"]]};--lm:{lm[r["rd"]]}">{e(r["short"])}</a>' for r, g in T)
    hrs = "".join(f'<span class="hr{" x" if h % 6 else ""}{" z" if h == 24 else ""}" style="left:{h / .24:.2f}%">{"Midnight" if h in (0, 24) else "Noon" if h == 12 else f"{h % 12} {"am" if h < 12 else "pm"}"}</span>' for h in range(0, 25, 3)).replace('left:0.00%', 'left:8px').replace('left:100.00%', 'left:calc(100% - 8px)')
    band = (f'<div class="wd" style="--h:{max(230, 112 + max(lw.values()) * 30 + 60)}px;--hm:{max(230, 100 + max(lm.values()) * 27 + 50)}px"><svg class="bd" style="left:9%" viewBox="0 0 46 46" aria-hidden="true"><path d="M31 6A18 18 0 1 0 40 31 15 15 0 0 1 31 6Z" fill="#F4F0DC"/></svg>'
            f'<svg class="bd" style="left:48%" viewBox="0 0 46 46" aria-hidden="true"><circle cx="23" cy="23" r="12" fill="#FFE28A"/><path d="M23 2v6M23 38v6M2 23h6M38 23h6M8 8l4 4M34 34l4 4M38 8l-4 4M12 34l-4 4" stroke="#FFE28A" stroke-width="3" stroke-linecap="round"/></svg>{marks}{hrs}<div class="now" hidden><b></b></div></div>')
    lab = {"evening": "Evening", "late": "Late evening", "night": "After midnight", "morning": "Morning", "day": "Afternoon"}
    tabs = f'<button value="" aria-pressed="true">All<span>{len(R)}</span></button>' + "".join(f'<button value="{k}" aria-pressed="false">{v}<span>{len(grp[k])}</span></button>' for k, v in lab.items() if grp[k])
    cards = "".join(f'<a class="k-{slot(g)[1]}" data-g="{slot(g)[1]}" data-t="{r["sessions"][-1]["t"]}" href="{r["page"]}"><svg viewBox="0 0 240 150" aria-hidden="true"><path d="{ol[r["track"]]["d"]}"/></svg><b>{e(nm(r))} GP</b><small>{g.strftime("%a")} {g.day} {g.strftime("%B")}</small><strong>{t12(g)}</strong><em>Qualifying {ql(r).strftime("%a")} {t12(ql(r))}</em>{"<u>Sprint</u>" if r["sprint"] else ""}</a>' for r, g in T)
    table = "".join(f'<tr><td class="pos">{r["rd"]}</td><td>{link(r).replace(" Grand Prix", "<span class=gpx> Grand Prix</span>")}{" · Sprint" if r["sprint"] else ""}</td><td>{g.strftime("%a")} {g.day} {g.strftime("%b")}</td><td class="n">{t12(g)}</td><td class="n"><span class="dy">{ql(r).strftime("%a")}</span> {t12(ql(r))}</td></tr>' for r, g in T)
    qa = [("Which app shows F1 live in India?", f"FanCode. It streams every practice, qualifying, sprint and race, and holds the rights until the end of {I['until']}."),
          ("Is F1 on Hotstar or Star Sports?", "No. Star's deal, which included Hotstar, ended after the 2022 season."),
          ("Which TV channel shows F1 in India?", f"{I['tv']}, on channel {I['channel']} of Tata Play."),
          ("Can I watch F1 for free in India?", "Not live. F1 posts free highlights on its YouTube channel after each session."),
          (f"How many {Y} races start after midnight in India?", f"{len(grp['night'])}: " + ", ".join(f"{nm(r)} ({t12(g)})" for r, g in grp["night"]) + ".")]

    # drawings: a car on a moving road, inside a TV and a phone
    road = lambda i, x, y, w, h, z: (f'<clipPath id="{i}"><rect x="{x}" y="{y}" width="{w}" height="{h}" rx="6"/></clipPath><g clip-path="url(#{i})"><rect x="{x}" y="{y}" width="{w}" height="{h}" fill="#2C7A46"/><g class="bgm">' + "".join(f'<rect x="{x + k * 100}" y="{y}" width="50" height="{h}" fill="#348A50"/>' for k in range(0, int(w / 100) + 6))
        + f'</g><rect x="{x}" y="{y + h * .2:.0f}" width="{w}" height="{h * .6:.0f}" fill="#3A3F4B"/><g class="rd">' + "".join(f'<rect x="{x + k * 40}" y="{y + h * .2 - 7:.0f}" width="40" height="7" fill="{"#E10600" if k % 2 else "#fff"}"/><rect x="{x + k * 40}" y="{y + h * .8:.0f}" width="40" height="7" fill="{"#fff" if k % 2 else "#E10600"}"/>' for k in range(0, int(w / 40) + 4)) + "".join(f'<rect x="{x + k * 80}" y="{y + h / 2 - 2:.0f}" width="40" height="4" fill="#fff" opacity=".6"/>' for k in range(0, int(w / 80) + 3)) + f'</g>{z}</g>')
    car = lambda x, y, w, c, k="": f'<g class="crr {k}"><svg x="{x}" y="{y}" width="{w}" height="{w * 116 / 230:.0f}" viewBox="0 0 230 116" style="color:{c}"><use href="#pwCar" width="230" height="116"/></svg></g>'
    art = ('<svg viewBox="0 0 520 390" role="img" aria-label="A drawn TV and phone, both showing a race"><rect x="14" y="20" width="430" height="262" rx="16" fill="#0A0C14" stroke="#4A5066" stroke-width="3"/>' + road("wtv", 26, 32, 406, 238, car(196, 82, 168, "#E10600") + car(62, 150, 150, "#3F7FE0", "z"))
           + '<g transform="translate(42 46)"><rect width="78" height="30" rx="5" fill="#E10600"/><circle cx="15" cy="15" r="5" fill="#fff"/><text x="27" y="22" fill="#fff" font-family="Saira Condensed,sans-serif" font-weight="800" font-size="20">LIVE</text></g><path d="M196 282h66l8 42h-82z" fill="#151926"/><rect x="146" y="322" width="166" height="11" rx="5" fill="#4A5066"/>'
           '<g transform="rotate(6 440 250)"><rect x="352" y="136" width="150" height="250" rx="22" fill="#05060B" stroke="#8088A0" stroke-width="4"/>' + road("wph", 362, 176, 130, 116, car(372, 204, 112, "#FF8000"))
           + '<rect x="404" y="148" width="46" height="9" rx="4" fill="#23283A"/><rect x="374" y="308" width="76" height="9" rx="4" fill="#fff"/><rect x="374" y="326" width="106" height="7" rx="3" fill="#6B738A"/><rect x="374" y="341" width="88" height="7" rx="3" fill="#6B738A"/><rect x="374" y="359" width="54" height="7" rx="3" fill="#E10600"/></g></svg>')
    stars = "".join(f'<circle cx="{(i * 137) % 1040 + 8}" cy="{(i * 53) % 190 + 8}" r="{1 + (i * 7 % 10) / 9:.1f}" fill="#fff"/>' for i in range(46) if not ((i * 137) % 1040 < 640 and (i * 53) % 190 > 22))
    sky = f'<svg class="sky" viewBox="0 0 1040 430" preserveAspectRatio="xMidYMax slice" aria-hidden="true">{stars}<path d="M0 430V366h52v-22h38v30h46v-52h30v44h58v-28h44v36h60v-60h12v-18h8v18h12v60h64v-34h50v26h54v-46h36v50h70v-30h42v36h60v-58h34v50h62v-26h52v32h60v-44h38v44h58v66z" fill="#0A0914" opacity=".78"/><path d="M0 372h1040v60H0z" fill="#0A0914"/></svg>'
    ic = lambda x: f'<svg viewBox="0 0 84 84" aria-hidden="true">{x}</svg>'
    ph = ic('<rect x="22" y="4" width="40" height="76" rx="8" fill="#0A0C14" stroke="#8088A0" stroke-width="3"/><rect x="27" y="14" width="30" height="50" fill="#E10600"/><path d="m37 29 13 10-13 10z" fill="#fff"/><path d="M37 72h10" stroke="#8088A0" stroke-width="3" stroke-linecap="round"/>')
    tv = ic('<rect x="4" y="14" width="76" height="50" rx="6" fill="#0A0C14" stroke="#8088A0" stroke-width="3"/><rect x="10" y="20" width="64" height="38" fill="#2657B8"/><text x="42" y="47" text-anchor="middle" fill="#fff" font-family="Saira Condensed,sans-serif" font-weight="800" font-size="25">' + e(I["channel"]) + '</text><path d="M28 75h28M42 64v11" stroke="#8088A0" stroke-width="4" stroke-linecap="round"/>')
    ob = ic('<rect x="3" y="12" width="78" height="60" rx="8" fill="#0A0C14" stroke="#8088A0" stroke-width="3"/><path d="M10 48h64v17H10z" fill="#3A3F4B"/><path d="M10 48 36 32h12l26 16z" fill="#565D6C"/><path d="M42 32v33" stroke="#fff" stroke-width="2" stroke-dasharray="5 4"/><path d="M27 65q15-27 30 0z" fill="#FFC93C"/><path d="M32 58q10-9 20 0z" fill="#14161c"/><rect x="12" y="19" width="20" height="5" rx="2" fill="#19B36B"/><rect x="54" y="19" width="18" height="5" rx="2" fill="#E10600"/>')
    fr = ic('<rect x="3" y="26" width="78" height="46" rx="6" fill="#0A0C14" stroke="#8088A0" stroke-width="3"/><path d="M3 26 5 12l74-4 2 14z" fill="#8088A0"/><path d="m17 11 9 13M37 10l9 13M57 9l9 13" stroke="#0A0C14" stroke-width="7"/><path d="m35 38 17 11-17 11z" fill="#19B36B"/>')
    r0, g0 = T[0]
    body = f"""<div class="wi">{CAR_SYMBOL}<div class="wh">{sky}<div class="wh-t"><h1>How to watch F1 in India in {Y}</h1>
<p class="a">Stream it on <b>FanCode</b>, or watch on TV on <b>{e(I["tv"])}</b>, channel {e(I["channel"])}. {early} of the {len(R)} races fall in the morning, afternoon or evening in India.</p>
<div class="wh-c"><span>Next: <a id="wnx" href="{r0["page"]}">{e(r0["gp"])}</a></span><div id="wcd"><b>–<small>days</small></b><b>–<small>hours</small></b><b>–<small>min</small></b><b>–<small>sec</small></b></div></div></div><div class="wh-d">{art}</div></div>
<section><h2>Pick your screen</h2><p class="p">Prices are the last known ones, from {I["priceYear"]}. Prices for {Y} have not been announced.</p><div class="wo">
<article class="top">{ph}<div><mark>Every session</mark><h3><a href="{e(s["rights"])}" rel="nofollow">FanCode</a></h3><p>Phone, laptop or smart TV. Every practice, qualifying, sprint and race, until the end of {I["until"]}. The season pass adds F2, F3, F1 Academy and full race replays.</p><p class="c">{e(I["weekend"])} <span>a race weekend</span> &nbsp; {e(I["season"])} <span>a season</span></p></div></article>
<article>{tv}<div><h3><a href="{e(s["tv"])}" rel="nofollow">{e(I["tv"])}</a></h3><p>Live races on channel {e(I["channel"])}, through a Tata Play connection.</p><p class="c">{e(I["tvPrice"].split(" at ")[0])} <span>at {e(I["tvPrice"].split(" at ", 1)[1])}</span></p></div></article>
<article>{ob}<div><h3>F1 TV Pro</h3><p>Onboard cameras, team radio and live timing alongside the race. Sold through FanCode.</p><p class="c">$29.99 <span>a year</span></p></div></article>
<article>{fr}<div><h3>Free</h3><p>There is no free live coverage in India. F1 posts highlights on its YouTube channel after each session.</p><p class="c">₹0 <span>highlights only</span></p></div></article></div></section>
<section><h2>Season pass or race passes?</h2><p class="p">At {I["priceYear"]} FanCode prices, the season pass is the cheaper choice from {br} races.</p>
<div class="wc"><div><label for="wr">I'll watch <b id="wn">12</b><span id="wnl">races</span></label><input id="wr" type="range" min="1" max="{len(R)}" value="12" data-w="{W}" data-s="{S}"><div class="wc-e"><span>1</span><span>{len(R)}</span></div></div>
<div class="wb"><div id="wbp"><i></i><span>Race passes</span><b>₹{W * 12:,}</b></div><div id="wbs"><i></i><span>Season pass</span><b>{e(I["season"])}</b></div><p id="wv" aria-live="polite"></p></div></div></section>
<section><h2>Every race on an Indian day</h2><p class="p">From midnight to midnight, each red tag is a race start in IST. {len(grp["night"])} of the {len(R)} start after midnight. Tap one for its full timetable.</p>{band}</section>
<section><h2>All {len(R)} races in IST</h2><p class="p">Filter by the time of day that suits you.</p><div class="wf" role="group" aria-label="Filter races by time of day">{tabs}</div><div class="wg">{cards}</div>
<div class="btns"><a class="btn primary" href="/subscribe/">Add every race to your calendar</a><a class="btn" href="/f1-calendar-{Y}/">Full {Y} calendar</a></div>
<div class="wt"><details><summary>See it as a table</summary><div class="tbl"><table class="ia"><thead><tr><th>Rd</th><th>Grand Prix</th><th>Race day in India</th><th class="n">Race (IST)</th><th class="n">Qualifying (IST)</th></tr></thead><tbody>{table}</tbody></table></div></details></div></section>
<section><h2>Questions and answers</h2>{"".join(f'<details{" open" if i == 0 else ""}><summary>{e(q)}</summary><p>{a}</p></details>' for i, (q, a) in enumerate(qa))}</section>
<p class="note" style="margin-top:28px">Checked {datetime.fromisoformat(I["checked"]).strftime("%d %B %Y").lstrip("0")}. Sources: <a href="{e(s["rights"])}" rel="nofollow">Formula 1's rights announcement</a>, <a href="{e(s["list"])}" rel="nofollow">F1's broadcaster list</a>, <a href="{e(s["prices"])}" rel="nofollow">Autocar India's price guide</a> and <a href="{e(s["tv"])}" rel="nofollow">Dream Sports</a>. Check the price in the app before you pay. We earn nothing from any of these links.</p></div>{HUB_JS}"""
    return page("/watch-f1-in-india/", f"How to watch F1 in India {Y}: FanCode, TV channel and IST times",
                f"Where to watch Formula 1 live in India in {Y}: FanCode, the Tata Play TV channel, passes and prices, and all {len(R)} race start times in IST.",
                body, [("Watch F1 in India", "/watch-f1-in-india/")], ld_list=[faq_ld(qa)], extra_head=IN_CSS + HUB_CSS,
                og=OG.ensure(f"watch-india-{Y}", {"kicker": f"{Y} season · all times in IST", "title": ["How to watch", "F1 in India"], "sub": f"FanCode, TV and all {len(R)} race times", "outline": R[0]["track"]}))


def build_india(A, RACES, sess, sdata, drv, race_url, gp_long, started=()):
    """One page per race of next season (/races/<gp>-<year>/, the address its results will use) and /watch-f1-in-india/."""
    N = next_season()
    if not N or not N.get("india"): return []
    Y, R = N["year"], N["rounds"]; TI = A.get("TRACK_INFO") or {}; out = []
    shapes = json.load(open(os.path.join(ROOT, "data", "outlines.json")))
    by_name = {plain_name(f"{d['first']} {d['last']}"): d["code"] for d in A["DRIVERS"]}
    who = lambda n: drv(by_name[plain_name(n)]) if plain_name(n) in by_name else e(n)
    now = {r["rd"]: r for r in RACES}
    for i, r in enumerate(R):
        if r["rd"] in started: continue  # its results page has the address now
        gp = r["gp"]; short = gp.replace(" Grand Prix", " GP"); india, F = india_times(N, r); G, Qd = F["race"], F["quali"]; P = r["page"]
        other_day = G.date() != F["track"].date()
        lead = (f'The {Y} {e(gp)} starts at <b>{t12(G)} IST on {long_day(G, True)}</b>' + (f' ({F["track"].strftime("%A")} {t12(F["track"])} at the track)' if other_day else "") +
                f'. Qualifying is at {t12(Qd)} IST on {long_day(Qd)}' + (f', and the sprint is at {t12(F["sprint"])} {"the same day" if F["sprint"].date() == Qd.date() else "on " + long_day(F["sprint"])}' if F["sprint"] else "") + f'. Watch it live in India on {e(N["india"]["streaming"])}.')
        # what happened at this circuit last time
        cur = now.get(TI[r["track"]]["rd"]) if r["track"] in TI else None; story = ""
        if cur and cur.get("win"):
            have = sess.get(cur["rd"], {}); d = sdata(have["Race"]) if have.get("Race") else None; pod = pole = ""
            if d:
                dm = {x["n"]: x["c"] for x in d["drivers"]}; top = [dm.get(x[1]) for x in d["result"][:3]]
                if len(top) == 3 and all(top): pod = f', ahead of {drv(top[1])} and {drv(top[2])}'
            if have.get("Qualifying"):
                q = sdata(have["Qualifying"]); qm = {x["n"]: x["c"] for x in q["drivers"]}; pc = pole_at(cur["rd"], qm.get(q["result"][0][1]))
                if pc: pole = f' {drv(pc)} had taken pole position.' if pc != cur["win"] else f' {e(next((x["last"] for x in A["DRIVERS"] if x["code"] == pc), pc))} started from pole position.'
            story = (f'<p>F1 last raced here in {YEAR}, at the <a href="{race_url(cur["rd"])}">{e(gp_long(cur))}</a>. {drv(cur["win"])} won for {e(cur["winTeam"])}{pod}.{pole}'
                     + (f' Read the <a href="{race_url(cur["rd"])}replay/">lap-by-lap story</a>.' if have.get("Race") else "") + "</p>")
        elif r["winners"]:
            y, n, t = r["winners"][0]; story = f'<p>F1 last raced here in {y}, when {who(n)} won for {e(t)}.'
            same = next((x for x in RACES if gp_long(x) == gp and x["circuit"] != r["circuit"]), None)
            story += (f' The {YEAR} {e(gp)} was held at {e(same["circuit"])} instead, and {drv(same["win"])} <a href="{race_url(same["rd"])}">won it</a>.' if same and same.get("win") else "") + "</p>"
        wins = "".join(f'<tr><td>{y}</td><td>{who(n)}</td><td>{e(t)}</td></tr>' for y, n, t in r["winners"])
        winners = f'<div class="tbl"><table><thead><tr><th>Year</th><th>Winner</th><th>Team</th></tr></thead><tbody>{wins}</tbody></table></div>' if len(r["winners"]) > 1 else ""
        bits = r.get("bits") or [b for b in TI.get(r["track"], {}).get("bits", []) if "{" not in b][:3]
        links = (f'<a href="/circuits/{r["track"]}/">Circuit guide</a> · ' if r["track"] in TI else "") + f'<a href="/tracks/{r["track"]}">{"See it in 3D" if r["track"] in TI else "See the full layout"}</a> · <a href="/travel?race={r["track"]}">Plan a trip to this race</a>'
        caution = f'<p class="note">{e(N["note"])}</p>' if r["short"] in ("BHR", "SAU", "QAT", "ABU") and N.get("note") else ""
        pv = f'<a href="{R[i-1]["page"]}">← {e(R[i-1]["gp"])}</a>' if i else "<span></span>"
        nx = f'<a href="{R[i+1]["page"]}">{e(R[i+1]["gp"])} →</a>' if i + 1 < len(R) else "<span></span>"
        qa = [(f"What time does the {gp} {Y} start in India?", f"The race starts at {t12(G)} IST on {long_day(G, True)}. {F['tip']}"),
              (f"What time is {gp} {Y} qualifying in India?", f"Qualifying starts at {t12(Qd)} IST on {long_day(Qd, True)}."),
              (f"Where can I watch the {gp} live in India?", f"On FanCode, which streams every session, or on the {N['india']['tv']} channel on Tata Play."),
              (f"Is the {Y} {gp} a sprint weekend?", f"Yes. The sprint starts at {t12(F['sprint'])} IST on {long_day(F['sprint'])}." if F["sprint"] else "No. It has three practice sessions, qualifying and the race.")]
        body = f"""<h1>{e(gp)} {Y}: India time and where to watch</h1>
<p class="sub">Round {r["rd"]} of {len(R)} · {e(r["circuit"])}, {e(r["place"])} · {dspan(r["from"], r["race"])} {Y}{" · Sprint weekend" if r["sprint"] else ""}</p>
<p class="lead">{lead}</p>{caution}
<div class="tiles t3"><div class="tile"><span>Race in India</span><b>{t12(G)}</b><small>{long_day(G)}</small></div><div class="tile"><span>Qualifying in India</span><b>{t12(Qd)}</b><small>{long_day(Qd)}</small></div><div class="tile"><span>Lights out in</span><b id="cd" data-t="{r["sessions"][-1]["t"]}">–</b></div></div>
{india}
<h2>{e(r["circuit"])}</h2>
<div class="io"><div><div class="tiles" style="margin-top:0"><div class="tile"><span>Lap</span><b>{float(TI[r["track"]]["length"] if r["track"] in TI else r["length"]):.3f} km</b></div><div class="tile"><span>Corners</span><b>{TI[r["track"]]["turns"] if r["track"] in TI else r["turns"]}</b></div><div class="tile"><span>Race laps</span><b>{r["laps"]}</b></div></div><ul>{"".join(f"<li>{b}</li>" for b in bits)}</ul><p>{links}</p></div>
<svg viewBox="0 0 240 150" role="img" aria-label="Outline of {e(r["circuit"])}"><path d="{shapes[r["track"]]["d"]}"/></svg></div>
<h2>Past winners at this circuit</h2>{story}{winners}
{qa_html(qa)}
<p class="note" style="margin-top:16px">Session times are the ones <a href="{e(N["sources"]["times"])}" rel="nofollow">Formula 1 confirmed for {Y}</a>. Broadcast details checked on {datetime.fromisoformat(N["india"]["checked"]).strftime("%d %B %Y").lstrip("0")}. Results will appear on this page after each session.</p>
<div class="pager">{pv}<a href="/f1-calendar-{Y}/">{Y} calendar</a>{nx}</div>{LOCAL_JS}{IN_JS}"""
        desc = f"{short} {Y} starts at {t12(G)} IST on {G.strftime('%a')} {G.day} {G.strftime('%b')}. Every session in India time, FanCode and TV details, and past winners."
        og = OG.ensure(f"india-{slug(gp)}-{Y}", {"kicker": f"Round {r['rd']} · {dspan(r['from'], r['race'])} {Y}", "title": [short, "India time"], "sub": r["circuit"], "outline": r["track"],
                                                "stats": [["Race, IST", t12(G).upper()], ["Day", f"{G.strftime('%a')} {G.day} {G.strftime('%b')}"]]})
        img = og_image(P, og)
        place = {"@type": "Place", "name": r["circuit"], "address": {"@type": "PostalAddress", "addressLocality": r["place"], "addressCountry": {"BHR": "Bahrain", "SAU": "Saudi Arabia", "POR": "Portugal", "TUR": "Turkey"}.get(r["short"]) or COUNTRY.get(r["short"], "")}}
        ev = lambda nm, x: {"@type": "SportsEvent", "name": nm, "sport": "Formula 1", "startDate": x["t"], "eventStatus": "https://schema.org/EventScheduled", "eventAttendanceMode": "https://schema.org/OfflineEventAttendanceMode",
                            "location": place, **event_extras(A, x["t"], x["m"], f"{'Race' if x['k'] == 'GP' else x['n']} at the {Y} {gp}, {r['circuit']}.", img)}
        ld = {"@context": "https://schema.org", "@id": SITE + P + "#event", **ev(f"{Y} {gp}", r["sessions"][-1]), "url": SITE + P, "subEvent": [ev(f"{gp}: {x['n']}", x) for x in r["sessions"][:-1]]}
        out.append(page(P, f"{short} {Y} India time (IST) and where to watch", desc, body, [(f"{Y} calendar", f"/f1-calendar-{Y}/"), (f"{gp} {Y}", P)], ld, ld_list=[faq_ld(qa)], extra_head=IN_CSS, og=og))

    # ---------- the hub ----------
    out.append(build_india_hub(A, N))
    return out


def build_next_season(tc, team_link, name_link, LR=()):
    """Next season: /f1-calendar-<Y>/, /f1-<Y>-grid/ and /f1-<Y>-testing/ from data/season-<Y>.json and data/testing-<Y>.json."""
    N = next_season()
    if not N:
        return []
    Y = N["year"]; R = N["rounds"]; out = []
    upd = datetime.fromisoformat(N["updated"]).strftime("%d %B %Y").lstrip("0")
    sprints = [r for r in R if r["sprint"]]
    new = [r for r in R if r.get("new")]
    T0 = N["testing"][0]
    links = f'<p class="note" style="margin-top:16px">More on {Y}: the <a href="/f1-calendar-{Y}/">calendar</a> · the <a href="/f1-{Y}-grid/">driver line-ups</a> · <a href="/f1-{Y}-testing/">pre-season testing</a> · <a href="/travel">plan a trip to a {Y} race</a> · <a href="/subscribe/">add {Y} to your calendar</a>.</p>'

    # ---------- calendar ----------
    tags = lambda r: (' · <span class="tag">Sprint</span>' if r["sprint"] else "") + (f' · <span class="tag new" title="{e(r["new"])}">Back</span>' if r.get("new") else "")
    won = {x["rd"]: x for x in LR if x.get("win")}; who = {x["code"]: x for x in app_data()["DRIVERS"]} if won else {}
    by = lambda rd: f'{e(who[won[rd]["win"]]["first"])} {e(who[won[rd]["win"]]["last"])}' if won[rd]["win"] in who else e(won[rd]["win"])
    rows = "".join(f'<tr><td class="pos">{r["rd"]}</td><td><a href="{r["page"]}">{e(r["gp"])}</a>{tags(r)}{f"<br><small>Won by {by(r['rd'])}</small>" if r["rd"] in won else ""}</td>'
                   f'<td class="n">{clock(utc(r["sessions"][-1]["t"]).astimezone(IST))}</td><td class="n" data-local="{r["sessions"][-1]["t"]}">–</td><td class="n">{at_track(r, r["sessions"][-1]).strftime("%H:%M")}</td>'
                   f'<td>{dspan(r["from"], r["race"])}</td><td>{e(r["circuit"])}, {e(r["place"])}</td></tr>' for r in R)
    weekends = "".join(f'<details class="wk"{" open" if r["rd"] == 1 else ""}><summary><span class="pos">R{r["rd"]}</span> <b>{e(r["gp"])}</b> <span>{dspan(r["from"], r["race"])}{" · Sprint" if r["sprint"] else ""}</span></summary>'
                       f'<div class="tbl"><table>{SESSION_HEAD}<tbody>{session_rows(r)}</tbody></table></div><p style="margin:0 14px 14px"><a href="{r["page"]}">{e(r["gp"])}: {"results and replays" if r["rd"] in won else "India guide and past winners"}</a></p></details>' for r in R)
    ist_race = lambda r: utc(r["sessions"][-1]["t"]).astimezone(IST)
    late = [r for r in R if ist_race(r).hour < 6 or ist_race(r).hour >= 23]
    qa = [(f"When does the {Y} F1 season start?", f'Pre-season testing runs in Bahrain from {dspan(T0["from"], T0["to"])}. The first race is the {e(R[0]["gp"])} on {datetime.fromisoformat(R[0]["race"]).strftime("%d %B %Y").lstrip("0")}, and the season ends at the {e(R[-1]["gp"])} on {datetime.fromisoformat(R[-1]["race"]).strftime("%d %B")}.'),
          (f"What time do {Y} F1 races start in India?", f'Most European races start at 18:30 IST. The opener in Bahrain starts at {ist_race(R[0]).strftime("%H:%M")} IST. {len(late)} races start between 23:00 and 06:00 IST: ' + ", ".join(f'{e(r["gp"].replace(" Grand Prix", ""))} ({ist_race(r).strftime("%H:%M")})' for r in late) + "."),
          (f"How many races are there in {Y}?", f"{len(R)} Grands Prix, {len(sprints)} of them sprint weekends."),
          (f"Which {Y} races have a sprint?", ", ".join(e(r["gp"].replace(" Grand Prix", "")) for r in sprints) + "."),
          (f"Which races are new or back in {Y}?", " and ".join(f'the {e(r["gp"])} ({e(r["circuit"])})' for r in new) + " return. " + " ".join(f'The {e(x["gp"])} is gone: {e(x["why"])}.' for x in N.get("dropped", [])))]
    body = f"""<h1>F1 calendar {Y}</h1>
<p class="sub">All {len(R)} rounds of the {Y} Formula 1 season · official calendar, announced {datetime.fromisoformat(N["announced"]).strftime("%d %B %Y").lstrip("0")}</p>
<p class="lead">The {Y} season starts with pre-season testing in Bahrain ({dspan(T0["from"], T0["to"])}) and the <b>{e(R[0]["gp"])} on {datetime.fromisoformat(R[0]["race"]).strftime("%d %B").lstrip("0")}</b>, and finishes in Abu Dhabi on {datetime.fromisoformat(R[-1]["race"]).strftime("%d %B").lstrip("0")}. There are {len(R)} races and a record {len(sprints)} sprint weekends, including Monaco for the first time. The {" and ".join(e(r["gp"].replace(" Grand Prix", "")) for r in new)} Grands Prix return, at {" and ".join(e(r["circuit"]) for r in new)}; the Dutch GP and the Barcelona race drop off.</p>
<div class="tbl"><table class="cal"><thead><tr><th>Rd</th><th>Grand Prix</th><th class="n">Race in India (IST)</th><th class="n" data-yours>Your time</th><th class="n">At the track</th><th>Weekend</th><th>Circuit</th></tr></thead><tbody>
<tr><td class="pos">–</td><td><b>Pre-season testing</b></td><td></td><td data-yours></td><td></td><td>{dspan(T0["from"], T0["to"])}</td><td>{e(T0["place"])}</td></tr>{rows}</tbody></table></div>
<p class="note" style="margin-top:10px">Start times are the ones <a href="{e(N["sources"]["times"])}" rel="nofollow">Formula 1 confirmed on 9 December {Y - 1}</a>. {e(N.get("note", ""))}</p>
<p style="margin-top:14px"><a class="btn primary" href="/subscribe/">📅 Add {Y} to your calendar</a> <a class="btn" href="/watch-f1-in-india/" style="margin-left:6px">How to watch in India</a></p>
<h2>Every {Y} session: practice, sprint and qualifying times</h2>
<p>Open a weekend for its full timetable at the track, in India and in your own time zone.</p>
{weekends}
{qa_html(qa)}{links}{LOCAL_JS}"""
    out.append(page(f"/f1-calendar-{Y}/", f"F1 {Y} calendar: all {len(R)} race dates, start times and IST | {BRAND}",
                    f"The official {Y} Formula 1 calendar: {len(R)} races from Bahrain on {datetime.fromisoformat(R[0]['race']).strftime('%d %B').lstrip('0')} to Abu Dhabi, with start times for every session at the track, in IST and in your time zone.",
                    body, [(f"{Y} calendar", f"/f1-calendar-{Y}/")], ld_list=[faq_ld(qa)], extra_head=NS_CSS))

    # ---------- grid ----------
    conf = sum(1 for t in N["grid"] for _, st in t["drivers"] if st == "confirmed")
    note = {"confirmed": '<em class="new">Confirmed</em>', "expected": '<em class="wait">Expected</em>', "open": '<em class="wait">Open seat</em>'}
    def seat(n, st):
        m = re.search(r'href="([^"]+)"', name_link.get(n, "")); u = m.group(1) if m else ""
        return n, u, FACES.get(u), note.get(st, "")
    grows = "".join(team_card(t["team"], tc(t["team"]), f'/teams/{slug(t["team"].replace(" F1 Team", ""))}/', f"{Y} line-up", [seat(n, st) for n, st in t["drivers"]]) for t in N["grid"])
    moves = "".join(f'<li><b>{name_link.get(m["driver"], e(m["driver"]))}</b>: {e(m["from"])} → {e(m["to"]) if m["to"] else "no seat announced"}. {e(m.get("note", ""))}</li>' for m in N.get("moves", []))
    openseats = [f'{t["team"]}' for t in N["grid"] for _, st in t["drivers"] if st != "confirmed"]
    qa = [(f"Who is new on the {Y} F1 grid?", " ".join(f'{e(m["driver"])} ({e(m["to"])}).' for m in N.get("moves", []) if m["to"]) or "No new drivers have been confirmed yet."),
          (f"Which {Y} F1 seats are still open?", (f'{len(openseats)} seats are not officially confirmed: ' + ", ".join(sorted(set(openseats), key=openseats.index)) + ".") if openseats else "Every seat is confirmed.")]
    glead = (f'All 22 seats for {Y} are confirmed. ' if not openseats else f'{conf} of the 22 seats for {Y} are confirmed; {", ".join(sorted(set(openseats), key=openseats.index))} still {"has" if len(set(openseats)) == 1 else "have"} an announcement to make. ') + \
            f'The only new face compared with the start of {Y - 1} is at {e(N["moves"][0]["to"])}, where {e(N["moves"][0]["driver"])} replaces {e(N["moves"][1]["driver"])}.'
    E = N.get("entry"); entry = ""
    if E:
        entry = (f'<h2>What the FIA entry list changed</h2><p>The FIA published the official {Y} entry list on {nice_date(E["date"] + "T00:00:00Z")}.</p><ul>' + "".join(f"<li><b>{e(a)}.</b> {e(b)}</li>" for a, b in E["changes"])
                 + f'</ul><p class="note">Source: <a href="{e(E["source"])}" rel="nofollow">{e(E["sourceName"])}</a>.</p>')
        qa.append((f"What is Alpine called in {Y}?", "Gucci Racing Alpine Formula One Team. Gucci is the new title sponsor, in place of BWT.") if Y == 2027 else qa[-1])
    body = f"""<h1>F1 {Y} grid: every driver and team</h1>
<p class="sub">Driver line-ups for the {Y} Formula 1 season · updated {upd}</p>
<p class="lead">{glead}</p>
<ul class="cg tm">{grows}</ul>
{entry}<h2>Driver moves for {Y}</h2><ul>{moves}</ul>
<p class="note">{'"Expected" means the driver is widely reported to be staying but the team has not announced it. ' if openseats else ""}Sources: team announcements and <a href="{N["sources"]["grid"]}" rel="nofollow">The Race</a>. {"We update this page as deals are confirmed." if openseats else ""}</p>
{qa_html(qa)}{links}"""
    out.append(page(f"/f1-{Y}-grid/", f"F1 {Y} grid: confirmed drivers, line-ups and moves | {BRAND}",
                    f"Every confirmed Formula 1 driver for {Y}, team by team: {"all 22 seats are confirmed" if not openseats else f"{conf} of 22 seats confirmed, and the seats still open"}. Plus every driver move.",
                    body, [(f"{Y} grid", f"/f1-{Y}-grid/")], ld_list=[faq_ld(qa)], extra_head=NS_CSS + CARDS_CSS))

    # ---------- testing tracker ----------
    def tdata(y):
        p_ = os.path.join(ROOT, "data", f"testing-{y}.json")
        return json.load(open(p_, encoding="utf-8")) if os.path.exists(p_) else {"days": []}
    fmt = lambda t: f"{int(t // 60)}:{t % 60:06.3f}" if t else "–"
    def day_table(d, top=None):
        rows_ = d.get("rows") or []
        best = next((r["best"] for r in rows_ if r["best"]), None)
        tr = "".join(f'<tr style="--team:{r["col"]}"><td class="pos">{i + 1}</td><td><span class="sw"></span>{name_link.get(r["name"], e(r["name"]))}</td><td>{e(r["team"])}</td>'
                     f'<td class="n">{fmt(r["best"])}</td><td class="n">{"" if not r["best"] or i == 0 else "+" + format(r["best"] - best, ".3f")}</td><td>{TYRE_NAME.get(r.get("tyre") or "", "–")}</td><td class="n">{r["laps"]}</td></tr>'
                     for i, r in enumerate(rows_[:top] if top else rows_))
        return f'<div class="tbl"><table><thead><tr><th>Pos</th><th>Driver</th><th>Team</th><th class="n">Best</th><th class="n">Gap</th><th>Tyre</th><th class="n">Laps</th></tr></thead><tbody>{tr}</tbody></table></div>'
    def mileage(days):
        tot = {}
        for d in days:
            for r in d.get("rows") or []:
                x = tot.setdefault(r["team"], {"laps": 0, "best": None, "col": r["col"]})
                x["laps"] += r["laps"]
                if r["best"] and (x["best"] is None or r["best"] < x["best"]): x["best"] = r["best"]
        mx = max((v["laps"] for v in tot.values()), default=1)
        tr = "".join(f'<tr style="--team:{v["col"]}"><td><span class="sw"></span>{e(t)}</td><td class="n">{v["laps"]}</td><td style="width:40%"><span class="bar" style="width:{v["laps"] / mx * 100:.0f}%;background:{v["col"]}"></span></td><td class="n">{fmt(v["best"])}</td></tr>'
                     for t, v in sorted(tot.items(), key=lambda kv: -kv[1]["laps"]))
        return f'<div class="tbl"><table><thead><tr><th>Team</th><th class="n">Laps</th><th></th><th class="n">Best lap</th></tr></thead><tbody>{tr}</tbody></table></div>', tot
    TD = tdata(Y); PD = tdata(Y - 1)
    ran = [d for d in TD["days"] if d.get("rows")]
    sched = "".join(f'<li><b>{e(d["name"])}</b>: {datetime.fromisoformat(d["date"]).strftime("%A %d %B").replace(" 0", " ")}{" ✓" if d.get("rows") else ""}</li>' for d in TD["days"]) or \
            f'<li>{dspan(T0["from"], T0["to"])}, {e(T0["place"])}</li>'
    if ran:
        mt, tot = mileage(ran)
        allrows = sorted((r | {"day": d["name"]} for d in ran for r in d["rows"] if r["best"]), key=lambda r: r["best"])
        fast = allrows[0] if allrows else None
        live = (f'<h2>{Y} testing so far</h2><p class="lead">After {len(ran)} day{"s" if len(ran) != 1 else ""}, the fastest lap is <b>{fmt(fast["best"])}</b> by {name_link.get(fast["name"], e(fast["name"]))} ({e(fast["team"])}, {e(fast["day"])}). '
                f'{e(max(tot, key=lambda t: tot[t]["laps"]))} have done the most running, with {max(v["laps"] for v in tot.values())} laps.</p>'
                f'<h3>Laps by team (mileage)</h3>{mt}' + "".join(f'<h3>{e(d["name"])} · {datetime.fromisoformat(d["date"]).strftime("%a %d %b")}</h3>{day_table(d)}' for d in reversed(ran)))
    else:
        live = (f'<h2>Before the cars run</h2><p>The tracker fills in automatically after each day of running: the fastest lap of every driver, the tyre it was set on, '
                f'and how many laps each team managed, which matters more than the lap times in testing.</p>')
    prev = ""
    pran = [d for d in PD["days"] if d.get("rows")]
    if pran:
        pmt, ptot = mileage(pran)
        pall = sorted((r | {"day": d["name"], "date": d["date"]} for d in pran for r in d["rows"] if r["best"]), key=lambda r: r["best"])
        pf = pall[0]
        prev = (f'<h2>How {Y - 1} testing went</h2><p>In {Y - 1} the teams ran {len(pran)} days of testing in Bahrain. The fastest lap was {fmt(pf["best"])} by {name_link.get(pf["name"], e(pf["name"]))} ({e(pf["team"])}), '
                f'and {e(max(ptot, key=lambda t: ptot[t]["laps"]))} did the most laps ({max(v["laps"] for v in ptot.values())}). Testing times are a weak guide: teams run different fuel loads, engine modes and tyres.</p>'
                f'<h3>{Y - 1}: laps by team</h3>{pmt}<h3>{Y - 1}: final day</h3>{day_table(pran[-1], 10)}')
    body = f"""<h1>F1 {Y} pre-season testing</h1>
<p class="sub">{e(T0["place"])} · {dspan(T0["from"], T0["to"])} {Y} · live tracker</p>
<p class="lead">Formula 1's only pre-season test of {Y} runs over {(datetime.fromisoformat(T0["to"]) - datetime.fromisoformat(T0["from"])).days + 1} days at {e(T0["place"])}, from {datetime.fromisoformat(T0["from"]).strftime("%A %d %B").replace(" 0", " ")}. This page tracks every day: fastest laps, tyres and the laps each team completes.</p>
<ul>{sched}</ul>
{live}
{prev}
<p class="note" style="margin-top:16px">Lap data from OpenF1, added about 20–40 minutes after each day ends. Tyre = the compound of the driver's fastest lap.</p>{links}"""
    out.append(page(f"/f1-{Y}-testing/", f"F1 {Y} pre-season testing: dates, times and live results | {BRAND}",
                    f"F1 {Y} pre-season testing in Bahrain, {dspan(T0['from'], T0['to'])}: day-by-day fastest laps, tyres and laps per team, updated after every day. Plus how {Y - 1} testing went.",
                    body, [(f"{Y} testing", f"/f1-{Y}-testing/")], extra_head=NS_CSS))
    return out


NS_CSS = ("<style>details.wk{border:1px solid var(--line);border-radius:4px;margin:8px 0;background:var(--panel)}details.wk summary{cursor:pointer;padding:12px 14px;display:flex;gap:10px;align-items:baseline;flex-wrap:wrap}"
          "@media (max-width:640px){table.cal td.n,table.cal td.n[data-local],table.cal th.n{white-space:normal;min-width:94px;font-size:12.5px}table.cal :is(td,th){padding-left:6px;padding-right:6px}table.cal td:nth-child(2){min-width:128px}}"
          "details.wk summary>span:last-child{color:var(--muted);font-size:14px;margin-left:auto}details.wk .tbl{margin:0 14px 14px}td.n[data-local]{white-space:nowrap}"
          ".tag{display:inline-block;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;padding:1px 6px;border-radius:3px;background:#FFC93C;color:#111;vertical-align:1px}"
          ".tag.new{background:#2FD480}.st{display:inline-block;font-size:11px;font-weight:700;padding:1px 7px;border-radius:10px;margin-left:6px;vertical-align:1px}"
          ".st.ok{background:rgba(47,212,128,.16);color:#2FD480}.st.exp{background:rgba(255,201,60,.16);color:#E0A800}.st.open{background:rgba(225,6,0,.16);color:#E10600}"
          ".bar{display:inline-block;height:10px;border-radius:3px;min-width:2px}</style>")


def write_feeds(A, RACES, FEED, race_url, gp_long):
    """/f1-2026.ics (every Grand Prix and, once announced, every session), /feed.xml (race stories) and /subscribe/."""
    stamp = f"{YEAR}0101T000000Z"
    z = lambda iso: datetime.fromisoformat(iso.replace("Z", "+00:00")).astimezone(timezone.utc)
    ical = lambda dt: dt.strftime("%Y%m%dT%H%M%SZ")
    by_rd = {}
    for x in A.get("SESSIONS") or []:
        by_rd.setdefault(x["rd"], []).append(x)
    ev = []
    for r in RACES:
        rd, name = r["rd"], gp_long(r)
        url = SITE + race_url(rd)
        sess = by_rd.get(rd) or [{"k": "GP", "n": "Grand Prix", "start": r["race"], "m": 120}]
        for x in sess:
            st = z(x["start"]); en = st + timedelta(minutes=x.get("m") or (120 if x["k"] == "GP" else 60))
            what = "Race" if x["k"] == "GP" else x["n"]
            summ = f"🏁 {name}" if x["k"] == "GP" else f"{name}: {what}"
            desc = f"Round {rd} of {len(RACES)}, {r['circuit']}, {r['place']}."
            if x["k"] == "GP" and r.get("win"):
                wn = next((f"{x['first']} {x['last']}" for x in A["DRIVERS"] if x["code"] == r["win"]), r["win"])
                desc += f" Winner: {wn} ({r.get('winTeam') or ''}). Results and replay: {url}"
            else:
                desc += f" Results, replay and lap-by-lap story after the session: {url}"
            ev += ["BEGIN:VEVENT", f"UID:{YEAR}-r{rd}-{x['k'].lower()}@pitwallf1.in", f"DTSTAMP:{stamp}",
                   f"DTSTART:{ical(st)}", f"DTEND:{ical(en)}", f"SUMMARY:{ics_text(summ)}",
                   f"LOCATION:{ics_text(r['circuit'] + ', ' + r['place'])}", f"DESCRIPTION:{ics_text(desc)}", f"URL:{url}",
                   "TRANSP:TRANSPARENT", "END:VEVENT"]
    cal = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Pit Wall F1//pitwallf1.in//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
           f"X-WR-CALNAME:F1 {YEAR} · Pit Wall F1", "X-WR-CALDESC:Every Formula 1 Grand Prix and session (unofficial). Times update when the weekend schedule is confirmed.",
           "X-PUBLISHED-TTL:PT6H", "REFRESH-INTERVAL;VALUE=DURATION:PT6H"] + ev + ["END:VCALENDAR"]
    txt = "\r\n".join(ics_fold(l) for l in cal) + "\r\n"
    p = os.path.join(ROOT, f"f1-{YEAR}.ics")
    N = live_season()
    if (N and N["year"] == YEAR) or (os.path.exists(p) and not A.get("SESSIONS")): pass  # written below from the season file, or finished and left alone
    elif not os.path.exists(p) or open(p, encoding="utf-8", newline="").read() != txt:
        open(p, "w", encoding="utf-8", newline="").write(txt)

    # the live season: every session (testing days stay all-day events)
    if N:
        Y2 = N["year"]; d8 = lambda iso: iso.replace("-", "")
        nxt_day = lambda iso: (datetime.fromisoformat(iso) + timedelta(days=1)).strftime("%Y%m%d")
        ev2 = []; one = {}; nm = {d["code"]: f'{d["first"]} {d["last"]}' for d in A["DRIVERS"]}
        won = {r["rd"]: f'{nm.get(r["win"], r["win"])} ({r["winTeam"]})' for r in RACES if r.get("win")} if YEAR == Y2 else {}
        for t in N["testing"]:
            ev2 += ["BEGIN:VEVENT", f"UID:{Y2}-testing@pitwallf1.in", f"DTSTAMP:{stamp}", f"DTSTART;VALUE=DATE:{d8(t['from'])}", f"DTEND;VALUE=DATE:{nxt_day(t['to'])}",
                    f"SUMMARY:{ics_text(f'F1 {Y2} pre-season testing')}", f"LOCATION:{ics_text(t['place'])}",
                    f"DESCRIPTION:{ics_text(f'Day-by-day results: {SITE}/f1-{Y2}-testing/')}", f"URL:{SITE}/f1-{Y2}-testing/", "TRANSP:TRANSPARENT", "END:VEVENT"]
        for r in N["rounds"]:
            for x in r["sessions"]:
                st = utc(x["t"]); race = x["k"] == "GP"
                one.setdefault(r["page"].split("/")[2], []).append(len(ev2))
                ev2 += ["BEGIN:VEVENT", f"UID:{Y2}-r{r['rd']}-{x['k'].lower()}@pitwallf1.in", f"DTSTAMP:{stamp}", f"DTSTART:{ical(st)}", f"DTEND:{ical(st + timedelta(minutes=x['m']))}",
                        f"SUMMARY:{ics_text(('🏁 ' + r['gp']) if race else (r['gp'] + ': ' + x['n']))}", f"LOCATION:{ics_text(r['circuit'] + ', ' + r['place'])}",
                        "DESCRIPTION:" + ics_text(f"Round {r['rd']} of {len(N['rounds'])}. " + (f"Winner: {won[r['rd']]}. Results and replay: " if race and r["rd"] in won else "Full timetable: ") + SITE + r["page"]),
                        f"URL:{SITE}{r['page']}", "TRANSP:TRANSPARENT", "END:VEVENT"]
        # one race at a time, for the "Add to calendar" button on the Schedule: /ics/<race>.ics and /ics/<race>-race.ics,
        # with a reminder half an hour before the race
        os.makedirs(os.path.join(ROOT, "ics"), exist_ok=True)
        ends = sorted(i for v in one.values() for i in v) + [len(ev2)]; block = lambda i: ev2[i:ends[ends.index(i) + 1]]
        alarm = ["BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Lights out in 30 minutes", "TRIGGER:-PT30M", "END:VALARM"]
        for slug, at in one.items():
            race = block(at[-1]); race = race[:-1] + alarm + race[-1:]
            for name, body in ((slug, [l for i in at[:-1] for l in block(i)] + race), (slug + "-race", race)):
                t = "\r\n".join(ics_fold(l) for l in ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Pit Wall F1//pitwallf1.in//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"] + body + ["END:VCALENDAR"]) + "\r\n"
                f1 = os.path.join(ROOT, "ics", name + ".ics")
                if not os.path.exists(f1) or open(f1, encoding="utf-8", newline="").read() != t: open(f1, "w", encoding="utf-8", newline="").write(t)
        cal2 = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Pit Wall F1//pitwallf1.in//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
                f"X-WR-CALNAME:F1 {Y2} · Pit Wall F1", f"X-WR-CALDESC:Every {Y2} Formula 1 session and pre-season testing (unofficial).",
                "X-PUBLISHED-TTL:PT12H", "REFRESH-INTERVAL;VALUE=DURATION:PT12H"] + ev2 + ["END:VCALENDAR"]
        txt2 = "\r\n".join(ics_fold(l) for l in cal2) + "\r\n"
        p2 = os.path.join(ROOT, f"f1-{Y2}.ics")
        if not os.path.exists(p2) or open(p2, encoding="utf-8", newline="").read() != txt2:
            open(p2, "w", encoding="utf-8", newline="").write(txt2)

    # RSS: newest race stories first
    items = sorted(FEED, key=lambda f: f["date"], reverse=True)[:40]
    rfc = lambda iso: z(iso).strftime("%a, %d %b %Y %H:%M:%S +0000")
    rss = ('<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>\n'
           f"<title>Pit Wall F1: race stories</title><link>{SITE}/</link>"
           f'<atom:link href="{SITE}/feed.xml" rel="self" type="application/rss+xml"/>'
           f"<description>Every {YEAR} Formula 1 race and sprint in words: how it was won, pit stops, safety cars and tyre strategy. Unofficial fan site.</description>"
           f"<language>en</language>" + (f"<lastBuildDate>{rfc(items[0]['date'])}</lastBuildDate>" if items else "") + "\n"
           + "".join(f"<item><title>{e(f['title'])}</title><link>{SITE}{f['path']}</link><guid isPermaLink=\"true\">{SITE}{f['path']}</guid>"
                     f"<pubDate>{rfc(f['date'])}</pubDate><description>{e(f['desc'])}</description></item>\n" for f in items)
           + "</channel></rss>\n")
    p = os.path.join(ROOT, "feed.xml")
    if not os.path.exists(p) or open(p, encoding="utf-8").read() != rss:
        open(p, "w", encoding="utf-8").write(rss)

    from urllib.parse import quote
    over = bool(N) and N["year"] != YEAR  # this season is finished: lead with the next one
    SY = N["year"] if over else YEAR
    ics_url = f"{SITE}/f1-{SY}.ics"; webcal = ics_url.replace("https://", "webcal://")
    nxt_html = ""
    if N and over:
        oy = YEAR if over else N["year"]
        u2 = f"{SITE}/f1-{oy}.ics"; w2 = u2.replace("https://", "webcal://")
        nxt_html = (f'<h2>The {oy} season</h2><p>' + (f'The finished {oy} season has its own calendar, with every winner and a link to each replay.' if over else
                    f'A separate calendar for {oy}: testing and every session of all {len(N["rounds"])} race weekends.') + '</p>'
                    f'<div class="sub-btns"><a class="btn" href="https://calendar.google.com/calendar/r?cid={quote(w2, safe="")}" rel="nofollow">Google Calendar ({oy})</a>'
                    f'<a class="btn" href="{w2}">Apple Calendar ({oy})</a>'
                    f'<a class="btn" href="/f1-{oy}.ics" download>Download {oy} .ics</a></div><p>Address: <code class="addr">{u2}</code></p>')
    if over:
        r1 = N["rounds"][0]; gp1 = utc(r1["sessions"][-1]["t"])
        s_lead = (f'Subscribe once and all {len(N["rounds"])} race weekends of {SY} appear in your phone\'s calendar: practice, qualifying, sprints and the race, plus pre-season testing. '
                  f'The first is the <b>{e(r1["gp"])}</b>, with lights out on {gp1.astimezone(IST).strftime("%A %d %B").replace(" 0", " ")} at {gp1.astimezone(IST).strftime("%H:%M")} IST ({gp1.strftime("%H:%M")} UTC). If a time changes, your calendar updates by itself.')
        first_tbl = f'<h2>First up: {e(r1["gp"])}</h2><div class="tbl"><table>{SESSION_HEAD}<tbody>{session_rows(r1)}</tbody></table></div><p class="note" style="margin-top:8px">See <a href="/f1-calendar-{SY}/">every {SY} session time</a>.</p>{LOCAL_JS}'
        s_desc = f"Free F1 {SY} calendar subscription for Google, Apple and Outlook: all {len(N['rounds'])} races, every practice, sprint and qualifying session, in your own time zone and updated automatically."
        s_src = f'Session times are the ones Formula 1 confirmed for {SY}.'
    else:
        s_lead = "Subscribe once and every race weekend appears in your phone's calendar: practice, qualifying, sprints and the race. When a weekend's schedule is confirmed or changes, your calendar updates by itself. Each finished race shows the winner and a link to the replay."
        first_tbl = ""
        s_desc = f"Free F1 {SY} calendar subscription: every Grand Prix, qualifying, sprint and practice session in your own time zone, updated automatically. Plus race-live alerts and an RSS feed of every race story."
        s_src = f"Session times come from OpenF1 and the published {SY} calendar."
    body = f"""<h1>Get F1 {SY} in your calendar</h1>
<p class="sub">Every Grand Prix and every session of the {SY} season, in your own time zone. Free, no sign-up.</p>
<p class="lead">{s_lead}</p>
<div class="sub-btns"><a class="btn primary" href="https://calendar.google.com/calendar/r?cid={quote(webcal, safe='')}" rel="nofollow">Google Calendar</a>
<a class="btn primary" href="{webcal}">Apple Calendar (iPhone, Mac)</a>
<a class="btn" href="https://outlook.live.com/calendar/0/addfromweb?url={quote(ics_url, safe='')}&amp;name={quote(f'F1 {SY}')}" rel="nofollow">Outlook</a>
<a class="btn" href="/f1-{SY}.ics" download>Download .ics</a></div>
{first_tbl}
<h2>Other calendar apps</h2>
<p>Copy this address and add it as a calendar from a URL (sometimes called "Subscribe" or "From web"):</p>
<p><code class="addr">{ics_url}</code></p>
<ul><li><b>Android:</b> add it with Google Calendar on a computer (Settings → Add calendar → From URL); it then syncs to your phone.</li>
<li><b>Outlook desktop:</b> Add calendar → Subscribe from web, then paste the address.</li>
<li>Calendar apps check for changes every few hours. Times are stored in UTC and shown in your local time.</li></ul>
<h2>Race-live alerts</h2>
<p>Prefer a nudge when it starts? Turn on alerts and this device shows a notification when the lights go out (and, if you like, when qualifying or a sprint starts and when the result is in). Free, no account, and you can turn them off any time. On iPhone, add Pit Wall to your Home Screen first.</p>
<div class="sub-btns"><button type="button" class="btn primary" data-alerts>🔔 Get race-live alerts</button></div>
{nxt_html}
<h2>Race stories by RSS</h2>
<p>Every race and sprint gets a written story here within about 45 minutes of the chequered flag: how it was won, pit stops, safety cars and tyre strategy. Follow them in any feed reader:</p>
<div class="sub-btns"><a class="btn" href="/feed.xml">RSS feed</a> <a class="btn" href="https://feedly.com/i/subscription/feed/{quote(SITE + '/feed.xml', safe='')}" rel="nofollow">Follow on Feedly</a></div>
<p class="note" style="margin-top:18px">Unofficial: Pit Wall F1 is a fan site and is not associated with Formula 1. {s_src} See the full <a href="/f1-calendar-{SY}/">{SY} calendar</a> or the <a href="/next-f1-race/">next race</a>.</p>"""
    css = "<style>.sub-btns{display:flex;flex-wrap:wrap;gap:10px;margin:16px 0}.sub-btns .btn{font-size:15px;padding:12px 16px}code.addr{display:inline-block;max-width:100%;overflow-wrap:anywhere;background:var(--panel);border:1px solid var(--line);padding:8px 10px;border-radius:4px}</style>"
    return page("/subscribe/", f"Add the F1 {SY} calendar to Google, Apple or Outlook | {BRAND}",
                s_desc,
                body, [("Subscribe", "/subscribe/")], extra_head=css)


def fill_bits(b, d):
    st = d["stats"]
    rep = {"{ELEV}": st["elev"], "{VMAX}": st["vmax"], "{VMIN}": st["vmin"], "{FT}": st["fullThrottle"],
           "{DRV}": d["source"]["driverName"], "{GEARS}": st["gearChanges"], "{YEAR}": d["source"]["year"]}
    for k, v in rep.items(): b = b.replace(k, str(v))
    return b


def strip_tags(s): return re.sub(r"<[^>]+>", "", s)


def track_svg(d, w=720, h=480):
    """Circuit outline as inline SVG, drawn from the pole lap."""
    P = d["pts"][::3]
    xs, ys = [p[0] for p in P], [p[1] for p in P]
    sx, sy = max(xs) - min(xs), max(ys) - min(ys)
    k = min((w - 60) / sx, (h - 60) / sy)
    ox, oy = (w - sx * k) / 2 - min(xs) * k, (h + sy * k) / 2 + min(ys) * k
    pt = lambda x, y: (round(ox + x * k, 1), round(oy - y * k, 1))
    path = "M" + " L".join(f"{a},{b}" for a, b in (pt(p[0], p[1]) for p in P)) + " Z"
    sx0, sy0 = pt(d["pts"][0][0], d["pts"][0][1])
    labels = ""
    for c in sorted(d["corners"], key=lambda c: c["v"])[:4]:
        x, y = pt(d["pts"][c["i"]][0], d["pts"][c["i"]][1])
        labels += f'<g><circle cx="{x}" cy="{y}" r="4" fill="#E10600"/><text x="{x + 8}" y="{y - 8}" fill="#F1F3F7" font-size="13" font-family="monospace">{c["v"]} km/h</text></g>'
    return (f'<svg viewBox="0 0 {w} {h}" role="img" aria-label="Map of the circuit" style="width:100%;height:auto;background:#12161E;border:1px solid #262C39;border-radius:4px">'
            f'<path d="{path}" fill="none" stroke="#000" stroke-width="12" stroke-linejoin="round"/>'
            f'<path d="{path}" fill="none" stroke="#e6e6e6" stroke-width="8" stroke-linejoin="round"/>'
            f'<path d="{path}" fill="none" stroke="#30343d" stroke-width="5" stroke-linejoin="round"/>'
            f'<rect x="{sx0 - 6}" y="{sy0 - 6}" width="12" height="12" fill="#fff" stroke="#000"/>{labels}</svg>')


def build_circuits(A, RACES, race_url, gp_long, drv, by_code, total, done):
    TI, SRC = A.get("TRACK_INFO") or {}, A.get("TRACK_SOURCES") or []
    out, rows = [], []
    WALL = A.get("WALL") or {}; more = []
    order = sorted(TI.items(), key=lambda kv: (kv[1]["rd"] or 100 + ((WALL.get(kv[0]) or {}).get("rd") or 99)))
    for n, (sl, I) in enumerate(order):
        fp = os.path.join(ROOT, "data", "tracks", f"{sl}.json")
        if not os.path.exists(fp): continue
        d = json.load(open(fp)); st = d["stats"]; src = d["source"]
        r = next((x for x in RACES if x["rd"] == I["rd"]), None)
        F = None if I["rd"] else WALL.get(sl)  # not raced this season: the facts come from F1DB
        laps = F["laps"] if F else 78 if sl == "monaco" else math.ceil(305 / I["length"])
        L = F["rec"] if F else A["LAP_RECORD"].get(sl)
        lt = fmt_lap(d["lapTime"]); avg = round(d["length"] / d["lapTime"] * 3.6)
        bits = [fill_bits(b, d) for b in I["bits"]]
        url = f"/circuits/{sl}/"
        gp = gp_long(r) if r else ""
        won = r and r.get("win") and r["win"] in by_code
        winner = f'{by_code[r["win"]]["first"]} {by_code[r["win"]]["last"]}' if won else None
        faq = [
            (f"How long is {I['full']}?", f"{I['full']} is {I['length']:.3f} km long, with {I['turns']} corners. The {YEAR} {gp} runs over {laps} laps, a race distance of {I['length'] * laps:.3f} km."),
            (f"What is the lap record at {I['full']}?", f"The race lap record is {L[0]}, set by {L[1]} ({L[2]}) in {L[3]}." if L else "There's no race lap record yet."),
            (f"Who was on pole for the {src['year']} {gp}?", f"{src['driverName']} ({src['team']}) took pole with a {lt}. On that lap the car reached {st['vmax']} km/h and averaged {avg} km/h."),
            (f"When was the first Formula 1 race at {I['full']}?", f"{I['firstGP']}."),
        ]
        if F:
            faq[0] = (faq[0][0], f"{I['full']} is {I['length']:.3f} km long, with {I['turns']} corners. The last race here was {laps} laps.")
            faq[2] = (f"Who took pole at {I['full']} in {src['year']}?", f"{src['driverName']} ({src['team']}) took pole with a {lt}. On that lap the car reached {st['vmax']} km/h and averaged {avg} km/h.")
            faq.append((f"Who has won the most F1 races at {I['full']}?", f"{F['most'][0]}, with {F['most'][1]} wins from the {F['races']} races held here. {F['last'][1]} won the most recent one, in {F['last'][0]}."))
            if F["rd"]: faq.append((f"When is the 2027 {F['gp']}?", f"Round {F['rd']} of the 2027 season, from {nice_date(F['weekend'][0] + 'T00:00:00Z')} to {nice_date(F['weekend'][1] + 'T00:00:00Z')}."))
        if winner: faq.insert(3, (f"Who won the {YEAR} {gp}?", f"{winner} won the {YEAR} {gp}, in a race time of {r.get('time')}."))
        elif r: faq.insert(3, (f"When is the {YEAR} {gp}?", f"Round {r['rd']} of {total}, on {nice_date(r['race'])} ({r['dates']}). The race starts at {datetime.fromisoformat(r['race'].replace('Z', '+00:00')).strftime('%H:%M')} UTC."))
        tiles = [("Length", f"{I['length']:.3f} km"), ("Corners", I["turns"]), ("Race laps", laps), ("Lap record", L[0] if L else "—"),
                 (f"{src['year']} pole", lt), ("First F1 race", I["firstGP"])]
        nums = [("Top speed", f"{st['vmax']} km/h"), ("Slowest point", f"{st['vmin']} km/h"), ("Average speed", f"{avg} km/h"),
                ("Full throttle", f"{st['fullThrottle']}% of the lap"), ("Gear changes", st["gearChanges"]), ("Height change", f"{st['elev']} m")]
        prev = f'<a href="/circuits/{order[n - 1][0]}/">← {e(order[n - 1][1]["name"])}</a>' if n else "<span></span>"
        nxt = f'<a href="/circuits/{order[n + 1][0]}/">{e(order[n + 1][1]["name"])} →</a>' if n + 1 < len(order) else "<span></span>"
        body = f"""<h1>{e(I['full'])}</h1>
<p class="sub">{e(I['city'])} · {(f'<a href="{F["page"]}">Round {F["rd"]} of 2027: {e(F["gp"])}</a>' if F["rd"] else "Not on the 2027 calendar") if F else f"Round {I['rd']} of the {YEAR} season"}{f' · <a href="{race_url(r["rd"])}">{e(gp)} {YEAR}</a>' if r else ''}</p>
<p class="lead">{e(I['full'])} is a {I['length']:.3f} km Formula 1 circuit in {e(I['city'])} with {I['turns']} corners, first used for a world championship Grand Prix in {I['firstGP']}. {f"{e(winner)} won the {YEAR} {e(gp)} here." if winner else (f"The {YEAR} {e(gp)} is on {nice_date(r['race'])}." if r else f"{e(F['last'][1])} won the last race here, in {F['last'][0]}." if F else "")} {e(src['driverName'])}'s {src['year']} pole lap of {lt} peaked at {st['vmax']} km/h.</p>
<p><a class="btn" href="/tracks/{sl}">Explore {e(I['name'])} in 3D</a></p>
{track_svg(d)}
<p class="note">Circuit outline drawn from {e(src['driverName'])}'s {src['year']} pole lap, with the four slowest corners marked.</p>
<div class="tiles">{''.join(f'<div class="tile"><span>{k}</span><b>{e(str(v))}</b></div>' for k, v in tiles)}</div>
<h2>Interesting facts</h2><ul>{''.join(f'<li>{b}</li>' for b in bits)}</ul>
<h2>The {src['year']} pole lap in numbers</h2>
<div class="tiles">{''.join(f'<div class="tile"><span>{k}</span><b>{e(str(v))}</b></div>' for k, v in nums)}</div>
<p class="note">Telemetry from {e(src['driverName'])} ({e(src['team'])}), {src['year']} {e(src['sessionName'].lower())}, via {src.get("via", "OpenF1")}.</p>
<h2>Questions and answers</h2>{''.join(f'<h3>{e(q)}</h3><p>{e(a)}</p>' for q, a in faq)}
<p class="note">Sources: {', '.join(f'<a href="{u}" rel="noopener">{e(t)}</a>' for t, u in SRC if sl == "albert-park" or "Albert Park" not in t)}, {'<a href="https://github.com/TracingInsights-Archive" rel="noopener">TracingInsights</a>' if src.get("via") else '<a href="https://openf1.org" rel="noopener">OpenF1</a>'}{', <a href="https://github.com/f1db/f1db" rel="noopener">F1DB</a>' if F else ""}.</p>
<div class="pager">{prev}<a href="/circuits/">All circuits</a>{nxt}</div>"""
        place = {"@context": "https://schema.org", "@type": "SportsActivityLocation", "name": I["full"], "url": SITE + url,
                 "address": {"@type": "PostalAddress", "addressLocality": I["city"], "addressCountry": COUNTRY.get(r["short"], "") if r else CIRCUIT_COUNTRY.get(sl, "")},
                 "description": strip_tags(bits[0]) if bits else ""}
        faq_ld = {"@context": "https://schema.org", "@type": "FAQPage",
                  "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in faq]}
        title = f"{I['full']}: F1 track guide & lap record | {BRAND}"
        desc = f"{I['full']}, {I['city']}: {I['length']:.3f} km, {I['turns']} corners, {laps} laps. Lap record {L[0] if L else '—'}, {src['year']} pole {lt} by {src['driverName']}. Explore the track in 3D."
        og = OG.ensure(f"circuit-{sl}", {"kicker": f"F1 circuit · round {I['rd']}" if not F else f"F1 circuit · 2027 round {F['rd']}" if F["rd"] else "F1 circuit", "title": [I["name"]], "sub": I["city"] + (f" · lap record {L[0]}" if L else ""), "track": sl, "accent": "#2FD480",
                                          "stats": [["Length", f"{I['length']:.2f} km"], ["Corners", I["turns"]], ["Top speed", f"{st['vmax']}"]]})
        out.append(page(url, title, desc, body, [("Circuits", "/circuits/"), (I["name"], url)], place, ld_list=[faq_ld], og=og))
        (more if F else rows).append(f'<tr><td class="pos">{I["rd"] or (F["rd"] if F else 0) or "–"}</td><td><a href="{url}">{e(I["full"])}</a></td><td>{e(I["city"])}</td><td class="n">{I["length"]:.3f} km</td><td class="n">{I["turns"]}</td><td class="n">{L[0] if L else "—"}</td><td class="n">{I["firstGP"]}</td></tr>')
    if rows:
        body = f"""<h1>F1 circuits {YEAR}</h1>
<p class="sub">All {len(rows)} tracks on the {YEAR} Formula 1 calendar, with length, corners, lap records and a 3D model of each.</p>
<p class="lead">Every circuit is rebuilt from a real pole lap: its shape, its height and the car's speed and gears all the way round. Open any of them in 3D on <a href="/tracks">Pit Wall</a>.</p>
<div class="tbl"><table><thead><tr><th>Rd</th><th>Circuit</th><th>Location</th><th class="n">Length</th><th class="n">Corners</th><th class="n">Lap record</th><th class="n">First F1 race</th></tr></thead><tbody>{''.join(rows)}</tbody></table></div>
{f'''<h2>{'Recent circuits' if YEAR == LIVE_YEAR else f'Returning in {LIVE_YEAR}, and recent circuits'}</h2><p>Rebuilt in 3D from the last pole lap F1 set there.</p><div class="tbl"><table><thead><tr><th>{LIVE_YEAR}</th><th>Circuit</th><th>Location</th><th class="n">Length</th><th class="n">Corners</th><th class="n">Lap record</th><th class="n">First F1 race</th></tr></thead><tbody>{"".join(more)}</tbody></table></div>''' if more else ""}"""
        out.append(page("/circuits/", f"F1 circuits {YEAR}: every track, map, length and lap record | {BRAND}",
                        f"All {len(rows)} Formula 1 circuits of {YEAR}: length, corners, lap records, first F1 race and an interactive 3D model of every track.",
                        body, [("Circuits", "/circuits/")],
                        {"@context": "https://schema.org", "@type": "ItemList", "name": f"Formula 1 circuits {YEAR}",
                         "itemListElement": [{"@type": "ListItem", "position": i + 1, "url": f"{SITE}/circuits/{sl}/", "name": I["full"]} for i, (sl, I) in enumerate(order)]}))
    return out


RX_PAGE = """<h1>F1 reaction test</h1>
<p class="sub">Five red lights. When they go out, tap as fast as you can. The 20 quickest players go on the leaderboard.</p>
<div data-reaction-test style="min-height:640px"><noscript><p>The game needs JavaScript. Turn it on in your browser to play.</p></noscript></div>
<script src="/assets/games/reaction.js" defer></script>

<h2>How to play</h2>
<ol><li><b>Press Start.</b> Five red lights come on, one by one, a second apart.</li><li><b>Wait.</b> If you tap while the lights are red, it's a jump start and the go doesn't count.</li><li><b>Tap when all the lights go out.</b> Tap anywhere on the screen, or press Space on a keyboard. The box turns green at the same moment.</li></ol>
<p>Any tap after the lights go out counts, however quick. Tap before that and it's a jump start.</p>
<p>Names marked CPU on the leaderboard are computer drivers. They hold the places until real players beat their times, and they don't count in any of the percentages.</p>
<h2>How the F1 start works</h2>
<p>At the start of a Grand Prix, five pairs of red lights come on one after another, a second apart. After all five are lit there's a short, random pause, then they all go out together. That's the signal to go. React too early and it's a jump start; the stewards hand out a penalty.</p>
<h2>What is a good reaction time?</h2>
<p>Most people take about 0.25 seconds to react to a light. Anything under 0.23 is very quick. Valtteri Bottas's famous start at the 2017 Austrian Grand Prix was 0.201 seconds, measured until his car moved. The FIA checked the data after rivals called it a jump start, and let his win stand.</p>
<h2>More to explore</h2>
<p>Ride a pole lap in the <a href="/tracks">3D circuit explorer</a>, or relive the season in the <a href="/replay">2026 season recap</a>.</p>"""

def build_games():
    out = []
    out.append(page("/f1-reaction-test/", f"F1 reaction test: can you beat Bottas's 0.201s? | {BRAND}",
                    "Free F1 reaction time test with the real five-light start. Beat Valtteri Bottas's 0.201 seconds and get your name on the top 20 leaderboard. Works on phone and desktop.",
                    RX_PAGE, [("F1 reaction test", "/f1-reaction-test/")],
                    {"@context": "https://schema.org", "@type": "WebApplication", "name": "F1 reaction test", "applicationCategory": "GameApplication",
                     "operatingSystem": "Any", "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"}, "url": f"{SITE}/f1-reaction-test/"}))
    out.append(DJ.build(page, e, SITE, BRAND, ROOT))
    return out


LEARN_CSS = """<style>
.dj-feature{display:grid;gap:6px;margin:22px 0 26px;padding:22px 24px;border-radius:8px;text-decoration:none;color:#F1F3F7;background:radial-gradient(120% 140% at 100% 0%,rgba(56,210,255,.28),transparent 55%),linear-gradient(135deg,#0d1424,#121a2c);border:1px solid rgba(56,210,255,.35);box-shadow:0 12px 30px rgba(0,0,0,.18)}
.dj-feature .k{font:800 12px var(--fd);letter-spacing:.2em;text-transform:uppercase;color:#38D2FF}
.dj-feature b{font:italic 900 clamp(26px,3.4vw,36px)/1 var(--fd);text-transform:uppercase}
.dj-feature span:not(.k){color:#cfd6e4;max-width:62ch}
.dj-feature em{font-style:normal;font:800 14px var(--fd);letter-spacing:.12em;text-transform:uppercase;color:#fff;margin-top:6px}
.dj-feature:hover{border-color:#38D2FF}.dj-feature:hover em{color:#38D2FF}
.lg{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:16px}.lg article{background:var(--panel);border:1px solid var(--line);border-radius:4px;overflow:hidden}
.lg .tx{padding:12px 14px}.lg h3{margin:0 0 4px}.lg .k{color:var(--red);font:700 12px var(--fd);text-transform:uppercase;letter-spacing:.08em}.lg p{margin:6px 0 0;font-size:15px}
.tyres{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:12px}.tyres div{background:var(--panel);border:1px solid var(--line);border-radius:4px;padding:10px}.tyres img{border-radius:3px}
.lg img,.tyres img{display:block;width:100%;height:auto;aspect-ratio:8/5;object-fit:cover;background:#0B0E15}
</style>"""


LEARN_TOPICS = [
    ("what-is-formula-1", "about", "What is Formula 1?", "What is Formula 1? F1 explained for beginners",
     "What Formula 1 is, how fast the cars go, how they're built, and a brief history of F1 from 1950 to the 2026 rules, with pictures of every part."),
    ("race-weekend-format", "weekend", "Race weekend & points", "F1 race weekend explained: practice, qualifying, sprint and the points system",
     "How an F1 weekend works: FP1, FP2, FP3, Sprint Qualifying, the Sprint, the Q1-Q2-Q3 qualifying knockout, the Grand Prix, and how many points each finish is worth."),
    ("trophies-and-championships", "trophies", "Trophies & championships", "F1 trophies and championships: Drivers' and Constructors' titles explained",
     "The F1 World Drivers' and Constructors' Championships explained: who has won the most titles, how they're decided, and the prizes at every race."),
    ("track-terms", "track", "Track talk", "F1 terms explained: racing line, apex, kerbs, chicanes, VSC and flags",
     "The words you hear on an F1 broadcast, explained with pictures: racing line and apex, kerbs, chicanes, hairpins, slipstream, track limits, pit lane, the virtual safety car and every flag."),
    ("f1-tyres-explained", "tyres", "Tyres", "F1 tyres explained: soft, medium, hard, intermediate and wet (2026)",
     "How Formula 1 tyres work in 2026: the C1 to C5 compounds, soft, medium and hard, intermediates and wets, the two-compound rule, and tyre words like deg, graining and undercut."),
    ("f1-steering-wheel-buttons", "wheel", "The steering wheel", "F1 steering wheel buttons explained: what every control does",
     "What the buttons, dials and paddles on an F1 steering wheel do: pit limiter, radio, overtake mode, brake balance, differential, shift lights and more."),
    ("f1-car-technology-2026", "tech", "Car tech & 2026 rules", "F1 2026 car technology explained: active aero, overtake mode, ERS and more",
     "The tech inside a 2026 F1 car: the hybrid power unit, ERS, active aerodynamics (straight and corner mode), overtake mode, the differential, brakes, gearbox, halo, size and weight."),
    ("people-of-f1", "people", "The people of F1", "Who's who in F1: drivers, race engineers, strategists, pit crews, marshals and stewards",
     "The people who make a Grand Prix happen: drivers, team principals, race engineers, strategists, pit crews, mechanics, designers, marshals, race control, stewards, the safety car and more."),
    ("history-of-f1", "history", "History", "The history of Formula 1: 19 turning points from 1950 to 2026",
     "A brief history of Formula 1 with pictures: the first championship in 1950, rear engines, wings, turbos, ground effect, carbon fibre, the hybrid era, the halo and the 2026 cars."),
]
SEO_TITLE = {"what-is-formula-1": "What is Formula 1? F1 explained for beginners", "race-weekend-format": "F1 race weekend & points system explained",
             "trophies-and-championships": "F1 championships & trophies explained", "track-terms": "F1 terms explained: apex, kerbs, VSC & flags",
             "f1-tyres-explained": "F1 tyres explained: compounds & colours (2026)", "f1-steering-wheel-buttons": "F1 steering wheel buttons explained",
             "f1-car-technology-2026": "F1 2026 tech explained: active aero, ERS & more", "people-of-f1": "Who's who in F1: engineers, pit crews & more",
             "history-of-f1": "History of Formula 1: 1950 to 2026 in pictures"}
TYRE_TALK = [("Degradation (\"deg\")", "The tyre slowly losing grip as it wears and heats up, so lap times drop off."),
             ("Graining", "Little rolls of rubber tear off and stick to the surface, making the tyre slide until they wear away."),
             ("Blistering", "The rubber gets so hot underneath that pockets bubble up and break off."),
             ("Undercut", "Pitting before a rival so your fresh tyres let you set faster laps and jump ahead when they stop."),
             ("Overcut", "Staying out longer than a rival and using clear track to gain time instead."),
             ("Marbles", "Bits of worn rubber that collect off the racing line and feel like driving on ball bearings.")]


POSTER = {"about": "about-pu", "track": "track-lap", "tyres": "tyres-inter", "wheel": "wheel-look", "tech": "tech-t_ers", "weekend": "weekend-sprint", "people": "people-strategist", "trophies": "trophies-both", "history": "history-y1968"}


def article_ld(url, headline, desc):
    return {"@context": "https://schema.org", "@type": "Article", "headline": headline, "description": desc, "url": url,
            "inLanguage": "en", "dateModified": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
            "author": {"@type": "Organization", "name": BRAND, "url": SITE + "/"}, "publisher": {"@type": "Organization", "name": BRAND, "url": SITE + "/"}}


def faq_ld(qa):
    return {"@context": "https://schema.org", "@type": "FAQPage",
            "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": strip_tags(a)}} for q, a in qa]}


def qa_html(qa): return "<h2>Questions and answers</h2>" + "".join(f"<h3>{e(q)}</h3><p>{a}</p>" for q, a in qa)


def build_learn_pages(L, A, D):
    """The Learn F1 hub plus one page per topic, each answering the questions people search for."""
    out = []
    card = lambda t, kick: f'<article id="{t["id"]}">{t["pic"]}<div class="tx"><h3>{e(t["name"])}</h3><div class="k">{e(kick)}</div><p>{t["body"]}</p></div></article>'
    CH = A.get("CHAMPIONS") or []
    counts = {}
    for c in CH: counts[c[1]] = counts.get(c[1], 0) + 1
    top = sorted(counts.items(), key=lambda x: -x[1])[:8]
    pts = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1]
    def topic_body(key):
        if key == "about":
            return (f"""<p class="lead">Formula 1 is the world's fastest racing championship. Eleven teams build their own cars from scratch, pushing engineering, aerodynamics, materials and software as far as the rules allow, and 22 drivers race them at 23 Grands Prix around the world in 2026.</p>
<div class="tiles">{''.join(f'<div class="tile"><span>{e(l)}</span><b>{n:,}{e(u)}</b></div>' if n != 1950 else f'<div class="tile"><span>{e(l)}</span><b>1950</b></div>' for n, u, l in L.get("nums", []))}</div>
<h2>Pushing everything to the limit</h2><div class="lg">{''.join(f'<article>{c["pic"]}<div class="tx"><h3>{e(c["t"])}</h3><p>{e(c["d"])}</p></div></article>' for c in L.get("limit", []))}</div>
<h2>Anatomy of an F1 car</h2><div class="lg">{''.join(f'<article>{x["pic"]}<div class="tx"><h3>{e(x["name"])}</h3><p>{e(x["txt"])}</p></div></article>' for x in L.get("parts", []))}</div>
<h2>A brief history of F1</h2><p>From the first world championship race at Silverstone in 1950 to the cars of 2026: <a href="/learn-f1/history-of-f1/">the history of Formula 1 in {len(L.get("history", []))} turning points</a>.</p>""",
                    [("What is Formula 1?", "Formula 1 (F1) is the top level of single-seater motor racing: 11 teams and 22 drivers race purpose-built cars at 23 Grands Prix around the world in 2026, competing for the Drivers' and Constructors' world championships."),
                     ("How fast is an F1 car?", "F1 cars reach around 350 km/h on the longest straights; on 2026 pole laps the highest top speed was 350 km/h at Mexico City. They brake at more than 5 g. See <a href=\"/how-fast-is-an-f1-car/\">top speeds at every track</a>."),
                     ("How much horsepower does an F1 car have?", "About 1,000 hp in 2026: roughly 400 kW from the 1.6-litre V6 turbo engine and up to 350 kW from the electric motor (MGU-K)."),
                     ("When did Formula 1 start?", "The first World Championship race was held at Silverstone on 13 May 1950. Nino Farina won it and became the first world champion.")])
        if key == "weekend":
            sess = "".join(f'<article id="{s["id"]}">{s["pic"]}<div class="tx"><h3>{e(s["name"])}</h3><div class="k">{e(s["when"])} · {e(s["time"])}</div><p>{s["body"]}</p></div></article>' for s in L.get("sess", []))
            return (f"""<p class="lead">A Grand Prix weekend runs from Friday to Sunday. Most weekends have three practice sessions, qualifying on Saturday and the race on Sunday. Six weekends in 2026 are <b>sprint weekends</b>, with Sprint Qualifying on Friday and a short Sprint race on Saturday.</p>
<h2>Normal weekend</h2><p><b>Friday:</b> Practice 1, Practice 2. <b>Saturday:</b> Practice 3, Qualifying. <b>Sunday:</b> Grand Prix.</p>
<h2>Sprint weekend</h2><p><b>Friday:</b> Practice 1, Sprint Qualifying. <b>Saturday:</b> Sprint, Qualifying. <b>Sunday:</b> Grand Prix.</p>
<h2>Every session explained</h2><div class="lg">{sess}</div>
<h2>The F1 points system</h2>
<div class="tbl"><table><thead><tr><th>Finish</th>{''.join(f'<th class="n">P{i+1}</th>' for i in range(10))}</tr></thead><tbody>
<tr><td>Grand Prix</td>{''.join(f'<td class="n">{p}</td>' for p in pts)}</tr>
<tr><td>Sprint</td>{''.join(f'<td class="n">{p}</td>' for p in [8,7,6,5,4,3,2,1,0,0])}</tr></tbody></table></div>
<p>A perfect weekend is worth 25 points, or 33 on a sprint weekend. There has been no bonus point for the fastest lap since 2025. Both of a team's drivers score for the Constructors' Championship, and ties are broken by countback: most wins, then most second places, and so on.</p>""",
                    [("How many points do you get for winning an F1 race?", "25 points. The top ten score 25, 18, 15, 12, 10, 8, 6, 4, 2 and 1."),
                     ("How many points is an F1 sprint worth?", "The top eight in a Sprint score 8, 7, 6, 5, 4, 3, 2 and 1 points."),
                     ("How does F1 qualifying work?", "It's a knockout in three parts. In Q1 (18 minutes) the slowest six of the 22 cars are eliminated, in Q2 (15 minutes) another six go, and the top ten fight for pole position in Q3 (12 minutes)."),
                     ("What is a sprint race in F1?", "A short race of about 100 km on Saturday of a sprint weekend, roughly a third of a Grand Prix, with no compulsory pit stop. Its grid is set by Sprint Qualifying on Friday."),
                     ("How long is an F1 race?", "About 305 km (Monaco is shorter), usually around 90 minutes, with a two-hour limit."),
                     ("Is there a point for the fastest lap?", "Not any more. The bonus point for the fastest lap was dropped from 2025.")])
        if key == "trophies":
            wcc = L.get("wcc", [])
            return (f"""<p class="lead">Two titles are decided every season: the <b>World Drivers' Championship</b> for the driver with the most points, and the <b>World Constructors' Championship</b> for the team. Both are presented at the FIA's prize-giving at the end of the year.</p>
<h2>World Drivers' Championship</h2><p>Awarded since 1950. Every point a driver scores in Grands Prix and Sprints counts. {len(counts)} different drivers have been world champion; the youngest is Kimi Antonelli, who won in 2026 at the age of 20, and the oldest Juan Manuel Fangio, 46 when he won in 1957.</p>
<div class="tbl"><table><thead><tr><th>Driver</th><th class="n">Titles</th></tr></thead><tbody>{''.join(f'<tr><td>{e(n)}</td><td class="n">{k}</td></tr>' for n, k in top)}</tbody></table></div>
<p><a href="/formula-1-world-champions/">Every world champion since 1950</a>.</p>
<h2>World Constructors' Championship</h2><p>Awarded since 1958, when Vanwall won it. Both of a team's drivers' points count, and the final order decides each team's share of the sport's prize money.</p>
<div class="tbl"><table><thead><tr><th>Team</th><th class="n">Titles (to 2025)</th></tr></thead><tbody>{''.join(f'<tr><td>{e(n)}</td><td class="n">{k}</td></tr>' for n, k, c in wcc)}</tbody></table></div>
<h2>Prizes at every race</h2><ul>{''.join(f'<li><b>{e(t)}.</b> {e(d)}</li>' for t, d in L.get("awards", []))}</ul>
<p class="note">Constructors' title counts: Autosport (to 2024) plus McLaren's 2025 title.</p>""",
                    [("Who has won the most F1 world championships?", f"Michael Schumacher and Lewis Hamilton, with seven titles each. Juan Manuel Fangio won five."),
                     ("Which team has the most F1 constructors' championships?", "Ferrari, with 16 titles, followed by McLaren (10), Williams (9) and Mercedes (8), counting to the end of 2025."),
                     ("Who is the youngest F1 world champion?", "Kimi Antonelli, who won the 2026 title for Mercedes at the age of 20."),
                     ("What is the difference between the Drivers' and Constructors' Championship?", "The Drivers' Championship ranks individual drivers by their points; the Constructors' Championship adds up the points of both of a team's drivers to rank the teams.")])
        if key == "track":
            terms = L.get("terms", [])
            ask = {"line": "What is the racing line and apex in F1?", "kerbs": "What are kerbs in F1?", "chicane": "What is a chicane in F1?", "hairpin": "What is a hairpin in F1?",
                   "tow": "What is slipstream (a tow) in F1?", "limits": "What are track limits in F1?", "vsc": "What is a virtual safety car (VSC) in F1?", "flags": "What do the flags mean in F1?", "pit": "How does the pit lane work in F1?"}
            return (f'<p class="lead">The words you hear on an F1 broadcast, each with a picture.</p><div class="lg">{"".join(card(t, t["short"]) for t in terms)}</div>',
                    [(ask[t["id"]], t["body"]) for t in terms if t["id"] in ask])
        if key == "tyres":
            ty = L.get("tyres", [])
            return (f"""<p class="lead">Tyres are the only part of the car touching the track, and managing them decides races.</p>
<div class="tyres">{''.join(f'<div>{t["pic"]}<h3>{e(t["name"])}</h3><p class="note">{e(t["tag"])}</p><p>{e(t["txt"])}</p></div>' for t in ty)}</div>
<h2>How tyres work in 2026</h2><ul><li><b>Five dry compounds, C1 to C5.</b> C1 is the hardest and C5 the softest; the C6 used in 2025 was dropped.</li>
<li><b>Three per weekend.</b> Pirelli picks three: the hardest is called the Hard (white), the middle the Medium (yellow), the softest the Soft (red).</li>
<li><b>Two for the rain:</b> Intermediates (green) and full Wets (blue).</li>
<li><b>Two compounds in a dry race.</b> Every driver must use at least two different dry compounds, so everyone pits at least once.</li>
<li><b>Narrower for 2026.</b> Still 18-inch wheels, but the fronts are 25 mm narrower and the rears 30 mm narrower.</li></ul>
<h2>Tyre talk</h2><dl>{''.join(f'<dt><b>{e(k)}</b></dt><dd>{e(v)}</dd>' for k, v in TYRE_TALK)}</dl>""",
                    [("What are the different F1 tyres?", "Three dry tyres each weekend, Soft (red), Medium (yellow) and Hard (white), chosen from five compounds C1 to C5, plus Intermediates (green) and full Wets (blue) for rain."),
                     ("Why do F1 cars have to change tyres?", "In a dry race every driver must use at least two different dry compounds, and tyres lose grip as they wear, so drivers make at least one pit stop."),
                     ("What is the undercut in F1?", TYRE_TALK[3][1]),
                     ("What is tyre degradation in F1?", TYRE_TALK[0][1])])
        if key == "wheel":
            ct = L.get("ctrl", [])
            dl = "".join(f"<dt><b>{e(c['name'])}</b></dt><dd>{e(c['txt'])}</dd>" for c in ct)
            return (f'<p class="lead">A modern F1 steering wheel has 20 or more buttons, dials and paddles. These are the ones you\'ll hear about most. <a href="/learn/wheel">Spin and click the 3D wheel</a>.</p><dl>{dl}</dl>',
                    [(f"What does the {c['name']} do on an F1 steering wheel?", c["txt"]) for c in ct if c["id"] in ("pit", "ot", "bbal", "diff", "lights", "clutch")])
        if key == "tech":
            tech = L.get("tech", [])
            return (f'<p class="lead">2026 brought the biggest rule change in years: active aerodynamics, a near 50:50 split of engine and electric power, 100% sustainable fuel, and smaller, lighter cars.</p><div class="lg">{"".join(card(t, t["kick"]) for t in tech)}</div>',
                    [(f"What is {t['name'].lower()} in F1?", t["body"]) for t in tech if t["id"] in ("aero", "ot", "ers", "diff", "halo")])
        if key == "people":
            ppl = L.get("people", [])
            return (f'<p class="lead">A Grand Prix takes thousands of people: around a thousand or more at each big team, plus FIA officials, tyre engineers, medical crews and the marshals.</p><div class="lg">{"".join(card(t, t["kick"]) for t in ppl)}</div>',
                    [(f"What does {('an' if t['name'][0] in 'AEIOU' else 'a')} {t['name'].lower()} do in F1?", t["body"]) for t in ppl if t["id"] in ("tp", "engineer", "strategist", "pitcrew", "marshals", "stewards")])
        if key == "history":
            H = L.get("history", [])
            arts = "".join(f'<article id="y{y}"><img src="/assets/learn/stills/history-y{y}.webp" alt="{e(t)}, {y}: a simplified 3D model" width="1200" height="750" loading="lazy"><div class="tx"><h3>{y}: {e(t)}</h3><p>{e(d)}</p></div></article>' for y, t, d in H)
            by_y = {y: d for y, t, d in H}
            return (f'<p class="lead">More than seventy years of Formula 1, from cars with the engine in front of the driver to cars with moving wings. {len(counts)} different drivers have been world champion along the way.</p><div class="lg">{arts}</div><p class="note">The cars are our own simplified shapes of each era, not exact copies.</p>',
                    [("When was the first Formula 1 race?", by_y.get(1950, "")), ("When did F1 cars get wings?", by_y.get(1968, "")), ("When was the halo introduced in F1?", by_y.get(2018, "")), ("When did the F1 hybrid era start?", by_y.get(2014, ""))])
        return ("", [])
    for n, (slug_, key, short, h1, desc) in enumerate(LEARN_TOPICS):
        url = f"/learn-f1/{slug_}/"
        content, qa = topic_body(key)
        prev = f'<a href="/learn-f1/{LEARN_TOPICS[n-1][0]}/">← {e(LEARN_TOPICS[n-1][2])}</a>' if n else '<a href="/learn-f1/">← Learn F1</a>'
        nxt = f'<a href="/learn-f1/{LEARN_TOPICS[n+1][0]}/">{e(LEARN_TOPICS[n+1][2])} →</a>' if n + 1 < len(LEARN_TOPICS) else '<a href="/learn-f1/">Learn F1 →</a>'
        body = f"""<h1>{e(h1)}</h1><p class="sub">Learn F1 · {e(short)} · <a href="/learn/{key}">Open the interactive version</a></p>
{content}{qa_html(qa) if qa else ''}
<div class="pager">{prev}<a href="/learn-f1/">All topics</a>{nxt}</div>"""
        out.append(page(url, f"{SEO_TITLE.get(slug_, h1)} | {BRAND}", desc, body, [("Learn F1", "/learn-f1/"), (short, url)], article_ld(SITE + url, h1, desc),
                        extra_head=LEARN_CSS, ld_list=[faq_ld(qa)] if qa else None, og=f"learn-{key}" if key != "history" else "learn"))
    hub = f"""<h1>Learn F1: Formula 1 explained for beginners</h1>
<p class="sub">New to F1, or want to understand what the commentators are on about? Start here.</p>
<p class="lead">Formula 1 is the world's fastest racing championship: 11 teams, 22 drivers, 23 Grands Prix and cars that reach 350 km/h. These guides explain it all with pictures from our 3D models, from how a race weekend works to what every button on the steering wheel does.</p>
<a class="dj-feature" href="/learn-f1/data-journey/"><span class="k">New · Interactive 3D</span><b>The journey of data</b><span>Follow a reading from a sensor on a 2026 car to the garage, race control, Biggin Hill, the cloud and your screen. Guided tour, free explore and an active-aero car view.</span><em>Start the tour →</em></a>
<div class="lg">{''.join(f'<article><img src="/assets/learn/stills/{POSTER[k]}.webp" alt="" width="1200" height="750" loading="lazy"><div class="tx"><h3><a href="/learn-f1/{s}/">{e(short)}</a></h3><p>{e(d)}</p></div></article>' for i, (s, k, short, h1, d) in enumerate(LEARN_TOPICS))}</div>
<h2>Try it hands-on</h2><ul><li><a href="/learn-f1/data-journey/">The journey of data</a>: an interactive 3D tour of how data travels from a 2026 car to the garage, race control, Biggin Hill, the cloud and your screen.</li>
<li><a href="/learn">The interactive Learn F1 section</a>: nine short 3D episodes that follow one car through a race weekend, from qualifying to the podium.</li>
<li><a href="/f1-reaction-test/">F1 reaction test</a>: can you beat Valtteri Bottas's 0.201s start?</li>
<li><a href="/circuits/">Every 2026 circuit</a>, with maps and pole-lap telemetry.</li></ul>"""
    hub_qa = [("Is F1 hard to understand?", "Not once you know the basics: 22 drivers race for points over a season, the fastest in Saturday's qualifying starts at the front, and the top ten in Sunday's race score points. These guides explain the rest."),
              ("How many races are in an F1 season?", "23 Grands Prix in 2026, from Australia in March to Abu Dhabi in December, six of them with an extra Saturday sprint."),
              ("What is the difference between F1 and other motorsport?", "Every F1 team designs and builds its own car, so the championship is as much an engineering contest as a driving one.")]
    out.append(page("/learn-f1/", f"Learn F1: Formula 1 explained for beginners (2026 guide) | {BRAND}",
                    "Formula 1 explained for beginners: what F1 is, how a race weekend and the points work, tyres, the steering wheel, 2026 car tech, the people of F1 and the trophies, with pictures.",
                    hub + qa_html(hub_qa), [("Learn F1", "/learn-f1/")], article_ld(SITE + "/learn-f1/", "Learn F1: Formula 1 explained for beginners", "A beginner's guide to Formula 1."),
                    extra_head=LEARN_CSS, ld_list=[faq_ld(hub_qa)], og="learn"))
    return out


def next_season_race(A, N, TI, drv, k=0, last=""):
    """/next-f1-race/: round k+1 of the live season. last: a line about the race before it."""
    Y, r = N["year"], N["rounds"][k]; nR = len(N["rounds"])
    gp = r["gp"]; race = utc(r["sessions"][-1]["t"]); q = next(x for x in r["sessions"] if x["k"] == "Q")
    ist = race.astimezone(IST); qi = utc(q["t"]).astimezone(IST); T0 = N["testing"][0]
    full = lambda d: d.strftime("%A %d %B").replace(" 0", " ")
    by_name = {plain_name(f"{d['first']} {d['last']}"): d["code"] for d in A["DRIVERS"]}
    who = lambda n: drv(by_name[plain_name(n)]) if plain_name(n) in by_name else e(n)
    wins_rows = "".join(f'<tr><td>{y}</td><td>{who(n)}</td><td>{e(t)}</td></tr>' for y, n, t in r["winners"])
    coming = "".join(f'<tr><td class="pos">{x["rd"]}</td><td><a href="{x["page"]}">{e(x["gp"])}</a>{" · Sprint" if x["sprint"] else ""}</td>'
                     f'<td class="n">{clock(utc(x["sessions"][-1]["t"]).astimezone(IST))}</td><td class="n" data-local="{x["sessions"][-1]["t"]}">–</td><td>{dspan(x["from"], x["race"])}</td></tr>' for x in N["rounds"][k + 1:k + 6])
    dist = f'{r["length"]:.3f} km'
    ended = f', or how {YEAR} ended in the <a href="/f1-{YEAR}-season-review/">season review</a>' if YEAR != Y else ""
    before = (f'<h2>Before the race: testing</h2><p>The {Y} cars run together for the first time at pre-season testing in Bahrain, {dspan(T0["from"], T0["to"])}. Follow it on the <a href="/f1-{Y}-testing/">testing page</a>, and see who drives where on the <a href="/f1-{Y}-grid/">{Y} grid</a>.</p>\n' if not k else
              f'<h2>Championship so far</h2><p>After round {k}, see the <a href="/formula-1-standings-{Y}/">{Y} standings</a> and <a href="/f1-results-{Y}/">every race result</a>. Results from each session appear on the <a href="{r["page"]}">{e(gp)} page</a> about half an hour after it ends.</p>\n')
    recent = (f'<h2>Recent winners at {e(r["circuit"])}</h2>\n<p>Formula 1 last raced here in {r["winners"][0][0]}, when {who(r["winners"][0][1])} won for {e(r["winners"][0][2])}.</p>\n'
              f'<div class="tbl"><table><thead><tr><th>Year</th><th>Winner</th><th>Team</th></tr></thead><tbody>{wins_rows}</tbody></table></div>\n') if r["winners"] else ""
    after = (f'<h2>After {e(gp.replace(" Grand Prix", ""))}</h2>\n<div class="tbl"><table><thead><tr><th>Rd</th><th>Grand Prix</th><th class="n">Race in India (IST)</th><th class="n" data-yours>Your time</th><th>Weekend</th></tr></thead><tbody>{coming}</tbody></table></div>') if coming else ""
    body = f"""<h1>Next F1 race: {e(gp)} {Y}</h1>
<p class="sub">Round {k + 1} of {len(N["rounds"])} · {e(r["circuit"])}, {e(r["place"])} · {dspan(r["from"], r["race"])} {Y}{" · Sprint weekend" if r["sprint"] else ""}</p>
<p class="lead">The next Formula 1 race is the <b>{e(gp)}</b> on <b>{full(race)} {Y}</b>, {"the first round of the new season" if not k else "the last round of the season" if k + 1 == len(N["rounds"]) else f"round {k + 1} of {nR}"}. Lights out is at <b>{ist.strftime("%H:%M")} IST</b> ({at_track(r, r["sessions"][-1]).strftime("%H:%M")} at the track, {race.strftime("%H:%M")} UTC).{" " + last if last else ""}</p>
<div class="tiles"><div class="tile"><span>Lights out in</span><b id="cd">–</b></div><div class="tile"><span>Lap</span><b>{dist}</b></div><div class="tile"><span>Race laps</span><b>{r["laps"]}</b></div><div class="tile"><span>Corners</span><b>{r["turns"]}</b></div></div>
<h2>{e(gp)} {Y} schedule: IST and local times</h2>
<div class="tbl"><table>{SESSION_HEAD}<tbody>{session_rows(r)}</tbody></table></div>
<p style="margin-top:14px;display:flex;flex-wrap:wrap;gap:8px"><a class="btn primary" href="/subscribe/">📅 Add F1 {Y} to your calendar</a><button type="button" class="btn" data-alerts>🔔 Get race-live alerts</button><a class="btn" href="/travel">Plan a trip</a></p>
<p>Watching from India? See the <a href="{r["page"]}">{e(gp)} India guide</a> and <a href="/watch-f1-in-india/">where to watch F1 in India</a>.</p>
{before}{recent}{after}
<p class="note" style="margin-top:10px">{e(N.get("note", ""))} See the <a href="/f1-calendar-{Y}/">full {Y} calendar</a>{ended}.</p>
{LOCAL_JS}<script>(function(){{var t=new Date("{race.isoformat()}").getTime(),c=document.getElementById("cd");function f(){{var s=Math.max(0,(t-Date.now())/1000),d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60);c.textContent=s>0?(d?d+"d ":"")+h+"h "+m+"m":"Race day!"}}f();setInterval(f,30000)}})();</script>"""
    place = {"@type": "Place", "name": r["circuit"], "address": {"@type": "PostalAddress", "addressLocality": r["place"], "addressCountry": "Bahrain" if r["short"] == "BHR" else COUNTRY.get(r["short"], "")}}
    ev = lambda nm, x, desc: {"@type": "SportsEvent", "name": nm, "sport": "Formula 1", "startDate": x["t"], "eventStatus": "https://schema.org/EventScheduled",
                              "eventAttendanceMode": "https://schema.org/OfflineEventAttendanceMode", "location": place, **event_extras(A, x["t"], x["m"], desc, og_image("/next-f1-race/", "next-race"))}
    ld = {"@context": "https://schema.org", **ev(f"{Y} {gp}", r["sessions"][-1], f"Round {k + 1} of the {Y} Formula 1 World Championship at {r['circuit']}, {r['place']}."), "url": SITE + "/next-f1-race/",
          "subEvent": [ev(f'{gp}: {"Race" if x["k"] == "GP" else x["n"]}', x, f"{'Race' if x['k'] == 'GP' else x['n']} at the {Y} {gp}, {r['circuit']}.") for x in r["sessions"]]}
    qa = [("When is the next F1 race?", f"The {gp} on {full(race)} {Y}, at {r['circuit']} in {r['place']}. It is {'the first race' if not k else f'round {k + 1}'} of the {Y} season."),
          (f"What time does the {gp} start in India?", f"The race starts at {ist.strftime('%H:%M')} IST on {full(ist)}. Qualifying is at {qi.strftime('%H:%M')} IST on {full(qi)}."),
          (f"Is the {Y} {gp} a sprint weekend?", ("Yes. The Sprint is at " + utc(next(x for x in r["sessions"] if x["k"] == "SPR")["t"]).astimezone(IST).strftime("%H:%M IST on %A") + ".") if r["sprint"] else "No, it has three practice sessions, qualifying and the race.")]
    return page("/next-f1-race/", f"Next F1 race: {gp} {Y} time in IST & schedule | {BRAND}",
                f"The next F1 race is the {gp} on {full(race)} {Y}, lights out {ist.strftime('%H:%M')} IST. Every session in IST and your time zone, a countdown and past winners.",
                body + qa_html(qa), [("Next F1 race", "/next-f1-race/")], ld, ld_list=[faq_ld(qa)], og="next-race")


def build_next_race(A, RACES, done, total, gp_long, race_url, drv):
    TI = A.get("TRACK_INFO") or {}; N = live_season(); k = 0 if YEAR != LIVE_YEAR else done
    if N and k < len(N["rounds"]):
        last = RACES[done - 1] if YEAR == LIVE_YEAR and done else None
        return [next_season_race(A, N, TI, drv, k, f'The last race, the <a href="{race_url(last["rd"])}">{e(gp_long(last))}</a>, was won by {drv(last["win"])}.' if last else "")]
    body = f"<h1>Next F1 race</h1><p class=\"lead\">The {YEAR} season is complete. The first race of {YEAR + 1} will appear here as soon as the calendar is announced.</p>"
    return [page("/next-f1-race/", f"Next F1 race | {BRAND}", f"The {YEAR} Formula 1 season is complete.", body, [("Next F1 race", "/next-f1-race/")], og="next-race")]


def build_results(A, RACES, done, gp_long, race_url, drv, sess, sdata):
    rows, items = [], []
    for r in RACES[:done]:
        have = sess.get(r["rd"], {})
        pod, pole = [], None
        if have.get("Race"):
            d = sdata(have["Race"]); dm = {x["n"]: x["c"] for x in d["drivers"]}
            pod = [dm.get(x[1]) for x in d["result"][:3]]
        if have.get("Qualifying"):
            d = sdata(have["Qualifying"]); dm = {x["n"]: x["c"] for x in d["drivers"]}
            pole = pole_at(r["rd"], dm.get(d["result"][0][1])) if d["result"] else None
        spr = A["SPRINT_WIN"].get(str(r["rd"]))
        rows.append(f'<tr><td class="pos">{r["rd"]}</td><td><a href="{race_url(r["rd"])}">{e(gp_long(r))}</a></td>{"".join(f"<td>{drv(c) if c else chr(8211)}</td>" for c in (pod + [None] * 3)[:3])}<td>{drv(pole) if pole else "–"}</td><td>{drv(spr[0]) if spr else ""}</td></tr>')
        items.append({"@type": "ListItem", "position": r["rd"], "url": SITE + race_url(r["rd"]), "name": f'{gp_long(r)} {YEAR}: won by {r.get("win") or "?"}'})
    last = RACES[done - 1]
    body = f"""<h1>F1 results {YEAR}</h1>
<p class="sub">Every Grand Prix of the {YEAR} season{"" if done >= A["TOTAL"] else " so far"}: winner, podium, pole position and sprint winner.</p>
<p class="lead">After {done} rounds, the latest race was the {e(gp_long(last))}, won by {drv(last["win"])}. Tap a race for full results from every session and a lap-by-lap replay.</p>
<div class="tbl"><table><thead><tr><th>Rd</th><th>Grand Prix</th><th>Winner</th><th>2nd</th><th>3rd</th><th>Pole</th><th>Sprint winner</th></tr></thead><tbody>{''.join(rows)}</tbody></table></div>
<p class="note" style="margin-top:12px">See also the <a href="/formula-1-standings-{YEAR}/">{YEAR} standings</a> and the <a href="/next-f1-race/">next race</a>.</p>"""
    return [page(f"/f1-results-{YEAR}/", f"F1 results {YEAR}: every Grand Prix winner, podium and pole | {BRAND}",
                 f"Formula 1 {YEAR} results: winners, podiums, pole positions and sprint winners {"for all" if done > 1 else "after"} {done} races so far, latest the {gp_long(last)}.",
                 body, [(f"{YEAR} results", f"/f1-results-{YEAR}/")], {"@context": "https://schema.org", "@type": "ItemList", "name": f"F1 {YEAR} race results", "itemListElement": items}, og="results")]


def build_stats(A, RACES, done, gp_long, race_url, drv, team_link, sess, sdata):
    """Season stats leaderboard: wins, podiums, poles, fastest laps, sprint wins, retirements, points."""
    D = A["DRIVERS"]; teams = {d["code"]: d["team"] for d in D}
    S = {d["code"]: {"pts": d["pts"], "w": 0, "pod": 0, "pole": 0, "fl": 0, "spr": 0, "dnf": 0, "st": 0, "best": None} for d in D}
    T = {}
    def add(code, k):
        if code not in S: return
        S[code][k] += 1
        tt = T.setdefault(teams[code], {"w": 0, "pod": 0, "pole": 0, "fl": 0}); tt[k] += 1
    for r in RACES[:done]:
        have = sess.get(r["rd"], {})
        if have.get("Race"):
            d = sdata(have["Race"]); dm = {x["n"]: x["c"] for x in d["drivers"]}
            for row in d["result"]:
                c = dm.get(row[1])
                if c not in S: continue
                ok = row[0] and not row[4]  # classified finisher
                if row[4] != "DNS": S[c]["st"] += 1
                if row[4] == "DNF": S[c]["dnf"] += 1
                if ok and (S[c]["best"] is None or row[0] < S[c]["best"]): S[c]["best"] = row[0]
                if ok and row[0] == 1: add(c, "w")
                if ok and row[0] <= 3: add(c, "pod")
        if have.get("Qualifying"):
            d = sdata(have["Qualifying"]); dm = {x["n"]: x["c"] for x in d["drivers"]}
            if d["result"]: add(pole_at(r["rd"], dm.get(d["result"][0][1])), "pole")
        if r.get("flBy"): add(r["flBy"], "fl")
    for v in A["SPRINT_WIN"].values():
        if v[0] in S: S[v[0]]["spr"] += 1
    order = sorted(S, key=lambda c: (-S[c]["pts"], -S[c]["w"], -S[c]["pod"]))
    lead = lambda k: max(order, key=lambda c: (S[c][k], S[c]["pts"]))
    mw, mp, mpo, mfl = lead("w"), lead("pod"), lead("pole"), lead("fl")
    winners = sorted([c for c in order if S[c]["w"]], key=lambda c: -S[c]["w"])
    rows = "".join(f'<tr><td class="pos">{i + 1}</td><td>{drv(c)}</td><td>{team_link(teams[c])}</td><td class="n">{S[c]["pts"]}</td><td class="n">{S[c]["w"]}</td><td class="n">{S[c]["pod"]}</td><td class="n">{S[c]["pole"]}</td><td class="n">{S[c]["fl"]}</td><td class="n">{S[c]["spr"]}</td><td class="n">{S[c]["best"] or "–"}</td><td class="n">{S[c]["dnf"]}</td></tr>' for i, c in enumerate(order))
    trows = "".join(f'<tr><td>{team_link(t)}</td><td class="n">{pts}</td><td class="n">{T.get(t, {}).get("w", 0)}</td><td class="n">{T.get(t, {}).get("pod", 0)}</td><td class="n">{T.get(t, {}).get("pole", 0)}</td><td class="n">{T.get(t, {}).get("fl", 0)}</td></tr>' for t, pts in A["CONSTRUCTORS"])
    nm = lambda c: f'{D[[x["code"] for x in D].index(c)]["first"]} {D[[x["code"] for x in D].index(c)]["last"]}'
    last = RACES[done - 1]
    body = f"""<h1>F1 stats {YEAR}</h1>
<p class="sub">Every driver and team of the {YEAR} season by the numbers: wins, podiums, poles, fastest laps, sprint wins and retirements.</p>
<p class="lead">After {done} of {A["TOTAL"]} rounds (latest: the {e(gp_long(last))}), {drv(mw)} leads the way with <b>{S[mw]["w"]} wins</b>. {len(winners)} different drivers have won a Grand Prix this year, and {drv(mpo)} has the most pole positions with {S[mpo]["pole"]}.</p>
<div class="tiles"><div class="tile"><span>Most wins</span><b>{S[mw]["w"]}</b><small>{e(nm(mw))}</small></div><div class="tile"><span>Most podiums</span><b>{S[mp]["pod"]}</b><small>{e(nm(mp))}</small></div><div class="tile"><span>Most poles</span><b>{S[mpo]["pole"]}</b><small>{e(nm(mpo))}</small></div><div class="tile"><span>Most fastest laps</span><b>{S[mfl]["fl"]}</b><small>{e(nm(mfl))}</small></div><div class="tile"><span>Different winners</span><b>{len(winners)}</b><small>{done} races</small></div></div>
<h2>Driver stats</h2>
<div class="tbl"><table><thead><tr><th>#</th><th>Driver</th><th>Team</th><th class="n">Pts</th><th class="n">Wins</th><th class="n">Podiums</th><th class="n">Poles</th><th class="n">Fastest laps</th><th class="n">Sprint wins</th><th class="n">Best finish</th><th class="n">DNFs</th></tr></thead><tbody>{rows}</tbody></table></div>
<h2>Team stats</h2>
<div class="tbl"><table><thead><tr><th>Team</th><th class="n">Pts</th><th class="n">Wins</th><th class="n">Podiums</th><th class="n">Poles</th><th class="n">Fastest laps</th></tr></thead><tbody>{trows}</tbody></table></div>
<h2>More F1 numbers</h2>
<p>How fast do they go? See <a href="/how-fast-is-an-f1-car/">top speeds at every track</a>. Want the race by race story? See every <a href="/f1-results-{YEAR}/">{YEAR} result</a>, the <a href="/formula-1-standings-{YEAR}/">championship standings</a>, or relive any race lap by lap in the <a href="/replay">race replay</a>.</p>
<p class="note">Stats are calculated from official timing data via OpenF1 and update automatically after every session. Fastest laps are the quickest race lap of each Grand Prix.</p>"""
    faq = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": f"Who has the most F1 wins in {YEAR}?", "acceptedAnswer": {"@type": "Answer", "text": f"{nm(mw)}, with {S[mw]['w']} wins after {done} rounds."}},
        {"@type": "Question", "name": f"Who has the most pole positions in {YEAR}?", "acceptedAnswer": {"@type": "Answer", "text": f"{nm(mpo)}, with {S[mpo]['pole']} poles after {done} rounds."}},
        {"@type": "Question", "name": f"How many different drivers have won an F1 race in {YEAR}?", "acceptedAnswer": {"@type": "Answer", "text": f"{len(winners)}: " + ", ".join(f"{nm(c)} ({S[c]['w']})" for c in winners) + "."}}]}
    return [page(f"/f1-stats-{YEAR}/", f"F1 stats {YEAR}: wins, podiums, poles & fastest laps | {BRAND}",
                 f"Formula 1 {YEAR} stats for every driver and team: wins, podiums, pole positions, fastest laps, sprint wins and DNFs after {done} rounds. {nm(mw)} leads with {S[mw]['w']} wins.",
                 body, [(f"{YEAR} stats", f"/f1-stats-{YEAR}/")], faq, og="stats")]


def build_speed(A):
    TI = A.get("TRACK_INFO") or {}
    rows = []
    for sl, I in TI.items():
        if not I["rd"]: continue  # only this season's circuits
        fp = os.path.join(ROOT, "data", "tracks", f"{sl}.json")
        if not os.path.exists(fp): continue
        d = json.load(open(fp)); st = d["stats"]
        rows.append((sl, I, st, round(d["length"] / d["lapTime"] * 3.6), d["source"]))
    if not rows: return []
    rows.sort(key=lambda x: -x[2]["vmax"])
    fastest, slowest_top = rows[0], rows[-1]
    by_avg = sorted(rows, key=lambda x: -x[3])
    slow_corner = min(rows, key=lambda x: x[2]["vmin"])
    table = "".join(f'<tr><td><a href="/circuits/{sl}/">{e(I["full"])}</a></td><td class="n">{st["vmax"]} km/h</td><td class="n">{avg} km/h</td><td class="n">{st["vmin"]} km/h</td><td class="n">{st["fullThrottle"]}%</td><td>{e(src["driver"])} {src["year"]}</td></tr>' for sl, I, st, avg, src in rows)
    body = f"""<h1>How fast is an F1 car?</h1>
<p class="sub">Top speeds, average speeds and the slowest corners at every 2026 circuit, from real pole-lap telemetry.</p>
<p class="lead">On the {len(rows)} pole laps of the 2026 calendar, the highest top speed was <b>{fastest[2]["vmax"]} km/h</b> at {e(fastest[1]["full"])}, where the thin air at altitude means less drag. The fastest lap overall was at {e(by_avg[0][1]["full"])}, averaging <b>{by_avg[0][3]} km/h</b>, and the slowest corner was {e(slow_corner[1]["full"])}'s, taken at just <b>{slow_corner[2]["vmin"]} km/h</b>.</p>
<div class="tiles"><div class="tile"><span>Top speed</span><b>{fastest[2]["vmax"]} km/h</b></div><div class="tile"><span>Power</span><b>~1,000 hp</b></div><div class="tile"><span>Weight</span><b>768 kg</b></div><div class="tile"><span>Braking</span><b>5 g+</b></div></div>
<h2>Why F1 cars are so fast</h2><ul>
<li><b>Power:</b> about 1,000 hp from a 1.6-litre V6 turbo and an electric motor, in a car weighing just 768 kg.</li>
<li><b>Downforce:</b> the wings and floor press the car onto the track, so it can take corners at speeds no road car could.</li>
<li><b>Braking:</b> carbon brakes at around 1,000°C slow the car with more than 5 g.</li>
<li><b>2026 active aero:</b> on the straights the wings flatten to cut drag and raise top speed.</li></ul>
<h2>Every 2026 circuit, by top speed</h2>
<div class="tbl"><table><thead><tr><th>Circuit</th><th class="n">Top speed</th><th class="n">Average</th><th class="n">Slowest corner</th><th class="n">Full throttle</th><th>Pole lap</th></tr></thead><tbody>{table}</tbody></table></div>
<p class="note" style="margin-top:10px">From OpenF1 telemetry of each weekend's pole lap (2025 for the circuits not yet raced in 2026; Las Vegas 2025 was wet). <a href="/tracks">Ride along in 3D</a>.</p>"""
    qa = [("How fast is an F1 car?", f"F1 cars reach around 350 km/h. On 2026 pole laps the highest top speed was {fastest[2]['vmax']} km/h at {fastest[1]['full']}."),
          ("What is the fastest F1 track?", f"By average speed over a lap, {by_avg[0][1]['full']}: {by_avg[0][3]} km/h on the pole lap. {by_avg[1][1]['full']} was next at {by_avg[1][3]} km/h."),
          ("What is the slowest corner in F1?", f"{slow_corner[1]['full']}'s, taken at {slow_corner[2]['vmin']} km/h on the pole lap."),
          ("How much horsepower does a 2026 F1 car have?", "About 1,000 hp: roughly 400 kW from the engine and up to 350 kW from the electric motor.")]
    return [page("/how-fast-is-an-f1-car/", f"How fast is an F1 car? Top speeds at every 2026 track | {BRAND}",
                 f"How fast F1 cars really go: up to {fastest[2]['vmax']} km/h, with top speed, average speed and slowest corner for every 2026 circuit from real pole-lap telemetry.",
                 body + qa_html(qa), [("How fast is an F1 car?", "/how-fast-is-an-f1-car/")], article_ld(SITE + "/how-fast-is-an-f1-car/", "How fast is an F1 car?", "Top speeds at every 2026 track."),
                 ld_list=[faq_ld(qa)], og="speed")]


def write_json(rel, obj):
    p = os.path.join(ROOT, rel); os.makedirs(os.path.dirname(p), exist_ok=True)
    txt = json.dumps(obj, ensure_ascii=False, indent=1)
    if not os.path.exists(p) or open(p).read() != txt: open(p, "w").write(txt)


def write_api(A, D, C, RACES, wins, race_url, gp_long, dslug, tslug, done, total, champ_now):
    """Small, stable JSON files any site or AI agent can read (CORS is open, see _headers)."""
    meta = {"source": SITE, "licence": "Free to use with a link to pitwallf1.in. Unofficial; not associated with Formula 1.",
            "season": YEAR, "afterRound": done, "rounds": total}
    write_json("api/standings.json", {**meta, "champion": f"{D[0]['first']} {D[0]['last']}" if champ_now else None,
        "drivers": [{"position": i + 1, "code": d["code"], "name": f"{d['first']} {d['last']}", "number": d["no"], "team": d["team"],
                     "points": d["pts"], "wins": wins.get(d["code"], 0), "url": f"{SITE}/drivers/{dslug[d['code']]}/"} for i, d in enumerate(D)],
        "constructors": [{"position": i + 1, "team": t, "points": p, "url": f"{SITE}/teams/{tslug[t]}/"} for i, (t, p) in enumerate(C)]})
    write_json("api/calendar.json", {**meta, "races": [{"round": r["rd"], "name": gp_long(r), "circuit": r["circuit"], "location": r["place"],
        "dates": r["dates"], "raceStart": r["race"], "sprint": r["sprint"], "winner": r.get("win"), "winnerTeam": r.get("winTeam"),
        "raceTime": r.get("time"), "url": SITE + race_url(r["rd"])} for r in RACES]})
    # every timed session still to come (used by the race-alert sender, netlify/functions/alerts-send.mjs)
    up = []
    for x in A.get("SESSIONS") or []:
        r = next((q for q in RACES if q["rd"] == x["rd"]), None)
        if r and x["start"] >= (datetime.now(timezone.utc) - timedelta(days=1)).strftime("%Y-%m-%dT%H:%M"):
            up.append({"round": x["rd"], "gp": gp_long(r), "key": x["k"], "name": x["n"], "start": x["start"], "minutes": x.get("m")})
    write_json("api/sessions.json", {**meta, "sessions": sorted(up, key=lambda s: s["start"])})
    TI = A.get("TRACK_INFO") or {}
    circ = []
    for sl, I in sorted(TI.items(), key=lambda kv: kv[1]["rd"]):
        fp = os.path.join(ROOT, "data", "tracks", f"{sl}.json")
        if not os.path.exists(fp): continue
        d = json.load(open(fp)); L = A["LAP_RECORD"].get(sl) or (A["WALL"].get(sl) or {}).get("rec")
        circ.append({"slug": sl, "name": I["full"], "city": I["city"], "round": I["rd"] or None, "lengthKm": I["length"], "corners": I["turns"],
                     "firstF1Race": I["firstGP"], "lapRecord": {"time": L[0], "driver": L[1], "team": L[2], "year": L[3]} if L else None,
                     "poleLap": {"driver": d["source"]["driverName"], "year": d["source"]["year"], "time": fmt_lap(d["lapTime"]), **d["stats"]},
                     "trackData": f"{SITE}/data/tracks/{sl}.json", "url": f"{SITE}/circuits/{sl}/"})
    write_json("api/circuits.json", {**meta, "circuits": circ})
    write_json("api/index.json", {**meta, "endpoints": {
        "standings": f"{SITE}/api/standings.json", "calendar": f"{SITE}/api/calendar.json", "circuits": f"{SITE}/api/circuits.json",
        "trackData": f"{SITE}/data/tracks/{{slug}}.json", "sessionIndex": f"{SITE}/data/index.json", "session": f"{SITE}/data/{{sessionKey}}.json"},
        "docs": f"{SITE}/llms.txt"})


# our own F1 car from above, pointing right. Colour it with CSS color; use as <svg class="..."><use href="#pwCar"/></svg>
CAR_SYMBOL = ('<svg width="0" height="0" style="position:absolute" aria-hidden="true"><symbol id="pwCar" viewBox="-114 -58 230 116"><g transform="rotate(90)">'
              '<rect x="-34" y="-70" width="68" height="150" rx="20" fill="#0b0d12"/>'
              + "".join(f'<path d="M{s*10} -62L{s*42} -54M{s*14} 58L{s*40} 64" stroke="#3a3f4a" stroke-width="4"/><rect x="{s*46-11}" y="-74" width="22" height="40" rx="6" fill="#15171c"/><rect x="{s*46-7}" y="-70" width="3" height="32" fill="#4a4f5a"/><rect x="{s*45-14}" y="42" width="28" height="46" rx="7" fill="#15171c"/><rect x="{s*45-9}" y="46" width="3" height="38" fill="#4a4f5a"/>' for s in (-1, 1))
              + '<rect x="-50" y="-108" width="100" height="15" rx="5" fill="currentColor"/><rect x="-50" y="-108" width="100" height="8" fill="#000" opacity=".3"/>'
              '<path d="M-7-106H7L15-40Q38-26 36 10L22 72 12 96H-12L-22 72-36 10Q-38-26-15-40Z" fill="currentColor"/><path d="M-3-104H3L6-34H-6Z" fill="#fff" opacity=".4"/><path d="M-5 22H5L3 92H-3Z" fill="#000" opacity=".35"/>'
              '<ellipse cy="-10" rx="12" ry="22" fill="#0a0b0f"/><path d="M-13-16A14 14 0 0 1 13-16" fill="none" stroke="#3a3f4a" stroke-width="4"/><circle cy="-4" r="8.5" fill="#FFE14A"/><rect x="-42" y="92" width="84" height="17" rx="4" fill="currentColor"/><rect x="-42" y="100" width="84" height="9" fill="#000" opacity=".3"/></g></symbol></svg>')

FINISH_CSS = """<style>.sf{margin:22px 0 40px}.sf :is(h2,h3,b,strong){font-family:var(--f-display)}.sf a{color:inherit;text-decoration:none}.sf a:focus-visible{outline:3px solid #FFC93C;outline-offset:2px}
.sf>h3{margin:0;font-size:clamp(30px,4.200vw,46px);font-style:italic;font-weight:900;text-transform:uppercase;line-height:1}.sf-in{margin:10px 0 22px;color:var(--muted);font-size:17px;line-height:1.55;max-width:72ch}.sf-in a{color:var(--fg);text-decoration:underline;text-underline-offset:3px}
.sf-2{display:grid;grid-template-columns:1fr 1fr;gap:28px}.sf-ch{position:relative;display:block;height:320px;border-radius:12px;overflow:hidden;color:#fff!important;background:radial-gradient(120% 130% at 82% 30%,var(--t),color-mix(in srgb,var(--t) 26%,#07080c) 74%);isolation:isolate}
.sf-ch::before{content:"";position:absolute;inset:0;z-index:-1;opacity:.13;background:repeating-linear-gradient(112deg,#fff 0 2px,transparent 2px 26px)}
.sf-tx{position:absolute;left:24px;top:22px;bottom:20px;display:flex;flex-direction:column;z-index:2;text-shadow:0 2px 14px rgba(0,0,0,.45)}.sf-tx small{font:700 17px var(--f-display)}.sf-tx strong{font-size:clamp(40px,4.600vw,58px);font-style:italic;font-weight:900;text-transform:uppercase;line-height:.9;margin-top:4px}
.sf-tx dl{display:flex;gap:22px;margin:auto 0 0}.sf-tx dl div{display:flex;flex-direction:column-reverse}.sf-tx dt{font-size:15px}.sf-tx dd{margin:0;font:italic 900 34px/1 var(--f-display);color:#FFC93C}
.sf-ch img{position:absolute;right:0;bottom:-10px;height:256px;width:auto;transform-origin:60% 100%;transition:transform .4s cubic-bezier(.3,1.500,.5,1)}.sf-ch:hover img{transform:scale(1.04)}.sf-ch.wdc img{right:0;top:0;bottom:0;height:100%;width:auto;aspect-ratio:1;object-fit:cover;-webkit-mask:linear-gradient(90deg,transparent,#000 24%);mask:linear-gradient(90deg,transparent,#000 24%);transform:none!important}.sf-ch img.sf-cg{right:6px;bottom:auto;top:18px;height:auto;width:min(74%,440px);filter:drop-shadow(0 0 1px rgba(255,255,255,.5));transform-origin:70% 90%}
.sf-car{position:absolute;right:18px;top:34px;width:min(54%,300px);color:#00D7B6;color:var(--t);filter:drop-shadow(0 14px 16px rgba(0,0,0,.5)) drop-shadow(0 0 1px #fff);animation:sfcar 3.200s ease-in-out infinite alternate}@keyframes sfcar{from{transform:translateX(-16px)}to{transform:translateX(8px)}}
.sf-sp{position:absolute;inset:0;overflow:hidden;z-index:-1}.sf-sp i{position:absolute;height:3px;width:150px;border-radius:2px;background:linear-gradient(90deg,transparent,rgba(255,255,255,.65));animation:sfsp 1s linear infinite}@keyframes sfsp{from{transform:translateX(620px)}to{transform:translateX(-260px)}}
.sf ol{list-style:none;margin:10px 0 0;padding:0;display:grid;gap:6px}.sf-r{position:relative;display:grid;grid-template-columns:30px 64px 1fr auto;align-items:center;gap:12px;height:64px;padding:0 16px 0 12px;border-radius:8px;background:var(--panel);overflow:hidden;transition:transform .16s}.sf-r:hover{transform:translateX(5px)}
.sf-r::before{content:"";position:absolute;inset:0 auto 0 0;width:var(--w);background:linear-gradient(90deg,color-mix(in srgb,var(--t) 20%,transparent),color-mix(in srgb,var(--t) 46%,transparent));border-radius:0 8px 8px 0;transition:width .9s cubic-bezier(.16,1,.3,1);transition-delay:calc(var(--i)*45ms)}.sf.pre .sf-r::before{width:0}.sf-r>*{position:relative}
.sf-r>i{font:italic 900 24px var(--f-display);text-align:center;color:var(--muted)}.sf-r:is(.p2,.p3)>i{color:var(--fg)}.sf-r picture,.sf-r picture img{display:block}.sf-r img{height:64px;width:64px}.sf-r.t{grid-template-columns:30px 104px 1fr auto;gap:10px}.sf-r.t img{width:104px;height:auto;filter:drop-shadow(0 0 1px rgba(255,255,255,.45))}.sf-r svg{width:52px;height:28px;color:var(--t)}
.sf-r span{min-width:0;line-height:1.15}.sf-r span b{display:block;font-size:20px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sf-r span small{color:var(--muted);font-size:14px}.sf-r em{font:italic 900 26px var(--f-display)}.sf-r.more{grid-template-columns:1fr;text-align:center;background:none;border:1px solid var(--line);font:700 17px var(--f-display)}.sf-r.more::before{display:none}.sf-r.more:hover{transform:none;border-color:var(--fg)}
.sf-r.more{width:100%;color:var(--fg);cursor:pointer}.sf ol.sf-rest{grid-column:1/-1;margin:-18px 0 0;grid-template-columns:1fr 1fr;grid-auto-flow:column;grid-template-rows:repeat(var(--n),auto);column-gap:28px}.sf ol.sf-rest[hidden]{display:none}.sf-r em small{display:block;font:600 13px var(--f-body);color:var(--muted);text-align:right;line-height:1.1}
@media (max-width:900px){.sf-2>:first-child{order:1}.sf ol.sf-rest{order:2;grid-template-columns:1fr;grid-auto-flow:row;grid-template-rows:none;margin-top:-20px}.sf-2>:nth-child(2){order:3}}
@media (max-width:900px){.sf-2{grid-template-columns:1fr;gap:26px}.sf-ch{height:262px}.sf-ch.wdc{height:auto;display:flex;flex-direction:column}.sf-ch.wdc picture{order:-1}.sf-ch.wdc img{position:static;display:block;width:100%;height:auto;aspect-ratio:1/.92;-webkit-mask:linear-gradient(#000 78%,transparent);mask:linear-gradient(#000 78%,transparent)}.sf-ch.wdc .sf-tx{position:static;padding:0 18px 18px;margin-top:-34px}.sf-ch.wdc strong br{display:none}.sf-ch.wdc .sf-tx dl{margin-top:14px;gap:26px}.sf-ch img{height:212px;right:-20px}.sf-ch img.sf-cg{right:0;width:64%;bottom:auto;top:14px}.sf-r span small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block}.sf-r{gap:10px;padding:0 13px 0 8px}.sf-r.t{grid-template-columns:28px 88px 1fr auto}.sf-r.t img{width:88px}.sf-tx{left:18px;top:18px;bottom:16px}.sf-tx dl{gap:16px}.sf-tx dd{font-size:29px}.sf-tx strong{font-size:37px}.sf-car{width:52%;top:26px;right:14px}}
@media (prefers-reduced-motion:reduce){.sf *,.sf *::before{animation:none!important;transition:none!important}}</style>"""


CARDS_CSS = """<style>.cg{display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:14px;margin:22px 0 30px;padding:0;list-style:none}.cg>li{display:grid}main .cg li a{text-decoration:none;color:inherit}
.dc{position:relative;display:grid;grid-template-columns:112px 1fr;align-items:end;min-height:128px;border-radius:12px;overflow:hidden;isolation:isolate;color:#fff!important;background:radial-gradient(130% 150% at 0 20%,var(--t),color-mix(in srgb,var(--t) 24%,#07080c) 78%);transition:transform .16s}.dc:hover{transform:translateY(-3px)}
.dc::before{content:attr(data-n);position:absolute;right:10px;top:-14px;z-index:-1;font:italic 900 104px/1 var(--fd);color:#fff;opacity:.15}.dc picture,.dc img{display:block;width:112px;height:128px;object-fit:cover}.dc div{padding:0 14px 13px;line-height:1.2;min-width:0;text-shadow:0 1px 8px rgba(0,0,0,.5)}.dc b{display:block;font:italic 900 25px/1 var(--fd);text-transform:uppercase}.dc small{display:block;margin-top:5px;font-size:14px;font-weight:500}.dc em{font:italic 900 24px/1 var(--fd);color:#FFC93C}.dc em i{font:500 14px var(--fb);color:#fff}
.cg>li.tc{display:flex}.cg.tm{grid-template-columns:repeat(auto-fill,minmax(340px,1fr))}.tc{position:relative;border-radius:12px;overflow:hidden;isolation:isolate;color:#fff;background:radial-gradient(130% 150% at 90% 10%,var(--t),color-mix(in srgb,var(--t) 24%,#07080c) 78%);padding:14px 16px 14px;display:flex;flex-direction:column;gap:12px;justify-content:space-between}
.tc::before{content:"";position:absolute;inset:0;z-index:-1;opacity:.1;background:repeating-linear-gradient(112deg,#fff 0 2px,transparent 2px 26px)}main .cg .tc a{color:#fff}.tc header{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;min-height:78px}.tc header>a{font:italic 900 28px/.95 var(--fd);text-transform:uppercase;text-shadow:0 1px 8px rgba(0,0,0,.45)}.tc header>a small{display:block;margin-top:7px;font:500 15px var(--fb);text-transform:none}.tc header picture{flex:none}.tc header img{display:block;width:176px;height:auto;filter:drop-shadow(0 0 1px rgba(255,255,255,.5)) drop-shadow(0 8px 10px rgba(0,0,0,.4))}
.tc ul{margin:0;padding:0;list-style:none;display:grid;gap:6px}.tc li a{display:flex;align-items:center;gap:10px;padding:5px 12px 5px 5px;border-radius:9px;background:rgba(5,7,11,.5);font-weight:700}.tc li a:hover{background:rgba(5,7,11,.8)}.tc li img{width:42px;height:42px;border-radius:6px;display:block}.tc li em{margin-left:auto;font:italic 900 20px var(--fd);color:#FFC93C}.tc li em.new{font:700 14px var(--fb);color:#5CF0A2}.tc li em.wait{font:700 14px var(--fb)}
.hb{position:relative;display:flex;justify-content:space-between;align-items:flex-end;gap:18px;min-height:216px;margin:12px 0 20px;padding:22px 24px;border-radius:14px;overflow:hidden;isolation:isolate;color:#fff;background:radial-gradient(120% 150% at 84% 20%,var(--t),color-mix(in srgb,var(--t) 24%,#07080c) 74%)}.hb::before{content:"";position:absolute;inset:0;z-index:-1;opacity:.12;background:repeating-linear-gradient(112deg,#fff 0 2px,transparent 2px 26px)}
.hb::after{content:attr(data-n);position:absolute;right:246px;top:-10px;z-index:-1;font:italic 900 230px/1 var(--fd);opacity:.13}.hb h1{margin:0;font-size:clamp(38px,5.800vw,68px);line-height:.9;text-shadow:0 2px 14px rgba(0,0,0,.45)}.hb .sub{margin:10px 0 0;color:#fff;font-size:17px}main .hb .sub a{color:#fff}.hb>img{height:226px;width:auto;margin:-12px 0 -26px;flex:none}.hb>picture img{display:block;width:min(38vw,330px);height:auto;filter:drop-shadow(0 0 1px rgba(255,255,255,.5)) drop-shadow(0 14px 14px rgba(0,0,0,.45))}
@media (max-width:640px){.cg{grid-template-columns:1fr;gap:10px}.cg.tm{grid-template-columns:1fr}.hb{min-height:176px;padding:16px;gap:6px}.hb>img{height:158px;margin:0 -14px -18px 0}.hb::after{font-size:150px;right:110px}.hb .sub{font-size:15px}.tc header img{width:150px}.hb.team{flex-direction:column-reverse;align-items:flex-start}.hb.team>picture{align-self:flex-end}.hb.team>picture img{width:230px}}
@media (prefers-reduced-motion:reduce){.dc{transition:none}}</style>"""


def home_pic(name, w, alt=""):
    """A moving picture from assets/home with its still for people who turn motion off, or nothing."""
    f = os.path.join(ROOT, "assets", "home", name + ".webp")
    if not os.path.exists(f): return ""
    from PIL import Image
    W, H = Image.open(f).size
    return f'<picture><source media="(prefers-reduced-motion: reduce)" srcset="/assets/home/{name}-s.webp"><img src="/assets/home/{name}.webp" alt="{e(alt)}" width="{w}" height="{round(w * H / W)}" loading="lazy" decoding="async"></picture>'


def car_name(t): return "car-" + re.sub(r"[^a-z]", "", t.lower().replace(" f1 team", "").replace("red bull racing", "red bull"))


def team_card(t, col, url, sub, drivers):
    """One team: its car, a line of facts and its drivers as (name, link, face, right-hand note)."""
    li = "".join(f'<li><a href="{u}">{f'<img src="{f}" alt="" width="42" height="42" loading="lazy">' if f else ""}<span>{e(n)}</span>{x}</a></li>' if u else f'<li><a>{f'<img src="{f}" alt="" width="42" height="42" loading="lazy">' if f else ""}<span>{e(n)}</span>{x}</a></li>' for n, u, f, x in drivers)
    return f'<li class="tc" style="--t:{col}"><header><a href="{url}">{e(t.replace(" F1 Team", ""))}<small>{sub}</small></a>{home_pic(car_name(t), 176)}</header><ul>{li}</ul></li>'


def season_finish(A, D, C, RACES, N0, ds, gp_, full=False):
    """The season recap's opening: champions on top, everyone else as bars. Sits at the head of the Season recap section (see with_finish).
    full=True is the standings page: every driver listed, with nationality and gap."""
    T = A["TEAMS"]; w, tw = {}, {}
    for r in RACES:
        if r.get("win"): w[r["win"]] = w.get(r["win"], 0) + 1; tw[r["winTeam"]] = tw.get(r["winTeam"], 0) + 1
    tcol = lambda t: T.get(t, {}).get("c", "#888"); turl = lambda t: f'/teams/{slug(t.replace(" F1 Team", ""))}/'; sh = lambda t: t.replace(" F1 Team", "").replace(" Racing", "") if t != "Racing Bulls" else t
    durl = lambda d: f"/drivers/{ds(d)}/"; img = lambda d, c="l-s": f'/assets/h2h/drivers/{d["code"].lower()}-{c}.webp'; pl = lambda n, x: f'{n} {x}{"" if n == 1 else "s"}'
    d1, t1 = D[0], C[0]; over = sum(1 for x in RACES if x.get("win")) >= A["TOTAL"]; wdc = over and os.path.exists(os.path.join(ROOT, "assets", "home", d1["code"].lower() + "-wdc.webp")); car = lambda t: "car-" + re.sub(r"[^a-z]", "", t.lower().replace(" f1 team", "").replace("red bull racing", "red bull"))
    def move(name, w, back, cls=""):
        """A moving picture from assets/home (a still for people who turn motion off), or the drawing it falls back to."""
        f = os.path.join(ROOT, "assets", "home", name + ".webp")
        if not os.path.exists(f): return back
        from PIL import Image
        W, H = Image.open(f).size; c = f' class="{cls}"' if cls else ""
        return f'<picture><source media="(prefers-reduced-motion: reduce)" srcset="/assets/home/{name}-s.webp"><img{c} src="/assets/home/{name}.webp" alt="" width="{w}" height="{round(w * H / W)}" loading="lazy" decoding="async"></picture>'
    share = '<button type="button" class="cp-share" data-champ-share><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4m0 0L7.500 8.500M12 4l4.500 4.500M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></svg>Share or save</button>' if wdc and os.path.exists(os.path.join(ROOT, "assets", "share", f'{slug(d1["first"] + " " + d1["last"])}-{YEAR}-world-champion.mp4')) else ""
    def row(i, d):
        sub = e(sh(d["team"])) + (f' · {e(NATIONS.get(d["nat"], d["nat"]))}' if full else "") + (" · " + pl(w[d["code"]], "win") if w.get(d["code"]) else "")
        gap = f'<small>−{d1["pts"] - d["pts"]}</small>' if full else ""
        return f'<li><a class="sf-r p{i}" href="{durl(d)}" style="--t:{tcol(d["team"])};--w:{max(2, d["pts"] / d1["pts"] * 100):.1f}%;--i:{i}"><i>{i}</i>{move(d["code"].lower(), 64, f'<img src="{img(d)}" alt="" width="64" height="64" loading="lazy">' if os.path.exists(ROOT + img(d)) else "")}<span><b>{e(d["first"])} {e(d["last"])}</b><small>{sub}</small></span><em>{d["pts"]}{gap}</em></a></li>'
    rows = "".join(row(i, d) for i, d in enumerate(D[1:10], 2)); n = len(D) - 10
    more = f'<li><a class="sf-r more" href="/drivers/">Show all {len(D)} drivers</a></li>' if n > 0 and not full else ""
    rest = f'<ol class="sf-rest" id="sfRest" start="11" style="--n:{-(-n // 2)}"{"" if full else " hidden"}>{"".join(row(i, d) for i, d in enumerate(D[10:], 11))}</ol>' if n > 0 and full else ""
    trow = "".join(f'<li><a class="sf-r t p{i}" href="{turl(t)}" style="--t:{tcol(t)};--w:{max(2, p / t1[1] * 100):.1f}%;--i:{i}"><i>{i}</i>{move(car(t), 104, '<svg aria-hidden="true"><use href="#pwCar"/></svg>')}<span><b>{e(sh(t))}</b><small>{" and ".join(e(d["last"]) for d in [x for x in D if x["team"] == t][:2])}</small></span><em>{p}</em></a></li>' for i, (t, p) in enumerate(C[1:], 2))
    sp = "".join(f'<i style="top:{8 + k * 11}%;animation-delay:-{(k * 37 % 100) / 100:.2f}s;animation-duration:{0.7 + (k * 23 % 50) / 100:.2f}s"></i>' for k in range(9))
    if full: share = ""
    head = "" if full else f"""<h3 id="sfT">How the {YEAR} season finished</h3>
<p class="sf-in"><a href="{durl(d1)}">{e(d1["first"])} {e(d1["last"])}</a> is the {YEAR} Formula 1 World Champion, {d1["pts"] - D[1]["pts"]} points ahead of <a href="{durl(D[1])}">{e(D[1]["first"])} {e(D[1]["last"])}</a>, and {e(t1[0])} are the constructors' champions. Read <a href="/f1-{YEAR}-season-review/">how the title was won</a>.</p>"""
    return FINISH_CSS + CAR_SYMBOL + f"""<section class="sf" {'aria-label="Standings"' if full else 'aria-labelledby="sfT"'}>{head}
<div class="sf-2"><div><div class="sf-w"><a class="sf-ch{" wdc" if wdc else ""}" href="{durl(d1)}" style="--t:{tcol(d1["team"])}"><div class="sf-tx"><small>{f"{YEAR} World Champion" if over else "Championship leader"}</small><strong>{e(d1["first"])} <br>{e(d1["last"])}</strong><dl><div><dt>points</dt><dd>{d1["pts"]}</dd></div><div><dt>wins</dt><dd>{w.get(d1["code"], 0)}</dd></div><div><dt>clear</dt><dd>{d1["pts"] - D[1]["pts"]}</dd></div></dl></div>{move(d1["code"].lower() + ("-wdc" if wdc else "-b"), 600 if wdc else 280, f'<img src="{img(d1, "l-b")}" alt="" width="262" height="262" loading="lazy">')}</a>{share}</div>
<ol start="2">{rows}{more}</ol></div>
<div><a class="sf-ch" href="{turl(t1[0])}" style="--t:{tcol(t1[0])}"><div class="sf-sp">{sp}</div><div class="sf-tx"><small>Constructors' {'champions' if over else 'leaders'}</small><strong style="margin-top:auto">{e(sh(t1[0]))}</strong><dl style="margin-top:12px"><div><dt>points</dt><dd>{t1[1]}</dd></div><div><dt>wins</dt><dd>{tw.get(t1[0], 0)}</dd></div><div><dt>clear</dt><dd>{t1[1] - C[1][1]}</dd></div></dl></div>{move(car(t1[0]) + "-b", 400, '<svg class="sf-car" viewBox="-114 -58 230 116" aria-hidden="true"><use href="#pwCar" x="-114" y="-58" width="230" height="116"/></svg>', "sf-cg")}</a>
<ol start="2">{trow}</ol></div>{rest}</div></section>"""


def build_h2h(A, RACES, done, sess, sdata, finish, race_url, gp_long):
    """data/h2h.json: every driver's season, round by round, for the head to head page (assets/h2h/h2h.js) and its written table.
    The counting rules live in h2h_score below and in h2h.js, and must stay the same as the driver pages' own comparison."""
    T, R = A["TEAMS"], RACES[:done]; out = {}
    pts = {d["code"]: [0] * done for d in A["DRIVERS"]}; starts = {}
    for i, r in enumerate(R):
        for kind in ("Sprint", "Race"):
            sk = sess.get(r["rd"], {}).get(kind)
            if not sk: continue
            d = sdata(sk); nm = {x["n"]: x["c"] for x in d["drivers"]}
            for x in d["result"]:
                c = nm.get(x[1])
                if c in pts and x[5]: pts[c][i] += int(x[5]) if float(x[5]).is_integer() else x[5]
    for d in A["DRIVERS"]:
        c = d["code"]; qt = []
        if not os.path.exists(os.path.join(ROOT, "assets", "h2h", "drivers", f"{c.lower()}-l.webp")): continue  # a stand-in without pictures yet
        for r in R:
            sk = sess.get(r["rd"], {}).get("Qualifying"); row = None
            if sk:
                q = sdata(sk); n = {x["c"]: x["n"] for x in q["drivers"]}.get(c); row = next((x for x in q["result"] if x[1] == n), None)
            qt.append([round(v, 3) if v else None for v in row[6]] if row and len(row) > 6 and row[6] else None)
        race = [finish(r["rd"], c) for r in R]; starts[c] = sum(v is not None and v != "DNS" for v in race)
        out[c] = {"f": d["first"], "l": d["last"], "no": d["no"], "t": d["team"], "c": T[d["team"]]["c"], "pts": d["pts"], "q": [finish(r["rd"], c, "Qualifying") for r in R], "qt": qt,
                  "r": race, "s": [finish(r["rd"], c, "Sprint") for r in R], "p": pts[c], "page": f'/drivers/{slug(d["first"] + " " + d["last"])}/'}
        if sum(pts[c]) != d["pts"]: print(f"h2h: {c} adds up to {sum(pts[c])}, standings say {d['pts']}")
    pairs = []
    for t, _ in A["CONSTRUCTORS"]:
        m = sorted((c for c in out if out[c]["t"] == t), key=lambda c: (-starts[c], -out[c]["pts"]))[:2]
        if len(m) == 2: pairs.append(sorted(m, key=lambda c: -out[c]["pts"]))
    data = {"year": YEAR, "rounds": [{"rd": r["rd"], "s": r["short"], "n": gp_long(r), "u": race_url(r["rd"])} for r in R], "drivers": out, "pairs": pairs}
    write_json("data/h2h.json", data); A["H2H"] = data
    return data


def h2h_score(D, a, b):
    """(qualifying a, b), (races a, b): only rounds where both took part; a classified finish beats a retirement."""
    q, rc = [0, 0], [0, 0]; X, Y = D["drivers"][a], D["drivers"][b]
    for i in range(len(D["rounds"])):
        qa, qb = X["q"][i], Y["q"][i]
        if isinstance(qa, int) and isinstance(qb, int): q[0 if qa < qb else 1] += 1
        fa, fb = X["r"][i], Y["r"][i]
        if fa is None or fb is None: continue
        if isinstance(fa, int) or isinstance(fb, int): rc[0 if not isinstance(fb, int) or (isinstance(fa, int) and fa < fb) else 1] += 1
    return q, rc


def title_reset():
    """From 1 January 2027, Indian time, the Title fight page starts again for the new season (tf27On in index.html).
    TITLE_RESET=1 shows the new text early, for testing."""
    return SHOWN < LIVE_YEAR and live_season() is not None and (os.environ.get("TITLE_RESET") == "1" or datetime.now(timezone.utc) >= datetime(LIVE_YEAR - 1, 12, 31, 18, 30, tzinfo=timezone.utc))


TITLE_META_2027 = {"t": "F1 2027 title fight: every driver starts on zero", "h": "F1 2027 title fight", "og": "champions", "sm": 1,
                   "d": "The 2027 Formula 1 championship starts from zero: how many points there are to win, how the title maths works, and a picker for the first podium of the season."}


def section_content(A, key, src):
    """Written, crawlable text for app sections whose page is otherwise all JavaScript (travel, title fight).
    Worked out from the same data the app uses, so it stays correct after every race."""
    RACES, done, total = A["RACES"], A["COMPLETED"], A["TOTAL"]
    css = ('<style>.sec-about{margin:28px 0 8px;padding:20px 22px;background:var(--panel);border:1px solid var(--line);border-radius:var(--r)}'
           '.sec-about h2{margin:0 0 8px;font-size:26px}.sec-about h3{margin:18px 0 6px;font-size:18px}.sec-about p,.sec-about li{color:var(--muted);line-height:1.55;max-width:80ch}'
           '.sec-about b{color:var(--fg)}.sec-about table{border-collapse:collapse;width:100%;max-width:640px;font-size:14px}.sec-about td,.sec-about th{padding:6px 8px;border-bottom:1px solid var(--line);text-align:left}'
           '.sec-about td.n,.sec-about th.n{text-align:right;font-family:var(--f-mono)}.sec-about a{color:var(--fg)}.sec-2{display:grid;grid-template-columns:1fr 1fr;gap:0 28px}@media (max-width:800px){.sec-2{grid-template-columns:1fr}}</style>')
    D, C = A["DRIVERS"], A["CONSTRUCTORS"]
    by = {d["code"]: d for d in D}; ds = lambda d: slug(f"{d['first']} {d['last']}")
    dl_ = lambda c: f'<a href="/drivers/{ds(by[c])}/">{e(by[c]["first"])} {e(by[c]["last"])}</a>' if c in by else e(c)
    gp_ = lambda r: A["LONG_NAMES"].get(str(r["rd"])) or r["name"].replace(" GP", " Grand Prix")
    ru = lambda r: f"/races/{slug(f'{gp_(r)} {YEAR}')}/"
    over = done == total; N0 = next_season(); crown = (A.get("CHAMPIONS") or [[0]])[-1][0] >= YEAR  # the title is decided, so its review page exists
    if key == "finish": return season_finish(A, D, C, RACES, N0, ds, gp_) if over and N0 else ""
    if key == "home" and over and N0: return ""   # the season summary sits in the recap section
    if key == "home":
        top = "".join(f'<tr><td>{i}</td><td>{dl_(d["code"])}</td><td>{e(d["team"])}</td><td class="n">{d["pts"]}</td></tr>' for i, d in enumerate(D[:10], 1))
        teams = "".join(f'<tr><td>{i}</td><td><a href="/teams/{slug(t.replace(" F1 Team", ""))}/">{e(t)}</a></td><td class="n">{p}</td></tr>' for i, (t, p) in enumerate(C, 1))
        nx = ""
        if over and N0:
            r = N0["rounds"][0]; t = utc(r["sessions"][-1]["t"])
            nx = f'<p>The next race is the <a href="/next-f1-race/">{e(r["gp"])}</a> on {t.strftime("%A")} {t.day} {t.strftime("%B %Y")}, with lights out at {t.astimezone(IST).strftime("%H:%M")} IST ({t.strftime("%H:%M")} UTC). See the <a href="/f1-calendar-{N0["year"]}/">{N0["year"]} calendar with every session time</a> the <a href="/f1-{N0["year"]}-grid/">{N0["year"]} driver line-ups</a> and <a href="/watch-f1-in-india/">how to watch F1 in India</a>.</p>'
        return css + f"""<section class="sec-about" aria-labelledby="secAboutT"><h2 id="secAboutT">{"How the " + str(YEAR) + " season finished" if over else "The " + str(YEAR) + " season so far"}</h2>
<p>{dl_(D[0]["code"])} {"won the " + str(YEAR) + " Formula 1 World Championship" if over else "leads the " + str(YEAR) + " championship"} with {D[0]["pts"]} points, {D[0]["pts"] - D[1]["pts"]} ahead of {dl_(D[1]["code"])}. {e(C[0][0])} {"took the constructors' title" if over else "lead the constructors"} with {C[0][1]} points. {f'Read <a href="/f1-{YEAR}-season-review/">how the title was won</a>.' if over else ""}</p>{nx}
<div class="sec-2"><div><h3>Drivers' championship, top ten</h3><table><thead><tr><th>Pos</th><th>Driver</th><th>Team</th><th class="n">Points</th></tr></thead><tbody>{top}</tbody></table></div>
<div><h3>Constructors' championship</h3><table><thead><tr><th>Pos</th><th>Team</th><th class="n">Points</th></tr></thead><tbody>{teams}</tbody></table></div></div>
<p><a href="/formula-1-standings-{YEAR}/">Full {YEAR} standings</a> · <a href="/f1-results-{YEAR}/">every race result</a> · <a href="/f1-stats-{YEAR}/">season stats</a> · <a href="/circuits/">circuit guides</a> · <a href="/learn-f1/">F1 explained for beginners</a> · <a href="/f1-reaction-test/">reaction test</a></p></section>"""
    if key == "head-to-head":
        H = A["H2H"]; dn = lambda c: f'<a href="{H["drivers"][c]["page"]}"><span class="hf">{e(H["drivers"][c]["f"])} </span>{e(H["drivers"][c]["l"])}</a>'; rows = ""
        for a, b in H["pairs"]:
            q, rc = h2h_score(H, a, b); rows += f'<tr><td>{e(H["drivers"][a]["t"].replace(" F1 Team", ""))}</td><td>{dn(a)} <span class="hf">against</span><span class="hs">v</span> {dn(b)}</td><td class="n">{rc[0]}–{rc[1]}</td><td class="n">{q[0]}–{q[1]}</td><td class="n">{H["drivers"][a]["pts"]}–{H["drivers"][b]["pts"]}</td></tr>'
        return css + f"""<section class="sec-about" aria-labelledby="secAboutT"><h2 id="secAboutT">Every {YEAR} teammate battle in one table</h2>
<style>.hs{{display:none}}@media (max-width:760px){{.hf{{display:none}}.hs{{display:inline}}.h2t :is(td,th){{padding:9px 6px!important;font-size:15px}}.h2t :is(td,th):is(:first-child,:last-child){{display:none}}.h2t td{{white-space:nowrap}}.h2t :is(td,th).n{{font-family:var(--f-body)!important;letter-spacing:0;padding:9px 0 9px 8px!important}}.h2t th:nth-child(2){{padding-left:0!important}}.h2t td:nth-child(2){{padding-left:0!important}}}}</style><div class="h2t" style="overflow-x:auto"><table style="max-width:none"><thead><tr><th>Team</th><th>Drivers</th><th class="n">Races</th><th class="n">Qualifying</th><th class="n">Points</th></tr></thead><tbody>{rows}</tbody></table></div>
<p>How it's counted: a race counts when both drivers took part, and finishing beats retiring. Points include sprints. The driver pictures are fan-made illustrations, not official artwork.</p></section>"""
    if key == "race-centre":
        li = "".join(f'<li><a href="{ru(r)}replay/">{e(gp_(r))}</a></li>' for r in RACES if r.get("win"))
        return css + f"""<section class="sec-about" aria-labelledby="secAboutT"><h2 id="secAboutT">Rather read it? Every {YEAR} race as a story</h2>
<ul class="wl-read" style="columns:4 190px;column-gap:28px;list-style:none;padding:0;margin:0 0 18px;line-height:1.9">{li}</ul>
<p>The Race Centre replays every {YEAR} F1 session: practice, qualifying, sprints and races. Follow one driver, watch the big moments, and compare lap times, tyre strategies, pit stops, overtakes, sector times and car telemetry. Every table can be downloaded as CSV.</p></section>"""
    if key == "replay":
        lead, turns = None, []
        for i in range(done):
            t = {c: sum(v[:i + 1]) for c, v in A["PER_RACE"].items()}; best = max(t.values()); c = lead if lead and t[lead] == best else next(k for k in t if t[k] == best)
            if c != lead: turns.append((RACES[i], c, best)); lead = c
        li = "".join(f'<li>Round {r["rd"]}, {e(gp_(r))}: {dl_(c)} {"leads first" if k == 0 else "takes the lead"} on {p} points.</li>' for k, (r, c, p) in enumerate(turns))
        w = {}
        for r in RACES:
            if r.get("win"): w[r["win"]] = w.get(r["win"], 0) + 1
        wt = ", ".join(f"{dl_(c)} {n}" for c, n in sorted(w.items(), key=lambda x: -x[1]))
        return css + f"""<section class="sec-about" aria-labelledby="secAboutT"><h2 id="secAboutT">How the {YEAR} lead changed hands</h2>
<ul>{li}</ul><p>Grand Prix wins: {wt}. The {"final gap at the top was" if over else "gap at the top is"} {D[0]["pts"] - D[1]["pts"]} points.{f' For the long version, read the <a href="/f1-{YEAR}-season-review/">season review</a>.' if crown else ""}</p></section>"""
    if key == "news":
        tl = " · ".join(f'<a href="/teams/{slug(t.replace(" F1 Team", ""))}/">{e(t)}</a>' for t, _ in C)
        return css + f"""<section class="sec-about" aria-labelledby="secAboutT"><h2 id="secAboutT">About this F1 news feed</h2>
<p>New stories arrive every five minutes from Autosport, Motorsport.com, Sky Sports, BBC Sport, Formula1.com, The Race, PlanetF1, GPFans, RACER, Crash.net and others. When several outlets cover the same story you see it once, with every source listed. Use the filters to follow one team, the biggest stories or only the rumours.</p>
<p>Background for the headlines: the <a href="/f1-{LIVE_YEAR}-grid/">{LIVE_YEAR} driver line-ups</a>, <a href="/f1-calendar-{LIVE_YEAR}/">{LIVE_YEAR} race times</a>, <a href="/f1-{LIVE_YEAR}-testing/">pre-season testing</a> and the <a href="/formula-1-standings-{YEAR}/">{YEAR} standings</a>.</p><p>Teams: {tl}</p></section>"""
    if key == "travel":
        T = json.load(open(os.path.join(ROOT, "data", "travel.json"), encoding="utf-8")); V = T["races"]; Y = T["year"]
        usd = lambda x: f'${x["usd"]:,}{"" if x["yr"] == Y else "*"}' if x else "–"
        low = lambda v: min((v[t] for t in ("ga", "cheap") if v[t]), key=lambda x: x["usd"], default=None)
        rank = sorted((v for v in V if low(v)), key=lambda v: low(v)["usd"]); seats = sorted((v for v in V if v["cheap"]), key=lambda v: v["cheap"]["usd"])
        nm = lambda v: f'<a href="{v["page"]}">{e(v["gp"])}</a>'
        SALE = {"on": "On sale", "part": "Some sold out", "out": "First batches sold out", "soon": "Not on sale yet", "wait": "Waitlist"}
        checked = nice_date(T["checked"] + "T00:00:00Z")
        rows = "".join(f'<tr><td>{v["rd"]}</td><td>{nm(v)}</td><td>{v["dates"]}</td><td class="n">{"Not sold" if v.get("noga") else usd(v["ga"])}</td><td class="n">{usd(v["cheap"])}</td><td class="n">{usd(v["main"])}</td><td>{SALE[v["sale"]]}</td></tr>' for v in V)
        gulf = " and ".join([", ".join(e(v["name"]) for v in V if v.get("gulf"))]).rpartition(", ")
        return f"""<section class="tx-guide" aria-labelledby="secAboutT"><h2 id="secAboutT">Good questions</h2>
<details open><summary>What's the cheapest F1 race to go to in {Y}?</summary><p>The {nm(rank[0])}, where general admission starts at about <b>${low(rank[0])["usd"]}</b> for three days{"" if low(rank[0])["yr"] == Y else f" ({YEAR} price)"}. The {nm(rank[1])} (${low(rank[1])["usd"]}), {nm(rank[2])} (${low(rank[2])["usd"]}) and {nm(rank[3])} (${low(rank[3])["usd"]}) come next. For a reserved seat, the {nm(seats[0])} is lowest at about ${seats[0]["cheap"]["usd"]}. Flights and hotels often cost more than the ticket, so try your own city in the planner above.</p></details>
<details><summary>Where should I sit at my first Grand Prix?</summary><p>The first corner after a long straight is a safe choice. You see the start, the fight for position and plenty of overtaking, and there's usually a big screen for the rest. Open any poster above for a stand to look at.</p></details>
<details><summary>When should I book?</summary><p>As soon as tickets come out. They usually go on sale six to nine months ahead, and popular races sell out quickly: Portugal's first two batches for {Y} are already gone. Book a hotel you can cancel at the same time.</p></details>
<details><summary>Can I meet the drivers?</summary><p>You have a good chance if you go early in the weekend. Many circuits hold autograph sessions and pit lane walks on Thursday, and drivers appear on the Fan Zone stage from Friday. Places are limited, so check the circuit's app.</p></details>
<details><summary>Are the races in the Middle East certain?</summary><p>Not completely. F1 has said that {gulf[0]} and {gulf[2]} depend on the situation in the region. In {YEAR} the Saudi Arabian race was cancelled and the Bahrain race moved to Malaysia. If you plan one of these, book flights and hotels you can cancel.</p></details>
<details><summary>Ticket prices for all 24 races</summary><p>Lowest official price for the weekend in US dollars, before fees, checked on {checked}. An asterisk marks a {YEAR} price, used where the {Y} one isn't confirmed.</p><div class="tx-tw"><table><thead><tr><th>Rd</th><th>Grand Prix</th><th>{Y} dates</th><th class="n">General admission</th><th class="n">Grandstand</th><th class="n">Main grandstand</th><th>{Y} tickets</th></tr></thead><tbody>{rows}</tbody></table></div></details>
<p>Prices come from official circuit price lists, as compiled by GP Destinations, Behind the Paddock, Lotso Travel and PlanetF1. Hotel, food and flight figures are planning estimates. Read more in our <a href="/circuits/">circuit guides</a>, the <a href="/f1-calendar-{Y}/">{Y} calendar</a> and <a href="/watch-f1-in-india/">how to watch F1 in India</a>.</p></section>"""
    if key == "title-fight" and title_reset():
        N = next_season(); R = N["rounds"]; ns = sum(1 for r in R if r["sprint"]); mx = len(R) * 25 + ns * 8; first = R[0]; Y = N["year"]
        ch = (A.get("CHAMPIONS") or [[0, ""]])[-1]
        return css + f"""<section class="sec-about" aria-labelledby="secAboutT"><h2 id="secAboutT">The {Y} title maths</h2>
<p>Every driver starts the {Y} season on zero. There are <b>{mx} points to win</b>: 25 at each of the {len(R)} Grands Prix and 8 at each of the {ns} sprints. The first are on offer at the <a href="{first["page"]}">{e(first["gp"])}</a> on {nice_date(first["race"] + "T00:00:00Z")}.</p>
<p>A team can score at most 43 points at a Grand Prix (a 1-2) and 15 at a sprint, so {len(R) * 43 + ns * 15:,} over the season.</p>
<h3>How the maths works</h3><ul><li>A Grand Prix pays 25, 18, 15, 12, 10, 8, 6, 4, 2 and 1 point to the top ten. A sprint pays 8 down to 1 for the top eight. There is no bonus point for the fastest lap.</li>
<li>A title is decided once the leader's advantage is bigger than the points still available to everyone else. On equal points, the driver with more wins is ahead.</li></ul>
<p>{e(ch[1])} is the defending champion. See <a href="/f1-{YEAR}-season-review/">how the {YEAR} title was won</a>, the <a href="/f1-{Y}-grid/">{Y} grid</a> and the <a href="/f1-calendar-{Y}/">{Y} calendar</a>.</p></section>"""
    if key == "title-fight":
        D, C = A["DRIVERS"], A["CONSTRUCTORS"]
        left = RACES[done:]
        dl = sum(25 + (8 if r["sprint"] else 0) for r in left); tl = sum(43 + (15 if r["sprint"] else 0) for r in left)
        champ = D[0]; ch = (A.get("CHAMPIONS") or [[0, ""]])[-1]
        champ_txt = (f'<b>{e(ch[1])} is the {YEAR} world champion.</b> ' if ch[0] == YEAR else "")
        p2 = D[1:4]
        fight = ", ".join(f'{e(d["first"])} {e(d["last"])} {d["pts"]}' for d in p2)
        c_lead = C[0][1] - C[1][1]
        c_txt = (f'{e(C[0][0])} have sealed the constructors\' title with {C[0][1]} points, {c_lead} ahead of {e(C[1][0])} with only {tl} left to win.' if c_lead > tl
                 else f'{e(C[0][0])} lead the constructors\' table by {c_lead} points with {tl} still available.')
        gap = champ["pts"] - D[1]["pts"]
        d_txt = (f"<b>Drivers:</b> {e(champ['last'])} leads {e(D[1]['first'])} {e(D[1]['last'])} by {gap} point{'' if gap == 1 else 's'}. " + f"{sum(1 for d in D[1:] if d['pts'] + dl >= champ['pts'])} drivers can still catch him on paper." if gap <= dl and left
                 else f"<b>Second in the drivers' championship:</b> {fight}. {p2[0]['pts'] - p2[2]['pts']} points cover the three of them.")
        c2 = C[1][1] - C[2][1]
        c2_txt = (f'{e(C[1][0])} are safe in second.' if c2 > tl else f'{e(C[1][0])} hold second by {c2} points from {e(C[2][0])}, so second place is still open.')
        return css + f"""<section class="sec-about" aria-labelledby="secAboutT"><h2 id="secAboutT">The {YEAR} title maths</h2>
<p>{champ_txt}After {done} of {total} rounds, {e(champ["first"])} {e(champ["last"])} has {champ["pts"]} points. There are <b>{dl} points left for a driver</b> ({len(left)} Grand{"s" if len(left) != 1 else ""} Prix{" and sprints" if any(r["sprint"] for r in left) else ""}) and <b>{tl} for a team</b>.</p>
<h3>{"Still to fight for" if left else "How close it was"}</h3><ul><li>{d_txt}</li><li><b>Constructors:</b> {c_txt} {c2_txt}</li></ul>
<h3>How the maths works</h3><ul><li>A Grand Prix pays 25, 18, 15, 12, 10, 8, 6, 4, 2 and 1 point to the top ten. A sprint pays 8 down to 1 for the top eight. There is no bonus point for the fastest lap.</li>
<li>A title is decided once the leader's advantage is bigger than the points still available to everyone else. On equal points, the driver with more wins is ahead.</li>
<li>A team can score at most 43 points at a Grand Prix (a 1-2) and 15 at a sprint.</li></ul>
<p>Follow it on the <a href="/formula-1-standings-{YEAR}/">{YEAR} standings</a>{f', the <a href="/f1-stats-{YEAR}/">season stats</a> and the story of <a href="/f1-{YEAR}-season-review/">how the title was won</a>' if crown else f' and the <a href="/f1-stats-{YEAR}/">season stats</a>'}.</p></section>"""
    return ""  # other sections have no written block


def app_assets(src):
    """Move the app's code out of the page so browsers download it once.

    index.html keeps everything inline (it is the source the update scripts edit). For the pages people
    actually load (/, /standings, /race-centre …) the big inline <style> and <script> are written to
    /assets/app/<hash>.css and .js, which _headers caches for a year: the hash changes whenever the code
    or its data does. Returns a function that turns a copy of index.html into the light version.
    """
    out_dir = os.path.join(ROOT, "assets", "app"); os.makedirs(out_dir, exist_ok=True)
    blocks = []
    for m in re.finditer(r"<(style|script)>(.*?)</\1>", src, re.S):
        body = m.group(2)
        if (m.group(1) == "style" and len(body) > 10000) or (m.group(1) == "script" and len(body) > 20000):
            ext = "css" if m.group(1) == "style" else "js"
            name = f"{hashlib.sha1(body.encode()).hexdigest()[:12]}.{ext}"
            path = os.path.join(out_dir, name)
            if not os.path.exists(path): open(path, "w", encoding="utf-8").write(body)
            tag = (f'<link rel="stylesheet" href="/assets/app/{name}">' if ext == "css" else f'<script src="/assets/app/{name}"></script>')
            blocks.append((m.group(0), tag, name))
    if len(blocks) != 2:
        raise SystemExit(f"app_assets: expected the app's one big <style> and one big <script>, found {len(blocks)}")
    # the sections a page leaves out (see page_parts) come from one shared, cached file
    parts = page_parts(src)
    body = "window.PW_PANELS=" + json.dumps({k: src[a:b] for k, (a, b) in parts.items()}, ensure_ascii=False).replace("</", "<\\/") + ";"
    pname = f"{hashlib.sha1(body.encode()).hexdigest()[:12]}.js"
    if not os.path.exists(os.path.join(out_dir, pname)): open(os.path.join(out_dir, pname), "w", encoding="utf-8").write(body)
    keep = {b[2] for b in blocks} | {pname}
    for f in os.listdir(out_dir):
        if f not in keep: os.remove(os.path.join(out_dir, f))

    def light(h):
        for old, tag, _ in blocks:
            if h.count(old) != 1: raise SystemExit("app_assets: app code block not found once in a page copy")
            h = h.replace(old, tag if tag.startswith("<link") else f'<script src="/assets/app/{pname}"></script>\n{tag}')
        return h
    return light


def page_parts(h):
    """Where the home hero and each section sit in the app's HTML: {"hero": (start, end), "p-news": (start, end), ...}"""
    a = h.index('  <div class="hero">'); parts = {"hero": (a, h.index("\n  </div>\n", a) + len("\n  </div>\n"))}
    for m in re.finditer(r'  <section class="panel[^"]*" id="([\w-]+)"', h):
        parts[m.group(1)] = (m.start(), h.index("\n  </section>\n", m.start()) + len("\n  </section>\n"))
    return parts


def only_parts(h, wanted):
    """The app's page with just these parts in it; the script fetches the others when a visitor opens them."""
    for k, (a, b) in sorted(page_parts(h).items(), key=lambda kv: -kv[1][0]):
        if k not in wanted: h = h[:a] + h[b:]
    return h


# holds back the lower part of a section until the script has filled in what sits above it
SECTION_BOOT = ('<script>(function(d){d.classList.add("boot-s");if(/^\\/tracks\\/./.test(location.pathname))d.classList.add("tk-deep");setTimeout(function(){d.classList.remove("boot-s")},6000)})(document.documentElement)</script>\n')


def winter(A):
    """Is the home page's next-race card the off-season one? The same rule as winter() in index.html: nine days before the first session, or the season is over."""
    L = A["LIVE"]
    if L["COMPLETED"]: return L["COMPLETED"] >= L["TOTAL"]
    return not L["SESSIONS"] or utc(L["SESSIONS"][0]["t"]) - datetime.now(timezone.utc) > timedelta(days=9)


def home_page(APP, src):
    """The homepage: hero and standings. In the winter the off-season card is filled in here, with next season's
    rounds and the latest highlights inside the page, so nothing moves while it loads."""
    h = only_parts(src, {"hero", "p-standings"})
    boot = ('<script>(function(d){d.classList.add("boot");setTimeout(function(){d.classList.remove("boot");d.classList.remove("xm-hold")},6000);'
            'try{if(location.pathname==="/"&&Date.now()<Date.parse("2027-01-08T00:00:00+05:30")&&!/[?&]ny=0/.test(location.search)&&sessionStorage.getItem("pw_ny_closed")!=="1"&&!d.classList.contains("embed"))d.classList.add("xm-hold")}catch(e){}})(document.documentElement)</script>\n')
    h = h.replace("</head>", boot + "</head>", 1).replace('  <div class="hero">', '  <div class="xm-slot" aria-hidden="true"></div>\n  <div class="hero">', 1)
    about = section_content(APP, "home", src)
    i = h.index("\n  </section>\n", h.index('id="p-standings"')); h = h[:i] + "\n" + about + h[i:]
    N = next_season()
    if APP["COMPLETED"] < APP["TOTAL"] or not N: return h
    r = N["rounds"][0]; race = utc(r["sessions"][-1]["t"])
    keys = ("rd", "gp", "short", "circuit", "place", "from", "race", "sprint", "new", "sessions")
    H = highlights_of(YEAR)
    last = sorted((k for k in H if H[k].get("Race")), key=int)[-5:]
    seed = {"season": {"year": N["year"], "testing": N["testing"], "grid": N["grid"], "numbers": N.get("numbers", {}), "rounds": [{k: (x[k][-1:] if k == "sessions" else x[k]) for k in keys if k in x} for x in N["rounds"]]},
            "hl": {k: {"Race": H[k]["Race"]} for k in last}}
    h = h.replace("<script>\n(function(){\n\"use strict\";", '<script type="application/json" id="homeSeed">' + json.dumps(seed, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
                  + "</script>\n<script>\n(function(){\n\"use strict\";", 1)
    if 'id="homeSeed"' not in h: raise SystemExit("home_page: couldn't find where the app script starts")
    if not winter(APP): return h  # the first race weekend is close: the card shows its sessions
    for a, b in (('<div class="next" id="nextCard">', '<div class="next is-off" id="nextCard">'),
                 ('id="nxRound">Next up<', f'id="nxRound">Off-season · {YEAR} is in the books<'),
                 ('id="nxName">Next Grand Prix<', f'id="nxName">See you in {"Bahrain" if r["place"] == "Sakhir" else e(r["place"])}<'),
                 ('id="nxCircuit"></div>', f'id="nxCircuit">The {N["year"]} season starts {race.day} {race.strftime("%b")} at {e(r["circuit"])}: {len(N["rounds"])} races, {sum(1 for x in N["rounds"] if x["sprint"])} sprints.</div>'),
                 ('id="nxStatus">Upcoming<', 'id="nxStatus">Off-season<')):
        if a not in h: raise SystemExit(f"home_page: {a} not found")
        h = h.replace(a, b, 1)
    return h


def with_finish(APP, src):
    """The app's page with the season summary at the head of the recap section, so it is there however a visitor arrives."""
    block = section_content(APP, "finish", src)
    if not block: return src
    mark = '    <div class="rp-sub">'
    if src.count(mark) != 1: raise SystemExit("with_finish: the recap section's marker is missing")
    return src.replace(mark, block + "\n" + mark, 1)


def write_app_shells(APP):
    """Give each app section its own <head>: /race-centre, /calendar, /games/qualifying, /learn/tyres …

    The app (index.html) routes on the path. For every section in its ROUTE_META, a copy of the app is written
    to app/<section>.html with that section's title, description, canonical URL and share image, and
    _redirects points the clean URL at it (Netlify rewrite, status 200). Sections that have a fuller
    search page (calendar -> /f1-calendar-2026/, tracks -> /circuits/ …) name it as their canonical;
    the rest are canonical to themselves and go in the sitemap. Returns those sitemap paths.
    """
    src = app_source()
    m = re.search(r"const ROUTE_META=(\{.*?\});\n", src)
    if not m: return []
    meta = json.loads(m.group(1))
    if title_reset(): meta["title-fight"] = TITLE_META_2027
    learn_desc = {f"/learn-f1/{t[0]}/": t[4] for t in LEARN_TOPICS}
    home_desc = re.search(r'<meta name="description" content="([^"]*)"', src).group(1)
    os.makedirs(os.path.join(ROOT, "app"), exist_ok=True)
    src = with_finish(APP, src)
    light = app_assets(src)
    keep, sitemap, rules = set(), [], []
    # the homepage itself: "/" is served from app/home.html (a forced rewrite, so it wins over index.html)
    home = light(home_page(APP, src)); keep.add("home.html")
    hp = os.path.join(ROOT, "app", "home.html")
    if not os.path.exists(hp) or open(hp, encoding="utf-8").read() != home: open(hp, "w", encoding="utf-8").write(home)
    for key, M in meta.items():
        if key in ("privacy", "terms", "contact", "about"):
            rules.append((f"/{key}", "/app/home.html")); continue
        canon = M.get("c") or f"/{key}"
        title = f'{M["t"]} · {BRAND}'
        desc = M.get("d") or learn_desc.get(canon) or home_desc
        og = og_image(canon, M["og"]) if M.get("og") else f"{SITE}/assets/og-image.png"
        h = src
        h = re.sub(r"<title>.*?</title>", f"<title>{e(title)}</title>", h, count=1)
        h = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{e(desc)}">', h, count=1)
        h = re.sub(r'<link rel="canonical" href="[^"]*">', f'<link rel="canonical" href="{SITE}{canon}">', h, count=1)
        for prop, val in (("og:url", SITE + canon), ("og:title", title), ("og:description", desc), ("og:image", og)):
            h = re.sub(rf'<meta property="{prop}" content="[^"]*">', f'<meta property="{prop}" content="{e(val)}">', h, count=1)
        for name, val in (("twitter:title", title), ("twitter:description", desc), ("twitter:image", og)):
            h = re.sub(rf'<meta name="{name}" content="[^"]*">', f'<meta name="{name}" content="{e(val)}">', h, count=1)
        h = re.sub(r'<h1 class="pw-h1">.*?</h1>', f'<h1 class="pw-h1">{e(M["h"])}</h1>', h, count=1)
        extra = section_content(APP, key, src)
        if extra:  # written section at the foot of that panel, so this page is clearly more than the homepage
            i = (re.search(rf'<section class="panel[^"]*" id="p-{key}"', h) or re.match("", h)).start(); j = h.find("\n  </section>", i)
            if i > 0 and j > i: h = h[:j] + "\n" + extra + h[j:]
        own = f'p-{key.split("/")[0]}'
        # this page's section is readable before (and without) the script
        h = light(re.sub(rf'(<section class="panel[^"]*" id="{own}") hidden>', r"\1>", only_parts(h, {own}), count=1).replace("</head>", SECTION_BOOT + "</head>", 1))
        fname = key.replace("/", "-") + ".html"; keep.add(fname)
        out = os.path.join(ROOT, "app", fname)
        old = open(out, encoding="utf-8").read() if os.path.exists(out) else None
        if old != h: open(out, "w", encoding="utf-8").write(h)
        rules.append((f"/{key}", f"/app/{fname}"))
        if M.get("sm"):
            sitemap.append(f"/{key}"); CHANGED[f"/{key}"] = old != h
    for f in os.listdir(os.path.join(ROOT, "app")):
        if f.endswith(".html") and f not in keep: os.remove(os.path.join(ROOT, "app", f))
    # deeper addresses: one circuit in 3D, an unknown learn topic or game
    rules += [("/tracks/*", "/app/tracks.html"), ("/learn/*", "/app/learn.html"), ("/games/*", "/app/games.html"), ("/head-to-head/*", "/app/head-to-head.html")]
    txt = ("# Generated by scripts/build_pages.py from ROUTE_META in index.html: do not edit by hand.\n"
           "# Clean URLs for the app's sections. Each one is the app with that section's own title, description and\n"
           "# canonical link (app/<section>.html). Real pages such as /circuits/ or /learn-f1/ are files and win.\n"
           + "# The homepage loads the same light copy (app/home.html); index.html stays as the full source.\n"
           + f"{'/calendar':<26}{'/schedule':<34}301\n"
           + f"{'/f1-data-journey':<26}{'/learn-f1/data-journey/':<34}301\n"
           + f"{'/f1-data-journey/*':<26}{'/learn-f1/data-journey/':<34}301\n"
           + f"{'/f1-qualifying-game/*':<26}{'/f1-reaction-test/':<34}301\n"
           + f"{'/games/qualifying':<26}{'/games/reaction-test':<34}301\n"
           + f"{'/':<26}{'/app/home.html':<34}200!\n"
           + "".join(f"{a:<26}{b:<34}200\n" for a, b in rules))
    rp = os.path.join(ROOT, "_redirects")
    if not os.path.exists(rp) or open(rp).read() != txt: open(rp, "w").write(txt)
    return sitemap


def write_llms(A, D, C, RACES, done, total, champ_now, gp_long, race_url):
    nxt = next((r for r in RACES if r["rd"] == done + 1), None)
    last = RACES[done - 1]
    TI = A.get("TRACK_INFO") or {}
    txt = f"""# Pit Wall F1

> Pit Wall F1 (pitwallf1.in) is an unofficial Formula 1 fan hub for the {YEAR} season: championship standings, every race result, lap-by-lap replays with team radio, an interactive 3D model of every circuit built from real pole-lap telemetry, the calendar with lap records, race travel planning, and F1 games. Data comes from OpenF1 and updates automatically after every session.

Current state (after round {done} of {total}, the {gp_long(last)}):
- {"World champion" if champ_now else "Championship leader"}: {D[0]['first']} {D[0]['last']} ({D[0]['team']}), {D[0]['pts']} points; P2 {D[1]['first']} {D[1]['last']} {D[1]['pts']}; P3 {D[2]['first']} {D[2]['last']} {D[2]['pts']}.
- Constructors: {C[0][0]} {C[0][1]}, {C[1][0]} {C[1][1]}, {C[2][0]} {C[2][1]}.
- Last race: {gp_long(last)}, won by {next((f"{d['first']} {d['last']}" for d in D if d['code'] == last.get('win')), last.get('win') or 'n/a')}.
{f"- Next race: {gp_long(nxt)} at {nxt['circuit']}, {nxt['dates']} (race start {nxt['race']})." if nxt else "- The season is complete."}

## Pages
- [{YEAR} standings]({SITE}/formula-1-standings-{YEAR}/): drivers' and constructors' championship tables
- [{YEAR} calendar]({SITE}/f1-calendar-{YEAR}/): every round with dates, circuits and winners
- [Drivers]({SITE}/drivers/) and [Teams]({SITE}/teams/): one page each, with race-by-race results
- [Circuits]({SITE}/circuits/): every {YEAR} track with length, corners, lap record, pole lap telemetry and facts
- [World champions]({SITE}/formula-1-world-champions/): every champion since 1950
- [Next F1 race]({SITE}/next-f1-race/): date, start time and full weekend schedule of the next Grand Prix
- [{YEAR} results]({SITE}/f1-results-{YEAR}/): winner, podium, pole and sprint winner of every race so far
- [{A["CHAMPIONS"][-1][0]} season review]({SITE}/f1-{A["CHAMPIONS"][-1][0]}-season-review/): how the {A["CHAMPIONS"][-1][0]} title was won, with the points race round by round
- [{YEAR} F1 stats]({SITE}/f1-stats-{YEAR}/): wins, podiums, poles, fastest laps, sprint wins and DNFs for every driver and team
- [{LIVE_YEAR} calendar]({SITE}/f1-calendar-{LIVE_YEAR}/), [{LIVE_YEAR} driver line-ups]({SITE}/f1-{LIVE_YEAR}-grid/) and [{LIVE_YEAR} pre-season testing tracker]({SITE}/f1-{LIVE_YEAR}-testing/)
- [How to watch F1 in India]({SITE}/watch-f1-in-india/): broadcaster, TV channel, prices and every {LIVE_YEAR} race time in IST. One page per race, for example {SITE}/races/bahrain-grand-prix-{LIVE_YEAR}/
- [Subscribe]({SITE}/subscribe/): the {YEAR} calendar as a live .ics feed ({SITE}/f1-{YEAR}.ics) and race stories by RSS ({SITE}/feed.xml)
- [How fast is an F1 car?]({SITE}/how-fast-is-an-f1-car/): top speed, average speed and slowest corner at every circuit, from pole-lap telemetry
- [Learn F1]({SITE}/learn-f1/): beginner's guide to Formula 1: the car, track terms, tyres, the steering wheel, 2026 car tech, race weekends, people, trophies and history
- [F1 reaction test]({SITE}/f1-reaction-test/): the five-light start, playable in the browser, with a top 20 leaderboard
- [The journey of data]({SITE}/learn-f1/data-journey/): interactive 3D explainer of how F1 data travels from car sensors to garages, race control, Biggin Hill, the cloud and broadcasters, with sources
- Race pages: {SITE}/races/<grand-prix>-{YEAR}/ (for example {SITE}{race_url(last['rd'])})
- Race stories: {SITE}/races/<grand-prix>-{YEAR}/replay/ and /sprint-replay/: the race in words, a lap-by-lap position chart and tyre strategy

## Interactive app (JavaScript)
- [Race centre]({SITE}/race-centre): every {YEAR} session replayed on a track map with live timing, plus charts of lap times, tyres, pit stops, overtakes and telemetry, and CSV downloads
- [Season recap]({SITE}/replay): how the {YEAR} season finished, the championship table animated race by race, then every round's winner, results, highlights and replays
- [Schedule]({SITE}/schedule): the {LIVE_YEAR} calendar, round by round, with countdowns
- [F1 Circuits]({SITE}/tracks): 30 circuits in 3D, each rebuilt from a real pole lap, for example {SITE}/tracks/monza
- [Title fight]({SITE}/title-fight): championship maths
- [Race travel]({SITE}/travel): every 2027 race by budget and mood, 2027 ticket prices and a trip cost planner
- [Games]({SITE}/games/reaction-test): the F1 reaction test
- [Learn F1]({SITE}/learn): nine short interactive 3D episodes, for example {SITE}/learn/wheel (steering wheel) and {SITE}/learn/history (cars since 1950)

## Learn F1 topics
""" + "".join(f"- [{t[3]}]({SITE}/learn-f1/{t[0]}/)\n" for t in LEARN_TOPICS) + f"""
## Circuits
""" + "".join(f"- [{I['full']}]({SITE}/circuits/{sl}/): {I['city']}{f", round {I['rd']}" if I['rd'] else ""}\n" for sl, I in sorted(TI.items(), key=lambda kv: kv[1]["rd"])) + f"""
## Data (JSON, CORS enabled, free to use with a link back)
- {SITE}/api/index.json: list of endpoints
- {SITE}/api/standings.json: drivers' and constructors' standings
- {SITE}/api/calendar.json: all rounds, start times and winners
- {SITE}/api/circuits.json: circuit facts and pole-lap stats
- {SITE}/data/tracks/<slug>.json: circuit outline, height and pole-lap telemetry every 5 m (columns x, y, z in metres, t in seconds, speed km/h, gear, throttle %, brake)
- {SITE}/data/index.json and {SITE}/data/<sessionKey>.json: every session with results, laps, positions and race control

## Notes
- Unofficial and not associated with the Formula 1 companies. F1 and related marks belong to Formula One Licensing B.V.
- Contact: kmanish1996@gmail.com · Instagram: https://www.instagram.com/pitwall_f1_/
"""
    p = os.path.join(ROOT, "llms.txt")
    if not os.path.exists(p) or open(p).read() != txt: open(p, "w").write(txt)


def write_robots():
    txt = f"""# Pit Wall F1 welcomes search engines and AI assistants.
User-agent: *
Allow: /
# app/ holds the copies behind the clean URLs (/race-centre, /calendar …); crawl those URLs instead
Disallow: /app/

# AI search and assistant crawlers are welcome too
User-agent: GPTBot
User-agent: OAI-SearchBot
User-agent: ChatGPT-User
User-agent: ClaudeBot
User-agent: Claude-SearchBot
User-agent: Claude-User
User-agent: PerplexityBot
User-agent: Perplexity-User
User-agent: Google-Extended
User-agent: Applebot-Extended
User-agent: Bingbot
User-agent: DuckAssistBot
User-agent: Amazonbot
User-agent: meta-externalagent
User-agent: CCBot
Allow: /
Disallow: /app/

Sitemap: {SITE}/sitemap.xml
"""
    open(os.path.join(ROOT, "robots.txt"), "w").write(txt)


if __name__ == "__main__":
    main()
