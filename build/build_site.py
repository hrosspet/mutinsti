#!/usr/bin/env python3
"""Builds the site of the Mutinský family into ../public from the private graph. Usage: python3 build_site.py
Only ../public is meant to be published. Settings are in config.json."""
import json, os, re, shutil, subprocess, sys, html, collections, datetime, hashlib
HERE = os.path.dirname(os.path.abspath(__file__)); PUB = os.path.normpath(os.path.join(HERE, "..", "public")); LOCAL = os.path.normpath(os.path.join(HERE, "..", "local"))          # local/: with the pictures of the entries, never published
sys.path.insert(0, HERE)
import export as X, content as C, art as A, living as V, sources_page as S
from fontTools import subset
E = html.escape
CFG = json.load(open(os.path.join(HERE, "config.json")))
GROUND = CFG["build_year"] - 100
URL = "https://" + CFG["domain"] if CFG["domain"] else ""          # not decided yet: then no absolute addresses

def fonts():
    os.makedirs(f"{PUB}/fonts", exist_ok=True)
    uni = "U+0020-007E,U+00A0-017F,U+0192,U+01CD-01DC,U+2010-2015,U+2018-201F,U+2026,U+20AC,U+00D7"
    for src, out in (("lmroman10-bold.otf", "lm-bold"), ("ClearSans-Regular.ttf", "clearsans-regular"), ("ClearSans-Italic.ttf", "clearsans-italic"), ("ClearSans-Bold.ttf", "clearsans-bold")):
        o = f"{PUB}/fonts/{out}.woff2"
        if not os.path.exists(o): subset.main([os.path.join(HERE, "fonts_src", src), f"--unicodes={uni}", "--flavor=woff2", "--layout-features=kern,liga,mark,mkmk,ccmp", f"--output-file={o}"])
    o = f"{PUB}/fonts/lm-bold-slanted.woff2"      # the song
    if not os.path.exists(o):
        import tempfile, slant_font
        with tempfile.TemporaryDirectory() as d:
            slant_font.slant(os.path.join(HERE, "fonts_src", "lmroman10-bold.otf"), f"{d}/s.otf"); subset.main([f"{d}/s.otf", f"--unicodes={uni}", "--flavor=woff2", "--layout-features=kern,liga,mark,mkmk,ccmp", f"--output-file={o}"])

def project(places):
    """lon/lat to the map's own flat picture"""
    import math
    kx = math.cos(math.radians(49.8)); rings = {c: json.load(open(os.path.join(HERE, f"border_{c}.json"))) for c in ("CZ",)}
    def flat(r):
        if r and isinstance(r[0][0], (int, float)): return [r]
        return [q for s in r for q in flat(s)]
    rr = {c: flat(r["coordinates"]) for c, r in rings.items()}; al = [p for r in rr.values() for q in r for p in q]
    lon = [p[0] for p in al]; lat = [p[1] for p in al]
    if max(lon) > 40: raise SystemExit("borders are lat/lon, expected lon/lat")
    x0, y1 = min(lon), max(lat); s = 1000 / ((max(lon) - x0) * kx)
    f = lambda lo, la: (round((lo - x0) * kx * s, 1), round((y1 - la) * s, 1))
    paths = "".join('<path class="land" d="M' + "L".join("%s %s" % f(*p) for p in q) + 'Z"/>' for r in rr.values() for q in r)
    towns = {"Praha": (50.0875, 14.4213), "Plzeň": (49.7475, 13.3776), "České Budějovice": (48.9747, 14.4747), "Karlovy Vary": (50.2306, 12.8717), "Liberec": (50.7671, 15.0562), "Hradec Králové": (50.2092, 15.8328), "Brno": (49.1951, 16.6068), "Ostrava": (49.8209, 18.2625)}
    names = ""
    for t, (la, lo) in towns.items():
        x, y = f(lo, la); left = t in ("Praha", "Liberec", "Ostrava", "České Budějovice")          # there are villages right of them
        names += f'<circle class="town" cx="{x}" cy="{y}" r="2.4"/><text x="{x + (-6 if left else 6):.1f}" y="{y+4.5:.1f}" text-anchor="{"end" if left else "start"}">{t}</text>'
    return paths, names, [[f(*p) for p in q] for r in rr.values() for q in r], {k: f(v["lon"], v["lat"]) for k, v in places.items() if v}, round((y1 - min(lat)) * s), f

