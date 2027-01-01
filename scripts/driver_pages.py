"""The Drivers section: /drivers/ (every driver, by standings or by team) and each driver's page of charts.

build_pages.py calls index_body() and driver_body(). Everything is written into the page, so it reads without JavaScript;
assets/drivers/drivers.js adds the tooltips, the Grands Prix / sprints switch and the share card.
Pictures: assets/drivers/<code>.webp (moving, 420 px), <code>-m.webp (moving, 240 px), <code>-s.webp (still, 840 px).
"""
import html, json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
e = lambda s: html.escape(str(s), quote=True)
pl = lambda n, w, many=None: f"{n} {w if n == 1 else many or w + 's'}"
nth = lambda n: f"{n}{'th' if 10 <= n % 100 <= 20 else {1: 'st', 2: 'nd', 3: 'rd'}.get(n % 10, 'th')}"
fmt = lambda v: str(int(v)) if float(v).is_integer() else f"{v:.1f}"
SHARE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4m0 0L7.500 8.500M12 4l4.500 4.500M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></svg>'


def pic(code, size, alt="", eager=False):
    """The waving driver; people who turn motion off get the still."""
    c = code.lower(); n = "-m" if size <= 240 else ""
    if not os.path.exists(os.path.join(ROOT, "assets", "drivers", c + "-s.webp")): return ""
    return (f'<picture><source media="(prefers-reduced-motion: reduce)" srcset="/assets/drivers/{c}-s.webp"><img src="/assets/drivers/{c}{n}.webp" alt="{e(alt)}" width="{size}" height="{size}" '
            + ('fetchpriority="high"' if eager else 'loading="lazy"') + ' decoding="async"></picture>')


def laps_led(d):
    """{code: laps led} for one race, from the lap times. The last lap belongs to the winner."""
    nm = {str(x["n"]): x["c"] for x in d["drivers"]}; total = max((x[2] for x in d["result"] if isinstance(x[2], int)), default=0); at = {}
    for n, laps in (d.get("laps") or {}).items():
        starts = {l[0]: l[1] for l in laps}
        for l in laps:
            end = l[1] + l[2] if l[2] and l[1] is not None else starts.get(l[0] + 1)
            if end and l[0] <= total: at.setdefault(l[0], []).append((end, n))
    out = {}
    for lap, x in at.items():
        c = nm.get(str(d["result"][0][1]) if lap == total else min(x)[1])
        out[c] = out.get(c, 0) + 1
    return out, total


def collect(A, RACES, done, sess, sdata, finish, gp_long, race_url, pole_at):
    """Every driver's season, round by round."""
    R = RACES[:done]; led = {}
    out = {"rounds": [{"rd": r["rd"], "s": r["short"], "n": gp_long(r), "u": race_url(r["rd"]), "sp": "Sprint" in sess.get(r["rd"], {})} for r in R], "d": {}}
    for d in A["DRIVERS"]: out["d"][d["code"]] = {k: [None] * done for k in ("r", "s", "q", "pr", "ps", "led", "sled")}
    try: grid = json.load(open(os.path.join(ROOT, "data", "history.json"), encoding="utf-8")).get("grid") or {}
    except (OSError, ValueError): grid = {}
    out["cols"] = len(RACES)  # room in the charts for the whole season, so two races don't fill the width
    out["laps"] = [0] * done; out["slaps"] = [0] * done
    for i, r in enumerate(R):
        for kind, res, pts, ld, tot in (("Race", "r", "pr", "led", "laps"), ("Sprint", "s", "ps", "sled", "slaps")):
            sk = sess.get(r["rd"], {}).get(kind)
            if not sk: continue
            d = sdata(sk); nm = {x["n"]: x["c"] for x in d["drivers"]}; L, out[tot][i] = laps_led(d)
            for x in d["result"]:
                v = out["d"].get(nm.get(x[1]))
                if v is None: continue
                v[res][i] = x[4] or x[0]; v[pts][i] = x[5] or 0; v[ld][i] = L.get(nm[x[1]], 0)
        g = (grid.get("rounds", {}) if grid.get("y") == A["YEAR"] else A.get("GRID") or {}).get(str(r["rd"]), {})
        P = pole_at(r["rd"])
        for c, v in out["d"].items():
            q = finish(r["rd"], c, "Qualifying")
            v["q"][i] = g.get(c) or (q if isinstance(q, int) else None)
            if P == c: v["q"][i] = 1
    for c, v in out["d"].items():
        won = lambda k, n: sum(1 for x in v[k] if isinstance(x, int) and x <= n)
        v["w"], v["sw"], v["pod"], v["spod"] = won("r", 1), won("s", 1), won("r", 3), won("s", 3)
        v["pol"] = sum(1 for x in v["q"] if x == 1); v["st"] = sum(1 for x in v["r"] if x is not None and x != "DNS")
        v["P"] = sum(x or 0 for x in v["pr"]); v["SP"] = sum(x or 0 for x in v["ps"])
        f = [x for x in v["r"] if isinstance(x, int)]; g = [x for x, y in zip(v["q"], v["r"]) if isinstance(x, int) and y is not None]
        v["avg"] = sum(f) / len(f) if f else None; v["avgq"] = sum(g) / len(g) if g else None; v["best"] = min(f) if f else None
    return out


