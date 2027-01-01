#!/usr/bin/env python3
"""Move the site on to the next season. Run once a year, when next season's calendar and line-ups are out.

Usage: python3 scripts/new_season.py [--force]
       python3 scripts/new_season.py --refresh     the live season's calendar or line-ups changed in data/season-<year>.json
                                                   (a race cancelled, say): write LIVE again, then run update_standings.py

index.html holds two seasons. LIVE is the one the weekend scripts write to; PREV is the one before it, frozen.
The site shows PREV until the first Grand Prix of LIVE has a result, then LIVE (NOW in index.html, `shown` in
build_pages.py), so this can run in the winter without changing what visitors see.

What it does:
  1. freezes the finished season in data/archive/<year>.json (drivers, teams, points per round, results, starting grids)
  2. copies that into index.html as PREV
  3. writes a new LIVE season at round 0 from data/season-<next year>.json (calendar, session times, line-ups, numbers)
Run build_pages.py afterwards. To draw the circuit wall for the new calendar: build_circuit_wall.py.
"""
import json, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_pages import ROOT, app_data, dspan, plain_name  # noqa: E402

js = lambda x: json.dumps(x, ensure_ascii=False)


def freeze(S, track_of, grid):
    """A finished season in the compact form seasonOf() in index.html reads."""
    idx = json.load(open(os.path.join(ROOT, "data", "index.json"), encoding="utf-8"))
    from update_standings import round_of
    rep = {}
    for s in idx:
        rd = round_of(s["date"], S["RACES"])
        if rd and s["type"] in ("Race", "Sprint"): rep.setdefault(str(rd), {})["r" if s["type"] == "Race" else "s"] = s["sk"]
    n = S["COMPLETED"]
    return {"YEAR": S["YEAR"], "COMPLETED": n, "TOTAL": S["TOTAL"],
            "DRIVERS": [[d["code"], d["first"], d["last"], d["no"], d["nat"], d["team"], d["pts"]] for d in S["DRIVERS"]],
            "CONSTRUCTORS": S["CONSTRUCTORS"], "PER_RACE": S["PER_RACE"],
            "RACES": [[r["rd"], r["name"], r["short"], r["circuit"], r["place"], r["dates"], int(r["sprint"]), re.sub(r":00\.000Z$", "Z", r["race"])] for r in S["RACES"]],
            "LONG_NAMES": S["LONG_NAMES"], "SPRINT_WIN": S["SPRINT_WIN"],
            "RACE_RESULTS": {str(r["rd"]): [r["win"], r["winTeam"], r["time"], r.get("fl"), r.get("flBy")] for r in S["RACES"] if r.get("win")},
            "REPLAY": {k: rep[k] for k in sorted(rep, key=int)}, "TRACK": {str(k): v for k, v in sorted(track_of.items(), key=lambda x: int(x[0]))}, "GRID": grid}