def earclip(r):
    """Cuts a country outline into triangles for the 3D map."""
    r = [p for i, p in enumerate(r) if p != r[i - 1]]; area = lambda a, b, c: (b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0])
    if sum(p[0]*q[1] - q[0]*p[1] for p, q in zip(r, r[1:] + r[:1])) < 0: r.reverse()
    out = []
    while len(r) > 3:
        for i in range(len(r)):
            a, b, c = r[i - 1], r[i], r[(i + 1) % len(r)]
            if area(a, b, c) > 0 and not any(area(a, b, p) >= 0 and area(b, c, p) >= 0 and area(c, a, p) >= 0 for p in r if p not in (a, b, c)): out += [a, b, c]; r.pop(i); break
        else: break
    return out + r

def shell(body, title, desc, path, extra="", cls="", folk=False):      # folk: with the motifs of folk.js
    return f'''<!DOCTYPE html>
<html lang="cs"{f' class="{cls}"' if cls else ""}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{E(title)}</title><meta name="description" content="{E(desc)}">{f'<link rel="canonical" href="{URL}/{path.replace("index.html", "")}">' if URL else ""}
<meta property="og:title" content="{E(title)}"><meta property="og:description" content="{E(desc)}"><meta property="og:locale" content="cs_CZ"><meta property="og:image" content="{URL + "/" if URL else ""}assets/og.png"><meta property="og:type" content="website"><meta name="twitter:card" content="summary_large_image">
{'<meta name="robots" content="noindex">' if not CFG["search_engines"] else ""}<link rel="icon" href="assets/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="assets/site.css">{'<link rel="stylesheet" href="assets/folk.css"><script src="assets/folk.js"></script>' if folk else ""}{extra}</head>
<body{f' class="{cls}"' if cls else ""}>{body}</body></html>'''

def generations(G, pub):
    """The longest line, counted from the youngest generation above the ground: the children of the root are the first, the root the second."""
    memo = {G["root"]: 2}; on = set()
    def g(c):
        if c not in memo: memo[c] = 1 + max((g(k) for k in G["kids"][c] if k in G["dep"]), default=1)
        return memo[c]
    return max(g(c) for c in pub)

