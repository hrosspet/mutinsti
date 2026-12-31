#!/usr/bin/env python3
"""Public data + root layout -> ../public/data/family.json   (run by build_site.py)"""
import collections, hashlib, json, math, os, re, sys
import public_data as pd
MAIDEN_PROBABLE = {"MS_ANNA_RABASOVA_BUCEK"}          # the maiden name is very probable, not proven: the card says so (mn). Wedding of 18 Nov 1668, hrosso_graf/agent_reports/rabas_1668_plana.md
HERE = os.path.dirname(os.path.abspath(__file__))
PLACES = json.load(open(os.path.join(HERE, "places.json"), encoding="utf-8"))

# people the graph keeps only as rejected or duplicate alternatives
SKIP = {"AA-ANASTAZIE-DOUBRAVOVA", "FS976947578"}
CHLUM = [(("SB_", "FS_", "FB_", "SC_", "SY_"), "Chlum u Svatého Jana"), (("HT_", "HU_", "PF_", "FJ_"), "Chlum u Štědré")]      # three villages called Chlum; the plain name is the one near Rakovník
UNPROVEN = {"MH232", "RB_HAVEL", "MU_MATEJ_1611", "MU_SALOMENA"}      # links that rest on trees or inference only
OVER = {"MH17": dict(birth_surname="Krajícová"), "MH232": dict(est=1750, nobirth=True),
        # maiden names that stand in the registers, but not yet in the graph (F114, F130, F131, F139)
        "HT_LUDMILA_HAJKOVA": dict(birth_surname="Petrboková"), "FN_ANNA_REHOUTOVA": dict(birth_surname="Řehoutová"), "FS_ANNA_MASOPUSTOVA": dict(birth_surname="Masopustová"), "FG_KATERINA_GILKOVA": dict(birth_surname="Vichrová"),
        "FW_KATERINA_WALNA": dict(birth_surname="Seberová"), "SB_KATERINA_MACHOVA": dict(birth_surname="Janová"), "SB_MARIANA_DANELOVA": dict(birth_surname="Buchtelová"), "SB_KATERINA_MACHACKOVA_SR": dict(birth_surname="Hulková"),
        # married names: English words in the graph, and Antonín "Seidl", who is Antonín Sailer (F137)
        "SC_ANEZKA_JAROSOVA": dict(surname="Jarošová"), "SC_ANEZKA_BENDOVA": dict(surname="Lorencová"), "SY_MARIE_ANNA_STEPANOVA": dict(surname="Walná"), "MR_LUDMILA_KONOPASEK": dict(surname="Sailerová"),
        # places settled later: Štěchovice No. 9 (F114); Jiří lived and died in Panoší Újezd, only his wedding was in Malinová
        "USER_FRANTISKA_ROCNOVA_1887": dict(place="Štěchovice"), "MU_JIRIK_1656": dict(place="Panoší Újezd"),
        "MR_JAKUB_RUZICKA": dict(place="Malinová"), "MU_ANNA_RUZICKOVA": dict(place="Malinová")}      # headman of Malinová, and his daughter
