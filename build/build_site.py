#!/usr/bin/env python3
"""Builds hrosso.com into ../public from the private graph. Usage: python3 build_site.py
Only ../public is meant to be published. Settings are in config.json."""
import json, os, re, shutil, subprocess, sys, html, collections, datetime
HERE = os.path.dirname(os.path.abspath(__file__)); PUB = os.path.normpath(os.path.join(HERE, "..", "public"))
sys.path.insert(0, HERE)
import export as X, content as C, art as A, living as V
from fontTools import subset
E = html.escape
CFG = json.load(open(os.path.join(HERE, "config.json")))
GROUND = CFG["build_year"] - 100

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
    kx = math.cos(math.radians(49.2)); rings = {c: json.load(open(os.path.join(HERE, f"border_{c}.json"))) for c in ("CZ", "SK")}
    def flat(r):
        if r and isinstance(r[0][0], (int, float)): return [r]
        return [q for s in r for q in flat(s)]
    rr = {c: flat(r["coordinates"]) for c, r in rings.items()}; al = [p for r in rr.values() for q in r for p in q]
    lon = [p[0] for p in al]; lat = [p[1] for p in al]
    if max(lon) > 40: raise SystemExit("borders are lat/lon, expected lon/lat")
    x0, y1 = min(lon), max(lat); s = 1000 / ((max(lon) - x0) * kx)
    f = lambda lo, la: (round((lo - x0) * kx * s, 1), round((y1 - la) * s, 1))
    paths = "".join('<path class="land" d="M' + "L".join("%s %s" % f(*p) for p in q) + 'Z"/>' for r in rr.values() for q in r)
    towns = {"Praha": (50.0875, 14.4213), "Plzeň": (49.7475, 13.3776), "Brno": (49.1951, 16.6068), "Bratislava": (48.1486, 17.1077), "Košice": (48.7164, 21.2611), "České Budějovice": (48.9747, 14.4747), "Žilina": (49.2231, 18.7394)}
    names = ""
    for t, (la, lo) in towns.items():
        x, y = f(lo, la); left = t == "Praha"          # the villages by the Elbe are right of Prague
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

def shell(t, lang, body, title, desc, path, extra="", cls="", folk=False):      # folk: with the motifs of folk.js
    root = "../" * (path.count("/")); alt = path[3:] if path.startswith("cs/") else "cs/" + path; can = lambda p: CFG["url"] + "/" + p.replace("index.html", "")
    return f'''<!DOCTYPE html>
<html lang="{lang}"{f' class="{cls}"' if cls else ""}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{E(title)}</title><meta name="description" content="{E(desc)}"><link rel="canonical" href="{can(path)}">
<link rel="alternate" hreflang="{lang}" href="{can(path)}"><link rel="alternate" hreflang="{t["other"]}" href="{can(alt)}">
<meta property="og:title" content="{E(title)}"><meta property="og:description" content="{E(desc)}"><meta property="og:image" content="{CFG["url"]}/assets/og.png"><meta property="og:type" content="website"><meta name="twitter:card" content="summary_large_image">
{'<meta name="robots" content="noindex">' if not CFG["search_engines"] else ""}<link rel="icon" href="{root}assets/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="{root}assets/site.css">{f'<link rel="stylesheet" href="{root}assets/folk.css"><script src="{root}assets/folk.js"></script>' if folk else ""}{extra}</head>
<body{f' class="{cls}"' if cls else ""}>{body}</body></html>'''

