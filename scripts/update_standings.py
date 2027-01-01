#!/usr/bin/env python3
"""Recalculate the live season's championship from the race and sprint results in data/, and write it into the page.

Run from the repo root:  python3 scripts/update_standings.py [file.html ...]   (default: index.html)

Updates, inside each HTML file: driver points and order, constructors' points, points per round,
race winners with race time and fastest lap, sprint winners, and the number of completed rounds. A driver who wasn't on the
list (a stand-in) is added, a changed car number is picked up, and the champion joins CHAMPIONS when the title is decided.
Only the LIVE season in index.html is touched: finished seasons are frozen in data/archive (scripts/new_season.py).
Needs Node.js (it reads the page's own data with build_pages.app_data).
"""
import json, os, re, sys
from datetime import datetime, timedelta, timezone

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_pages import ROOT, app_data, fmt_race  # noqa: E402


def round_of(date_iso, races):
    dt = datetime.fromisoformat(date_iso).timestamp(); best = None
    for r in races:
        diff = datetime.fromisoformat(r["race"].replace("Z", "+00:00")).timestamp() - dt
        if -6 * 3600 < diff < 4 * 86400 and (best is None or diff < best[0]): best = (diff, r["rd"])
    return best[1] if best else None


# who might stand in: nationality isn't in the timing data
NAT = {"TSU": "JPN", "HIR": "JPN", "OCO": "FRA", "IWA": "JPN", "DOO": "AUS", "DRU": "BRA", "ZHO": "CHN", "GIO": "ITA", "VES": "DEN", "ARO": "EST", "CRA": "USA",
       "BRO": "GBR", "FOR": "ITA", "DUN": "IRL", "OWA": "MEX", "MAR": "ESP", "MAG": "DEN", "RIC": "AUS", "SAR": "USA", "DEV": "NED", "SCH": "GER"}
TEAM_WORDS = [("racing bulls", "Racing Bulls"), ("rb f1", "Racing Bulls"), ("red bull", "Red Bull Racing"), ("alpine", "Alpine"), ("haas", "Haas F1 Team"), ("audi", "Audi"),
              ("sauber", "Audi"), ("cadillac", "Cadillac"), ("aston", "Aston Martin"), ("williams", "Williams"), ("mclaren", "McLaren"), ("ferrari", "Ferrari"), ("mercedes", "Mercedes")]


def team_name(t, teams, fallback=None):
    """The timing feed's team name as we write it: a new sponsor in front ("Gucci Racing Alpine") must not make a new team."""
    if t in teams: return t
    low = (t or "").lower()
    return next((n for w, n in TEAM_WORDS if w in low and n in teams), fallback)


def add_new_drivers(races, drivers, teams):
    """Anyone who took part in a session this season but isn't in DRIVERS yet, and car numbers that changed since."""
    idx = json.load(open(os.path.join(ROOT, "data", "index.json"))); by = {d["code"]: d for d in drivers}
    for s in sorted(idx, key=lambda s: s["date"]):
        if s["type"] not in ("Race", "Sprint", "Qualifying", "Sprint Qualifying") or not round_of(s["date"], races): continue
        for x in json.load(open(os.path.join(ROOT, "data", f"{s['sk']}.json")))["drivers"]:
            if x["c"] in by: by[x["c"]]["no"] = x["n"]; continue
            t = team_name(x["t"], teams)
            if not x["c"] or not t: print(f"  note: {x} drove but has no code or team we know; not added"); continue
            last = x["l"] if x["l"] != x["l"].upper() else x["l"].title()
            by[x["c"]] = {"code": x["c"], "first": x["f"], "last": last, "no": x["n"], "nat": NAT.get(x["c"], ""), "team": t, "pts": 0}; drivers.append(by[x["c"]])
            print(f"  new driver: {x['f']} {last} ({x['c']}), {t}")
    return drivers


