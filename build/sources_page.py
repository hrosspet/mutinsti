#!/usr/bin/env python3
"""The page "Zdroje" / "Sources": where every fact shown about an ancestor was found. The same file in all family sites.

build_site.py calls it; the texts are SRC in the content files. The data are made by hand in <graph>/sources/out (rules: BRIEF.md
there): p*.json, the facts and sources of the ancestors, and texts_<site>.json, those of the stories. Only the fields named in this
file are copied. Notes, conflicts and problems in the data are for the editors and never reach a page.

The archives allow links and descriptions, but not their pictures, on a public site. So with "source_pictures": false in config.json
public/ gets no picture, and a complete copy of the site with the pictures goes to local/, which stays on this computer.

python3 sources_page.py lists what the site shows and the data don't, for the editors.
"""
import collections, concurrent.futures, glob, hashlib, html, io, json, os, re, shutil, sys, unicodedata, urllib.parse
import public_data as pd
HERE = os.path.dirname(os.path.abspath(__file__)); DATA = os.environ.get("SOURCES_DIR") or os.path.join(pd.GRAPH, "sources")          # SOURCES_DIR: sample data for a test
E = lambda s: html.escape(s, quote=False); Q = html.escape
PAGES = {"zdroje.html", "sources.html", "cs/zdroje.html", "sk/zdroje.html"}
# hosts a reader may be sent to
HOSTS = {"www.portafontium.eu", "ebadatelna.soapraha.cz", "www.familysearch.org", "aron.vychodoceskearchivy.cz", "www.pametnaroda.cz", "pametnaroda.cz", "www.vodnimlyny.cz", "vodnimlyny.cz", "kostomlaty-obec.cz", "www.nacr.cz", "adatbazisokonline.mnl.gov.hu", "cs.wikipedia.org"}
PLACE = {"porta": "porta", "ebad": "ebad", "fs": "fs", "aron": "aron", "paper": "paper", "told": "told", "mh": "tree", "fstree": "tree", "chron": "book", "web": "book", "other": "book"}          # the rows of the table of archives
ORDER = "name maiden birth baptism parents link betrothal marriage residence village trade death burial deathplace other".split()
SAME_KIND = {"headman": "trade", "child": "link", "spouse": "marriage"}
# a limit that is no date: "before" and "after" of a wedding, a birth, a residence. With a year, a month, a day. A death has words of its own in the texts of the site ("zemřel před ...")
LIMITS = {"cs": (("nejpozději v roce {y}", "nejpozději v {m} {y}", "nejpozději {d}. {m} {y}"), ("nejdřív v roce {y}", "nejdřív v {m} {y}", "nejdřív {d}. {m} {y}")),
          "sk": (("najneskôr v roku {y}", "najneskôr v {m} {y}", "najneskôr {d}. {m} {y}"), ("najskôr v roku {y}", "najskôr v {m} {y}", "najskôr {d}. {m} {y}")),
          "en": (("by {y}", "by {m} {y}", "by {d} {m} {y}"), ("not before {y}", "not before {m} {y}", "not before {d} {m} {y}"))}
KNOWN = dict(fact="f how src in place date names name with trade why about age at before after uncertain".split(), source="arch code img region ark url book page kind years pic pics note doc".split(), pic="file box reads box_upright exif_orientation".split(),
             arch=set(PLACE), how="entry margin mentioned age index paper told tree inferred".split())          # anything else in the data is reported by the build
YOUNG = 1880          # no house numbers of people born later
HOUSE = re.compile(r",?\s*(?:\b(?:v domě|dům|dom|house|in house)\s+)?(?:\b[čc]\.?\s?p\.?\s?|\bč(?:\.|ísl[oae])\s?(?:domu\s|p\.\s?|popisn\w+\s)?|\bs\.\s?č\.\s?|\b(?:No|Nr|Nro|N)\.?\s?|\bhouse\s(?:number\s)?)\d+\w?(?:/\d+)?", re.I)
REMARK = re.compile(r"\s*\([^()]*(?:poznámk|nezapsán)[^()]*\)|,?\s*číslo (?:snímku|strany) nezapsáno")          # remarks for the editors in the name of a book
NUMBERED = re.compile(r"(?<=\b[spčK]) (?=\d)|(?<=\b[spč]\.) (?=\d)|(?<=\b(?:fol|str|ref|vol)\.) (?=\d)|(?<=\b[Nn]o\.) (?=\d)|(?<=\bsign\.) (?=\d)|(?<=\b\d\.) (?=\w)|(?<=\b\d\d\.) (?=\w)")          # "s. 12" stays on one line
flat = lambda s: re.sub(r"\s+", " ", unicodedata.normalize("NFD", s or "").encode("ascii", "ignore").decode().lower()).strip()
year = lambda d: int(str(d)[:4]) if d else None

def plain(s, young=False):
    """One line of text from the data; for young people without house numbers."""
    s = re.sub(r"\s+", " ", str(s or "")).strip()
    return re.sub(r"\s+([,.;)])", r"\1", HOUSE.sub("", s)).strip(" ,") if young else s

# ---- pictures

