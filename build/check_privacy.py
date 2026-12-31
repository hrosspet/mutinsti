#!/usr/bin/env python3
"""Refuses to pass if anything private is in ../public. Run after every build, before every publish."""
import json, os, re, sys, unicodedata
HERE = os.path.dirname(os.path.abspath(__file__)); PUB = os.path.normpath(os.path.join(HERE, "..", "public")); sys.path.insert(0, HERE)
import public_data as pd, sources_page as S
flat = lambda s: unicodedata.normalize("NFD", s).encode("ascii", "ignore").decode().lower()
bad, warn = [], []
files = {os.path.relpath(os.path.join(r, f), PUB): os.path.join(r, f) for r, _, fs in os.walk(PUB) for f in fs if ".git" not in os.path.relpath(r, PUB).split(os.sep)}
CFG = json.load(open(os.path.join(HERE, "config.json"))); PICS = bool(CFG["source_pictures"])
ok = re.compile(r"\.(html|css|js|svg|woff2|txt|png)$|^CNAME$|^\.nojekyll$" + (r"|^assets/src/[0-9a-f]{14}\.webp$" if PICS else ""))
bad += [f"file that does not belong on the site: {n}" for n in files if not ok.search(n)]
text = {n: open(p, encoding="utf-8").read() for n, p in files.items() if not n.endswith((".woff2", ".png", ".webp"))}
import living as V
shown = V.people()[0]; LIV = json.loads(text["assets/living.js"][len("window.LIVING="):-1]) if "assets/living.js" in text else dict(people=[], towns={})
if len(shown) != len(LIV["people"]) or any(a["n"] != b["n"] for a, b in zip(shown, LIV["people"])): bad.append("living.js does not match living.json: run build_site.py")
G = pd.build(); P, cl = G["P"], G["cl"]; pub = set(G["pub"])
# 1. every person in the data must pass the rule by themselves
D = json.loads(text["assets/family.js"][len("window.FAM="):-1]); Y = D["ground"] + 100
for p in D["people"]:
    b, d = p.get("b"), p.get("d")
    if b and b > Y - 100 or p["y"] > Y - 100: bad.append(f"born less than 100 years ago: {p['n']} {b or p['y']}")
    if d and d > Y - 30: bad.append(f"died less than 30 years ago: {p['n']} {d}")
    if not d and p["y"] > Y - 110: bad.append(f"no death date and younger than 110 years: {p['n']} {p['y']}")
    extra = set(p) - set("i n s y x g w b ba d h nm p dp t c q qc u L db da nq mn".split())      # qc: which of the links in c are not proven; mn: the maiden name is only very probable
    if extra: bad.append(f"unexpected field {extra} for {p['n']}")
# 1b. above the ground line: only the people of living.json, never an address or a note, and years only for people no longer living
for p in LIV["people"]:
    extra = set(p) - V.FIELDS
    if extra: bad.append(f"unexpected field {extra} for {p['n']}")
    if not p.get("dead") and ("b" in p or "d" in p): bad.append(f"a year for somebody living: {p['n']}")
    if p.get("dead") and p.get("town"): bad.append(f"a town for somebody who is not living: {p['n']}")
    if re.search(r"\d", p["n"] + p.get("born", "") + p.get("town", "")): bad.append(f"a number in the text about {p['n']}")
    if p.get("town") and p["town"] not in LIV["towns"]: bad.append(f"town without a position: {p['town']}")
allowed = {flat(x) for p in shown for x in (p["n"], p["n"].split()[0] + " " + p.get("born", ""), *p["n"].split(), p.get("born", ""))}
# 2. names of everybody who is not public, in every spelling the graph has
public_names = {flat(p["n"]) for p in D["people"]} | {flat((p["n"].split()[0]) + " " + p["h"]) for p in D["people"] if p.get("h")}
priv = set()
def year(q, *ks): return next((int(m.group(1)) for k in ks for e in (q.get("events") or {}).get(k) or [] for m in [re.search(r"\b(1[5-9]\d\d|20\d\d)\b", str(e.get("date") or ""))] if m), None)
for J in pd.PRIVATE["more_graphs_to_check"]:
    J = os.path.join(pd.GRAPH, J)
    j = json.load(open(J, encoding="utf-8"))["people"]; P = {**(j if isinstance(j, dict) else {p["key"]: p for p in j}), **P}