# Trades that stand only in the notes and reports, not in the field "Occupation" of the graph
MORE = {
 "farmer": """MU_JAN_1828 MU_MATEJ_1752 MU_JIRIK_1656 KC_JAN_ZANTOVSKY FS_JAN_SVAGR FR_FRANTISEK_SR FZ_VOJTECH_ZEMAN FZ_JAN_ZEMAN FZ_TOMAS_ZEMAN FZ_JAKUB_SOUHRADA FH_FRANTISEK_HLAVAC FP_PAVEL_PANACEK FS_JOSEF_MASOPUST FS_MATEJ_SEBELIK FS_MATOUS_SEBELIK
   FS_VACLAV_SEBELIK FN_KASPAR_REHOUT FG_PAVEL_GILEK FW_JAKUB_WALNY SB_VAVRINEC_MACH_A SB_BLAZEJ_BENDA SB_VACLAV_ROUBIK SB_TOMAS_STICH MS_JAN_VIKTORA SY_MATOUS_PANACEK SY_JAN_KORBEL SY_KASPAR_WUSTA RB_JAN_KONDEL""",
 "cottager": "MU_MATEJ_KUCHTA MU_JAN_KUCHTA_1829 MU_JAN_KUCHTA_SR MU_JAN_JEZEK FB_JOSEF_SR FB_JAN FV_MATEJ SH_FRANTISEK_STRNAD_SR",
 "headman": "RB_JAN_KONDEL", "burgher": "SY_VIT_PIBERKA", "innkeeper": "KC_JAN_ZANTOVSKY", "mason": "MU_MATEJ_KUCHTA", "brickmaker": "MU_VACLAV_PALKOSKA", "tailor": "MU_JAN_JEZEK", "soldier": "MU_JAN_JEZEK", "carpenter": "FV_MATEJ",
 "upholsterer": "MU_JOSEF_LUKES_1899", "varnisher": "MU_JOSEF_LUKES_1899", "lodger": "FB_FLORIAN SY_JAKUB_HORKY KD_JAN_KASICKA"}
MORE = {t: set(v.split()) for t, v in MORE.items()}
LESS = {"innkeeper": {"SB_MATEJ_VIBLINGER_1737", "MS_VACLAV_LEITNER"}}      # a smith who also sold beer; a reading that is not certain

def place(s):
    if not s: return None
    t = s.replace("č.", "No.")
    R = [("Štědrá parish|Stiedra|Štědrá", None), ("Schl(ö|o)ss(el|l)|Schlössles|[Zz]ámecký mlýn|Castle Mill|Prohoř", "Prohoř"), ("Správka|near Chříč", "Lhota u Chříče"), ("Rabas|Buček|Spálený", "Buček"), ("Burnt Mill", "Líté"),
         ("Mozol", "Lomany"), ("Pobuda|Řemešín", "Řemešín"), ("Neuhof|Nový Dvůr", "Nový Dvůr"), ("Wabrinhof|Vavřín", "Vavřín"), ("Dorn|Lohof|Luhov", "Luhov"), ("Zwaindorf", "Mostky"),
         ("Hodina|Hodyně", "Hodyně"), ("Kis-J", "Malé Jacovce"), ("Dovor|Ujfalu", "Veľké Dvorany"), ("Lazy|Láz|Laz\\)", "Lazy pod Makytou"), ("Vidrn|Vydrn", "Vidrná"), ("Kolárovic", "Kolárovice"),
         ("Kumerau|Komárov", "Komárov"), ("Häusles", "Häusles"), ("Žďár.*Plánice", "Žďár u Plánice"), ("Sohorz|Žďár", "Žďár u Kaplice"), ("Sohors|Žár", "Žár"), ("Sonnberg|Wolfersdorf|Žumberk", "Žumberk"), ("Prague|Praha|Podskal", "Praha"), ("Týnec", "Mariánský Týnec"),
         ("Pořešín", "Pořešín"), ("Lednice", "Lednice"), ("Vrbová Lhota", "Vrbová Lhota"), ("Lhota", "Písková Lhota"), ("St Wenceslas", "Plasy"), ("Kuzmic", "Kuzmice"), ("Bedzany", "Veľké Bedzany"), ("Bytča", "Bytča"), ("Skoky", "Skoky"),
         ("Vtelno", "Jizerní Vtelno"), ("Krnsko$", "Krnsko"), ("Stránov", "Stránov"), ("Praßles", "Zbraslav u Štědré"), ("^Rataje", "Rataje nad Sázavou"), ("^Chum ", "Chlum"), ("Horkách", "Horky nad Jizerou"),
         ("for Hvozd", "Hvozd"), ("Lomnička", "Lomnička"), ("farm, Obora", "Obora"), ("farm, Bílov", "Bílov"), ("^parish Kvášňovice", "Kvášňovice"), ("^Urmince", "Urmince"), ("^Pašovice", "Pašovice"), ("^Čičenice", "Číčenice"), ("^Panoší Újezd", "Panoší Újezd"), ("^Říčany", "Říčany")]
    if re.match(r"Chlum", t) and "Štědrá" in t: return "Chlum u Štědré"
    if re.match(r"Hvozd No\. 21|Hvozd.*Manětín", t): return "Hvozd u Manětína"
    if "parish; born at" in t: t = t.split("born at")[1]
    for rx, n in R:
        if n and re.search(rx, t): return n
    b = re.sub(r"\s+No\..*|,.*|\s*\(.*|\?$|\s+\d+(/\d+)?$", "", t).strip()      # house numbers, church names and remarks
    if b in PLACES: return b
    if b.startswith("Štědrá"): return "Štědrá"
    if "Štědrá" in t: return "Štědrá"
    return None