TURN = {2: 0, 3: 3, 4: 1, 5: 5, 6: 4, 7: 6, 8: 2}          # EXIF orientation -> the number Pillow has for this turn (FLIP_LEFT_RIGHT, ROTATE_180, FLIP_TOP_BOTTOM, TRANSPOSE, ROTATE_270, TRANSVERSE, ROTATE_90)
class Cuts:
    """Cut-outs of the saved pictures as WebP in one folder. The names come from the content, so equal cut-outs are there once and no name of an original file gets out."""
    EDGE, MARGIN, TOP = 1400, .012, .006          # little at the top: some screenshots have a bar with the name of an account there
    def __init__(self, folder):
        self.dir = folder; self.memo_file = os.path.join(HERE, "cuts_cache.json"); self.used = set(); os.makedirs(folder, exist_ok=True)
        self.memo = json.load(open(self.memo_file)) if os.path.exists(self.memo_file) else {}
    def key(self, pic):
        f = os.path.join(pd.GRAPH, pic.get("file") or ""); b = pic.get("box")
        if not pic.get("file") or not os.path.isfile(f) or not (isinstance(b, list) and len(b) == 4 and 0 <= b[0] < b[2] <= 1 and 0 <= b[1] < b[3] <= 1): return None, None, None          # without a box nothing: never the whole picture by mistake
        st = os.stat(f); return f, b, json.dumps([pic["file"], st.st_size, st.st_mtime_ns, b, self.EDGE, *self.margin(pic)])
    def margin(self, pic): return (0, 0) if re.match(r"archive_jpg|scans/family", pic["file"]) else (self.MARGIN, self.TOP)          # papers of the family: living people can stand right beside the entry
    def make(self, pic):
        from PIL import Image
        Image.MAX_IMAGE_PIXELS = None          # our own scans, some of them large
        f, b, k = self.key(pic)
        if not f or k in self.memo and os.path.exists(os.path.join(self.dir, self.memo[k][0] + ".webp")): return
        im = Image.open(f); turn = TURN.get(im.getexif().get(0x112)); im = im.convert("RGB"); w, h = im.size; m, top = self.margin(pic)          # the box is measured in the picture as it is stored; the cut-out is turned upright afterwards
        im = im.crop((int(max(0, b[0] - m) * w), int(max(0, b[1] - top) * h), round(min(1, b[2] + m) * w), round(min(1, b[3] + m) * h))); im = im.transpose(turn) if turn is not None else im; im.thumbnail((self.EDGE, self.EDGE), Image.LANCZOS)
        o = io.BytesIO(); im.save(o, "WEBP", quality=74, method=4); name = hashlib.sha1(o.getvalue()).hexdigest()[:14]
        open(os.path.join(self.dir, name + ".webp"), "wb").write(o.getvalue()); self.memo[k] = [name, *im.size]
    def prepare(self, pics):
        with concurrent.futures.ThreadPoolExecutor(8) as x: list(x.map(self.make, {json.dumps(p.get("file")) + json.dumps(p.get("box")): p for p in pics}.values()))
    def get(self, pic):
        f, _, k = self.key(pic)
        if not f: return None
        self.make(pic); self.used.add(self.memo[k][0]); return self.memo[k]
    def close(self):
        for f in os.listdir(self.dir):
            if f[:-5] not in self.used: os.remove(os.path.join(self.dir, f))
        json.dump(self.memo, open(self.memo_file, "w"))

# ---- data

def books():
    """Book code of Porta fontium -> number of its page"""
    out = {}
    for f in ("porta_books.json", "porta_books_more.json"):
        p = os.path.join(DATA, f)
        if not os.path.exists(p): p = os.path.join(pd.GRAPH, "sources", f)
        if os.path.exists(p): out.update({k: str(v["id"] if isinstance(v, dict) else v) for k, v in json.load(open(p, encoding="utf-8")).items() if v and (not isinstance(v, dict) or v.get("id"))})
    return out