hidden = {k for c in G["dep"] if c not in pub for k in cl[c]}
for k, q in P.items():
    if k in hidden or q.get("private") or (year(q, "birth", "christening") or 0) > Y - 100 or (year(q, "marriage") or 0) > Y - 75 or (year(q, "death", "burial") or 0) > Y - 30:
        for s in {q.get("display_name") or "", f"{q.get('given') or ''} {q.get('surname') or ''}", f"{q.get('given') or ''} {q.get('birth_surname') or ''}"}:
            s = flat(re.sub(r"\([^)]*\)", "", s)).strip(); s = re.sub(r"\s+", " ", s)
            if len(s.split()) >= 2 and s not in public_names: priv.add(s)
private_words = [w.strip() for w in open(os.path.join(HERE, "private_words.txt"), encoding="utf-8") if w.strip() and not w.startswith("#")]
# surnames that only people above the ground have
family = {flat(w) for p in D["people"] for w in (p["n"] + " " + p.get("h", "")).split()}; alone = {flat(p["n"].split()[-1]) for p in shown} - family
cfg = json.load(open(os.path.join(HERE, "config.json"))); URL = "https://" + cfg["domain"] if cfg["domain"] else None
if (text.get("CNAME", "").strip()) != cfg["domain"]: bad.append("CNAME is not the domain of config.json: run build_site.py")
if not URL: warn.append("the domain is not decided (domain in build/config.json)")
for n, t in text.items():
    f = re.sub(r"\s+", " ", flat(re.sub(r"<[^>]+>", " ", t)))
    for s in priv:
        if n == "assets/living.js" and s in allowed: continue          # their names may stand in this one file and nowhere else
        if re.search(r"\b" + re.escape(s) + r"\b", f): bad.append(f"private name in {n}: {s}")
    for w in private_words if n not in S.PAGES else ():          # there S.check looks for them and says where
        if n == "assets/living.js" and any(a.startswith(flat(w)) for a in allowed): continue
        if re.search(r"\b" + re.escape(flat(w)), f): bad.append(f"private word in {n}: {w}")
    if n != "assets/living.js":
        for w in alone:
            if re.search(r"\b" + re.escape(w) + r"\b", f): bad.append(f"surname of somebody living in {n}: {w}")
    if re.search(r"\brozv(od|ed)", f): bad.append(f"a divorce is mentioned in {n}")
    if "doplni se" in f: warn.append(f"{n}: a text still says DOPLNÍ SE (build/content.py)")
    mails = set(re.findall(r"[\w.+-]+@[\w-]+\.[\w.]+", t)) - {cfg["contact_email"]}
    if mails: bad.append(f"e-mail address in {n}: {mails}")
    if n in S.PAGES: continue          # its links lead to the archives: S.check goes through them one by one
    if re.search(r"/Users/|round3|agent_reports|familysearch\.org/|myheritage", t, re.I): bad.append(f"internal path or link in {n}")
    ext = [u for u in re.findall(r"""(?:src|href)=["'](https?://[^"']+)|url\((https?://[^)]+)""", t) for u in u if u and not (URL and u.startswith(URL))]
    if ext: bad.append(f"loads or links to another server in {n}: {ext[:3]}")
    if "data-todo" in t: warn.append(f"{n}: the contact address is not set (contact_email in build/config.json)")
# 3. the page with the sources, and its copy with pictures on this computer
if not any(n in S.PAGES for n in text): bad.append("the page with the sources is missing: run build_site.py")
bad += S.check(PUB, D["people"], priv, public_names, private_words, PICS)
local = os.path.join(HERE, "..", "local")
if os.path.isdir(local): bad += S.check(local, D["people"], priv, public_names, private_words, True)
if S.undone(PUB): warn.append(f"{S.undone(PUB)} people have no sources yet")
print(f"{len(files)} files, {len(D['people'])} people, {len(priv)} private names and {len(private_words)} private words searched for")
import subprocess
git = lambda *a: subprocess.run(["git", "-C", HERE, *a], capture_output=True, text=True).stdout
if git("log", "--branches", "--remotes", "--not", "--glob=*gh-pages", "--oneline", "--", ":/build/living.json", ":/public/assets/living.js").strip(): bad.append("the list of living people is in the history of a source branch")
if git("ls-files", "--", ":/local", ":/public/assets/src", ":/build/cuts_cache.json").strip(): bad.append("pictures of entries are in git")
for w in warn: print("STILL TO DO:", w)
for b in sorted(set(bad)): print("PROBLEM:", b)
print("NOT READY TO PUBLISH" if bad else "Privacy check passed" + (", but see the open point above." if warn else "."))
sys.exit(1 if bad else 0)
