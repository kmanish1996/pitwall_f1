#!/usr/bin/env python3
"""Draw the F1 Circuits wall (/tracks): every circuit's outline, written into index.html between the WALL markers.

Outlines and facts come from F1DB (github.com/f1db/f1db, CC BY 4.0). Each path is turned to the angle fans know from
circuit posters, fitted to one box, and run in the direction the cars go: checked against our own pole-lap telemetry
(data/tracks/*.json) where we have it, otherwise F1DB's direction field.

Usage: python3 scripts/build_circuit_wall.py path/to/f1db     (needs: pip install svgpathtools pyyaml; node)
Only needed when a circuit is added or the calendar changes. Run build_pages.py afterwards.
"""
import collections, glob, json, math, os, re, subprocess, sys

import numpy as np
import yaml
from svgpathtools import parse_path

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W, H, PAD = 240, 150, 9
# our address, name on the wall, flag, F1DB layout, turn (degrees clockwise). In 2027 calendar order, then the rest.
NOW = [("bahrain", "Bahrain", "bh", "bahrain-1", 0), ("jeddah", "Saudi Arabia", "sa", "jeddah-1", 0), ("albert-park", "Australia", "au", "melbourne-2", 315),
       ("suzuka", "Japan", "jp", "suzuka-2", 120), ("shanghai", "China", "cn", "shanghai-1", 23), ("miami", "Miami", "us", "miami-1", 177),
       ("montreal", "Canada", "ca", "montreal-6", 282), ("monaco", "Monaco", "mc", "monaco-6", 54), ("portimao", "Portugal", "pt", "portimao-1", 0),
       ("silverstone", "Great Britain", "gb", "silverstone-8", 90), ("red-bull-ring", "Austria", "at", "spielberg-3", 156), ("spa", "Belgium", "be", "spa-francorchamps-4", 261),
       ("hungaroring", "Hungary", "hu", "hungaroring-3", 51), ("monza", "Monza", "it", "monza-7", 264), ("madring", "Madrid", "es", "madring-1", 0),
       ("baku", "Azerbaijan", "az", "baku-1", 33), ("istanbul", "Turkey", "tr", "istanbul-1", 0), ("marina-bay", "Singapore", "sg", "marina-bay-4", 357),
       ("cota", "Austin", "us", "austin-1", 39), ("mexico-city", "Mexico", "mx", "mexico-city-3", 351), ("interlagos", "Brazil", "br", "interlagos-2", 267),
       ("las-vegas", "Las Vegas", "us", "las-vegas-1", 0), ("lusail", "Qatar", "qa", "lusail-1", 0), ("yas-marina", "Abu Dhabi", "ae", "yas-marina-2", 279)]
PAST = [("barcelona", "Barcelona", "es", "catalunya-6", 57), ("zandvoort", "Netherlands", "nl", "zandvoort-5", 0), ("sepang", "Malaysia", "my", "sepang-1", 0),
        ("imola", "Imola", "it", "imola-3", 0), ("paul-ricard", "France", "fr", "paul-ricard-3", 144), ("sochi", "Russia", "ru", "sirius-1", 342)]
PLACE = {"bahrain": "Sakhir", "jeddah": "Jeddah", "portimao": "Portimão", "istanbul": "Istanbul", "imola": "Imola", "paul-ricard": "Le Castellet", "sochi": "Sochi", "barcelona": "Barcelona", "zandvoort": "Zandvoort", "sepang": "Sepang"}
FULL = {"istanbul": "Istanbul Park", "sochi": "Sochi Autodrom", "imola": "Autodromo Enzo e Dino Ferrari",
        "zandvoort": "Circuit Zandvoort", "sepang": "Sepang International Circuit"}  # without the sponsor in front
load = lambda f: yaml.load(open(f, encoding="utf-8"), Loader=yaml.BaseLoader)


def telemetry_direction(slug, pts):
    """+1 if the outline already runs the way the pole lap did, -1 if it runs backwards (best fit over every angle)."""
    f = os.path.join(ROOT, "data", "tracks", f"{slug}.json")
    if not os.path.exists(f): return None
    P = np.array([[p[0], -p[1]] for p in json.load(open(f))["pts"]], float)

    def even(q, n=240):
        q = np.vstack([q, q[:1]]); s = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]; t = np.linspace(0, s[-1], n, endpoint=False)
        q = np.stack([np.interp(t, s, q[:, 0]), np.interp(t, s, q[:, 1])], 1); q = q - q.mean(0); return (q[:, 0] + 1j * q[:, 1]) / np.sqrt((q ** 2).sum())
    a, b = even(P), even(pts)
    # circular correlation of the two closed curves: its peak is the best fit over every start point and rotation
    fit = lambda x, y: np.abs(np.fft.ifft(np.fft.fft(x) * np.conj(np.fft.fft(y)))).max()
    same, back = fit(a, b), fit(a, b[::-1])
    if max(same, back) < .97: print(f"  check {slug}: outline and telemetry only match {max(same, back):.3f}")
    return 1 if same >= back else -1