# ------------------------------------------------------------------ /drivers/
def cards_json(A, S, D, tc, dslug, nations, year, over):
    """data/driver-cards.json: what the share card needs, for every driver."""
    vids = lambda c: os.path.exists(os.path.join(ROOT, "assets", "drivers", "video", f"{c.lower()}-{year}.mp4"))
    return {"year": year, "over": over, "drivers": {d["code"]: {"f": d["first"], "l": d["last"], "no": d["no"], "t": d["team"].replace(" F1 Team", ""), "c": tc(d["team"]), "nat": nations.get(d["nat"], d["nat"]),
            "pos": i, "pts": d["pts"], "w": S["d"][d["code"]]["w"], "sw": S["d"][d["code"]]["sw"], "pod": S["d"][d["code"]]["pod"], "pol": S["d"][d["code"]]["pol"], "best": S["d"][d["code"]]["best"], "st": S["d"][d["code"]]["st"], "pf": sum(1 for x in S["d"][d["code"]]["pr"] if x), "slug": dslug[d["code"]], "vid": vids(d["code"]),
            "p": [None if a is None and b is None else (a or 0) + (b or 0) for a, b in zip(S["d"][d["code"]]["pr"], S["d"][d["code"]]["ps"])]} for i, d in enumerate(D, 1)}}


def spark(v, n):
    t = [None if a is None and b is None else (a or 0) + (b or 0) for a, b in zip(v["pr"], v["ps"])]; mx = 33
    return '<span class="dk-sp" aria-hidden="true">' + "".join(f'<i style="height:{max(6, (x or 0) / mx * 100):.0f}%"{" class=z" if not x else ""}></i>' for x in t) + '<i style="visibility:hidden"></i>' * (n - len(t)) + "</span>"


def index_body(A, S, D, C, tc, dslug, tslug, car_pic, year, over):
    n = len(S["rounds"])
    def card(i, d):
        v = S["d"][d["code"]]; full = f'{d["first"]} {d["last"]}'
        line = " · ".join([pl(v["w"], "win")] * (v["w"] > 0) + [pl(v["pod"], "podium")] * (v["pod"] > 0) + [pl(v["pol"], "pole")] * (v["pol"] > 0)) or (f'Best finish {nth(v["best"])}' if v["best"] else pl(v["st"], "start"))
        return (f'<li class="dk" data-team="{e(tslug[d["team"]])}" style="--t:{tc(d["team"])}"><a href="/drivers/{dslug[d["code"]]}/"><span class="dk-no" aria-hidden="true">{d["no"]}</span>'
                f'<span class="dk-pos">{"<em>Champion</em>" if over and i == 1 else ""}P{i}</span><span class="dk-pic">{pic(d["code"], 200, "", i <= 3)}</span>'
                f'<span class="dk-tx"><b{' class="lg"' if len(d["last"]) > 9 else ""}><small>{e(d["first"])}</small> {e(d["last"])}</b><span class="dk-tm">{e(d["team"].replace(" F1 Team", ""))}</span><span class="dk-ln">{" · ".join(f"<span>{x}</span>" for x in line.split(" · "))}</span></span>'
                f'<span class="dk-pt"><b>{d["pts"]}</b> points</span>{spark(v, S["cols"])}</a>'
                + (f'<button type="button" class="dk-sh" data-share="{d["code"]}" aria-label="Share or save {e(full)}\'s card">{SHARE}</button>' if pic(d["code"], 240) else "") + "</li>")
    cards = "".join(card(i, d) for i, d in enumerate(D, 1))
    teams = "".join(f'<section class="dk-team" data-team="{e(tslug[t])}" style="--t:{tc(t)}" hidden><header><span class="dk-tp">P{i}</span><h2><a href="/teams/{tslug[t]}/">{e(t.replace(" F1 Team", ""))}</a></h2><span class="dk-tpt"><b>{p}</b> points</span>{car_pic(t)}</header><ol class="dk-g"></ol></section>' for i, (t, p) in enumerate(C, 1))
    return f"""<div class="dk-h"><div><h1>F1 drivers {year}</h1><p class="sub">{len(D)} drivers raced in {year}. Tap one for every chart of the season, or share their card.</p></div>
<div class="dv-seg" role="group" aria-label="Show drivers"><button type="button" data-by="standings" aria-pressed="true">By standings</button><button type="button" data-by="teams" aria-pressed="false">By team</button></div></div>
<ol class="dk-g" id="dkAll">{cards}</ol><div id="dkTeams" hidden>{teams}</div>"""