def main():
    fonts(); ppl, G = X.export(); os.makedirs(f"{PUB}/assets", exist_ok=True)
    key = {k: i for i, r in enumerate(ppl) for k in r["_k"]}
    for r in ppl:
        if r["n"].endswith("(?)"): r["n"] = r["n"][:-3].strip()
    clean = [{k: v for k, v in r.items() if not k.startswith("_") and v not in (None, False, "", [])} | {"c": r["c"]} for r in ppl]
    gen = {}
    def g(i): return gen.setdefault(i, 1 + max((g(c) for c in ppl[i]["c"]), default=3))     # 3 younger generations are above the ground
    gmax = max(g(i) for i in range(len(ppl)))
    land, towns, rings, xy, mh, proj = project(json.load(open(os.path.join(HERE, "places.json")))); used = {r.get("p") for r in ppl} | {r.get("dp") for r in ppl}; xy = {k: v for k, v in xy.items() if k in used}
    first = min(r["y"] for r in ppl); data = dict(ground=GROUND, first=first, people=clean, places=xy)
    json_ = lambda o: json.dumps(o, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    open(f"{PUB}/assets/family.js", "w").write("window.FAM=" + json_(data) + ";")
    open(f"{PUB}/assets/map.js", "w").write("window.MAP=" + json_(dict(tree=[400, 215], rings=rings, tris=[p for r in rings for p in earclip(r)])) + ";")
    alive = V.build(ppl, G, proj)
    surn = collections.defaultdict(list)
    masc = {r["_s"] for r in ppl if r["s"] == "M"}
    for r in ppl: surn[C.norm_surname(r["_s"], masc)].append(r)
    n, nn = len(ppl), sum(1 for s in surn if s); unp = sum(1 for r in ppl if r.get("q") or r.get("u")); tr = collections.Counter(t for r in ppl for t in r.get("t", []))
    inner, fall, _ = A.tree(CFG["tree_seed"]); wm = A.wordmark(); open(f"{PUB}/assets/favicon.svg", "w").write(A.favicon()); missing = [s[0] for s in C.STORIES if s[0] not in key]
    if missing: print("STORIES WITHOUT A PERSON (left out):", missing)
    mail = CFG["contact_email"]
    for lang, base in (("en", ""), ("cs", "cs/")):
        t = C.T[lang]; en = lang == "en"; up = "../" if base else ""; other = ("cs/" if en else "../"); fill = dict(n=n, ground=GROUND, gen=gmax, vill=len({r.get("p") for r in ppl if r.get("p")}), unproven=unp, s=nn, email=mail, first=first)
        def f(s, **k):
            for a, b in (fill | k).items(): s = s.replace("{" + a + "}", str(b))
            return s
        def court():
            o = []
            for k, c in tr.most_common():
                if k in C.TRADES and c >= 2 and k != "labourer":
                    w = C.TRADES[k]; o.append(f"{c} {w[1] if en else (w[3] if c < 5 else w[4])}")
            return ", ".join(o[:-1]) + (" and " if en else " a ") + o[-1]
        st = sorted((s for s in C.STORIES if s[0] in key), key=lambda s: -s[1])
        plates = "".join(f'<article class="story" data-y="{s[1]}" data-i="{key[s[0]]}"><h3>{E(s[2] if en else s[4])}</h3><p>{E(s[3] if en else s[5])}</p></article>' for s in st)
        heads = "".join(f'<li><b>{E(h[0] if en else h[1])}</b><span>{E(h[2] if en else C.HEADS_YEARS_CS.get(h[2], h[2]))}</span><span>{E(h[3] if en else h[4])}</span></li>' for h in C.HEADS)
        nav = "".join(f'<a href="#{i}">{E(x)}</a>' for i, x in t["nav"]); treepage, namespage = "tree.html", "names.html"
        ui = dict(tree=treepage, hud=t["hud"], hud1=t["hud1"], open=t["open"], realm=t["realm_out"], play=f(t["realm_play"]), pause=t["realm_pause"])
        contact = f'<a class="btn" href="mailto:{E(mail)}">{E(f(t["contact_btn"]))}</a>' if mail else f'<b data-todo="contact">[{E("contact address: set it in build/config.json")}]</b>'
        lines = lambda x: "".join(f"<span>{E(l)}</span>" for l in x)
        song = f'<figure class="verse"><blockquote lang="sk">{lines(C.SONG)}</blockquote>{"<p>" + lines(t["song"]) + "</p>" if t["song"] else ""}<figcaption>{E(t["song_src"])}</figcaption></figure>'
        body = f'''<a class="skip" href="#house">{E(t["skip"])}</a>
<header class="sky"><nav class="top" aria-label="{E(t["home"])}">{nav}<a class="push" href="roots3d.html">{E(C.T3[lang]["nav"])}</a><a href="{treepage}">{E(t["nav_tree"])}</a><a href="{namespage}">{E(t["nav_names"])}</a><a href="{other}" lang="{t["other"]}" hreflang="{t["other"]}">{E(t["other_name"])}</a></nav>
<div class="hero"><div class="words"><h1>{wm}</h1><p class="lead">{E(t["lead"])}</p><p class="intro">{E(f(t["intro"]))}</p><p class="intro"><a href="{treepage}">{E(t["hero_link"])}</a></p></div>
<div class="treebox"><a href="{treepage}" tabindex="-1" aria-hidden="true"><svg aria-hidden="true" viewBox="120 0 660 1003">{inner}<g id="drop" data-x="{fall[0]:.0f}" data-y="{fall[1]:.0f}" transform="translate({fall[0]:.0f} {fall[1]:.0f})">{A.pear_svg(.6)}</g></svg></a><p class="fallen">{E(t["motto"])}</p></div>{A.grass()}</div></header>
<main><section class="earth" id="roots" aria-label="{E(t["rootslabel"])}"><div class="hud" aria-hidden="true"><b></b><span></span></div><canvas aria-hidden="true"></canvas><div class="over"><div class="groundnote"><p>{E(f(t["ground"]))}</p><p class="hint"><span class="m">{E(t["hint"])}</span><span class="t">{E(t["hint_touch"])}</span></p></div>
{plates}<div class="bottom"><h2>{E(t["bottom_h"])}</h2><p>{E(t["bottom"])}</p><p><a href="{treepage}">{E(t["nav_tree"])}</a></p></div><div class="tip" role="status"></div></div></section>
<section class="house" id="house"><div>{A.arms().replace("ARMSLABEL", E(t["arms_label"]))}</div><div><h2>{E(t["house_h"])}</h2><p class="sub">{E(t["house_sub"])}</p><dl>{"".join(f"<dt>{E(a)}</dt><dd>{E(f(b, court=court()))}</dd>" for a, b in t["dl"])}</dl>
<h3 class="heads">{E(t["heads_h"])}</h3><ol class="line"><li class="priv"><span>{E(t["heads_note"])}</span></li>{heads}<li class="pret"><span>{E(t["pretender"])}</span></li></ol></div></section>
<section class="name" id="name"><h2>{E(t["name_h"])}</h2>{song}<div class="cols"><p>{E(t["name_p1"])}</p><p>{E(t["name_p2"])}</p></div><ol class="spell">{"".join(f"<li><small><b>{E(a)}</b>{E(c if en else d)}</small><strong>{E(b)}</strong></li>" for a, b, c, d in C.NAMES)}</ol></section>
<section class="realm" id="realm"><div class="head"><div><h2>{E(t["realm_h"])}</h2><p style="margin-top:22px">{E(t["realm_p"])}</p></div><output id="realm-out" for="realm-year"></output></div>
<div class="ctl"><button type="button" id="realm-play">{E(f(t["realm_play"]))}</button><label><span class="sr">{E(t["realm_year"])}</span><input type="range" id="realm-year" min="{first}" max="{GROUND-6}" value="1790"></label></div>
<svg id="realm-map" viewBox="-6 -6 1012 {mh+12}" role="img" aria-label="{E(t["realm_h"])}">{land}<g class="dots"></g><g pointer-events="none">{towns}</g></svg><p class="fine">{E(t["realm_note"])}</p></section>
<section class="sources" id="sources"><h2>{E(t["src_h"])}</h2><div class="cols">{"".join(f"<p>{E(s)}</p>" for s in t["src"])}</div></section>
<section class="kin" id="contact"><h2>{E(t["contact_h"])}</h2><p>{E(t["contact_p"])}</p>{contact}<a class="more" href="{namespage}">{E(f(t["contact_names"]))}</a></section></main>
<footer><p>{E(t["foot"])}</p><p>{E(t["foot_map"])}</p><p>{E(t["foot_fonts"])}</p></footer>
<script>window.UI={json_(ui)}</script><script src="{up}assets/family.js"></script><script src="{up}assets/roots.js"></script><script src="{up}assets/home.js"></script>'''
        os.makedirs(f"{PUB}/{base}", exist_ok=True)
        open(f"{PUB}/{base}index.html", "w").write(shell(t, lang, body, t["title"], f(t["desc"]), base + "index.html", folk=True))
        # the full tree
        ui2 = dict(about=t["p_about"], born=t["p_born"], est=t["p_est"], died=t["p_died"], village=t["p_village"], trade=t["p_trade"], parents=t["p_parents"], child=t["p_child"], noparents=t["p_noparents"], private=t["p_private"], unproven=t["p_unproven"], unproven2=t["p_unproven2"], husband=t["p_husband"], nomaiden=t["p_nomaiden"], partner=t["p_partner"], children=t["p_children"], town=t["p_town"], dead=t["p_dead"], nee=t["p_nee"], siblings=t["p_siblings"], above=t["p_above"], close=t["close"], noresult=t["noresult"], trades={k: v[0 if en else 2] for k, v in C.TRADES.items()})
        tales = {key[s[0]]: [s[2], s[3]] if en else [s[4], s[5]] for s in st}
        body = f'''<canvas id="map" tabindex="0" aria-label="{E(t["tree_help"])}"></canvas><h1 class="sr">{E(t["tree_title"])}</h1>
<div class="bar"><a class="home" href="./" aria-label="{E(t["home"])}">{wm}</a><form class="find" role="search"><label class="sr" for="q">{E(t["search"])}</label><input id="q" type="search" autocomplete="off" placeholder="{E(t["search"])}"><ul id="hits" hidden></ul></form><a href="roots3d.html">{E(C.T3[lang]["nav"])}</a><a class="names-l" href="{namespage}">{E(t["nav_names"])}</a></div>
<p class="helpline">{E(t["tree_help"])}</p><div class="zoom"><button type="button" id="zout" aria-label="{E(t["zout"])}">−</button><button type="button" id="zin" aria-label="{E(t["zin"])}">+</button><button type="button" id="fit">{E(t["fit"])}</button></div><aside class="card" id="card" hidden aria-live="polite"></aside>
<script>window.UI={json_(ui2)};window.TALES={json_(tales)}</script><script src="{up}assets/family.js"></script><script src="{up}assets/living.js"></script><script src="{up}assets/roots.js"></script><script src="{up}assets/crown.js"></script><script src="{up}assets/tree.js"></script>'''
        open(f"{PUB}/{base}tree.html", "w").write(shell(t, lang, body, t["tree_title"] + ": Hroššo", f(t["desc"]), base + "tree.html", cls="full", folk=True))
        # the same roots in three dimensions
        def living(x): return re.sub(r"\{(.*?)\}", r'<span class="liv" hidden>\1</span>', E(x))    # {words} for people above the ground; roots3d.js shows them
        def always(x): return re.sub(r"\{.*?\}", "", x)
        t3 = C.T3[lang]; ui3 = ui2 | dict(hud=t["hud"], hud1=t["hud1"], turn=t3["turn"], stop=t3["stop"])
        body = f'''<canvas id="gl"></canvas><canvas id="over" tabindex="0" aria-label="{E(always(t3["help"]))}"></canvas><h1 class="sr">{E(t3["title"])}</h1>
<div class="bar"><a class="home" href="./" aria-label="{E(t["home"])}">{wm}</a><span class="intro3">{living(t3["intro"])}</span><a class="names-l" href="{treepage}">{E(t["flat"])}</a><a href="{"cs/" if en else "../"}roots3d.html" hreflang="{t["other"]}">{E(t["other_name"])}</a></div>
<p id="no3d" class="note3" hidden>{E(t3["no3d"])} <a href="{treepage}">{E(t["nav_tree"])}</a></p>
<div class="left3"><p class="help3"><span class="m">{living(t3["help"])}</span><span class="t">{E(t3["help_touch"])}</span></p><button type="button" id="prev">{E(t3["prev"])}</button><button type="button" id="next" class="main">{E(t3["next"])}</button></div>
<div class="hud3"><b></b><span></span><label><span class="sr">{E(t3["year"])}</span><input type="range" id="yr" min="{first}" max="{GROUND}" value="{GROUND}"></label></div>
<div class="zoom z3"><button type="button" id="turn"></button><button type="button" id="side">{E(t3["side"])}</button><button type="button" id="above">{E(t3["above"])}</button><button type="button" id="zout" aria-label="{E(t["zout"])}">−</button><button type="button" id="zin" aria-label="{E(t["zin"])}">+</button></div><aside class="card" id="card" hidden aria-live="polite"></aside>
<script>window.UI={json_(ui3)};window.TALES={json_(tales)};window.TOUR={json_([key[s[0]] for s in st])}</script><script src="{up}assets/family.js"></script><script src="{up}assets/living.js"></script><script src="{up}assets/map.js"></script><script src="{up}assets/roots3d.js"></script>'''
        open(f"{PUB}/{base}roots3d.html", "w").write(shell(t, lang, body, t3["title"] + ": Hroššo", always(t3["intro"]), base + "roots3d.html", cls="full"))
        rows = ""
        for s in sorted(surn, key=lambda s: (not s, C.sortkey(s))):
            rs = surn[s]; ys = sorted(r["y"] for r in rs); vs = collections.Counter(r["p"] for r in rs if r.get("p"))
            rows += f'<tr><td>{E(s or t["names_nomaiden"])}</td><td class="num">{len(rs)}</td><td class="num">{ys[0]}{"–" + str(ys[-1]) if ys[-1] != ys[0] else ""}</td><td class="v">{E(", ".join(v for v, _ in vs.most_common(12)))}</td></tr>'
        body = f'''<div class="plain"><nav class="top" style="padding-left:0;padding-right:0"><a href="./">{E(t["home"])}</a><a href="{treepage}">{E(t["nav_tree"])}</a><a class="push" href="{"cs/" if en else "../"}names.html" hreflang="{t["other"]}">{E(t["other_name"])}</a></nav><h1>{E(t["names_title"])}</h1><p>{E(f(t["names_p"]))}</p><table class="names"><thead><tr>{"".join(f'<th scope="col"{" class=v" if i == 3 else ""}>{E(c)}</th>' for i, c in enumerate(t["names_cols"]))}</tr></thead><tbody>{rows}</tbody></table></div>'''
        open(f"{PUB}/{base}names.html", "w").write(shell(t, lang, body, t["names_title"] + ": Hroššo", f(t["names_p"]), base + "names.html"))
    t = C.T["en"]; c = C.T["cs"]
    nf = shell(t, "en", f'<div class="plain"><h1>{E(t["nf_h"])}</h1><p>{E(t["nf_p"])} <a href="/">{E(t["nf_a"])}</a></p><p lang="cs">{E(c["nf_h"])} {E(c["nf_p"])} <a href="/cs/">{E(c["nf_a"])}</a></p></div>', "404: Hroššo", "404", "404.html").replace('href="assets/', 'href="/assets/')
    open(f"{PUB}/404.html", "w").write(nf); open(f"{PUB}/CNAME", "w").write("hrosso.com\n"); open(f"{PUB}/.nojekyll", "w").write("")
    open(f"{PUB}/robots.txt", "w").write("User-agent: *\n" + ("Allow: /\n" if CFG["search_engines"] else "Disallow: /\n"))
    ch = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
    if os.path.exists(ch) and not os.path.exists(f"{PUB}/assets/og.png"):
        import tempfile
        h = os.path.join(HERE, "og.html"); open(h, "w").write(A.og(C.T["en"]["lead"]))
        subprocess.run([ch, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files", f"--user-data-dir={tempfile.mkdtemp()}", "--window-size=1200,630", "--virtual-time-budget=2000", f"--screenshot={PUB}/assets/og.png", "file://" + h.replace(" ", "%20")], capture_output=True)
    lic = os.path.join(HERE, "fonts_src", "LICENSES.txt")
    if os.path.exists(lic): shutil.copy(lic, f"{PUB}/fonts/LICENSES.txt")
    import math
    for r in ppl:       # long moves are either a good story or a mixed-up village name
        for c in r["c"]:
            a, b = r.get("p"), ppl[c].get("p")
            if a and b and math.dist(xy[a], xy[b]) > 52: print(f"  long move: {r['n']} {r['y']} {a} -> {ppl[c]['n']} {ppl[c]['y']} {b}")
    print("surname forms guessed:", sorted(C.GUESSED))
    print(f"{n} people, {nn} surnames, {gmax} generations, {len(xy)} places, {unp} on unproven links, first {first}, {len(st)} stories; tree.js data {os.path.getsize(PUB + '/assets/family.js')//1024} kB")

if __name__ == "__main__": main()