def outline(base, slug, layout, turn):
    d = re.search(r'\sd="([^"]+)"', open(os.path.join(base, "src/assets/circuits/black-outline", layout + ".svg")).read()).group(1)
    p = parse_path(d).rotated(turn, 0)
    pts = np.array([[z.real, z.imag] for z in (p.point(t) for t in np.linspace(0, 1, 700, endpoint=False))])
    way = telemetry_direction(slug, pts)
    if way is None:
        x, y = pts[:, 0], pts[:, 1]; area = (x * np.roll(y, -1) - np.roll(x, -1) * y).sum()  # y points down: positive = clockwise
        want = load(os.path.join(base, "src/data/circuits", re.sub(r"-\d+$", "", layout) + ".yml"))["direction"]
        way = 1 if (area > 0) == (want == "CLOCKWISE") else -1
    if way < 0: p = p.reversed()
    x0, x1, y0, y1 = p.bbox(); k = min((W - 2 * PAD) / (x1 - x0), (H - 2 * PAD) / (y1 - y0))
    p = p.translated(-complex((x0 + x1) / 2, (y0 + y1) / 2)).scaled(k, origin=0).translated(complex(W / 2, H / 2))
    n = lambda z: f"{z.real:.1f},{z.imag:.1f}".replace(".0,", ",").removesuffix(".0")
    out = "M" + n(p[0].start)
    for s in p:
        kind = type(s).__name__
        if kind == "Line": out += f"L{n(s.end)}"
        elif kind == "CubicBezier": out += f"C{n(s.control1)} {n(s.control2)} {n(s.end)}"
        else:  # arcs and quadratic curves: four short cubics each
            for i in range(4):
                a, b = i / 4, (i + 1) / 4
                out += f"C{n(s.point(a) + s.derivative(a) / 12)} {n(s.point(b) - s.derivative(b) / 12)} {n(s.point(b))}"
    return out + "Z"


