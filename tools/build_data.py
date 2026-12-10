"""Builds data/season.js for the site from the research folders (D:/fan-sentiment-research and D:/player-research).

Only real numbers go in: data counts, coverage, Wikipedia attendance, dated events from Reddit post titles,
and any analysis outputs that exist. A project's results stay null (shown as "awaiting") until its output file
exists, and Project 1 stays pending until the human-labelled test set has been used.
Run: python tools/build_data.py
"""
import glob, json, os, re, datetime as dt

RES = os.environ.get("RESEARCH_DIR", "D:/fan-sentiment-research")
SITE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
RAW, OUTS = os.path.join(RES, "data", "raw"), os.path.join(RES, "outputs")
CLUBS = {"LeedsUnited": "Leeds United", "SaintsFC": "Southampton", "safc": "Sunderland", "IpswichTownFC": "Ipswich Town",
         "NorwichCity": "Norwich City", "swanseacity": "Swansea City", "ccfc": "Coventry City", "Watford_FC": "Watford",
         "StokeCityFC": "Stoke City", "WBAfootball": "West Bromwich Albion", "BristolCity": "Bristol City",
         "HullCity": "Hull City", "Boro": "Middlesbrough"}


def lines(path, skip_empty=True):
    if not os.path.exists(path):
        return 0
    with open(path, encoding="utf-8") as f:
        return sum(1 for l in f if l.strip() and not (skip_empty and '"_empty"' in l))


def load(path):
    return json.load(open(path, encoding="utf-8")) if os.path.exists(path) else None


def posts(sub):
    p = os.path.join(RAW, f"{sub}_posts.jsonl")
    return [json.loads(l) for l in open(p, encoding="utf-8")] if os.path.exists(p) else []


S = {"generated": dt.datetime.now(dt.timezone.utc).strftime("%d %b %Y, %H:%M UTC")}

# ---- data counts
leeds_posts = posts("LeedsUnited")
thread_ids = set()
if os.path.exists(os.path.join(RAW, "LeedsUnited_threads.jsonl")):
    thread_ids = {json.loads(l)["_thread"] for l in open(os.path.join(RAW, "LeedsUnited_threads.jsonl"), encoding="utf-8")}
live = [p for p in leeds_posts if p["id"] in thread_ids and not re.search(r"post.?match|pre.?match", p["title"], re.I)]
S["counts"] = dict(
    leeds_thread_comments=lines(os.path.join(RAW, "LeedsUnited_threads.jsonl")),
    leeds_live_threads=len(live), leeds_all_threads=len(thread_ids),
    leeds_daily=lines(os.path.join(RAW, "LeedsUnited_daily.jsonl")),
    reddevils_daily=lines(os.path.join(RAW, "reddevils_daily.jsonl")),
    reddevils_posts=lines(os.path.join(RAW, "reddevils_posts.jsonl")),
    club_posts=sum(lines(p) for p in glob.glob(os.path.join(RAW, "*_posts.jsonl")) if "reddevils" not in p),
    prematch=sum(lines(p) for p in glob.glob(os.path.join(RAW, "*_prematch.jsonl"))),
    subreddits=len({os.path.basename(p).split("_posts")[0] for p in glob.glob(os.path.join(RAW, "*_posts.jsonl"))}),
)
S["counts"]["total_texts"] = sum(v for k, v in S["counts"].items() if k in (
    "leeds_thread_comments", "leeds_daily", "reddevils_daily", "reddevils_posts", "club_posts", "prematch"))

# ---- P1 benchmark
p1 = load(os.path.join(OUTS, "p1", "p1_results.json"))
pool = lambda n: max(0, sum(1 for _ in open(os.path.join(RES, "p1_benchmark", n), encoding="utf-8")) - 1) if os.path.exists(os.path.join(RES, "p1_benchmark", n)) else 0
import csv
def csv_rows(n):
    p = os.path.join(RES, "p1_benchmark", n)
    return sum(1 for _ in csv.DictReader(open(p, encoding="utf-8"))) if os.path.exists(p) else 0
S["p1"] = dict(n_train=csv_rows("pool_train.csv"), n_test=csv_rows("pool_test.csv"),
               ai_labels=sum(lines(f) for f in glob.glob(os.path.join(RES, "p1_benchmark", "llm_labels", "train_*.txt"))),
               human_labels=os.path.exists(os.path.join(RES, "p1_benchmark", "human_labels_test.json")),
               model_trained=os.path.exists(os.path.join(OUTS, "p1", "model_sentiment")),
               results=({k: v for k, v in p1.items() if k != "errors"} if (p1 and not p1.get("provisional")) else None))

# ---- P2 match timeline
p2 = load(os.path.join(OUTS, "p2", "p2_results.json"))
if p2:
    p2 = {k: v for k, v in p2.items() if k != "matches"} | {"matches": [
        {k: m[k] for k in ("date", "opponent", "home", "score", "result", "n_comments", "goals", "timeline")} for m in p2["matches"]]}
