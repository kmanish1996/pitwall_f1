#!/usr/bin/env python3
"""Make the 1200x630 share images (Open Graph) for each section of the site.

Run from the repo root when a section is added or renamed:  python3 scripts/make_og.py
Needs Python Playwright with Chromium. Writes assets/og/<key>.jpg; build_pages.py picks them up.
Images avoid numbers that change week to week, so they don't go stale.
"""
import base64, os, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CARDS = {
    "learn": ("Learn F1", "Formula 1 explained for beginners", "🏎️", "#E10600"),
    "learn-about": ("What is Formula 1?", "The fastest sport on Earth, explained", "🏁", "#E10600"),
    "learn-weekend": ("F1 race weekend explained", "Practice · Qualifying · Sprint · Race · Points", "🗓️", "#B54BE8"),
    "learn-trophies": ("F1 trophies & championships", "Drivers' and Constructors' titles explained", "🏆", "#E9C46A"),
    "learn-track": ("F1 terms explained", "Apex · Kerbs · Chicanes · VSC · Flags", "🚩", "#FFC93C"),
    "learn-tyres": ("F1 tyres explained", "Soft · Medium · Hard · Inters · Wets", "🛞", "#E10600"),
    "learn-wheel": ("F1 steering wheel buttons", "What every button, dial and paddle does", "🎮", "#3C8DFF"),
    "learn-tech": ("2026 F1 tech explained", "Active aero · Overtake mode · ERS", "⚙️", "#2FD480"),
    "learn-people": ("Who's who in F1", "Drivers · Engineers · Pit crews · Marshals", "👥", "#00D7B6"),
    "next-race": ("Next F1 race", "Date, start time and weekend schedule", "⏱️", "#E10600"),
    "stats": ("F1 2026 stats", "Wins · Podiums · Poles · Fastest laps", "📈", "#00D7B6"),
    "results": ("F1 2026 results", "Every winner, podium and pole", "🥇", "#E9C46A"),
    "speed": ("How fast is an F1 car?", "Top speeds at every 2026 track", "💨", "#3C8DFF"),
    "circuits": ("Every F1 circuit in 3D", "Maps, facts and pole-lap telemetry", "🗺️", "#2FD480"),
    "reaction": ("F1 reaction test", "Can you beat Bottas's 0.201s?", "🔴", "#E10600"),
    "quali": ("F1 qualifying game", "Three laps. 22 drivers to beat.", "🎮", "#B54BE8"),
    "standings": ("F1 2026 standings", "Drivers' and constructors' championship", "📊", "#00D7B6"),
    "calendar": ("F1 2026 calendar", "Every Grand Prix, date and result", "📅", "#FFC93C"),
    "champions": ("Every F1 world champion", "From 1950 to today", "🏆", "#E9C46A"),
    "drivers": ("F1 drivers 2026", "Every driver, number, team and points", "🧑‍🚀", "#3C8DFF"),
    "teams": ("F1 teams 2026", "Every team, its drivers and results", "🏭", "#F47600"),
}
# the ones with a year on them, for the seasons after 2026 (og_image in build_pages.py picks <key>-<year>.jpg)
for _y in range(2027, 2029):
    for _k in ("stats", "results", "standings", "calendar", "drivers", "teams"): CARDS[f"{_k}-{_y}"] = (CARDS[_k][0].replace("2026", str(_y)), *CARDS[_k][1:])
_b = lambda *p: base64.b64encode(open(os.path.join(ROOT, *p), "rb").read()).decode()
LOGO = "data:image/svg+xml;base64," + _b("favicon.svg")
FONTS = "".join("@font-face{font-family:'%s';font-weight:%s;src:url(data:font/ttf;base64,%s)}" % (f, w, _b("scripts", "fonts", n + ".ttf")) for f, w, n in (
    ("Saira Condensed", 700, "SairaCondensed-Bold"), ("Saira Condensed", 800, "SairaCondensed-ExtraBold"), ("Barlow", 500, "Barlow-Medium"), ("Barlow", 600, "Barlow-SemiBold")))