TR = [("miller|master of the mill|mlyn[aá]ř", "miller"), ("tinsmith", "tinsmith"), ("(?<!tin)smith|farrier", "smith"), ("shepherd|herdsman", "shepherd"), ("headman|reeve|rychtář|village mayor|village judge|judge of|judex|magistrate|Richter", "headman"), ("baker|pekař", "baker"),
      ("steward|granar", "steward"), ("carpenter", "carpenter"), ("wheelwright", "wheelwright"), ("cooper", "cooper"), ("weaver", "weaver"), ("tailor", "tailor"), ("shoemaker", "shoemaker"),
      ("mason|bricklayer", "mason"), ("brickmaker", "brickmaker"), ("innkeeper|beer", "innkeeper"), ("railway", "railwayman"), ("soldier|dragoon", "soldier"), ("gardener", "gardener"), ("burgher|councillor", "burgher"),
      ("farmer\\b(?!s)|hospodář|rolník|sedlák|peasant", "farmer"), ("cottager|smallholder|baráčník", "cottager"), ("labour|servant|\\bTag", "labourer"), ("lodger|podruh", "lodger"),
      ("butcher", "butcher"), ("forester|gamekeeper", "forester"), ("schoolmaster", "schoolmaster"), ("glazier", "glazier"), ("factory|machine|fitter", "fitter")]
def trades(c, P, cl, sex=None):
    out = []
    for k in cl[c]:
        texts = [v for f, v in (P[k].get("other_fields") or {}).items() if f.lower().startswith("occupation")]
        texts += [e.get("note") or "" for e in (P[k].get("events") or {}).get("occupation", [])]
        for v in texts:
            v = v.replace("headman's wife ('Richterin", "").replace("headman's wife", "").replace("Richterin", "")
            for rx, t in TR:
                if re.search(rx, v, re.I) and not (t == "miller" and "mill worker" in v) and not (t == "shepherd" and "probably steward" in v) and t not in out: out.append(t)
        out += [t for t in MORE if k in MORE[t] and t not in out]
        out = [t for t in out if k not in LESS.get(t, ())]
    if sex == "F": out = [{"innkeeper": "hostess"}[t] for t in out if t == "innkeeper"]      # the words for trades are masculine
    return out

def clean(s):
    return re.sub(r"\s*\([^)]*\)|,.*|\?", "", s or "").strip()