S["p2"] = dict(results=p2, scored=os.path.exists(os.path.join(RES, "data", "scored", "LeedsUnited_threads.csv")))

# ---- P3 attendance: coverage + Wikipedia averages
att = {}
ap = os.path.join(RES, "data", "league_attendance_2023_24.csv")
if os.path.exists(ap):
    for r in csv.DictReader(open(ap, encoding="utf-8")):
        att[r["club"]] = int(r["avg_att"])
cov = []
for sub, name in CLUBS.items():
    n = lines(os.path.join(RAW, f"{sub}_prematch.jsonl"))
    cov.append(dict(sub=sub, club=name, avg_att=att.get(name), prematch=n))
S["p3"] = dict(coverage=cov, league_avg=att, results=load(os.path.join(OUTS, "p3", "p3_results.json")))

# ---- P4 price event: dated events from r/reddevils post titles (real titles, matched by pattern)
EVENTS = [(r"M\.U\.S\.T\. Statement.*£66", "Supporters' Trust reports remaining members' match tickets raised to £66"),
          (r"Supporters groups write letter to Omar Berrada", "Supporters' groups write to the chief executive calling the rise a disgrace"),
          (r"join forces to protest", "Fans of four North West clubs announce a joint protest over prices"),
          (r"Protest against #mufc.s ticket price rise outside Old Trafford", "Protest against the price rise outside Old Trafford"),
          (r"Ticket price rise necessary for finances", "Club says the rise is necessary for its finances"),
          (r"open letter to Sir Jim Ratcliffe relating to ticket", "Supporters' Trust open letter on ticket pricing"),
          (r"Confirmation of season ticket prices for 2025/26", "Club confirms 2025/26 season ticket prices")]
ev = []
for p in posts("reddevils"):
    for pat, desc in EVENTS:
        if re.search(pat, p["title"], re.I) and not any(e["desc"] == desc for e in ev):
            ev.append(dict(date=dt.datetime.utcfromtimestamp(p["created_utc"]).strftime("%Y-%m-%d"), desc=desc,
                           comments=p.get("num_comments")))
S["p4"] = dict(events=sorted(ev, key=lambda e: e["date"]), results=load(os.path.join(OUTS, "p4", "p4_results.json")))

# ---- P5 dashboard and P6 privacy
S["p5"] = dict(data=load(os.path.join(OUTS, "p5", "p5_data.json")))
if S["p5"]["data"]:  # verbatim comments stay local: exact quotes can be searched back to their authors
    for a in S["p5"]["data"].get("alerts", []):
        a.pop("examples", None)
S["p6"] = dict(results=load(os.path.join(OUTS, "p6", "p6_results.json")))

# ---- Player research (D:/player-research): site matches 07 workload, 08 fresh substitutes, 09 goalkeeper,
#      10 penalties under pressure (research P17), 11 technique late in matches (research P18)
PR = os.environ.get("PLAYER_DIR", "D:/player-research")
p9 = load(os.path.join(PR, "outputs", "p9", "p9_results.json"))
p10 = load(os.path.join(PR, "outputs", "p10", "p10_results.json"))
p11 = load(os.path.join(PR, "outputs", "p11", "p11_results.json"))
if p10:   # keep the site file small: competition list as counts only
    p10["competitions"] = [dict(name=f'{c["competition"]} {c["season"]}', n=c["n"]) for c in p10["competitions"]]
S["p7"] = dict(results=p9)
S["p8"] = dict(results=p10)
S["p9"] = dict(results=p11)
gm = load(os.path.join(PR, "outputs", "p11", "p11_game_model.json"))
if p11 and gm: S["p9"]["game"] = dict(coef=gm["coef"], n=gm["n"])
S["p10"] = dict(results=load(os.path.join(PR, "outputs", "p17", "p17_results.json")))
p18 = load(os.path.join(PR, "outputs", "p18", "p18_results.json"))
if p18: p18["full_match"].pop("raw_window_vs_first", None)
S["p11"] = dict(results=p18)

os.makedirs(os.path.join(SITE, "data"), exist_ok=True)
with open(os.path.join(SITE, "data", "season.js"), "w", encoding="utf-8") as f:
    f.write("/* Generated by tools/build_data.py. Do not edit by hand. */\nwindow.SEASON = " + json.dumps(S, ensure_ascii=False) + ";\n")
print("season.js written:", S["generated"])
print({k: v for k, v in S["counts"].items()})
print("results present:", {k: bool((S[k].get("results") or S[k].get("data"))) for k in ("p1", "p2", "p3", "p4", "p5", "p6", "p7", "p8", "p9", "p10", "p11")})
print("events:", [(e["date"], e["desc"][:40]) for e in S["p4"]["events"]])
