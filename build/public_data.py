#!/usr/bin/env python3
"""Makes the public data set of the site from the private family graph.

THE RULE follows the Czech law on registers (births open after 100 years, deaths after 30): a person is public
only if they were born at least 100 years ago AND died at least 30 years ago. With no death date they must have
been born (or be estimated to have been born) at least 110 years ago. Everyone else is left out completely:
no name, no year, no place, not even an anonymous record. Only the direct ancestors of the root are used, so
collateral relatives and living cousins never enter this file. Free-text notes are never copied.
"""
import collections, hashlib, json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
PRIVATE = json.load(open(os.path.join(HERE, "private.json"), encoding="utf-8"))      # not in git, see README.md
GRAPH = os.path.join(HERE, PRIVATE["graph"])
sys.path.insert(0, GRAPH)
import build_graph as bg
_f = os.path.join(GRAPH, "sources", "corrections.json"); FIX = json.load(open(_f, encoding="utf-8")) if os.path.exists(_f) else {}          # by the id of a person; made by corrections.py there
THIS_YEAR = 2026
OPEN_BEFORE = THIS_YEAR - 100

def year_in(s, span=12):
    """The year of a date as the graph writes it, also of "about 27. března 1728", "18. července 1723 (probable)" or "about 1640-1648".
    An open limit ("before 1791", "between 1731 and 1737") is not a year and gives None."""
    y = bg.year_of(s)
    if y or not s or re.search(r"\b(before|after|between|před|po)\b", s.split(",")[0], re.I): return y
    ys = [int(a) for a in re.findall(r"\b1[4-9]\d\d\b|\b20\d\d\b", s)]
    if not ys or max(ys) - min(ys) > span: return None
    return round((min(ys) + max(ys)) / 2)
def rough(s): return bool(re.search(r"about|asi|kolem|okolo|cca|circa|before|after|probabl| or |\d{4}\s*[-–]\s*\d{4}", s or "", re.I))
def from_register(note):
    """True when the note of a date names a church register: the word itself, or a volume with a page or picture number."""
    return bool(re.search(r"\bregisters?\b|\bmatrik|/d/\d+|\b\d{4,5}/\d+|\b(births|baptisms|vol\.|film|0\d)\b.*\b(p\.|image) ?\d+", note or "", re.I)) and not re.search(r"census|\btrees?\b|\bage\b|\b(no|not)\b", note or "", re.I)

def load():
    d = json.load(open(os.path.join(GRAPH, "rodina.json"), encoding="utf-8"))
    P, R = d["people"], d["relations"]
    P = P if isinstance(P, dict) else {p["key"]: p for p in P}
    return P, R

def build():
    P, R = load()
    cid, cl = bg.cluster_people(P, R)
    par = bg.relation_maps(R, cid)[0]
    root = cid[PRIVATE["root"]]
    hyp = set()
    solid = set()
    for r in R:
        if r["type"] != "parent": continue
        e = (cid.get(r["b"]), cid.get(r["a"]))
        (hyp if r.get("hypothesis") else solid).add(e)
    hyp -= solid
    dep, q, kids = {root: 0}, [root], collections.defaultdict(list)
    for c in q:
        for p in par[c]:
            kids[p].append(c)
            if p not in dep: dep[p] = dep[c] + 1; q.append(p)
    def evs(c, *ks):
        for k in ks:
            for m in cl[c]:
                for e in P[m].get("events", {}).get(k, []) or []: yield e
    def year(c, *ks, span=12, register=True):          # best a date read in a church register, then any written date, then one worked out from an age ("about 1816"); the first of its kind
        ds = [(2 if rough(e["date"]) else 0 if register and from_register(e.get("note")) else 1, year_in(e["date"], span)) for e in evs(c, *ks) if e.get("date")]
        return min((d for d in ds if d[1]), key=lambda d: d[0], default=(0, None))[1]
    B = {c: year(c, "birth", "christening", "baptism") for c in dep}
    D = {c: year(c, "death", "burial", span=0) for c in dep}
    M = {c: year(c, "marriage", register=False) for c in dep}          # somebody can marry twice: the first one counts
    sexes = {c: next((P[m].get("sex") for m in cl[c] if P[m].get("sex")), None) for c in dep}
    pid = lambda c: hashlib.sha1(sorted(cl[c])[0].encode()).hexdigest()[:6]
    fix = {c: FIX.get(pid(c), {}) for c in dep}          # what the check of all sources found (27 Dec 2026)
    for c in dep:
        B[c], D[c] = fix[c].get("b", B[c]), fix[c].get("d", D[c])
    est = {}
    def estimate(c):          # children first: an ancestor can be reached by two lines of different length
        if c in est: return est[c]
        g = []
        kb = [y for y in (estimate(k) for k in kids[c]) if y]
        if kb: g.append(min(kb) - (32 if sexes[c] == "M" else 28))
        if M[c]: g.append(M[c] - (27 if sexes[c] == "M" else 23))
        est[c] = B[c] or fix[c].get("est") or (min(g) if g else None)
        return est[c]
    for c in dep: estimate(c)
    def public(c):
        if D[c] and D[c] > THIS_YEAR - 30: return False
        b = B[c] or est[c]
        return b is not None and b <= (OPEN_BEFORE if D[c] else THIS_YEAR - 110)
    pub = [c for c in dep if public(c)]
    guess = {c for c in dep if B[c] and not any(year_in(e["date"]) == B[c] and not rough(e["date"]) for e in evs(c, "birth", "christening", "baptism") if e.get("date"))}      # birth year only about right
    guess = {c for c in dep if B[c] and fix[c].get("ba", c in guess)}
    return dict(fix=fix, guess=guess, P=P, cl=cl, par=par, dep=dep, kids=kids, B=B, D=D, M=M, est=est, sexes=sexes, pub=pub, root=root, hyp=hyp, evs=evs, cid=cid)

if __name__ == "__main__":
    G = build(); P, cl = G["P"], G["cl"]
    print("ancestors", len(G["dep"]) - 1, "public", len(G["pub"]), "private", len(G["dep"]) - len(G["pub"]))
    for c in sorted(set(G["dep"]) - set(G["pub"]), key=lambda c: G["dep"][c]):
        print("  private", G["dep"][c], [P[m]["display_name"] for m in cl[c]][:1], G["B"][c], G["D"][c], G["est"][c])
    print("top public", [(P[sorted(cl[c])[0]]["display_name"], G["B"][c], G["D"][c]) for c in G["pub"] if any(k not in G["pub"] for k in G["kids"][c])])
    print("est earliest", min(G["est"][c] for c in G["pub"]))
    bad = [(P[sorted(cl[c])[0]]["display_name"], G["est"][c], [G["est"][k] for k in G["kids"][c]]) for c in G["pub"] if any(not 14 <= G["est"][k] - G["est"][c] <= 75 for k in G["kids"][c])]
    print("odd ages", bad)
