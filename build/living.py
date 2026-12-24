#!/usr/bin/env python3
"""People above the ground line -> ../public/assets/living.js   (called by build_site.py)

living.json is a list made by hand; nobody gets in from the graph by themselves. Published: name, maiden name,
sex, generation, parents, step-parents, partner and town; for people no longer living the years of birth and death instead of
the town. Never a date of somebody living, never an address.
Neither living.json nor living.js is in git: the published copy lives only on the branch gh-pages, which always
has a single commit (publish.sh), so a person who asks to be taken off does not stay in the history.
"""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = os.path.join(HERE, "living.json"); OUT = os.path.join(HERE, "..", "public", "assets", "living.js")
FIELDS = set("n born s gen parents step partner town dead b d roots".split())

def people():
    if not os.path.exists(SRC): return [], {}
    d = json.load(open(SRC, encoding="utf-8")); return [p for p in d["people"] if p.get("show", True)], d["towns"]

def build(ppl, G, xy):
    """ppl: the public people in the order of family.js; xy(lon, lat): position on the site's map."""
    P, towns = people(); at = {p["id"]: i for i, p in enumerate(P)}
    root = {k: i for i, r in enumerate(ppl) for k in r["_k"]}; key = {k: c for c, ks in G["cl"].items() for k in ks}; out = []; used = set()
    for p in P:
        o = dict(n=p["n"], s=p["s"], gen=p["gen"])
        if p.get("born"): o["born"] = p["born"]
        o["parents"] = [at[q] for q in p.get("parents", []) if q in at]
        if any(q in at for q in p.get("step", [])): o["step"] = [at[q] for q in p["step"] if q in at]          # step-parents: on the cards only
        if p.get("partner") in at: o["partner"] = at[p["partner"]]
        if p.get("dead"): o["dead"] = 1; o.update({k: p[k] for k in "bd" if p.get(k)})          # years only for people who are no longer living
        elif p.get("city"): o["town"] = p["city"]; used.add(p["city"])
        c = next((key[k] for k in p["graph"] if k in key), None)          # parents who are below the ground line
        o["roots"] = sorted({root[k] for q in G["par"].get(c, []) for k in G["cl"][q] if k in root})
        assert set(o) <= FIELDS; out.append(o)
    data = dict(people=out, towns={t: xy(towns[t][1], towns[t][0]) for t in sorted(used)})
    open(OUT, "w", encoding="utf-8").write("window.LIVING=" + json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/") + ";")
    tied = {r for o in out for r in o["roots"]}; loose = [r["n"] for i, r in enumerate(ppl) if not r["c"] and i not in tied]
    if loose: print("ROOTS NOT TIED TO ANYBODY ABOVE THE GROUND:", loose)
    print(f"above the ground: {len(out)} people, {sum('dead' not in o for o in out)} living, {len(used)} towns; town not known: {[p['n'] for p in P if not p.get('dead') and not p.get('city')]}")
    return data