def live_block(N, old):
    """The LIVE season of index.html at round 0. The weekend scripts rewrite its parts as results come in."""
    known = {plain_name(f'{d["first"]} {d["last"]}'): d for d in old["DRIVERS"]}
    last = {plain_name(d["last"]): d for d in old["DRIVERS"]}
    rank = {t: i for i, (t, _) in enumerate(old["CONSTRUCTORS"])}; nums = N.get("numbers", {}); extra = N.get("drivers", {})
    rows = []
    for g in sorted(N["grid"], key=lambda g: rank.get(g["team"], 99)):
        mine = []
        for name, _ in g["drivers"]:
            d = known.get(plain_name(name)) or last.get(plain_name(name.split(" ")[-1])) or extra.get(name)
            if not d: raise SystemExit(f'{name} is new: add "drivers": {{"{name}": {{"code": "XXX", "first": "", "last": "", "no": 0, "nat": "GBR"}}}} to data/season-{N["year"]}.json')
            pos = next((i for i, x in enumerate(old["DRIVERS"]) if x["code"] == d["code"]), 99)
            mine.append((pos, [d["code"], d["first"], d["last"], nums.get(name, d["no"]), d["nat"], g["team"], 0]))
        rows += [x for _, x in sorted(mine, key=lambda x: x[0])]
    races = [[r["rd"], r["gp"].replace(" Grand Prix", " GP"), r["short"], r["circuit"], r["place"], dspan(r["from"], r["race"]), int(bool(r["sprint"])), r["sessions"][-1]["t"]] for r in N["rounds"]]
    nl = ",\n "
    return (f"""const LIVE=seasonOf((()=>{{
const YEAR={N["year"]};
// code, first, last, number, nationality, team, points
const DRIVERS=[
 {nl.join(js(r) for r in rows)}
];
const CONSTRUCTORS={js([[g, 0] for g in dict.fromkeys(r[5] for r in rows)])};
// points per round, sprint points included
const PER_RACE={{
{("," + chr(10)).join(" " + r[0] + ":[]" for r in rows)}
}};
// round, name, short, circuit, place, dates label, sprint, race start (UTC)
const RACES=[
 {nl.join(js(r) for r in races)}
];
// our circuit page for each round
const TRACK={js({str(r["rd"]): r["track"] for r in N["rounds"]})};
// sprint winners: round -> [driver, team, place]
const SPRINT_WIN={{}};
// {{round:[winner, team, race time, fastest lap (s), fastest lap by]}}
const RACE_RESULTS={{}};
// replays known when the page was built, until data/index.json has loaded: round -> sprint (s) and race (r) session
const REPLAY={{}};
const LONG_NAMES={{}};
const COMPLETED=0, TOTAL={len(races)};
// Weekend sessions, written by scripts/update_schedule.py
const SESSIONS=[
{("," + chr(10)).join(f' {{rd:{r["rd"]},k:"{x["k"]}",n:"{x["n"]}",t:"{x["t"]}",m:{x["m"]}}}' for r in N["rounds"] for x in r["sessions"])}
];
return {{YEAR,DRIVERS,CONSTRUCTORS,PER_RACE,RACES,TRACK,SPRINT_WIN,RACE_RESULTS,REPLAY,LONG_NAMES,COMPLETED,TOTAL,SESSIONS}}}})());
""")


PREV_RE = r"const PREV=seasonOf\(.*?\);\n"


def main():
    A = app_data(); S = A["LIVE"]; year = S["YEAR"]
    if "--refresh" in sys.argv:
        old = A["ARCHIVE"][str(year - 1)]; F = json.load(open(os.path.join(ROOT, "data", "archive", f"{year - 1}.json"), encoding="utf-8"))
        write_page(F, json.load(open(os.path.join(ROOT, "data", f"season-{year}.json"), encoding="utf-8")), old)
        return print(f"{year} written again at round 0. Now run update_standings.py and build_pages.py")
    if S["COMPLETED"] < S["TOTAL"] and "--force" not in sys.argv: raise SystemExit(f"The {year} season isn't over: {S['COMPLETED']} of {S['TOTAL']} rounds are in")
    p = os.path.join(ROOT, "data", f"season-{year + 1}.json")
    if not os.path.exists(p): raise SystemExit(f"data/season-{year + 1}.json is missing: it holds the new calendar, session times and line-ups")
    g = json.load(open(os.path.join(ROOT, "data", "history.json"), encoding="utf-8")).get("grid") or {}
    F = freeze(S, S["TRACK"], g.get("rounds", {}) if g.get("y") == year else {})
    os.makedirs(os.path.join(ROOT, "data", "archive"), exist_ok=True)
    json.dump(F, open(os.path.join(ROOT, "data", "archive", f"{year}.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    write_page(F, json.load(open(p, encoding="utf-8")), S)
    print(f"{year} is in the archive; {year + 1} is the live season at round 0. Now run build_pages.py")


def write_page(F, N, old):
    ip = os.path.join(ROOT, "index.html"); s = open(ip, encoding="utf-8").read()
    prev = "const PREV=seasonOf(" + json.dumps({k: v for k, v in F.items() if k != "GRID"}, ensure_ascii=False, separators=(",", ":")) + ");\n"
    s, a = re.subn(PREV_RE, lambda _: prev, s, count=1)
    i = s.index("const LIVE=seasonOf("); j = s.index("})());\n", i) + len("})());\n")
    if not a: raise SystemExit("index.html: the PREV season wasn't found")
    open(ip, "w", encoding="utf-8").write(s[:i] + live_block(N, old) + s[j:])


if __name__ == "__main__":
    main()