def export():
    G = pd.build(); P, cl, par, dep, kids = G["P"], G["cl"], G["par"], G["dep"], G["kids"]
    skip = {c for c in dep if set(cl[c]) & SKIP}
    # drop what hangs only from a skipped person
    pub = [c for c in G["pub"] if c not in skip]
    pubs = set(pub)
    par = {c: [p for p in par[c] if p not in skip] for c in dep}
    for c in pub:
        for k in cl[c]:
            o = OVER.get(k, {})
            if "est" in o: G["est"][c] = o["est"]
            if o.get("nobirth"): G["B"][c] = None
    for c in pub:          # two proven mothers or fathers: two people of the same name were joined in the graph
        for sex in "MF":
            two = [p for p in par[c] if G["sexes"][p] == sex and (c, p) not in G["hyp"]]
            if len(two) > 1: print("  TWO PARENTS OF ONE SEX:", sorted(cl[c]), [sorted(cl[p])[0] for p in two])
    size = {}
    def sz(c, seen=()):
        if c not in size: size[c] = 1 + sum(sz(p) for p in par[c])
        return size[c]
    # ---- horizontal order: father's side | child | mother's side, so that every child stands between its parents.
    # The name line is the taproot in the middle; the other great branches are placed left and right of it.
    # An ancestor reached by two lines hangs under one child only (a proven link goes first); the other link is drawn as a side root.
    root = G["root"]; order = []
    kids = {c: sorted(set(k for k in kids[c] if k in dep and k not in skip), key=lambda k: ((k, c) in G["hyp"], dep[k], sorted(cl[k])[0])) for c in dep}
    def walk(c, flip=False):
        ps = sorted((p for p in par[c] if kids[p][0] == c), key=lambda p: (G["sexes"][p] != "M", sorted(cl[p])[0]))
        if flip: ps.reverse()
        half = (len(ps) + 1) // 2          # more than two when there are two candidates for one parent
        for p in ps[:half]: walk(p, flip)
        order.append(c)
        for p in ps[half:]: walk(p, flip)
    for k in pd.PRIVATE["branches_left_to_right"]: walk(next(c for c in dep if k in cl[c]))
    order = [c for c in order if c in pubs]
    idx = {c: i for i, c in enumerate(order)}
    # x: every person without public parents gets one slot; others stand at the middle of their parents
    slot = 0; x = {}
    for c in order:
        if not [p for p in par[c] if p in idx and kids[p][0] == c]: x[c] = slot; slot += 1
    def mid(c):
        if c not in x: ps = [mid(p) for p in sorted(par[c]) if p in idx and kids[p][0] == c]; x[c] = sum(ps) / len(ps)
        return x[c]
    for c in pub: mid(c)
    lo, hi = min(x.values()), max(x.values())
    ids = {c: i for i, c in enumerate(sorted(pub, key=lambda c: (dep[c], x[c], G["sexes"][c] or "", sorted(cl[c])[0])))}
    people = []
    for c in sorted(pub, key=ids.get):
        ks = sorted(cl[c]); get = lambda f: next((clean(P[k].get(f)) for k in ks if clean(P[k].get(f))), "")
        given, sur, born = get("given"), get("surname"), get("birth_surname")
        for k in ks: born = OVER.get(k, {}).get("birth_surname", born); sur = OVER.get(k, {}).get("surname", sur)
        name = (given + " " + (born or sur)).strip()
        unknown_maiden = G["sexes"][c] == "F" and not born
        if unknown_maiden: name = given or "?"
        given_kid = next((k for k in kids[c] if k in pubs), None)
        where = {}
        for kind, keys in (("b", ("birth", "christening", "baptism")), ("m", ("marriage",)), ("r", ("residence",)), ("d", ("death", "burial"))):
            if kind == "b" and any(OVER.get(k, {}).get("nobirth") for k in ks): continue
            for e in G["evs"](c, *keys):
                q = place(e.get("place"))
                if q == "Chlum": q = next((n for pre, n in CHLUM if any(k.startswith(pre) for k in ks)), q)
                if q and q in PLACES and PLACES[q]: where.setdefault(kind, q)
        pl = next((OVER[k]["place"] for k in ks if "place" in OVER.get(k, {})), None) or where.get("b") or where.get("r") or where.get("m") or where.get("d")
        approx = c in G["guess"]; fx = G["fix"][c]
        if "p" in fx: pl = fx["p"]
        if "s" in fx: born, sur = (fx["s"], sur) if G["sexes"][c] == "F" else (born, fx["s"])
        if "s" in fx or "n" in fx: unknown_maiden = False
        name = fx.get("n", name); sur = fx.get("h", sur)
        name = name.replace("Mutínsk", "Mutinsk").replace("Joannis ", "Joannes "); sur = sur.replace("Mutínsk", "Mutinsk")
        rec = dict(i=hashlib.sha1(ks[0].encode()).hexdigest()[:6], n=name, s=G["sexes"][c], y=G["est"][c], x=round((x[c] - lo) / (hi - lo), 4), g=dep[c], w=size.get(c) or sz(c))
        if G["B"][c]: rec["b"] = G["B"][c]
        if approx: rec["ba"] = 1
        if G["D"][c]: rec["d"] = G["D"][c]
        rec.update({k: 1 for k in ("db", "da", "nq") if fx.get(k) and (k == "nq" or G["D"][c])})      # db: dead by that year; da: the entry is only probably theirs; nq: the reading of the surname is not certain
        if set(ks) & MAIDEN_PROBABLE: rec["mn"] = 1
        rec["_s"] = "" if unknown_maiden else (born or sur).replace("Mutínsk", "Mutinsk")
        if unknown_maiden and sur: rec["h"] = sur; rec["nm"] = 1           # known only by her husband's name
        elif sur and born and G["sexes"][c] == "F" and sur != born: rec["h"] = sur
        if pl: rec["p"] = pl
        dp = fx.get("dp", where.get("d"))
        if dp and dp != pl: rec["dp"] = dp
        t = trades(c, P, cl, G["sexes"][c])
        t = [q for q in t + [q for q in fx.get("t+", []) if q not in t] if q not in fx.get("t-", [])]
        if t: rec["t"] = t
        cs = [k for k in kids[c] if k in pubs]
        rec["c"] = [ids[k] for k in cs]
        weak = [k for k in kids[c] if (k, c) in G["hyp"]]
        if (weak and len(weak) == len(kids[c])) or set(ks) & UNPROVEN: rec["q"] = 1      # no proven link to anybody
        elif weak: rec["qc"] = [ids[k] for k in weak if k in ids]      # proven through one child, not through these
        if "q" in fx: rec.pop("q", 0); rec.pop("qc", 0); rec.update({"q": 1} if fx["q"] else {})
        rec["_k"] = ks
        people.append(rec)
    # the proven part: everything on the path below an unproven link is unproven too
    def unproven(i):
        r = people[i]
        return bool(r.get("q") or (r["c"] and all(k in r.get("qc", []) or unproven(k) for k in r["c"])))
    for i, r in enumerate(people):
        if unproven(i): r["u"] = 1
    # name line
    i = next(r for r in people if pd.PRIVATE["name_line_starts_at"] in r["_k"])
    while i:
        i["L"] = 1; me = people.index(i)
        i = next((r for r in people if me in r["c"] and r["s"] == "M"), None)
    return people, G

if __name__ == "__main__":
    people, G = export()
    print(len(people), "people;", "no place", sum("p" not in r for r in people), "; unproven", sum("u" in r for r in people), "; dates estimated", sum("b" not in r for r in people))
    print("name line", [(r["n"], r.get("b"), r["y"], r["x"], r.get("u")) for r in people if r.get("L")])
    print(collections.Counter(t for r in people for t in r.get("t", [])).most_common())
    print("places", len({r["p"] for r in people if "p" in r}))
    print("top", [(r["n"], r["x"], r["w"]) for r in people if not r["c"]])
    un = collections.Counter(e["place"] for c in G["pub"] for k in ("birth", "christening", "marriage", "death", "burial", "residence") for e in G["evs"](c, k) if e.get("place") and not place(e["place"]))
    print("unplaced", un)
    print([r["n"] for r in people if not re.match(r"^[\w ]+$", r["n"])][:40])
    print("multi child", [(r["n"], r["c"]) for r in people if len(r["c"]) > 1][:10])