class Sources:
    def __init__(self, ppl, site):
        self.ppl, self.site = ppl, site; self.books = books(); self.people, self.texts, self.odd = {}, [], collections.defaultdict(set)
        self.parents = [[] for _ in ppl]; self.said = {}
        for i, r in enumerate(ppl):
            for c in r["c"]: self.parents[c].append(i)
        ids = {r["i"] for r in ppl}
        for f in sorted(glob.glob(os.path.join(DATA, "out", "p[0-9]*.json"))):
            d = self.read(f)
            self.inspect(os.path.basename(f), d)
            for i, p in d.get("people", {}).items():
                if i in ids: self.people.setdefault(i, []).extend(dict(x, src=self.src(d, x.get("src"))) for x in p.get("facts") or [])
        d = self.read(os.path.join(DATA, "out", f"texts_{site}.json"))
        for t in d.get("texts", []): self.texts.append(dict(id=t.get("id") or "", section=t.get("section") or "", claims=[dict(c, src=[s for s in (self.src(d, x) for x in ([c["src"]] if isinstance(c.get("src"), str) else c.get("src") or [])) if s]) for c in t.get("claims") or []]))
    def read(self, f):
        try: return json.load(open(f, encoding="utf-8"))
        except FileNotFoundError: return {}
        except ValueError: self.odd[f"not readable yet: {os.path.basename(f)}"].add(f); return {}
    def inspect(self, f, d):
        """Keys and values this file doesn't know are left out of the page and reported. Some sources know the page number of their book themselves."""
        for s in d.get("sources", {}).values():
            if s.get("arch") == "porta" and s.get("code") and re.fullmatch(r"\d{8}", str(s.get("doc") or "")): self.books.setdefault(s["code"], str(s["doc"]))
        def odd(what, where): self.odd[f"unknown in the data: {what}"].add((f, where))
        for n, s in d.get("sources", {}).items():
            for k in set(s) - set(KNOWN["source"]): odd(f"key {k} of a source", n)
            if s.get("arch") not in KNOWN["arch"]: odd(f"arch {s.get('arch')}", n)
            for p in self.pics(s):
                for k in set(p) - set(KNOWN["pic"]): odd(f"key {k} of a picture", n)
        for i, p in d.get("people", {}).items():
            for x in p.get("facts") or []:
                for k in set(x) - set(KNOWN["fact"]): odd(f"key {k} of a fact", i)
                if SAME_KIND.get(x.get("f"), x.get("f")) not in ORDER: odd(f"fact {x.get('f')}", i)
                if x.get("how") not in KNOWN["how"]: odd(f"how {x.get('how')}", i)
                if x.get("src") and x["src"] not in d.get("sources", {}): odd("source that is not in the file", (i, x["src"]))
    def src(self, d, s): return d.get("sources", {}).get(s) if s else None

    # -- one source
    def link(self, s, young=False):
        """(address, what it opens: entry, book or page), or (None, None). Addresses are put together only from parts of the expected form."""
        a, code, img = s.get("arch"), str(s.get("code") or ""), str(s.get("img") or "")
        if young and (s.get("kind") == "census" or re.search(r"cp-?\d+", code + str(s.get("url")))): return None, None          # a census sheet is that of one house, and its address has the number in it
        if a == "porta":
            if not (code in self.books and img) and re.fullmatch(r"https://www\.portafontium\.eu/iipimage/\d+(/[\w.-]+)?(\?x=\d+&y=\d+&w=\d+&h=\d+)?", s.get("url") or ""): return s["url"], "entry"
            if code in self.books and re.fullmatch(r"[\w.-]+", code) and re.fullmatch(r"[\dN]{3,4}(-\w+)?", img): return f"https://www.portafontium.eu/iipimage/{self.books[code]}/{code}_{img}" + (s["region"] if re.fullmatch(r"\?x=\d+&y=\d+&w=\d+&h=\d+", s.get("region") or "") else ""), "entry"
            if code and img: self.odd[f"no page number for the book {code}" if code not in self.books else f"odd picture number {code} {img}"].add(img)
            return None, None
        if a == "ebad": return (f"https://ebadatelna.soapraha.cz/d/{code}/{img}", "entry") if code.isdigit() and img.isdigit() else (None, None)
        if a == "fs":
            if re.fullmatch(r"ark:/61903/[\w:.-]+", s.get("ark") or ""): return "https://www.familysearch.org/" + s["ark"], "page" if "/1:1:" in s["ark"] else "entry"
            if re.fullmatch(r"\d{9}", code): return f"https://www.familysearch.org/search/film/{code}" + (f"?i={img}" if img.isdigit() else ""), "entry" if img.isdigit() else "book"
            return None, None
        u = s.get("url") or ""
        if a == "mh" or not u: return None, None
        if u.startswith("https://") and urllib.parse.urlsplit(u).hostname in HOSTS: return u, "entry" if a == "aron" else "page"
        self.odd[f"address not on the list of allowed hosts: {urllib.parse.urlsplit(u).hostname}"].add(u); return None, None
    def name(self, s, W, young=False):
        """The book and the page in words"""
        a = s.get("arch")
        if a in W["fixed"]: return W["fixed"][a]          # trees of other families and what the family tells: never whose tree it is or who told it
        t = plain(s.get("book"), young); page = plain(s.get("page"), young)
        t, page = self.words(t, W), self.words(page, W)
        if not page and s.get("img") and self.link(s, young)[1] != "entry": page = W["image"].replace("{n}", str(s["img"]))
        t = t or W["nobook"].get(a) or W["nobook"]["other"]; short = W["short"].get(a, "")
        return ", ".join(x for x in (t, page, "" if flat(short) in flat(t) else short) if x)
    def words(self, t, W):
        """The description of a book in the language of the page"""
        k = (id(W), t)
        if t and k not in self.said:
            o = REMARK.sub("", t)
            for rx, w in W["book_words"]: o = re.sub(rx, w, o)
            self.said[k] = o.strip(" ,")
            for m in (x for x in re.findall(r"[^\W\d_]+", o) if x.islower() and set(x) & set(W.get("left_over", ""))): self.odd[f"word of a book without a translation ({W['title']}): {m}"].add(t)
        return self.said[k] if t else ""
    def cell(self, s, W, young=False):
        u, k = self.link(s, young); return E(NUMBERED.sub("\u00a0", self.bind(self.name(s, W, young)))) + (f' <a href="{Q(u)}" target="_blank" rel="noopener">{E(W["open_" + k])}</a>' if u else "")
    def pics(self, s): return [p for p in (s.get("pics") or ([s["pic"]] if s.get("pic") else [])) if p and p.get("file")]
    def same(self, s): return json.dumps([s.get(k) for k in ("arch", "code", "img", "region", "ark", "url", "book", "page")])          # one entry can be described in several files

    def leaf(self, s):
        """One page of one book, for counting: several entries can stand on it, and several files can describe it"""
        if s.get("code") and s.get("img"): return s["arch"], str(s["code"]), str(s["img"])
        u = str(s.get("url") or "").split("?")[0]
        return (s.get("arch"), s["ark"]) if s.get("ark") else (s.get("arch"), u, "" if "/iipimage/" in u or "/apu/" in u else flat(s.get("page"))) if u else (s.get("arch"), flat(s.get("book")), flat(s.get("page")))

    # -- one fact
    def how(self, x, W, lang, young=False):
        h = x.get("how") or "entry"; t = W["how"][h][0] if h in W["how"] else W["how"]["entry"][0]; more = ""
        if h == "inferred": more = plain((x.get("why") or {}).get(lang) if isinstance(x.get("why"), dict) else x.get("why") if lang == "cs" else "", young)
        elif h == "age" and str(x.get("age") or "").isdigit(): more = W["age"].replace("{a}", str(x["age"])).replace("{at}", W["at"].get(x.get("at"), "")).strip()
        elif x.get("in"): more = mention(plain(x["in"], young), W)
        return t, more
    def date(self, d, about, W):
        if not d: return ""
        p = [int(x) for x in str(d).split("-")]; t = str(p[0])
        if len(p) > 1: t = (W["date"] if len(p) > 2 else W["month"]).format(d=p[2] if len(p) > 2 else "", m=W["months"][0 if len(p) > 2 else 1][p[1] - 1], y=p[0])
        return (W["about"] + " " if about else "") + t
    def value(self, i, x, W, lang, trade, young):
        """The fact as HTML; names of parents lead to their own place on the page."""
        f = x.get("f"); r = self.ppl[i]; where = plain(re.sub(r"\s+\d+$", "", x.get("place") or ""), True)
        if f in ("trade", "headman"):
            w = trade(x.get("trade") or "headman", r["s"])
            if not w: self.odd[f"trade without a word on the site: {x.get('trade')} ({r['s']})"].add(r["i"])
            return E(w or "")
        when = self.before(x, r, W, lang) if x.get("before") or x.get("after") and not x.get("date") else self.date(x.get("date"), x.get("about"), W); link = lambda j, n: f'<a href="#{self.ppl[j]["i"]}">{E(plain(n))}</a>'
        names = x.get("names") or [n for n in (x.get("name"), x.get("surname"), x.get("value")) if n]; names = [names] if isinstance(names, str) else names or ([r["n"]] if f == "name" else [])
        if f == "link" and not names: return ", ".join(link(c, self.ppl[c]["n"]) for c in r["c"]) or E(W["descendant"])
        if f in ("parents", "link", "child"):
            out, left = [], list(self.parents[i] + ([] if f == "parents" else r["c"]))
            for n in names:
                j = next((j for j in left if alike(n, self.ppl[j]["n"])), None)
                if j is None: out.append(E(plain(n)))
                else: left.remove(j); out.append(link(j, n))
            return ", ".join(out)
        return E(", ".join(t for t in (plain(x.get("with")), *(plain(n) for n in names), when, where) if t) + (f" ({W['uncertain']})" if x.get("uncertain") else "") + (f" ({W['perhaps'][r['s'] == 'F']})" if f in ("birth", "baptism") and x.get("how") in ("entry", "margin", "index") and getattr(pd, "FIX", {}).get(r["i"], {}).get("ba") and x.get("date") and year(x["date"]) == r.get("b") else ""))
    def before(self, x, r, W, lang):
        """Only a limit, never the date itself. Of a death: "called deceased in somebody else's entry"; of a wedding and the like: it was so by then"""
        def say(forms, d, day):
            p = [int(n) for n in str(d).split("-")]; return forms[len(p) - 1].format(y=p[0], m=W["months"][day if len(p) == 3 else 2][p[1] - 1] if len(p) > 1 else "", d=p[2] if len(p) > 2 else "")
        d = limit(x) if x.get("before") else ""
        if x["f"] != "death": by, since = LIMITS[lang]; return ", ".join(([say(since, x["after"], 0)] if x.get("after") else []) + ([say(by, d, 0)] if d else []))
        return ", ".join(([say(W["before"][3 if r["s"] == "F" else 0:], d, 3)] if d else []) + ([say(W["alive"], x["after"], 0)] if x.get("after") else []))
    def facts(self, i, W, lang, trade, young):
        """[(kind, value, [(how, more, source), ...])] in the order of a life. What the site shows and the data don't explain has no source."""
        r = self.ppl[i]; given = [x for x in self.people.get(r["i"], []) if x.get("f")]; out = collections.OrderedDict()
        def add(kind, value, *line):
            if value and line not in out.setdefault((kind, value), []): out[kind, value].append(line)
        for x in given:
            k = SAME_KIND.get(x["f"], x["f"]); add(k if k in ORDER else "other", self.value(i, x, W, lang, trade, young), *self.how(x, W, lang, young), x["src"])
        for k, v in self.unexplained(i, given, W, trade): add(k, v, W["how"]["estimate" if k == "birth" and not r.get("b") else "none"][0], "", None)
        return sorted(((k, v, l) for (k, v), l in out.items() if l), key=lambda q: ORDER.index(q[0]))
    def unexplained(self, i, given, W, trade):
        r = self.ppl[i]; of = lambda *k: [x for x in given if x["f"] in k]; ys = lambda *k: [year(x["date"]) for x in of(*k) if x.get("date") and not x.get("before")]; none = E
        near = lambda p, facts: any(town(p) & town(x["place"]) for x in facts if x.get("place"))
        if not r.get("b"):
            if not ys("birth", "baptism"): yield "birth", none(W["est"].replace("{y}", str(r["y"])))
        elif not any(abs(y - r["b"]) <= (5 if r.get("ba") else 0) for y in ys("birth", "baptism")): yield "birth", none((W["about"] + " " if r.get("ba") else "") + str(r["b"]))
        by = [year(limit(x)) for x in of("death", "burial") if x.get("before") and limit(x)]          # "dead by then"
        if r.get("d") and r["d"] not in ys("death", "burial") + (by if r.get("db") else []): yield "death", none(W["before"][3 if r["s"] == "F" else 0].format(y=r["d"]) if r.get("db") else (W["about"] + " " if r.get("da") else "") + str(r["d"]))
        if r.get("p") and not near(r["p"], given): yield "village", none(r["p"])
        if r.get("dp") and not near(r["dp"], of("death", "burial")): yield "deathplace", none(r["dp"])
        known = {SAME_TRADE.get(t, t) for x in of("trade", "headman") for t in [x.get("trade") or "headman"]}
        for t in r.get("t", []):
            if SAME_TRADE.get(t, t) not in known: yield "trade", none(trade(t, r["s"]) or t)
        named = [n for x in of("parents") for n in (x.get("names") or [])]; left = [j for j in self.parents[i] if not any(alike(n, self.ppl[j]["n"]) for n in named)]
        if left and max([len(x.get("names") or []) for x in of("parents")], default=0) < len(self.parents[i]): yield "parents", ", ".join(f'<a href="#{self.ppl[j]["i"]}">{E(self.ppl[j]["n"])}</a>' for j in left)

    # -- tables
    def figures(self, todo, who, cuts, root, W, young, cols=4):
        """The cut-outs of the sources in todo ([(source, [labels])]) as one row of a table"""
        out = ""
        for s, labels in todo:
            for p in self.pics(s):
                c = cuts.get(p)
                if not c: self.odd["picture not found"].add(p.get("file")); continue
                alt = W["alt"].format(what=", ".join(dict.fromkeys(labels)), who=who, src=self.name(s, W, young)); reads = plain(p.get("reads"), young)
                cap = "".join((f"<b>{E(self.name(s, W, young))}</b> " if len(todo) > 1 else "", f"<q>{E(reads)}</q>" if reads else ""))
                out += f'<figure><a class="cut" href="{root}assets/src/{c[0]}.webp"><img src="{root}assets/src/{c[0]}.webp" width="{c[1]}" height="{c[2]}" loading="lazy" alt="{Q(alt)}"></a>{f"<figcaption>{cap}</figcaption>" if cap else ""}</figure>'
        return f'<tr class="pic"><td colspan="{cols}">{out}</td></tr>' if out else ""
    def rows(self, groups, who, W, cuts, root, young):
        """groups: [(heading cell, short label, value cell or None, [(how, more, [sources])])]. A picture stands under the last of the neighbouring facts it belongs to."""
        out, todo, seen = "", [], set()
        for n, (head, label, value, lines) in enumerate(groups):
            span = f' rowspan="{len(lines)}"' if len(lines) > 1 else ""
            for m, (h, more, srcs) in enumerate(lines):
                more = self.bind(more)
                first = f'<th scope="row"{span}>{head}</th>' + (f"<td{span}>{value}</td>" if value is not None else "") if m == 0 else ""
                out += f'<tr{"" if m == 0 else " class=m"}>{first}<td>{E(h) + (": " if more and h else "") + E(more)}</td><td>{"<br>".join(self.cell(s, W, young) for s in srcs if not (s.get("arch") == "told" and h == W["how"]["told"][0]))}</td></tr>'
            if not cuts: continue
            here = [s for _, _, ss in lines for s in ss if self.pics(s)]
            for s in here:
                k = self.same(s); t = next((t for t in todo if self.same(t[0]) == k), None)
                if t: t[1].append(label)
                elif k not in seen: seen.add(k); todo.append((s, [label]))
            after = {self.same(s) for _, _, ss in groups[n + 1][3] for s in ss} if n + 1 < len(groups) else set()
            if todo and not any(self.same(s) in after for s, _ in todo): out += self.figures(todo, who, cuts, root, W, young, 3 if groups[0][2] is None else 4); todo = []
        return out

    # -- the page
    def page(self, W, lang, *, nav, tree, trade, groups, texts, whose=lambda r: "", bind=lambda s: s, cuts=None, root=""):
        """groups: [(surname, [numbers of people])]; texts: [(title of the part, [dict(ids, title, person, parts)])]; trade(key, sex) -> word"""
        self.bind = bind; ppl = self.ppl; count = collections.Counter(); hows = collections.Counter(); entries, linked = {}, set(); num = lambda n: f"{n:,}".replace(",", W["thousands"])
        def note(srcs):
            for s in srcs:
                k = self.leaf(s); entries[k] = PLACE.get(s.get("arch"), "book")
                if self.link(s)[1] == "entry": linked.add(k)
        if cuts: cuts.prepare([p for i in self.people.values() for x in i if x["src"] for p in self.pics(x["src"])] + [p for t in self.texts for c in t["claims"] for s in c["src"] for p in self.pics(s)])
        span = lambda r: (("" if r.get("b") and not r.get("ba") else W["about"] + " ") + str(r.get("b") or r["y"])) + ("–" + ("?" if r.get("db") else W["about"] + " " + str(r["d"]) if r.get("da") else str(r["d"])) if r.get("d") else "")          # as on the cards
        def person(i):
            r = ppl[i]; young = (r.get("b") or r["y"]) > YOUNG; sub = ", ".join(x for x in (span(r), r.get("p"), whose(r)) if x); notes = ""
            if r["i"] in self.people:
                fs = self.facts(i, W, lang, trade, young); g = []
                for k, v, lines in fs:
                    g.append((E(self.bind(W["facts"][k])), W["facts"][k].lower(), v, [(h, m, [s] if s else []) for h, m, s in lines])); count["facts"] += any(h not in (W["how"]["none"][0], W["how"]["estimate"][0]) for h, _, _ in lines)
                    for h, _, s in lines: hows[h] += 1; note([s] if s else [])
                body = f'<table class="t">{self.rows(g, r["n"], W, cuts, root, young)}</table>'
            else: count["todo"] += 1; body = f'<p data-todo="sources">{E(W["todo"])}</p>'
            if r.get("q") or r.get("u"):
                notes = E(W["unproven" if r.get("q") else "unproven2"]); own = {x["f"] for x in self.people.get(r["i"], []) if x.get("how") == "inferred"}
                for c in r["c"] if r.get("q") and not own & {"child", "link"} else r.get("qc", []):          # the reason stands with the child: repeat it here
                    for x in self.people.get(ppl[c]["i"], []):
                        if x["f"] == "parents" and x.get("how") == "inferred" and self.how(x, W, lang, young)[1]: notes += f' <a href="#{ppl[c]["i"]}">{E(ppl[c]["n"])}</a>: {E(self.how(x, W, lang, young)[1])}'; break
                notes = f'<p class="note">{notes}</p>'
            return f'<details><summary><b>{E(r["n"] + (" (?)" if r.get("nq") else ""))}</b> {E(sub)}{"<i hidden>" + E(r["h"]) + "</i>" if r.get("h") else ""}</summary><div class="in" id="{r["i"]}">{notes}{body}<p class="back"><a href="{tree}#{r["i"]}">{E(W["back"])}</a></p></div></details>'
        # people by surname, the surnames by letter
        letters, people = [], ""
        for s, idx in groups:
            a = s[:1].upper()
            if a and (not letters or letters[-1] != a): letters.append(a); mark = f' id="a-{len(letters)}"'
            else: mark = ""
            people += f'<section class="grp"{mark}><h3>{E(s or W["nomaiden"])}</h3><div>{"".join(person(i) for i in sorted(idx, key=lambda i: ppl[i]["y"]))}</div></section>'
        told = self.stories(W, lang, texts, tree, bind, cuts, root, note, hows)
        fill = {"n": num(len(ppl)), "facts": num(count["facts"]), "entries": num(len(entries)), "links": num(len(linked)), "none": num(hows[W["how"]["none"][0]])}
        f = lambda t: E(bind(re.sub(r"\{(\w+)\}", lambda m: fill.get(m[1], m[0]), t))); per = collections.Counter(entries.values())
        arch = "".join(f'<tr><th scope="row">{E(a)}</th><td>{E(bind(b))}</td><td class="num">{num(per[k]) if k != "told" else ""}</td></tr>' for k, (a, b) in W["arch"].items() if per[k])
        ways = "".join(f'<tr><th scope="row">{E(a)}</th><td>{E(bind(b))}</td><td class="num">{num(hows[a])}</td></tr>' for a, b in W["how"].values() if hows[a])
        table = lambda cols, rows: f'<table class="t kinds"><thead><tr>{"".join(f"""<th scope="col"{" class=num" if i == 2 else ""}>{E(c)}</th>""" for i, c in enumerate(cols))}</tr></thead><tbody>{rows}</tbody></table>'
        self.count = dict(count, sources=len(entries), linked=len(linked), none=hows[W["how"]["none"][0]], people=len(ppl))
        return f'''<div class="plain src"><nav class="top">{nav}</nav><h1>{E(W["title"])}</h1>{"".join(f"<p>{f(p)}</p>" for p in W["intro"] + [W["pictures" if cuts else "no_pictures"]])}<p>{f"""<a href="#texts">{E(W["texts_h"])}</a><br>""" if told else ""}<a href="#people">{E(W["people_h"])}</a></p>
<h2>{E(W["arch_h"])}</h2>{table(W["arch_cols"], arch)}<h2>{E(W["how_h"])}</h2>{table(W["how_cols"], ways)}
{told}<h2 id="people">{E(W["people_h"])}</h2><form class="find" hidden><label for="q">{E(W["find"])}</label><input id="q" type="search" autocomplete="off"><output for="q" data-some="{Q(W["found"])}" data-none="{Q(W["nobody"])}"></output></form>
<nav class="abc" aria-label="{Q(W["abc"])}">{"".join(f'<a href="#a-{n + 1}">{E(a)}</a>' for n, a in enumerate(letters))}</nav>
<div id="all">{people}</div></div><script src="{root}assets/sources.js" data-close="{Q(W["close"])}"></script>'''
    def stories(self, W, lang, texts, tree, bind, cuts, root, note, hows):
        """Every text of the site that has sources, under the title the site gives it"""
        taken = {}; key = lambda s: re.sub(r"[^a-z0-9]+", " ", flat(s)).strip()
        for t in self.texts:
            if not t.get("claims") or t["section"] == "sources": continue          # the home page's section about the sources says the same as the top of this page
            hit = next((e for _, es in texts for e in es if key(t["id"]) in {key(x) for x in e["ids"]}), None) or next((e for _, es in texts for e in es if t["section"] and t["section"] in e.get("parts", ())), None)
            if hit is None: self.odd[f"text without a place on the site: {t['section']} / {t['id']}"].add(1); continue
            taken.setdefault(id(hit), []).extend(t["claims"])
        out = ""
        for title, es in texts:
            inner = ""
            for e in es:
                claims = [c for c in taken.get(id(e), []) if c.get(lang) or c.get("cs") and lang == "cs"]
                if not claims: continue
                p = self.ppl[e["person"]] if e.get("person") is not None else None; young = (p["y"] if p else 0) > YOUNG; g = []
                for c in claims:
                    h, m = self.how(c, W, lang, young); g.append((E(bind(plain(c[lang], young))), plain(c[lang], young), None, [(h, m, c["src"])])); hows[h] += 1; note(c["src"])
                back = f'<p class="back"><a href="{tree}#{p["i"]}">{E(W["back"])}</a></p>' if p else ""
                inner += f'<details><summary><b>{E(bind(e["title"]))}</b></summary><div class="in"><table class="t c">{self.rows(g, e["title"], W, cuts, root, young)}</table>{back}</div></details>'
            if inner: out += f'<section class="grp"><h3>{E(title)}</h3><div>{inner}</div></section>'
        return f'<h2 id="texts">{E(W["texts_h"])}</h2>{out}' if out else ""

