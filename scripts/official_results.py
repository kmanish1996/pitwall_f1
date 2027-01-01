#!/usr/bin/env python3
"""Bring the saved race, sprint and qualifying results in line with the official classification.

The site imports each session from OpenF1 within the hour. Two things can go wrong with that copy:
stewards change a result hours or days later (Mexico City 2026: three drivers lost points overnight), and
OpenF1 sometimes publishes a classification without points (Las Vegas 2026). F1DB (github.com/f1db/f1db,
CC BY 4.0) releases the official classification a day or two after each race, so this compares the two and
rewrites position, points and gap in data/<session>.json wherever they differ.

Usage: python3 scripts/official_results.py path/to/f1db [--check]
  --check   only list the differences (exit code 1 if there are any)
Prints "changed N" at the end; run update_standings.py and build_pages.py afterwards if N > 0.
"""
import json, os, re, sys

import yaml

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_pages import ROOT, LIVE_YEAR, app_data  # noqa: E402
from update_standings import round_of  # noqa: E402

FILES = {"Race": "race-results.yml", "Sprint": "sprint-race-results.yml", "Qualifying": "qualifying-results.yml",
         "Sprint Qualifying": "sprint-qualifying-results.yml"}


def gap_value(g):
    """'+12.345' -> 12.345, '+1:02.5' -> 62.5, '+1 lap' -> '+1 LAP'"""
    if g is None: return None
    m = re.fullmatch(r"\+?(?:(\d+):)?(\d+(?:\.\d+)?)", str(g))
    if m: return round(int(m.group(1) or 0) * 60 + float(m.group(2)), 3)
    m = re.fullmatch(r"\+?(\d+) laps?", str(g), re.I)
    return f"+{m.group(1)} LAP{'S' if int(m.group(1)) > 1 else ''}" if m else None


def corrected(rows, official, race):
    """rows: [[pos, number, laps, gap, status, points, time], ...]; official: F1DB rows. Returns new rows."""
    by_no = {int(o["driverNumber"]): (i, o) for i, o in enumerate(official) if o.get("driverNumber") is not None}
    if not {r[1] for r in rows if r[0]} <= set(by_no):
        return None  # the two sources don't list the same cars: leave it for a person to look at
    out = []
    for r in rows:
        r = list(r); i, o = by_no.get(r[1], (99, None))
        if o:
            p = o.get("position"); same_place = r[0] == p
            if race: r[5] = o.get("points") or 0
            if isinstance(p, int):
                if race and not same_place:
                    r[3] = 0 if p == 1 else gap_value(o.get("gap")) if gap_value(o.get("gap")) is not None else r[3]
                r[0] = p
            else:
                if p in ("DSQ", "DNS"): r[4] = p
                if p in ("DSQ", "DNS", "EX"): r[0] = None
        out.append((i, r))
    out.sort(key=lambda x: x[0])
    return [r for _, r in out]


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]; check = "--check" in sys.argv
    if not args: raise SystemExit(__doc__)
    base = os.path.join(args[0], "src", "data", "seasons", str(LIVE_YEAR), "races")  # finished seasons are frozen
    if not os.path.isdir(base): print("changed 0"); return
    folders = {int(f.split("-")[0]): os.path.join(base, f) for f in os.listdir(base)}
    A = app_data()["LIVE"]; short = {r["rd"]: r["name"] for r in A["RACES"]}
    changed = 0
    for s in json.load(open(os.path.join(ROOT, "data", "index.json"))):
        if s["type"] not in FILES: continue
        rd = round_of(s["date"], A["RACES"])
        f = os.path.join(folders.get(rd, ""), FILES[s["type"]])
        if not rd or not os.path.exists(f): continue
        official = yaml.safe_load(open(f, encoding="utf-8")) or []
        p = os.path.join(ROOT, "data", f"{s['sk']}.json"); raw = open(p, encoding="utf-8").read(); d = json.loads(raw)
        new = corrected(d["result"], official, s["type"] in ("Race", "Sprint")) if official else d["result"]
        if new is None:
            print(f"  look at this one: {short[rd]} {s['type']} lists different cars from F1DB"); continue
        if new == d["result"] or [[r[0], r[1], r[4], float(r[5] or 0)] for r in new] == [[r[0], r[1], r[4], float(r[5] or 0)] for r in d["result"]]:
            continue
        code = {x["n"]: x["c"] for x in d["drivers"]}; old = {r[1]: r for r in d["result"]}
        diffs = [f"{code.get(r[1])} P{old[r[1]][0]}→P{r[0]}, {old[r[1]][5] or 0:g}→{r[5] or 0:g} pts" for r in new
                 if (r[0], r[4], float(r[5] or 0)) != (old[r[1]][0], old[r[1]][4], float(old[r[1]][5] or 0))]
        print(f"  {short[rd]} {s['type']}: " + ("; ".join(diffs) or "order only")); changed += 1
        if not check:
            d["result"] = new
            json.dump(d, open(p, "w", encoding="utf-8"), separators=(",", ":"), ensure_ascii=not re.search(r"[^\x00-\x7f]", raw))
    print(f"changed {changed}")
    if check and changed: sys.exit(1)


if __name__ == "__main__":
    main()
