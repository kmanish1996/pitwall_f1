#!/usr/bin/env python3
"""Deeper data for the Race Centre, from the free OpenF1 API.

Run from the repo root:  python3 scripts/update_deep_data.py [--only SESSION_KEY ...] [--max-minutes N]

For every session in data/index.json that doesn't have them yet, it writes
  data/deep/<session_key>.json  two extra speed traps and the mini-sector colours of every lap, and for races the
                                championship before and after
  data/tel/<session_key>.json   car telemetry (speed, throttle, brake, gear) for each driver's best lap
                                (qualifying, sprint qualifying, sprint and race)
Newest sessions first. Safe to stop and run again: finished files are kept. OpenF1 allows about 30 requests a minute.
"""
import argparse, json, os, sys, time, urllib.parse
from datetime import datetime, timedelta, timezone
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from update_sessions import get, ts, LiveBlock, DATA, RACE_KINDS

DEEP, TEL = os.path.join(DATA, "deep"), os.path.join(DATA, "tel")
SEG = {2048: "1", 2049: "2", 2051: "3", 2064: "4"}  # yellow, green, purple, pit lane; anything else 0
TEL_KINDS = ("Qualifying", "Sprint Qualifying", "Sprint", "Race")
PAUSE = 2.05
_last = [0.0]


def ask(path):
    wait = _last[0] + PAUSE - time.time()
    if wait > 0:
        time.sleep(wait)
    _last[0] = time.time()
    return get(path)


def save(folder, sk, obj):
    os.makedirs(folder, exist_ok=True)
    p = os.path.join(folder, f"{sk}.json"); tmp = p + ".tmp"
    json.dump(obj, open(tmp, "w"), separators=(",", ":")); os.replace(tmp, p)


def deep(sk, kind, laps):
    out = {"sk": sk, "laps": {}}
    for l in sorted(laps, key=lambda l: l["lap_number"]):
        seg = "|".join("".join(SEG.get(x, "0") for x in (l.get(f"segments_sector_{i}") or [])) for i in (1, 2, 3))
        out["laps"].setdefault(str(l["driver_number"]), []).append([l["lap_number"], l.get("i1_speed"), l.get("i2_speed"), seg])
    if kind in RACE_KINDS:
        out["champ"] = [[c["driver_number"], c.get("position_start"), c.get("position_current"), c.get("points_start"), c.get("points_current")]
                        for c in ask(f"championship_drivers?session_key={sk}")]
        out["teams"] = [[c["team_name"], c.get("position_start"), c.get("position_current"), c.get("points_start"), c.get("points_current")]
                        for c in ask(f"championship_teams?session_key={sk}")]
    return out


def best_laps(d, laps):
    """The lap each driver is classified on (qualifying), or their fastest one."""
    timed = {}
    for r in d.get("result", []):
        t = r[6]
        ts_ = [x for x in t if x] if isinstance(t, list) else []
        if ts_: timed[r[1]] = min(ts_)
    by = {}
    for l in laps:
        if l.get("lap_duration") and l.get("date_start") and not l.get("is_pit_out_lap"):
            by.setdefault(l["driver_number"], []).append(l)
    out = {}
    for n, ls in by.items():
        exact = [l for l in ls if n in timed and abs(l["lap_duration"] - timed[n]) < .002]
        out[n] = exact[0] if exact else min(ls, key=lambda l: l["lap_duration"])
    return out


def telemetry(sk, d, laps):
    out = {"sk": sk, "laps": {}}
    for n, l in best_laps(d, laps).items():
        t0 = datetime.fromisoformat(l["date_start"]).astimezone(timezone.utc).replace(tzinfo=None); dur = l["lap_duration"]
        q = lambda x: urllib.parse.quote(x.isoformat())
        rows = ask(f"car_data?session_key={sk}&driver_number={n}&date>={q(t0 - timedelta(seconds=.4))}&date<={q(t0 + timedelta(seconds=dur + .4))}")
        rows = sorted((r for r in rows if r.get("speed") is not None), key=lambda r: r["date"])
        if len(rows) < 100: continue
        b = ts(l["date_start"])
        out["laps"][str(n)] = {"lap": l["lap_number"], "time": dur, "sec": [l.get(f"duration_sector_{i}") for i in (1, 2, 3)],
            "t": [round((ts(r["date"]) - b) * 100) for r in rows], "v": [r["speed"] for r in rows],
            "th": [min(100, r.get("throttle") or 0) for r in rows], "b": "".join("1" if (r.get("brake") or 0) > 0 else "0" for r in rows),
            "g": "".join(str(min(9, r.get("n_gear") or 0)) for r in rows)}
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", type=int, nargs="*"); ap.add_argument("--max-minutes", type=float, default=0)
    a = ap.parse_args(); t_end = time.time() + a.max_minutes * 60 if a.max_minutes else None
    index = sorted(json.load(open(os.path.join(DATA, "index.json"))), key=lambda s: s["date"], reverse=True)
    order = [s for s in index if s["type"] in TEL_KINDS] + [s for s in index if s["type"] not in TEL_KINDS]
    n = 0
    for s in order:
        sk = s["sk"]
        if a.only and sk not in a.only: continue
        need_d, need_t = not os.path.exists(f"{DEEP}/{sk}.json"), s["type"] in TEL_KINDS and not os.path.exists(f"{TEL}/{sk}.json")
        if not (need_d or need_t): continue
        if t_end and time.time() > t_end: print("Out of time; the rest is picked up on the next run."); break
        try:
            laps = ask(f"laps?session_key={sk}")
            if not laps: continue
            if need_d: save(DEEP, sk, deep(sk, s["type"], laps))
            if need_t:
                T = telemetry(sk, json.load(open(os.path.join(DATA, f"{sk}.json"))), laps)
                old = datetime.now(timezone.utc) - datetime.fromisoformat(s["date"][:10] + "T00:00:00+00:00") > timedelta(days=4)
                if len(T["laps"]) >= 5 or old: save(TEL, sk, T)  # an old session without car data is not asked for again
            n += 1; print(sk, s["type"], s["date"][:10], "ok", flush=True)
        except LiveBlock:
            print("OpenF1 limits free access while a session is live. Try again later."); break
        except Exception as e:
            print(f"  {sk} skipped this run: {type(e).__name__}: {e}", flush=True)
    print(f"Deep data: {n} session(s) updated."); return 0


if __name__ == "__main__":
    sys.exit(main())