def main():
    if len(sys.argv) != 2: raise SystemExit(__doc__)
    base = sys.argv[1]; ip = os.path.join(ROOT, "index.html"); src = open(ip, encoding="utf-8").read()
    N = {r["rd"]: r for r in json.load(open(os.path.join(ROOT, "data", "season-2027.json"), encoding="utf-8"))["rounds"]}
    block = src[src.index("const TRACK_INFO="):src.index("const TRACK_SOURCES")]
    info = {m[0]: m[1:] for m in re.findall(r'"([\w-]+)":\{name:"[^"]+",full:"([^"]+)".*?length:([\d.]+),turns:(\d+)', block)}
    js = src[src.index("const FLAG=(()=>{"):src.index("const NAT_FLAG=")]
    codes = sorted({c[2] for c in NOW + PAST})
    flags = json.loads(subprocess.run(["node", "-e", js + f";console.log(JSON.stringify(Object.fromEntries({json.dumps(codes)}.map(c=>[c,FLAG(c,24)]))))"], capture_output=True, text=True, check=True).stdout)
    if not all(flags.values()): raise SystemExit("missing flag: " + ", ".join(c for c in codes if not flags[c]))

    # results at the circuits that aren't on both calendars in index.html (last season's and the live one): the season on show may not cover them
    cal = [set(v.values()) for v in map(json.loads, (re.search(r'const PREV=.*?"TRACK":(\{.*?\})', src).group(1), re.search(r"const TRACK=(\{.*?\});", src).group(1)))]
    this_year = cal[0] & cal[1]
    layout_of = {c[0]: c[3] for c in NOW + PAST}; laps = collections.defaultdict(list)
    need = {c[3].rsplit("-", 1)[0]: c[0] for c in NOW + PAST if c[0] not in this_year}; wins = collections.defaultdict(list)
    for d in sorted(glob.glob(os.path.join(base, "src/data/seasons/*/races/*"))):
        rf = os.path.join(d, "race-results.yml")
        if not os.path.exists(rf): continue
        m = load(os.path.join(d, "race.yml"))
        if m["circuitId"] not in need: continue
        w = next((r for r in load(rf) or [] if r["position"] == "1"), None)
        slug, ff = need[m["circuitId"]], os.path.join(d, "fastest-laps.yml")
        if os.path.exists(ff) and m["circuitLayoutId"] == layout_of[slug]:  # race lap record on the layout in use
            for x in load(ff) or []:
                if x.get("time"):
                    mi, se = x["time"].split(":")
                    laps[slug].append((int(mi) * 60 + float(se), x["time"], x["driverId"], x["constructorId"], int(re.search(r"seasons/(\d+)", d).group(1)), float(m["courseLength"])))
        if w: wins[slug].append((int(re.search(r"seasons/(\d+)", d).group(1)), w["driverId"], m))
    # Bahrain's Turn 4 was rebuilt after 2004, so its record counts from 2005; F1DB files both under one layout
    recs = {k: min(x for x in v if abs(x[5] - float(wins[k][-1][2]["courseLength"])) < .003 and x[4] >= {"bahrain": 2005}.get(k, 0)) for k, v in laps.items()}
    person = lambda i: load(os.path.join(base, "src/data/drivers", i + ".yml"))["name"]
    facts = {}
    for cid, slug in need.items():
        c = load(os.path.join(base, "src/data/circuits", cid + ".yml")); w = wins[slug]; last = w[-1]
        cnt = collections.Counter(x[1] for x in w); top = max(cnt.values()); names = [person(i) for i, k in cnt.items() if k == top]
        rd = next((i + 1 for i, x in enumerate(NOW) if x[0] == slug), 0)
        facts[slug] = {"full": FULL.get(slug, c["fullName"]), "place": PLACE[slug], "length": f'{float(last[2]["courseLength"]):.3f}', "turns": int(last[2]["turns"]), "laps": int(last[2]["laps"]),
                       "dir": "Clockwise" if c["direction"] == "CLOCKWISE" else "Anti-clockwise", "first": w[0][0], "races": len(w), "last": [last[0], person(last[1])], "most": [", ".join(names), top], "rd": rd,
                       "rec": [recs[slug][1], person(recs[slug][2]), load(os.path.join(base, "src/data/constructors", recs[slug][3] + ".yml"))["name"], recs[slug][4]],
                       **({"weekend": [N[rd]["from"], N[rd]["race"]], "gp": N[rd]["gp"], "page": N[rd]["page"]} if rd else {})}

    shapes = {}

    def card(i, c):
        slug, name, flag, layout, turn = c
        full, km, turns = info.get(slug) or (facts[slug]["full"], facts[slug]["length"], facts[slug]["turns"])
        d = shapes[slug] = outline(base, slug, layout, turn)
        return (f'<a class="cw" href="/tracks/{slug}" style="--i:{i % 4};--lap:{float(km) * 1.25:.1f}s" aria-label="{name}: {full}"><svg viewBox="0 0 {W} {H}" aria-hidden="true"><defs><path id="cw-{slug}" pathLength="1000" d="{d}"/></defs>'
                f'<use href="#cw-{slug}" class="cw-b"/><use href="#cw-{slug}" class="cw-t"/><use href="#cw-{slug}" class="cw-h"/></svg>'
                f'<span class="cw-n">{flags[flag]}<b>{name}</b></span><small>{full}<br>{float(km):.3f} km · {turns} corners</small></a>')
    html = (f'<h3 class="cw-g">2027 calendar <small>{len(NOW)} circuits, in race order</small></h3>\n      <div class="cw-grid">' + "\n".join(card(i, c) for i, c in enumerate(NOW)) + "</div>\n"
            f'      <h3 class="cw-g">Not on the 2027 calendar <small>{len(PAST)} circuits F1 raced on recently</small></h3>\n      <div class="cw-grid">' + "\n".join(card(i, c) for i, c in enumerate(PAST)) + "</div>\n"
            f'      <script type="application/json" id="wallData">{json.dumps(facts, ensure_ascii=False, separators=(",", ":"))}</script>\n')
    a, b = "<!-- WALL:START (scripts/build_circuit_wall.py) -->\n", "      <!-- WALL:END -->"
    i, j = src.index(a) + len(a), src.index(b)
    open(ip, "w", encoding="utf-8").write(src[:i] + "      " + html + src[j:])
    # the same shapes for the race pages (path) and their share images (points)
    json.dump({k: {"d": d, "pts": [[round(z.real, 1), round(z.imag, 1)] for z in (parse_path(d).point(t / 240) for t in range(240))]} for k, d in shapes.items()},
              open(os.path.join(ROOT, "data", "outlines.json"), "w"), separators=(",", ":"))
    print(f"Wall: {len(NOW)} + {len(PAST)} circuits, {len(html) // 1024} KB; facts pages for {', '.join(facts)}")


if __name__ == "__main__":
    main()