def fastest_lap(d):
    code = {x["n"]: x["c"] for x in d["drivers"]}; best = None
    for n, rows in d["laps"].items():
        for r in rows:  # [lap, start, dur, s1, s2, s3, speed, pitOut, (estimated)]
            if len(r) > 8 or r[0] < 2 or not r[2] or not (r[3] and r[4] and r[5]): continue
            if abs(r[3] + r[4] + r[5] - r[2]) > 0.05: continue  # only laps whose sectors add up
            if best is None or r[2] < best[0]: best = (round(r[2], 3), code.get(int(n)))
    return best


def compute(A):
    races = A["RACES"]; teams = [t for t, _ in A["CONSTRUCTORS"]]; drivers = add_new_drivers(races, list(A["DRIVERS"]), teams)
    team_of = {d["code"]: d["team"] for d in drivers}
    idx = json.load(open(os.path.join(ROOT, "data", "index.json")))
    by_round = {}
    for s in idx:
        if s["type"] in ("Race", "Sprint"):
            rd = round_of(s["date"], races)
            if rd: by_round.setdefault(rd, {})[s["type"]] = s["sk"]
    completed = 0
    while completed + 1 in by_round and "Race" in by_round[completed + 1]: completed += 1
    pts = {d["code"]: [0] * completed for d in drivers}
    team_pts = {t: 0 for t in teams}
    results, sprint = {}, {}
    for rd in range(1, completed + 1):
        for kind, sk in by_round[rd].items():
            d = json.load(open(os.path.join(ROOT, "data", f"{sk}.json")))
            code = {x["n"]: x["c"] for x in d["drivers"]}; car = {x["n"]: x["t"] for x in d["drivers"]}
            if not any(r[5] for r in d["result"]):
                raise SystemExit(f"Round {rd} {kind} ({sk}) has no points for anyone, so the championship would be wrong. "
                                 "Fix data/%s.json (scripts/official_results.py) before updating the standings." % sk)
            for r in d["result"]:
                c = code.get(r[1])
                # a team scores with whoever drives its car, so a substitute's points go to that day's team
                t = team_name(car.get(r[1]), team_pts, team_of.get(c))
                if r[5] and t not in team_pts: raise SystemExit(f"Round {rd}: unknown team {car.get(r[1])!r} for {c}")
                if r[5]: team_pts[t] += int(r[5])
                if c not in pts:
                    continue
                pts[c][rd - 1] += int(r[5] or 0)
            win = code.get(d["result"][0][1]) if d["result"] else None
            won_for = team_name(car.get(d["result"][0][1]), team_pts, team_of.get(win, "")) if win else ""
            if kind == "Race" and win:
                fl = fastest_lap(d)
                results[rd] = [win, won_for, fmt_race(d["result"][0][6]), fl[0] if fl else None, fl[1] if fl else None]
            elif kind == "Sprint" and win:
                sprint[rd] = [win, won_for, d["loc"]]
    wins = {}
    for v in results.values(): wins[v[0]] = wins.get(v[0], 0) + 1
    total = {c: sum(v) for c, v in pts.items()}
    order = sorted(drivers, key=lambda d: (-total[d["code"]], -wins.get(d["code"], 0)))
    cons = sorted(team_pts.items(), key=lambda x: -x[1])
    replay = {}
    for rd in sorted(by_round):
        if rd <= completed: replay[rd] = {k: by_round[rd][t] for k, t in (("s", "Sprint"), ("r", "Race")) if t in by_round[rd]}
    return completed, order, total, pts, cons, results, sprint, replay


FLAG = {"ITA": "it", "GBR": "gb", "NED": "nl", "MON": "mc", "AUS": "au", "FRA": "fr", "NZL": "nz", "ARG": "ar", "GER": "de", "BRA": "br", "ESP": "es", "THA": "th", "JPN": "jp", "CAN": "ca", "FIN": "fi", "MEX": "mx"}


