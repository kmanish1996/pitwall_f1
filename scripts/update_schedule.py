#!/usr/bin/env python3
"""Keep the live season's session times right.

Run from the repo root:  python3 scripts/update_schedule.py [file.html ...]   (default: index.html)

The times F1 confirmed in December are in data/season-<year>.json: every calendar on the site is made from that file.
For race weekends in the next two weeks this compares them with OpenF1 (free, no key) and corrects the file when a session
has moved, then copies the whole timetable into the LIVE season of index.html. If OpenF1 can't be reached nothing changes.
"""
import json, os, re, sys, urllib.request
from datetime import datetime, timedelta, timezone

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_pages import LIVE_YEAR, ROOT, app_data  # noqa: E402
from update_standings import round_of  # noqa: E402

YEAR = LIVE_YEAR
SOON = timedelta(days=14)
# OpenF1 session name -> (short code shown in the card, label)
NAMES = {
    "Practice 1": ("FP1", "Practice 1"), "Practice 2": ("FP2", "Practice 2"), "Practice 3": ("FP3", "Practice 3"),
    "Sprint Qualifying": ("SQ", "Sprint Qualifying"), "Sprint Shootout": ("SQ", "Sprint Qualifying"),
    "Sprint": ("SPR", "Sprint"), "Qualifying": ("Q", "Qualifying"), "Race": ("GP", "Grand Prix"),
}


def iso_z(s):
    return datetime.fromisoformat(s).astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%MZ")


def fetch():
    req = urllib.request.Request(f"https://api.openf1.org/v1/sessions?year={YEAR}", headers={"User-Agent": "pitwall-schedule"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


def build_rows(sessions, races, first_round):
    by_meeting = {}
    for s in sessions:
        if s.get("is_cancelled") or s["session_name"] not in NAMES: continue
        by_meeting.setdefault(s["meeting_key"], []).append(s)
    rows = []
    for ss in by_meeting.values():
        race = next((s for s in ss if s["session_name"] == "Race"), None)
        if not race: continue
        rd = round_of(race["date_start"], races)
        if rd is None or rd < first_round: continue
        for s in ss:
            k, n = NAMES[s["session_name"]]
            start = datetime.fromisoformat(s["date_start"]); end = datetime.fromisoformat(s["date_end"])
            mins = max(30, round((end - start).total_seconds() / 60)) if s["session_name"] != "Race" else 120
            rows.append((start.timestamp(), rd, k, n, iso_z(s["date_start"]), mins))
    rows.sort()
    return rows


def correct(N, rows, now):
    """Take OpenF1's start times for weekends coming up. Returns the sessions that moved."""
    moved = []
    for r in N["rounds"]:
        got = {k: (n, t, m) for _, rd, k, n, t, m in rows if rd == r["rd"]}
        race = datetime.fromisoformat(r["sessions"][-1]["t"].replace("Z", "+00:00"))
        if not {"Q", "GP"} <= set(got) or not (now - timedelta(days=4) < race < now + SOON): continue
        if set(got) != {x["k"] for x in r["sessions"]}:  # a sprint added or dropped: take the whole list
            r["sessions"] = [{"k": k, "n": n, "t": t, "m": m} for k, (n, t, m) in sorted(got.items(), key=lambda x: x[1][1])]; r["sprint"] = "SPR" in got
            moved.append(f'R{r["rd"]} (new format)'); continue
        for x in r["sessions"]:
            if x["t"] != got[x["k"]][1]: moved.append(f'R{r["rd"]} {x["n"]}: {x["t"]} -> {got[x["k"]][1]}'); x["t"] = got[x["k"]][1]
    return moved


def write(path, N):
    """SESSIONS, and each race's start, in the LIVE season"""
    whole = open(path, encoding="utf-8").read(); i = whole.index("const LIVE=seasonOf("); j = whole.index("})());\n", i); s = whole[i:j]
    body = ",\n".join(f' {{rd:{r["rd"]},k:"{x["k"]}",n:"{x["n"]}",t:"{x["t"]}",m:{x["m"]}}}' for r in N["rounds"] for x in r["sessions"])
    s, n = re.subn(r"const SESSIONS=\[\n.*?\n\];", lambda _: f"const SESSIONS=[\n{body}\n];", s, count=1, flags=re.S)
    for r in N["rounds"]:
        s, k = re.subn(rf'(?m)^( \[{r["rd"]}, "[^\n]*", )[01], "[^"]*"\]', lambda m: f'{m.group(1)}{int(bool(r["sprint"]))}, "{r["sessions"][-1]["t"]}"]', s, count=1); n = n and k
    if not n: raise SystemExit(f"{path}: the live season's SESSIONS or RACES weren't found")
    new = whole[:i] + s + whole[j:]
    if new != whole: open(path, "w", encoding="utf-8").write(new)
    return new != whole


def main():
    files = sys.argv[1:] or [os.path.join(ROOT, "index.html")]
    p = os.path.join(ROOT, "data", f"season-{YEAR}.json"); N = json.load(open(p, encoding="utf-8")); moved = []
    try:
        moved = correct(N, build_rows(fetch(), app_data()["LIVE"]["RACES"], 1), datetime.now(timezone.utc))
    except Exception as e:
        print(f"OpenF1 not reachable ({type(e).__name__}); session times left as they are")
    if moved:
        json.dump(N, open(p, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        print("Session times corrected:", "; ".join(moved))
    changed = [f for f in files if write(f, N)]
    print(f"Schedule {YEAR}: {sum(len(r['sessions']) for r in N['rounds'])} sessions" + (" (page updated)" if changed else " (no change)"))


if __name__ == "__main__":
    main()