# ------------------------------------------------------------------ /drivers/<name>/
OUT = {"DNF": "Did not finish", "DNS": "Did not start", "DSQ": "Disqualified"}
word = lambda x: "Did not race" if x is None else OUT.get(x, nth(x) if isinstance(x, int) else str(x))


def bars(S, v, rval, sval, tip, mx, avg=None):
    """One bar a round: the Grand Prix solid, the sprint outlined on top."""
    out = []
    for i, r in enumerate(S["rounds"]):
        a, b, res = rval(i), sval(i), v["r"][i]
        cls = " x" if isinstance(res, str) and not a else ""
        out.append(f'<span class="b{cls}" tabindex="-1" data-t="{e(r["n"])}|{e(tip(i))}">' + (f'<i class="bs" style="height:{b / mx * 100:.1f}%"></i>' if b else "") + (f'<i class="br" style="height:{a / mx * 100:.1f}%"></i>' if a else '<i class="b0"></i>') + "</span>")
    line = f'<u style="bottom:{avg / mx * 100:.1f}%"></u>' if avg else ""
    return f'<div class="bars" style="--n:{S["cols"]}" aria-hidden="true">{line}{"".join(out)}</div>'


def driver_body(A, S, D, C, d, pos, tm, h2h, tc, dslug, tslug, nations, year, over, career, H, lead, table):
    code = d["code"]; v = S["d"][code]; full = f'{d["first"]} {d["last"]}'; R = S["rounds"]; n = len(R); leader = D[0]; T = lambda x: x.replace(" F1 Team", "")
    sprints = any(x is not None for x in v["s"])
    share = f'<button type="button" class="dv-share" data-share="{code}">{SHARE}Share or save</button>' if pic(code, 240) else ""  # the card needs his picture
    num = lambda a, b: f'<b class="va">{fmt(a + b)}</b><b class="vr">{fmt(a)}</b><b class="vs">{fmt(b)}</b>'
    def tip(i, what=""):
        t = []
        if v["r"][i] is not None: t.append(("Race: " if R[i]["sp"] else "") + word(v["r"][i]) + (f', {pl(v["pr"][i], "point")}' if v["pr"][i] else ""))
        if v["s"][i] is not None: t.append("Sprint: " + word(v["s"][i]) + (f', {pl(v["ps"][i], "point")}' if v["ps"][i] else ""))
        return " · ".join(t) or "Did not race"
    is_ = lambda k, lim: (lambda i: 1 if isinstance(v[k][i], int) and v[k][i] <= lim else 0)
    key = '<p class="key"><span class="k r">Race</span>' + ('<span class="k s">Sprint</span>' if sprints else "") + ('<span class="k x">Did not finish</span>' if any(isinstance(x, str) for x in v["r"]) else "") + "</p>"
    half = lambda f: (lambda i: .42 if f(i) else 0)
    top = max([1] + [(a or 0) + (b or 0) for a, b in zip(v["pr"], v["ps"])]); avg = (v["P"] + v["SP"]) / max(1, v["st"])
    def two(k):  # wins and podiums: solid for the race, short outlined box for the sprint
        lim = 1 if k == "w" else 3; a, b = is_("r", lim), half(is_("s", lim))
        return bars(S, v, a, b, tip, 1.42 if any(b(i) and a(i) for i in range(n)) else 1)
    W_, P_, T_ = v["w"] + v["sw"], v["pod"] + v["spod"], v["P"] + v["SP"]; secs, none = [], []   # a chart only for what he has; the rest in one line
    def add(ok, name, html): (secs if ok else none).append(html if ok else name)
    add(W_, "wins", f'<section class="cd"><h3>Wins</h3><div class="big">{num(v["w"], v["sw"])}</div>{two("w")}{key}</section>')
    add(P_, "podiums", f'<section class="cd"><h3>Podiums</h3><div class="big">{num(v["pod"], v["spod"])}</div>{two("p")}{key}</section>')
    add(T_, "points", f'<section class="cd"><h3>Points</h3><div class="big">{num(v["P"], v["SP"])}<small>{avg:.1f} a weekend</small></div>{bars(S, v, lambda i: v["pr"][i] or 0, lambda i: v["ps"][i] or 0, tip, top, avg)}{key}</section>')
    add(v["pol"], "pole positions", f'''<section class="cd nos"><h3>Pole positions</h3><div class="big"><b>{v["pol"]}</b></div>{bars(S, v, lambda i: 1 if v["q"][i] == 1 else 0, lambda i: 0, lambda i: f"Started {nth(v['q'][i])}" if isinstance(v["q"][i], int) else ("Started from the pit lane or back" if v["r"][i] is not None else "Did not race"), 1)}<p class="key"><span class="k r">Pole</span></p></section>''')
    if none == ["wins", "podiums", "points", "pole positions"]: none = none[:3]
    stat = (f'<div class="dv-stats">{"".join(secs)}</div>' if secs else "") + (f'<p class="dv-none">No {", ".join(none[:-1]) + " or " if len(none) > 1 else ""}{none[-1]} in {year}.</p>' if none else "")
    # facts
    tpts = next((p for t, p in C if t == d["team"]), 0) or 0; share = d["pts"] / tpts * 100 if tpts else 0
    gap = (f'<b>{leader["pts"] - D[1]["pts"]}</b> points', f'ahead of {e(D[1]["last"])} in second') if pos == 1 else (f'<b>{leader["pts"] - d["pts"]}</b> points', f'behind {"champion" if over else "leader"} {e(leader["last"])}')
    facts = [("Won the title by" if pos == 1 and over else "Lead" if pos == 1 else "Gap to the top", *gap)]
    if tpts: facts.append((f"Share of {e(T(d['team']))}'s points", f'<b>{share:.0f}%</b>', f'{d["pts"]} of {tpts}<span class="mt" style="--v:{share:.1f}%"></span>'))
    if v["avg"]: facts.append(("Average finish", f'<b>{v["avg"]:.1f}</b>', f'started {v["avgq"]:.1f} on average' if v["avgq"] else "when he reached the flag"))
    dn = sum(isinstance(x, str) for x in v["r"]); facts.append(("Reached the finish", f'<b>{v["st"] - sum(x == "DNF" for x in v["r"])}</b> of {v["st"]}', ("no retirements all season" if S["cols"] == n else "no retirements so far") if not dn else pl(sum(x == "DNF" for x in v["r"]), "retirement")))
    facts = '<div class="dv-facts">' + "".join(f'<section class="cd"><h3>{a}</h3><p class="fv">{b}</p><p class="fs">{c}</p></section>' for a, b, c in facts) + "</div>"
    # start to finish
    mxp = 22; y = lambda p: (p - 1) / (mxp - 1) * 100; cols = []; up = dnw = 0
    for i, r in enumerate(R):
        g, f = v["q"][i], v["r"][i]
        if f is None: cols.append(f'<span class="gf no" data-t="{e(r["n"])}|Did not race"><em>{r["s"]}</em></span>'); continue
        fi = isinstance(f, int); gi = isinstance(g, int); t = (f"Started {nth(g)}, " if gi else "") + (f"finished {nth(f)}" if fi else word(f).lower()); c = ""
        if fi and gi:
            c = " up" if f < g else " dn" if f > g else " eq"; up += max(0, g - f); dnw += max(0, f - g)
            if f != g: t += f' ({"gained" if f < g else "lost"} {abs(f - g)})'
        inner = (f'<i class="ln" style="top:{y(min(g, f)):.1f}%;height:{abs(y(g) - y(f)):.1f}%"></i>' if fi and gi and f != g else "") + (f'<i class="g" style="top:{y(g):.1f}%"></i>' if gi else "") + (f'<i class="f" style="top:{y(f):.1f}%"><b>{f}</b></i>' if fi else '<i class="out">×</i>')
        cols.append(f'<span class="gf{c}" data-t="{e(r["n"])}|{e(t[0].upper() + t[1:])}"><span class="in">{inner}</span><em>{r["s"]}</em></span>')
    sf = f"""<section class="cd wide"><h3>From the grid to the flag</h3><p class="fs">Where he started and finished every Grand Prix. {f"He made up {pl(up, 'place')} and lost {dnw} {'over the season' if S['cols'] == n else 'so far'}." if up or dnw else ""}</p>
<div class="scr" tabindex="0" role="img" aria-label="Start and finish places at every Grand Prix. The table below has the same numbers."><div class="gfs" style="--n:{S["cols"]}"><div class="ax" aria-hidden="true"><i style="top:0">1</i><i style="top:{y(5):.1f}%">5</i><i style="top:{y(10):.1f}%">10</i><i style="top:{y(15):.1f}%">15</i><i style="top:{y(20):.1f}%">20</i></div>{"".join(cols)}</div></div>
<p class="key"><span class="k st">Start</span><span class="k up">Gained places</span><span class="k dn">Lost places</span><span class="k x2">× Did not finish</span></p></section>"""
    # running total
    def run(c): t, o = 0, []; w = S["d"][c]; [o.append(t := t + (w["pr"][i] or 0) + (w["ps"][i] or 0)) for i in range(n)]; return o
    who = [(code, tc(d["team"]), "me")]; rival = (D[1] if pos == 1 else leader)
    if rival["code"] != (tm or {}).get("code"): who.append((rival["code"], tc(rival["team"]) if rival["team"] != d["team"] else "var(--muted)", "o"))
    if tm: who.append((tm["code"], "var(--muted)", "o t"))
    tot = {c: run(c) for c, _, _ in who}; mx = max(max(t) for t in tot.values()) or 1; X = lambda i: (i + 1) / n * 100
    lines = "".join(f'<polyline class="{k}" style="stroke:{col}" points="0,100 ' + " ".join(f"{X(i):.2f},{100 - t / mx * 100:.2f}" for i, t in enumerate(tot[c])) + '"/>' for c, col, k in reversed(who))
    nm = {x["code"]: x["last"] for x in D}; ends = sorted(((100 - tot[c][-1] / mx * 100, c, col, k) for c, col, k in who)); last = -99; lab = ""
    for yy, c, col, k in ends: yy = max(yy, last + 9); last = yy; lab += f'<span class="{k}" style="top:{yy:.1f}%;--c:{col}">{e(nm[c])} <b>{fmt(tot[c][-1])}</b></span>'
    hover = "".join(f'<span class="hv" style="left:{X(i) - 100 / n / 2:.2f}%;width:{min(100 / n, 100.01 - X(i) + 100 / n / 2):.2f}%" data-t="After the {e(r["n"])}|{e(" · ".join(f"{nm[c]} {fmt(tot[c][i])}" for c, _, _ in who))}"></span>' for i, r in enumerate(R))
    race = f"""<section class="cd wide"><h3>The points race</h3><p class="fs">Points added up after every weekend{f", next to {'his closest rival' if pos == 1 else 'the ' + ('champion' if over else 'leader')}{' and his teammate' if len(who) > 2 else ''}" if len(who) > 1 and rival["code"] != (tm or {}).get("code") else ", next to his teammate" if tm else ""}.</p>
<div class="run" role="img" aria-label="{e("; ".join(f"{nm[c]} {fmt(tot[c][-1])} points" for c, _, _ in who))}"><div class="pl"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{lines}</svg>{hover}</div><div class="lb">{lab}</div><div class="xr" aria-hidden="true">{"".join(f"<span>{R[i][chr(115)]}</span>" for i in dict.fromkeys((0, n // 2, n - 1)))}</div></div></section>"""
    # finishing places
    cnt = {}
    for x in v["r"]:
        if isinstance(x, int): cnt[x] = cnt.get(x, 0) + 1
    out_n = sum(isinstance(x, str) for x in v["r"]); hi = max(list(cnt.values()) + [out_n, 1]); far = max([10] + list(cnt))
    dist = "".join(f'<span class="{"p" if p <= 3 else "q" if p <= 10 else ""}{" z" if p not in cnt else ""}"><b>{cnt.get(p, "")}</b><i style="height:{cnt.get(p, 0) / hi * 100:.0f}%"></i><em>{p}</em></span>' for p in range(1, far + 1)) + (f'<span class="o"><b>{out_n}</b><i style="height:{out_n / hi * 100:.0f}%"></i><em>Out</em></span>' if out_n else "")
    com = max(cnt, key=lambda p: (cnt[p], -p)) if cnt else None
    fin = f"""<section class="cd"><h3>Where he finished</h3><p class="fs">{f"Most often {nth(com)}, {cnt[com]} times." if com and cnt[com] > 1 else "How many times he finished in each place."}</p><div class="dst" role="img" aria-label="{e(", ".join(f"{nth(p)}: {c}" for p, c in sorted(cnt.items())) or "No finishes")}">{dist}</div></section>"""
    # laps led
    L = sum(x or 0 for x in v["led"]); LS = sum(x or 0 for x in v["sled"]); al = sum(S["laps"]); als = sum(S["slaps"])
    if L + LS:
        ses = sum(1 for x in v["led"] + v["sled"] if x)
        led = f"""<section class="cd"><h3>Laps led</h3><div class="big">{num(L, LS)}<small><span class="va">{(L + LS) / (al + als) * 100:.0f}% of {"the season" if S["cols"] == n else "all laps"}</span><span class="vr">{L / al * 100:.0f}% of {"the season" if S["cols"] == n else "all laps"}</span><span class="vs">{LS / als * 100 if als else 0:.0f}% of {"the season" if S["cols"] == n else "all laps"}</span></small></div>{bars(S, v, lambda i: v["led"][i] or 0, lambda i: v["sled"][i] or 0, lambda i: (f"Led {v['led'][i]} of {S['laps'][i]} laps" if v["led"][i] is not None else "Did not race") + (f" · Sprint: {v['sled'][i]} of {S['slaps'][i]}" if v["sled"][i] is not None else ""), max(80, 1))}<p class="key">In front in {ses} of {sum(1 for x in v["r"] + v["s"] if x is not None)} races and sprints</p></section>"""
    else:
        gains = [(v["q"][i] - v["r"][i], i) for i in range(n) if isinstance(v["q"][i], int) and isinstance(v["r"][i], int)]; bg = max(gains, default=None, key=lambda x: (x[0], x[1]))
        led = f"""<section class="cd"><h3>Best drive through the field</h3><div class="big"><b>+{bg[0]}</b><small>places gained</small></div><p class="fs">{e(R[bg[1]]["n"])}: from {nth(v["q"][bg[1]])} on the grid to {nth(v["r"][bg[1]])}.</p></section>""" if bg and bg[0] > 0 else ""
    # teammate
    mate = ""
    if tm:
        (qa, qb), (ra, rb) = h2h(code, tm["code"]); w = S["d"][tm["code"]]
        both = [i for i in range(n) if v["r"][i] is not None and w["r"][i] is not None]; pa, pb = (sum((x["pr"][i] or 0) + (x["ps"][i] or 0) for i in both) for x in (v, w))
        def split(lbl, a, b): t = (a + b) or 1; return f'<div class="sp"><b class="{"win" if a > b else ""}">{fmt(a)}</b><span>{lbl}</span><b class="{"win" if b > a else ""}">{fmt(b)}</b><div class="tr"><i style="width:{a / t * 100:.1f}%"></i><i></i></div></div>'
        mate = f"""<section class="cd wide mate"><h3>Teammate battle</h3><p class="fs">The {pl(len(both), "Grand Prix weekend")} they both raced.</p><div class="mt-g"><div class="mw" style="--t:{tc(d["team"])}">{pic(code, 160)}<b>{e(d["last"])}</b></div><div class="mb">{split("Qualified ahead", qa, qb)}{split("Finished ahead", ra, rb)}{split("Points", pa, pb)}</div><a class="mw b2" style="--t:{tc(d["team"])}" href="/drivers/{dslug[tm["code"]]}/">{pic(tm["code"], 160)}<b>{e(tm["last"])}</b></a></div></section>"""
    # career
    car = ""
    if H and H["starts"]:
        champs = set(career.get("titles") or []); ss = H["seasons"]; mxs = max([1] + [x[3] or 0 for x in ss]); 
        tiles = "".join(f'<div><b>{b}</b><span>{a}</span></div>' for a, b in (("Starts", H["starts"]), ("Wins", H["wins"]), ("Podiums", H["podiums"]), ("Poles", H["poles"]), ("Fastest laps", H["fl"]), ("Titles" if len(champs) != 1 else "Title", len(champs))))
        ys = "".join(f'<span class="{"ch" if y_ in champs else ""}" data-t="{y_}: {e(t)}|{e((nth(p) + " in the championship, " if p else "") + pl(fmt(pt or 0), "point") + (", " + pl(w_, "win") if w_ else ""))}"><b>{nth(p) if p else "–"}</b><i style="height:{max(2, (pt or 0) / mxs * 100):.0f}%"></i><em>{"’" + str(y_)[2:]}</em></span>' for y_, t, p, pt, st, w_, pd in ss)
        def mr(h):
            t = (h["ra"] + h["rb"]) or 1; yr = str(h["from"]) if h["from"] == h["to"] else f'{h["from"]}–{h["to"]}'; u = next((dslug[x["code"]] for x in D if x["code"] == h.get("code")), None); nme = e(h["name"])
            return f'<li><span class="nm">{f"""<a href="/drivers/{u}/">{nme}</a>""" if u else nme}<small>{yr}</small></span><b class="{"win" if h["ra"] > h["rb"] else ""}">{h["ra"]}</b><div class="tr"><i style="width:{h["ra"] / t * 100:.1f}%"></i><i></i></div><b class="{"win" if h["rb"] > h["ra"] else ""}">{h["rb"]}</b></li>'
        ms = [h for h in H["h2h"] if h["races"] >= 2 and h["ra"] + h["rb"]][:12]
        car = f"""<h2>Career</h2><div class="dv-ct">{tiles}</div>
<div class="dv-two"><section class="cd"><h3>Season by season</h3><p class="fs">Points, with his championship place on top.</p><div class="scr" tabindex="0"><div class="yrs" style="--n:{len(ss)}">{ys}</div></div></section>
{f'<section class="cd"><h3>Against every teammate</h3><p class="fs">Races finished ahead, {e(d["last"])} on the left.</p><ul class="mts">{"".join(mr(h) for h in ms)}</ul></section>' if ms else ""}</div>"""
    opts = "".join(f'<option value="/drivers/{dslug[x["code"]]}/"{" selected" if x["code"] == code else ""}>{i}. {e(x["first"])} {e(x["last"])}</option>' for i, x in enumerate(D, 1)); pv, nx = (D[pos - 2] if pos > 1 else D[-1]), (D[pos] if pos < len(D) else D[0])
    seg = '<div class="dv-seg" role="group" aria-label="Count"><button type="button" data-v="a" aria-pressed="true">Everything</button><button type="button" data-v="r" aria-pressed="false">Grands Prix</button><button type="button" data-v="s" aria-pressed="false">Sprints</button></div>' if sprints and secs else ""
    return f"""<div class="dv" data-v="a" style="--t:{tc(d["team"])}"><div class="dv-nav"><a class="dv-all" href="/drivers/">All drivers</a><span><a href="/drivers/{dslug[pv["code"]]}/" aria-label="Previous: {e(pv["last"])}">‹</a><select aria-label="Choose a driver">{opts}</select><a href="/drivers/{dslug[nx["code"]]}/" aria-label="Next: {e(nx["last"])}">›</a></span></div>
<div class="dv-hero" data-n="{d["no"]}">{pic(code, 340, f"{full}, drawn as a cartoon, waving", True)}<div class="dv-id">{f'<span class="dv-ch">{year} World Champion</span>' if over and pos == 1 else ""}<h1{' class="ac"' if any(ord(c) > 127 for c in d["last"]) else ""}><small>{e(d["first"])}</small> {e(d["last"])}</h1><p>#{d["no"]} · <a href="/teams/{tslug[d["team"]]}/">{e(T(d["team"]))}</a> · {e(nations.get(d["nat"], d["nat"]))}</p></div>
<div class="dv-res"><b>P{pos}</b><span>{pl(d["pts"], "point")}</span>{share}</div></div>
<div class="dv-bar"><h2>{year} season</h2>{seg}</div>
{stat}{facts}{sf}{race}<div class="dv-two">{fin}{led}</div>{mate}{car}
<details class="dv-more"><summary>Every {year} result in a table</summary>{table}</details>
<details class="dv-more"><summary>About {e(full)}</summary>{lead}</details></div>"""