def crowned(A, completed, order, total, cons):
    """[year, name, flag, team] once the leader can no longer be caught, else None"""
    left = sum(25 + (8 if r["sprint"] else 0) for r in A["RACES"][completed:])
    if not completed or total[order[0]["code"]] - total[order[1]["code"]] <= left: return None
    d = order[0]; return [A["YEAR"], f'{d["first"]} {d["last"]}', FLAG.get(d["nat"], ""), d["team"].replace(" F1 Team", "").replace(" Racing", "") if d["team"] != "Racing Bulls" else d["team"]]


def write(path, A, completed, order, total, pts, cons, results, sprint, replay):
    whole = open(path, encoding="utf-8").read(); i = whole.index("const LIVE=seasonOf("); j = whole.index("})());\n", i); s = whole[i:j]
    rows = ",\n".join(f' [{json.dumps(d["code"])},{json.dumps(d["first"], ensure_ascii=False)},{json.dumps(d["last"], ensure_ascii=False)},{d["no"]},{json.dumps(d["nat"])},{json.dumps(d["team"])},{total[d["code"]]}]' for d in order)
    s, n1 = re.subn(r"const DRIVERS=\[\n.*?\n\];", lambda m: f"const DRIVERS=[\n{rows}\n];", s, count=1, flags=re.S)
    s, n2 = re.subn(r"const CONSTRUCTORS=\[.*?\];", lambda m: "const CONSTRUCTORS=" + json.dumps([[t, p] for t, p in cons], ensure_ascii=False) + ";", s, count=1)
    per = ",\n".join(f' {d["code"]}:{json.dumps(pts[d["code"]])}' for d in order)
    s, n3 = re.subn(r"const PER_RACE=\{\n.*?\n\};", lambda m: f"const PER_RACE={{\n{per}\n}};", s, count=1, flags=re.S)
    s, n4 = re.subn(r"const SPRINT_WIN=\{.*?\};", lambda m: "const SPRINT_WIN=" + json.dumps({int(k): v for k, v in sprint.items()}, ensure_ascii=False).replace('"', '"') + ";", s, count=1)
    s, n5 = re.subn(r"const COMPLETED=\d+, TOTAL=(\d+);", lambda m: f"const COMPLETED={completed}, TOTAL={m.group(1)};", s, count=1)
    s, n6 = re.subn(r"const RACE_RESULTS=\{.*?\};", lambda m: "const RACE_RESULTS=" + json.dumps(results, ensure_ascii=False) + ";", s, count=1)
    s, n7 = re.subn(r"const REPLAY=\{.*?\};", lambda m: "const REPLAY=" + json.dumps(replay) + ";", s, count=1)
    if not all((n1, n2, n3, n4, n5, n6, n7)):
        raise SystemExit(f"{path}: couldn't find every data block to update ({n1},{n2},{n3},{n4},{n5},{n6},{n7})")
    whole = whole[:i] + s + whole[j:]
    ch = crowned(A, completed, order, total, cons); k = whole.index("const CHAMPIONS=["); e = whole.index("];\n", k) + 1
    L = [c for c in json.loads(whole[k + len("const CHAMPIONS="):e]) if c[0] != A["YEAR"]] + ([ch] if ch else [])  # taken out again if a penalty reopens the fight
    whole = whole[:k] + "const CHAMPIONS=" + json.dumps(L, ensure_ascii=False) + whole[e:]
    open(path, "w", encoding="utf-8").write(whole)


def main():
    files = sys.argv[1:] or [os.path.join(ROOT, "index.html")]
    A = app_data()["LIVE"]
    completed, order, total, pts, cons, results, sprint, replay = compute(A)
    for f in files: write(f, A, completed, order, total, pts, cons, results, sprint, replay)
    leader = order[0]
    print(f"{A['YEAR']} standings after round {completed}: {leader['first']} {leader['last']} {total[leader['code']]} pts; "
          f"{len(results)} race winners, {len(sprint)} sprint winners")


if __name__ == "__main__":
    main()