def main():
    fonts(); ppl, G = X.export(); os.makedirs(f"{PUB}/assets", exist_ok=True)
    key = {k: i for i, r in enumerate(ppl) for k in r["_k"]}
    for r in ppl:
        if r["n"].endswith("(?)"): r["n"] = r["n"][:-3].strip()
    clean = [{k: v for k, v in r.items() if not k.startswith("_") and not (v is None or v is False or v == "" or v == [])} | {"c": r["c"]} for r in ppl]
    land, towns, rings, xy, mh, proj = project(json.load(open(os.path.join(HERE, "places.json")))); used = {r.get("p") for r in ppl} | {r.get("dp") for r in ppl}; xy = {k: v for k, v in xy.items() if k in used}
    first = min(r["y"] for r in ppl); data = dict(ground=GROUND, first=first, people=clean, places=xy)
    def write(name, text): open(f"{PUB}/{name}", "w", encoding="utf-8").write(text)
    shutil.rmtree(f"{PUB}/cs", ignore_errors=True)
    if not CFG["domain"] and os.path.exists(f"{PUB}/CNAME"): os.remove(f"{PUB}/CNAME")
    json_ = lambda o: json.dumps(o, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    open(f"{PUB}/assets/family.js", "w").write("window.FAM=" + json_(data) + ";")
    alive = V.build(ppl, G, proj)
    open(f"{PUB}/assets/map.js", "w").write("window.MAP=" + json_(dict(tree=[260, 230], rings=rings, tris=[p for r in rings for p in earclip(r)])) + ";")          # tree: where it stands, between the regions of the villages
    surn = collections.defaultdict(list)
    masc = {r["_s"] for r in ppl if r["s"] == "M"}
    for r in ppl: surn[C.norm_surname(r["_s"], masc)].append(r)
    gmax = generations(G, [c for c, ks in G["cl"].items() if set(ks) & set(key)]); n, nn = len(ppl), sum(1 for s in surn if s); unp = sum(1 for r in ppl if r.get("q") or r.get("u")); tr = collections.Counter(t for r in ppl for t in r.get("t", []))
    inner, fall, _ = A.tree(CFG["tree_seed"]); wm = A.wordmark(); open(f"{PUB}/assets/favicon.svg", "w").write(A.favicon()); missing = [s[0] for s in C.STORIES if s[0] not in key]
    if missing: print("STORIES WITHOUT A PERSON (left out):", missing)
    mail = CFG["contact_email"]; t = C.T["cs"]; t3 = C.T3["cs"]; site = ": " + t["site"]; fill = dict(n=n, ground=GROUND, gen=gmax, vill=len({r.get("p") for r in ppl if r.get("p")}), unproven=unp, s=nn, email=mail, first=first)
    def f(s, **k):
        for a, b in (fill | k).items(): s = s.replace("{" + a + "}", str(b))
        return s
    def court():      # "38 sedláků, 12 mlynářů a 3 kováři"
        o = [f"{c}\u00a0{C.TRADES[k][1] if c < 5 else C.TRADES[k][2]}" for k, c in tr.most_common() if k in C.TRADES and c >= 3]
        return ", ".join(o[:-1]) + " a " + o[-1]
    fill["court"] = court()
    par = lambda x, cls="": f'<p{f" class={cls}" if cls else ""}>{E(f(x))}</p>' if x else ""          # an empty text leaves no empty paragraph
    lines = lambda x: "".join(f"<span>{E(l)}</span>" for l in x)
    st = sorted((s for s in C.STORIES if s[0] in key), key=lambda s: -s[1])
    plates = "".join(f'<article class="story" data-y="{s[1]}" data-i="{key[s[0]]}"><h3>{E(s[2])}</h3><p>{E(s[3])}</p></article>' for s in st)
    def house(i, sign, label, h, sub, dl, heads_h, note, heads):      # one line of the family: its sign, a few facts, and the heads one after another
        rows = "".join(f"<dt>{E(a)}</dt><dd>{E(f(b))}</dd>" for a, b in dl if b); first = f'<li class="priv"><span>{E(note)}</span></li>' if note else ""
        line = "".join(f'<li><b>{E(x[0])}</b>' + "".join(f"<span>{E(y)}</span>" for y in x[1:] if y) + "</li>" for x in heads)
        return f'<section class="house" id="{i}"><div>{A.emblem(E(label), sign)}</div><div><h2>{E(h)}</h2>{par(sub, "sub")}<dl>{rows}</dl>\n<h3 class="heads">{E(heads_h)}</h3><ol class="line">{first}{line}</ol></div></section>'
    nav = "".join(f'<a href="#{i}">{E(x)}</a>' for i, x in t["nav"]); treepage, namespage, sourcepage, fruit = "tree.html", "names.html", "zdroje.html", CFG["fruit"]; w = C.SRC["cs"] | dict(unproven=t["p_unproven"], unproven2=t["p_unproven2"])
    ui = dict(tree=treepage, hud=t["hud"], hud1=t["hud1"], open=t["open"], realm=t["realm_out"], play=f(t["realm_play"]), pause=t["realm_pause"], fruit=fruit)
    contact = f'<a class="btn" href="mailto:{E(mail)}">{E(f(t["contact_btn"]))}</a>' if mail else f'<a class="btn" href="#contact" data-todo="contact">{E(t.get("contact_open", "Napsat nám"))}</a>'      # without an address the button leads nowhere and check_privacy.py says so
    song = f'<figure class="verse"><blockquote lang="cs">{lines(C.SONG)}</blockquote><figcaption>{E(t["song_src"])}</figcaption></figure>'
    def pair(a, b, where, years, text):      # one family, two names; the house number becomes the plate on the wall
        no = re.search(r"č\.\s?(\d+)", where or ""); src = ", ".join(x for x in (where, years) if x)
        return f'<li><span class="plate{"" if no else " none"}" aria-hidden="true">{no.group(1) if no else ""}</span><div><strong>{E(a)} <span><i>{E(t.get("name_then", "potom"))}</i> {E(b)}</span></strong><p><b>{E(src)}</b>{" " + E(text) if text else ""}</p></div></li>'
    hero = f'''<div class="hero"><div class="words"><h1>{wm}</h1><p class="lead">{E(t["lead"])}</p><p class="intro">{E(f(t["intro"]))}</p><p class="intro"><a href="{treepage}">{E(t["hero_link"])}</a></p></div>
<div class="treebox"><a href="{treepage}" tabindex="-1" aria-hidden="true"><svg aria-hidden="true" viewBox="120 0 660 1003">{inner}<g id="drop" data-x="{fall[0]:.0f}" data-y="{fall[1]:.0f}" transform="translate({fall[0]:.0f} {fall[1]:.0f})">{A.fruit_svg(.6)}</g></svg></a><p class="fallen">{E(t["motto"])}</p></div>{A.grass()}</div>'''
    body = f'''<a class="skip" href="#house">{E(t["skip"])}</a>
<header class="sky"><nav class="top" aria-label="{E(t["home"])}">{nav}<a class="push" href="roots3d.html">{E(t3["nav"])}</a><a href="{treepage}">{E(t["nav_tree"])}</a><a href="{namespage}">{E(t["nav_names"])}</a><a href="{sourcepage}">{E(w["nav"])}</a></nav>
{hero}</header>
<main><section class="earth" id="roots" aria-label="{E(t["rootslabel"])}"><div class="hud" aria-hidden="true"><b></b><span></span></div><canvas aria-hidden="true"></canvas><div class="over"><div class="groundnote"><p>{E(f(t["ground"]))}</p><p class="hint"><span class="m">{E(t["hint"])}</span><span class="t">{E(t["hint_touch"])}</span></p></div>
{plates}<div class="bottom"><h2>{E(t["bottom_h"])}</h2>{par(t["bottom"])}<p><a href="{treepage}">{E(t["nav_tree"])}</a></p></div><div class="tip" role="status"></div></div></section>
{house("house", "mutinsti", t["arms_label"], t["house_h"], t["house_sub"], t["dl"], t["heads_h"], t["heads_note"], C.HEADS)}
{house("rabas", "rabas", t["rabas_arms"], t["rabas_h"], t["rabas_sub"], t["rabas_dl"], t["rabas_heads_h"], t["rabas_note"], C.RABAS)}
<section class="both" id="sign">{A.emblem(E(t["sign_arms"]), "family")}<div><h2>{E(t["sign_h"])}</h2>{par(t["sign_p"])}</div></section>
<section class="name" id="name"><h2>{E(t["name_h"])}</h2>{song}<div class="cols">{par(t["name_p1"])}{par(t["name_p2"])}</div><ol class="pairs">{"".join(pair(*x) for x in C.NAMES)}</ol></section>
<section class="realm" id="realm"><div class="head"><div><h2>{E(t["realm_h"])}</h2>{par(t["realm_p"])}</div><output id="realm-out" for="realm-year"></output></div>
<div class="ctl"><button type="button" id="realm-play">{E(f(t["realm_play"]))}</button><label><span class="sr">{E(t["realm_year"])}</span><input type="range" id="realm-year" min="{first}" max="{GROUND-6}" value="1790"></label></div>
<svg id="realm-map" viewBox="-6 -6 1012 {mh+12}" role="img" aria-label="{E(t["realm_h"])}">{land}<g class="dots"></g><g pointer-events="none">{towns}</g></svg>{par(t["realm_note"], "fine")}</section>
<section class="sources" id="sources"><h2>{E(t["src_h"])}</h2><div class="cols">{"".join(par(s) for s in t["src"])}</div><p class="all"><a href="{sourcepage}">{E(t["src_all"])}</a></p></section>
<section class="kin" id="contact"><h2>{E(t["contact_h"])}</h2>{par(t["contact_p"])}{contact}<a class="more" href="{namespage}">{E(f(t["contact_names"]))}</a></section></main>
<footer>{par(t["foot"])}{par(t["foot_map"])}{par(t["foot_fonts"])}</footer>
<script>window.UI={json_(ui)}</script><script src="assets/family.js"></script><script src="assets/roots.js"></script><script src="assets/home.js"></script>'''
    write("index.html", shell(body, t["title"], f(t["desc"]), "index.html", folk=True))
    # the full tree
    ui2 = {k: t["p_" + k] for k in "mn about born est died diedby village trade parents child noparents step stepchild private unproven unproven2 husband nomaiden partner children town dead nee siblings above".split()} | dict(close=t["close"], sources=[sourcepage, w["nav"]], noresult=t["noresult"], trades={k: v[0] for k, v in C.TRADES.items()}, fruit=fruit)
    tales = {}
    for s in reversed(st): tales.setdefault(key[s[0]], []).extend(s[2:4])          # title, text; a person can have more than one story
    body = f'''<canvas id="map" tabindex="0" aria-label="{E(t["tree_help"])}"></canvas><h1 class="sr">{E(t["tree_title"])}</h1>
<div class="bar"><a class="home" href="./" aria-label="{E(t["home"])}">{wm}</a><form class="find" role="search"><label class="sr" for="q">{E(t["search"])}</label><input id="q" type="search" autocomplete="off" placeholder="{E(t["search"])}"><ul id="hits" hidden></ul></form><a href="roots3d.html">{E(t3["nav"])}</a><a class="names-l" href="{namespage}">{E(t["nav_names"])}</a><a class="names-l" href="{sourcepage}">{E(w["nav"])}</a></div>
<p class="helpline">{E(t["tree_help"])}</p><div class="zoom"><button type="button" id="zout" aria-label="{E(t["zout"])}">−</button><button type="button" id="zin" aria-label="{E(t["zin"])}">+</button><button type="button" id="fit">{E(t["fit"])}</button></div><aside class="card" id="card" hidden aria-live="polite"></aside>
<script>window.UI={json_(ui2)};window.TALES={json_(tales)}</script><script src="assets/family.js"></script><script src="assets/living.js"></script><script src="assets/roots.js"></script><script src="assets/crown.js"></script><script src="assets/tree.js"></script>'''
    write("tree.html", shell(body, t["tree_title"] + site, f(t["desc"]), "tree.html", cls="full", folk=True))
    # the same roots in three dimensions
    def living(x): return re.sub(r"\{(.*?)\}", r'<span class="liv" hidden>\1</span>', E(x))    # {words} for people above the ground; roots3d.js shows them
    def always(x): return re.sub(r"\{.*?\}", "", x)
    ui3 = ui2 | dict(hud=t["hud"], hud1=t["hud1"], turn=t3["turn"], stop=t3["stop"])
    body = f'''<canvas id="gl"></canvas><canvas id="over" tabindex="0" aria-label="{E(always(t3["help"]))}"></canvas><h1 class="sr">{E(t3["title"])}</h1>
<div class="bar"><a class="home" href="./" aria-label="{E(t["home"])}">{wm}</a><span class="intro3">{living(t3["intro"])}</span><a class="names-l" href="{treepage}">{E(t["flat"])}</a><a class="names-l" href="{sourcepage}">{E(w["nav"])}</a></div>
<p id="no3d" class="note3" hidden>{E(t3["no3d"])} <a href="{treepage}">{E(t["nav_tree"])}</a></p>
<div class="left3"><p class="help3"><span class="m">{living(t3["help"])}</span><span class="t">{E(t3["help_touch"])}</span></p><button type="button" id="prev">{E(t3["prev"])}</button><button type="button" id="next" class="main">{E(t3["next"])}</button></div>
<div class="hud3"><b></b><span></span><label><span class="sr">{E(t3["year"])}</span><input type="range" id="yr" min="{first}" max="{GROUND}" value="{GROUND}"></label></div>
<div class="zoom z3"><button type="button" id="turn"></button><button type="button" id="side">{E(t3["side"])}</button><button type="button" id="above">{E(t3["above"])}</button><button type="button" id="zout" aria-label="{E(t["zout"])}">−</button><button type="button" id="zin" aria-label="{E(t["zin"])}">+</button></div><aside class="card" id="card" hidden aria-live="polite"></aside>
<script>window.UI={json_(ui3)};window.TALES={json_(tales)};window.TOUR={json_(list(dict.fromkeys(key[s[0]] for s in st)))}</script><script src="assets/family.js"></script><script src="assets/living.js"></script><script src="assets/map.js"></script><script src="assets/roots3d.js"></script>'''
    write("roots3d.html", shell(body, t3["title"] + site, always(t3["intro"]), "roots3d.html", cls="full"))
    rows = ""
    for s in sorted(surn, key=lambda s: (not s, C.sortkey(s))):
        rs = surn[s]; ys = sorted(r["y"] for r in rs); vs = collections.Counter(r["p"] for r in rs if r.get("p"))
        rows += f'<tr><td>{E(s or t["names_nomaiden"])}</td><td class="num">{len(rs)}</td><td class="num">{ys[0]}{"–" + str(ys[-1]) if ys[-1] != ys[0] else ""}</td><td class="v">{E(", ".join(v for v, _ in vs.most_common(12)))}</td></tr>'
    body = f'''<div class="plain"><nav class="top"><a href="./">{E(t["home"])}</a><a href="{treepage}">{E(t["nav_tree"])}</a><a href="roots3d.html">{E(t3["nav"])}</a><a href="{sourcepage}">{E(w["nav"])}</a></nav><h1>{E(t["names_title"])}</h1>{par(t["names_p"])}<table class="names"><thead><tr>{"".join(f'<th scope="col"{" class=v" if i == 3 else ""}>{E(c)}</th>' for i, c in enumerate(t["names_cols"]))}</tr></thead><tbody>{rows}</tbody></table></div>'''
    write("names.html", shell(body, t["names_title"] + site, f(t["names_p"]), "names.html"))
    # where every fact comes from
    src = S.Sources(ppl, "mutinsti")
    entry = lambda title, ids=(), person=None, parts=(): dict(title=title, ids=[title, *ids], person=person, parts=parts)
    texts = [(t["src_stories"], [entry(s[2], (s[0],) if [x[0] for x in st].count(s[0]) == 1 else (), key[s[0]]) for s in st]),
             (t["src_texts"], [entry(t["house_h"], ("house", *(x[0] for x in C.HEADS)), parts=("family", "house", "mutinsti")), entry(t["rabas_h"], ("rabas",), parts=("rabas", "rabasove")), entry(t["name_h"], ("name", *(x[0] for x in C.NAMES), *(x[1] for x in C.NAMES)), parts=("names", "name")), entry(t["realm_h"], ("realm",), parts=("realm",)), entry(t["bottom_h"].rstrip("."), ("bottom",), parts=("bottom",))])]
    trade = lambda k, sex: w["women"].get(k) if sex == "F" and k in w["women"] else w["trades"].get(k) or C.TRADES.get(k, (None,))[0]
    def sources(cuts):
        return shell(src.page(w, "cs", nav=f'<a href="./">{E(t["home"])}</a><a href="{treepage}">{E(t["nav_tree"])}</a><a href="roots3d.html">{E(t3["nav"])}</a><a href="{namespage}">{E(t["nav_names"])}</a>', tree=treepage, trade=trade, bind=C.bind, cuts=cuts, texts=texts,
            groups=[(s, [key[r["_k"][0]] for r in surn[s]]) for s in sorted(surn, key=lambda s: (not s, C.sortkey(s)))]), w["title"] + site, w["desc"], sourcepage, extra='<link rel="stylesheet" href="assets/sources.css">')
    write(sourcepage, sources(S.Cuts(f"{PUB}/assets/src") if CFG["source_pictures"] else None))
    # the page for wrong addresses is shown under any path, so it links from the root of the site
    write("404.html", shell(f'<div class="plain lost"><h1>{E(t["nf_h"])}</h1><p>{E(t["nf_p"])} <a href="/">{E(t["nf_a"])}</a></p></div>', "404" + site, "404", "404.html", folk=True).replace('="assets/', '="/assets/'))
    write(".nojekyll", ""); write("robots.txt", "User-agent: *\n" + ("Allow: /\n" if CFG["search_engines"] else "Disallow: /\n"))
    if CFG["domain"]: write("CNAME", CFG["domain"] + "\n")
    # preview picture, made with every build
    ch, og = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", f"{PUB}/assets/og.png"
    if os.path.exists(ch):
        import tempfile
        h = os.path.join(HERE, "og.html"); open(h, "w").write(A.og(hero))
        for _ in range(2):          # Chrome sometimes writes the picture and then does not end
            d = tempfile.mkdtemp()
            try: subprocess.run([ch, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-prefers-reduced-motion", "--allow-file-access-from-files", f"--user-data-dir={d}", "--window-size=1200,630", "--virtual-time-budget=3000", f"--screenshot={d}/og.png", "file://" + h.replace(" ", "%20")], capture_output=True, timeout=20)
            except subprocess.TimeoutExpired: pass
            made = os.path.exists(f"{d}/og.png")
            if made: shutil.copyfile(f"{d}/og.png", og)
            shutil.rmtree(d, ignore_errors=True)
            if made: break
        else: print("the preview picture og.png could not be made; the old one stays")
    lic = os.path.join(HERE, "fonts_src", "LICENSES.txt")
    if os.path.exists(lic): shutil.copy(lic, f"{PUB}/fonts/LICENSES.txt")
    import math
    for r in ppl:       # long moves are either a good story or a mixed-up village name
        for c in r["c"]:
            a, b = r.get("p"), ppl[c].get("p")
            if a and b and math.dist(xy[a], xy[b]) > 52: print(f"  long move: {r['n']} {r['y']} {a} -> {ppl[c]['n']} {ppl[c]['y']} {b}")
    ver = lambda m: f'{m[1]}?v={hashlib.sha256(open(f"{PUB}/assets/{m[2]}", "rb").read()).hexdigest()[:8]}"'          # a changed script or style gets a new address, so a browser cannot put an old one under a new page
    for f_ in sorted(os.listdir(PUB)):
        if f_.endswith(".html"):
            p_ = f"{PUB}/{f_}"; h_ = open(p_, encoding="utf-8").read(); open(p_, "w", encoding="utf-8").write(re.sub(r'((?:src|href)="/?assets/([\w.-]+\.(?:js|css)))"', ver, h_))
    if not CFG["source_pictures"]:          # the copy with pictures for this computer
        cuts = S.Cuts(f"{LOCAL}/assets/src"); S.local_copy(PUB, LOCAL, {sourcepage: sources(cuts)}); cuts.close()
    print("sources:", src.count, S.report(src.odd))
    print("surname forms guessed:", sorted(C.GUESSED))
    print(f"{n} people, {nn} surnames, {gmax} generations, {len(xy)} places, {unp} on unproven links, first {first}, {len(st)} stories; tree.js data {os.path.getsize(PUB + '/assets/family.js')//1024} kB")

if __name__ == "__main__":
    main(); sys.exit(subprocess.run([sys.executable, os.path.join(HERE, "check_privacy.py")]).returncode)          # something private stops the build