# the picture for the home page and anything without its own
HOME = """<html><head><style>{fonts}
*{{box-sizing:border-box}}body{{margin:0;width:1200px;height:630px;background:#0A0C11;color:#F1F3F7;position:relative;overflow:hidden;font-family:'Saira Condensed'}}
.bg{{position:absolute;inset:0;background:radial-gradient(circle at 84% 50%,rgba(225,6,0,.42),transparent 52%),repeating-linear-gradient(105deg,transparent 0 58px,rgba(255,255,255,.028) 58px 60px)}}
i{{position:absolute;right:70px;top:135px;width:360px;height:360px;background:url({logo}) center/contain no-repeat}}
h1{{position:absolute;left:70px;top:92px;margin:0;font:italic 800 158px/.88 'Saira Condensed';text-transform:uppercase}}h1 b{{color:#E10600;font-weight:800}}
p{{position:absolute;left:74px;top:392px;margin:0;font:600 35px/1.35 Barlow;color:#C3CAD8;width:640px}}
u{{position:absolute;left:74px;bottom:58px;font:600 38px Barlow;text-decoration:none}}u b{{color:#FF2A1C;font-weight:600}}
</style></head><body><div class="bg"></div><i></i><h1>Pit Wall<br><b>F1</b></h1><p>The unofficial F1 fan hub: news, standings, 3D circuits and race travel.</p><u>pitwallf1<b>.in</b></u></body></html>"""
TPL = """<html><head><style>{fonts}
*{{box-sizing:border-box}}body{{margin:0;width:1200px;height:630px;background:#0A0C11;color:#F1F3F7;font-family:'Saira Condensed','Arial Narrow',sans-serif;position:relative;overflow:hidden}}
.bg{{position:absolute;inset:0;background:radial-gradient(circle at 82% 50%,{c}55,transparent 46%),repeating-linear-gradient(105deg,transparent 0 58px,rgba(255,255,255,.025) 58px 60px)}}
.bar{{position:absolute;left:0;top:0;bottom:0;width:14px;background:{c}}}
.brand{{position:absolute;left:70px;top:48px;display:flex;align-items:center;gap:16px;font-weight:800;font-style:italic;font-size:46px;text-transform:uppercase}}
.brand i{{width:56px;height:56px;background:url({logo}) center/contain no-repeat}}
.brand b{{color:#E10600}}
h1{{position:absolute;left:70px;top:180px;width:760px;margin:0;font-size:104px;line-height:.92;font-style:italic;font-weight:800;text-transform:uppercase}}
p{{position:absolute;left:72px;top:0;width:760px;margin:0;font-family:Barlow,sans-serif;font-weight:500;font-size:34px;color:#B9C0CF}}
.emo{{position:absolute;right:90px;top:150px;font-family:'Noto Color Emoji';font-size:230px;filter:drop-shadow(0 20px 40px rgba(0,0,0,.6))}}
.url{{position:absolute;left:72px;bottom:52px;font-family:Barlow,sans-serif;font-weight:600;font-size:34px}}.url span{{color:#E10600}}
.tag{{position:absolute;right:70px;bottom:52px;font-family:Barlow,sans-serif;font-weight:500;font-size:22px;color:#8C94A6}}
</style></head><body><div class="bg"></div><div class="bar"></div>
<div class="brand"><i></i>Pit Wall <b>F1</b></div><h1>{t}</h1><p>{s}</p><div class="emo">{emo}</div>
<div class="url">pitwallf1<span>.in</span></div><div class="tag">The unofficial Formula 1 fan hub</div>
<script>var h=document.querySelector("h1");document.querySelector("p").style.top=(h.offsetTop+h.offsetHeight+22)+"px"</script></body></html>"""


def main():
    out = os.path.join(ROOT, "assets", "og"); os.makedirs(out, exist_ok=True)
    with sync_playwright() as pw:
        b = pw.chromium.launch(); pg = b.new_page(viewport={"width": 1200, "height": 630})
        only = sys.argv[1:]  # names, to make just some of them
        for key, (t, s, emo, c) in CARDS.items():
            if only and key not in only: continue
            pg.set_content(TPL.format(fonts=FONTS, logo=LOGO, t=t, s=s, emo=emo, c=c))
            pg.wait_for_timeout(150)
            pg.screenshot(path=os.path.join(out, f"{key}.jpg"), type="jpeg", quality=84)
        if only: return
        pg.set_content(HOME.format(fonts=FONTS, logo=LOGO)); pg.wait_for_timeout(200)
        pg.screenshot(path=os.path.join(ROOT, "assets", "og-image.png"))
        b.close()
    print(f"{len(CARDS)} share images in assets/og/")


if __name__ == "__main__":
    main()