def limit(x):
    """The date by which something was so (somebody dead or married): "before" itself, or "date" when that says more"""
    b, d = "" if x["before"] is True else str(x["before"]), str(x.get("date") or ""); return d if not b or d and len(d) >= len(b) and d < b else b
def town(p):
    """What two names of a village must share: Krchleby and Skrchleby, Lažany and Defurovy Lažany, but not Dolní Bělá and Dolní Hradiště"""
    w = re.findall(r"\w+", re.sub(r"\b(?:nad|pod|u|pri|na|v) \w+", "", re.sub(r"\(.*?\)", "", flat(p)))); w = [q for q in w if not re.fullmatch(r"(?:doln|horn|velk|mal|nov|star|prv|druh)\w{1,2}", q)] or w
    return {re.sub("^skr", "kr", q)[:5] for q in w}
SAME_TRADE = {"lodger": "labourer", "herdsman": "shepherd", "varnisher": "upholsterer", "hostess": "innkeeper"}          # the three sites don't use the same words
def stem(w):
    """A name without its Czech or Slovak ending: Hájka, Hájkovi, Hájková -> hajk; Marie, Marii -> mar"""
    w = flat(w); w = re.sub(r"(ova|ove|ovou|ovych|ovi|em|ou|ovy|ych|ym)$", "", w) if len(w) > 5 else w
    return re.sub(r"e?([kcl])$", r"\1", re.sub(r"[aeiouy]+$", "", w))
def alike(a, b):
    """Two spellings of one person: the given names or the surnames begin alike"""
    a, b = flat(a).split(), flat(b).split()
    return bool(a and b) and (a[0][:3] == b[0][:3] or len(a) > 1 and len(b) > 1 and a[-1][:4] == b[-1][:4] and a[-1].endswith("ova") == b[-1].endswith("ova"))
def report(odd): return "".join(f"\n  {len(v)}x {k}" for k, v in sorted(odd.items(), key=lambda q: (-len(q[1]), q[0])))
def mention(s, W):
    """"křest syna Jana 1803" in the language of the page. The remark is written in Czech; in another language names are left out, because they are declined."""
    w = W.get("in_words")
    if not w: return s
    t = flat(s); y = re.search(r"\b1[4-9]\d\d\b", s); find = lambda l: next((v for k, v in l if re.search(r"\b(?:" + k + ")", t)), None)
    event, more = find(w["events"]) or (w["other"], ""), find(w["more"])
    whose = min(((m.start(), n, v) for n, (k, v) in enumerate(w["whose"]) for m in [re.search(r"\b(?:" + k + ")", t)] if m), default=(None,))[-1] if event[1] else None          # the person named first; contracts and the like stand alone
    own = event[1] and not whose and not more and re.search(r"\b(vlastni|jeji|jeho)\b", t)
    return ", ".join(x for x in ((event[1] if own else event[0] + (w["of"] + whose if whose else "")), y and y[0], more) if x)

# ---- the copy with pictures

SKIP = {"CNAME", ".nojekyll", "robots.txt", "404.html"}
def local_copy(pub, local, pages):
    """public/ again, with the pages that have pictures, for this computer only. Opened from disk a folder shows a list of files: links to a folder get its index.html."""
    for r, ds, fs in os.walk(local):
        for f in fs:
            if os.path.relpath(r, local) != os.path.join("assets", "src"): os.remove(os.path.join(r, f))
    shutil.copytree(pub, local, dirs_exist_ok=True, ignore=lambda d, fs: SKIP & set(fs) if os.path.samefile(d, pub) else ())
    for n, t in pages.items(): open(os.path.join(local, n), "w", encoding="utf-8").write(t)
    for r, _, fs in os.walk(local):
        for f in fs:
            if f.endswith(".html"):
                p = os.path.join(r, f); t = open(p, encoding="utf-8").read(); open(p, "w", encoding="utf-8").write(re.sub(r'(href="(?:\./|(?:\.\./)*(?:[a-z]{2}/)?))(#[^"]*)?"', lambda m: m[0] if m[1] == 'href="' else f'{m[1]}index.html{m[2] or ""}"', t))

# ---- what check_privacy.py asks

def men(words):
    """A woman's name from the private list can be the genitive of a man's name (syn Jana: Jan). Two patterns for such places: by the surname, in the text as it is, and by the word before the name, in flat text."""
    n = "|".join(re.escape(w) for w in words if w.endswith("a") and " " not in w) or "(?!)"; f = "|".join(re.escape(flat(w)) for w in words if w.endswith("a") and " " not in w) or "(?!)"
    kin = "syna|synem|synom|vnuka|pravnuka|bratra|otce|otca|otcem|matkou|manzela|manzelkou|vdovou|deda|synovce|zeta|zete|svagra|tchana|kmotra|svedka|svedkom|sedlaka|sedliaka|mlynare"
    return re.compile(rf"\b(?:{n}) [A-ZÀ-Ž]\w*(?:[^\Wáé]a|ého)\b"), re.compile(rf"\b(?:{kin})(?: \w+){{0,2}}? (?:{f})\b|\b(?:{f}),? (?:sedlaka|sedliaka)\b|\b(?:synu|bratru)(?:,? \w+){{0,5}}? (?:{f})\b")

def check(folder, people, private, public_names, words, pictures):
    """Problems of the sources pages in one folder. people: those in family.js; private: names that must not be there, also declined; words: from private_words.txt; pictures: whether this folder may have any."""
    bad = []; by = {p["i"]: p for p in people}; src = os.path.join(folder, "assets", "src"); have = set(os.listdir(src)) if os.path.isdir(src) else set()
    if have and not pictures: bad.append(f"{len(have)} pictures of entries in {folder}/assets/src: they may not be published")
    bad += [f"odd file in assets/src: {f}" for f in have if not re.fullmatch(r"[0-9a-f]{14}\.webp", f)]
    by_surname, by_kin = men(words)
    pair = lambda n: tuple(stem(w) for w in (n.split()[0], n.split()[-1])); never = {pair(n) for n in private} - {pair(n) for n in public_names}
    for n in sorted(PAGES):
        p = os.path.join(folder, n)
        if not os.path.exists(p): continue
        t = open(p, encoding="utf-8").read(); body = t[t.index("<body"):]; seen = set()
        if not pictures and re.search(r"<(img|picture|source|object|embed|iframe)\b|\.webp|background", body): bad.append(f"a picture in {n}")
        for m in re.finditer(r'<(\w+)[^>]*?\b(?:href|src)="([^"]*)"[^>]*>', body):
            u = html.unescape(m[2]); x = urllib.parse.urlsplit(u)
            if x.scheme or x.netloc:
                if m[1] != "a" or x.scheme != "https" or x.hostname not in HOSTS or 'rel="noopener"' not in m[0]: bad.append(f"link that is not allowed in {n}: {u[:90]}")
            elif x.fragment and not re.fullmatch(r"a-\d+|texts|people", x.fragment) and x.fragment not in by: bad.append(f"link to somebody who is not public in {n}: {u}")
            elif x.path.endswith(".webp") and os.path.basename(x.path) not in have: bad.append(f"missing picture in {n}: {u}")
        for part in re.split(r"(?=<details>)", body):
            i = re.search(r'id="([0-9a-f]{6})"', part); i = i and i[1]; at = f"{n}#{i}" if i else n
            if i: seen.add(i)
            if i and i not in by: bad.append(f"somebody who is not public: {at}"); continue
            words_ = html.unescape(re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", re.sub(r'<img[^>]*alt="([^"]*)"[^>]*>', r" \1 ", part)))); f = by_kin.sub("", flat(by_surname.sub("", words_)))
            head = re.search(r"<summary><b>(.*?)</b>", part); at += f" ({html.unescape(head[1])})" if head else ""
            for w in words:
                m = re.search(r"\b" + re.escape(flat(w)), f)
                if m: bad.append(f"private word in {at}: {w} (… {f[max(0, m.start() - 40):m.end() + 40]} …)")
            tok = re.findall(r"[^\W\d_]+", words_)
            for a, b in zip(tok, tok[1:]):
                if a[0].isupper() and b[0].isupper() and (stem(a), stem(b)) in never: bad.append(f"private name in {at}: {a} {b}")
            if i and by[i]["y"] > YOUNG:
                m = HOUSE.search(words_) or re.search(r"cp-?\d+", part)
                if m: bad.append(f"house number of somebody born after {YOUNG} in {at}: {m[0].strip()}")
            m = re.search(r"[\w/-]+\.(?:jpe?g|png|json|md|py)\b|/Users/|\b(?:agent_reports|evidence|scans|note_for_editor|SOUBOR)\b|\b[A-Z]{2,4}_[A-Z0-9_]{3,}|\b(?:MH|FS)\d{2,}\b", part if not i else re.sub(r'href="[^"]*"', "", part))
            if m: bad.append(f"something internal in {at}: {m[0]}")
            for m in re.finditer(r"(?:rodokmen\w*|strom\w*|tree|MyHeritage)\s+(?:pan[ai]|paní|pána|of|od|by)\s+[A-ZÁČĎÉÍŇÓŘŠŤÚŽ]\w+(?: a \w+ (\w+))?", words_):
                if m[1] and any(stem(m[1]) == stem(w) for n in public_names for w in n.split()): continue          # "v rodokmenu od Jiřího a Polexiny Bartáskových" is about our own ancestors
                bad.append(f"owner of a tree in {at}: {m[0]}")
        if not seen: bad.append(f"nobody on the sources page {n}")
        elif set(by) - seen: bad.append(f"{len(set(by) - seen)} people are missing in {n}")
    return bad
def undone(folder):
    """How many people have no data yet"""
    return max((open(p, encoding="utf-8").read().count('data-todo="sources"') for p in (os.path.join(folder, n) for n in PAGES) if os.path.exists(p)), default=0)

if __name__ == "__main__":          # for the editors: what the site shows and the data don't explain. Prints ids and names of public ancestors only
    import export as X, content as C
    ppl, _ = X.export(); S = Sources(ppl, sys.argv[1] if len(sys.argv) > 1 else ""); W = (C.SRC.get("cs")); tr = lambda k, sex: k
    n = collections.Counter()
    for i, r in enumerate(ppl):
        if r["i"] not in S.people: n["no data"] += 1; continue
        for k, v in S.unexplained(i, [x for x in S.people[r["i"]] if x.get("f")], W, tr):
            if k == "birth" and not r.get("b"): continue
            n[k] += 1; have = ", ".join(str(x.get("date") or x.get("place") or x.get("trade") or x.get("names")) for x in S.people[r["i"]] if x["f"] == k or (k, x["f"]) in (("birth", "baptism"), ("death", "burial")))
            print(r["i"], r["n"], "|", k, re.sub("<[^>]+>", "", v), "|", have)
    print(dict(n))
