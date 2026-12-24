#!/usr/bin/env python3
"""Draws the wordmark (leaves are the caron and the acute, a small apple is the dot of the i), the favicon, the family sign and the fruit tree.
The fruit is one setting, "fruit" in config.json: "apple" or "pear"."""
import json, math, os, random, re, sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, "..", "public", "assets")
FONT = os.path.join(HERE, "fonts_src", "lmroman10-bold.otf")
INK, LEAF, LEAF2, LEAF3, PEAR, BLUSH, BARK = "#1B2350", "#3F6E38", "#5C8A3E", "#2C5530", "#E3C643", "#C9783A", "#8F7650"
APPLE, SUNNY = "#C24A33", "#EBB650"          # red like the roof tiles, and the yellow side
FRUIT = json.load(open(os.path.join(HERE, "config.json")))["fruit"]

def leaf(L, W):   # a pear leaf from (0,0) pointing up, finely pointed
    return f"M0 0C{W*.75:.1f} {-L*.18:.1f} {W*.62:.1f} {-L*.72:.1f} {W*.04:.1f} {-L:.1f}C{-W*.6:.1f} {-L*.74:.1f} {-W*.72:.1f} {-L*.2:.1f} 0 0Z"

def pear(s=1):    # hanging from its stalk at (0,0)
    p = lambda *v: " ".join(f"{a*s:.1f}" for a in v)
    body = f"M{p(0,16)}C{p(9,16)} {p(10,27)} {p(13,36)}C{p(17,46)} {p(25,53)} {p(25,68)}C{p(25,84)} {p(14,93)} {p(0,93)}C{p(-14,93)} {p(-25,84)} {p(-25,68)}C{p(-25,53)} {p(-17,46)} {p(-13,36)}C{p(-10,27)} {p(-9,16)} {p(0,16)}Z"
    return body

def wordmark(word="Mutinští"):
    f = TTFont(FONT); gs, cm, hm = f.getGlyphSet(), f.getBestCmap(), f["hmtx"]
    x, parts, signs = 0, [], []
    def one(c, y, a, L, W, col): return f'<g transform="translate({c:.0f} {y}) rotate({a})"><path d="{leaf(L, W)}" fill="{col}"/><path d="M0 -14L{W*.02:.0f} {-L*.86:.0f}" stroke="var(--rib,#DCEAF0)" stroke-width="9" stroke-linecap="round" fill="none"/></g>'
    for ch in word:
        g = cm[ord({"š": "s", "í": "ı", "i": "ı"}.get(ch, ch))]; pen = SVGPathPen(gs); gs[g].draw(TransformPen(pen, (1, 0, 0, -1, int(x), 0)))
        parts.append(pen.getCommands()); w = hm[g][0]; green, light = "var(--leaf,%s)" % LEAF, "var(--leaf2,%s)" % LEAF2
        if ch == "š": signs += [one(x + w / 2 + 6, -512, -52, 262, 118, green), one(x + w / 2 + 6, -512, 50, 285, 124, light)]      # a pair of leaves
        if ch == "í": signs.append(one(x + w / 2 - 22, -506, 34, 272, 122, green))                                                      # a single leaf
        if ch == "i": signs.append(f'<g transform="translate({x + w / 2 - 2:.0f} -774)">{fruit_svg(3.15 if FRUIT == "apple" else 2.5)}</g>')
        x += w
    return f'<svg class="wordmark" xmlns="http://www.w3.org/2000/svg" viewBox="20 -790 {x-40} 810" role="img" aria-label="{word}"><path fill="currentColor" d="{"".join(parts)}"/>{"".join(signs)}</svg>'

def scaled(d, s):
    """The path d (absolute M, C and Z only) in another size."""
    return re.sub(r"-?\d+(\.\d+)?", lambda m: f"{float(m.group()) * s:.1f}", d)
APPLE_BODY = "M0 25C4 18 12 14 20 16C31 19 35 32 33 46C30 61 20 73 9 73C5 73 3 71 0 71C-3 71 -5 73 -9 73C-20 73 -30 61 -33 46C-35 32 -31 19 -20 16C-12 14 -4 18 0 25Z"      # hanging from its stalk at (0,0); the same shapes are in crown.js
APPLE_SIDE = "M20 16C31 19 35 32 33 46C30 61 20 73 9 73C17 65 22 54 23 42C24 32 23 23 20 16Z"
def apple_svg(s=1, side=True):
    p = lambda d: scaled(d, s)
    return (f'<path d="{p("M0 26C-1 17 1 8 5 -4")}" stroke="#5A4327" stroke-width="{3.6*s:.1f}" fill="none" stroke-linecap="round"/><g transform="translate({1*s:.1f} {11*s:.1f}) rotate(68)"><path d="{leaf(25*s, 14*s)}" fill="{LEAF2}"/></g>'
            f'<path d="{p(APPLE_BODY)}" fill="{APPLE}"/>' + (f'<path d="{p(APPLE_SIDE)}" fill="{SUNNY}"/>' if side else ""))
def fruit_svg(s=1): return apple_svg(s) if FRUIT == "apple" else pear_svg(s)

def pear_svg(s=1, shine=True):
    return (f'<path d="M0 {18*s:.1f}C{-1*s:.1f} {10*s:.1f} {1*s:.1f} {4*s:.1f} {4*s:.1f} {-6*s:.1f}" stroke="#5A4327" stroke-width="{3.4*s:.1f}" fill="none" stroke-linecap="round"/>'
            f'<path d="{pear(s)}" fill="{PEAR}"/>' + (f'<path d="M{13*s:.1f} {52*s:.1f}C{22*s:.1f} {60*s:.1f} {21*s:.1f} {80*s:.1f} {8*s:.1f} {88*s:.1f}C{15*s:.1f} {76*s:.1f} {17*s:.1f} {64*s:.1f} {13*s:.1f} {52*s:.1f}Z" fill="{BLUSH}" opacity=".55"/>' if shine else ""))

def emblem(label):
    """The family sign, build/emblem.svg: a mill wheel and a horseshoe."""
    p = os.path.join(HERE, "emblem.svg")
    if os.path.exists(p): v = re.sub(r"<\?xml.*?\?>|<!--.*?-->|<!DOCTYPE.*?>", "", open(p, encoding="utf-8").read(), flags=re.S).strip()
    else: v = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><g fill="none" stroke="{INK}" stroke-width="7"><circle cx="100" cy="100" r="86"/><circle cx="100" cy="100" r="62"/><path d="' + "".join(f"M100 100L{100+math.cos(i*math.pi/6)*92:.1f} {100+math.sin(i*math.pi/6)*92:.1f}" for i in range(12)) + '"/></g></svg>'
    return f'<div class="sign" role="img" aria-label="{label}">{v}</div>'

def favicon():
    if FRUIT == "pear": return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><g transform="translate(31 9)"><g transform="rotate(62)"><path d="{leaf(27,14)}" fill="{LEAF}"/></g>{pear_svg(.57)}</g></svg>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><g transform="translate(31 6)">{apple_svg(.76)}</g></svg>'

def tree(seed=11):
    """The tree, 900 x 1000, trunk base centred at x=450, y=1000. Returns (svg inner markup, where the falling fruit hangs, leaf count)."""
    R = random.Random(seed)
    half = lambda y: 262 * math.sin(math.pi * min(1, max(0, ((y - 40) / 690)) ** .86)) ** .8      # upright, widest below the middle
    def limb(pts, w0, w1):
        n = len(pts) - 1; l, r = [], []
        for i, (x, y) in enumerate(pts):
            x0, y0 = pts[max(0, i - 1)]; x1, y1 = pts[min(n, i + 1)]; a = math.atan2(y1 - y0, x1 - x0) + math.pi / 2; w = (w0 + (w1 - w0) * i / n) / 2
            l.append((x + math.cos(a) * w, y + math.sin(a) * w)); r.append((x - math.cos(a) * w, y - math.sin(a) * w))
        return "M" + "L".join(f"{p:.1f} {q:.1f}" for p, q in l + r[::-1]) + "Z"
    def bez(p0, p1, p2, n=9): return [((1-t)**2*p0[0]+2*t*(1-t)*p1[0]+t*t*p2[0], (1-t)**2*p0[1]+2*t*(1-t)*p1[1]+t*t*p2[1]) for t in (i / n for i in range(n + 1))]
    clumps = []
    for _ in range(9000):
        y = R.uniform(85, 690); h = half(y) - 34
        if h < 6: continue
        x = 450 + R.uniform(-h, h)
        if all(math.hypot(x - cx, (y - cy) * 1.12) > 71 for cx, cy in clumps): clumps.append((x, y))
    wood = [limb(bez((450, 800), (438, 480), (456, 110), 16), 62, 5)]
    for cx, cy in clumps:
        if abs(cx - 450) < 40: continue
        y0 = min(790, cy + abs(cx - 450) * .95 + 40)
        wood.append(limb(bez((450 + (cx - 450) * .03, y0), (450 + (cx - 450) * .35, y0 - (y0 - cy) * .35), (cx, cy)), max(5, 24 * (y0 / 800) ** 2 * min(1, abs(cx - 450) / 160 + .35)), 3))
    out = [f'<g fill="{BARK}"><path d="M388 1003C416 965 420 900 419 795L481 795C480 900 486 965 516 1003Z"/>' + "".join(f'<path d="{p}"/>' for p in wood) + "</g>"]
    ls = []
    for cx, cy in sorted(clumps, key=lambda c: c[1] + R.uniform(-25, 25)):
        light = .5 + .34 * (cx - 450) / 260 - .42 * (cy - 380) / 330                    # light comes from the upper right
        for tone in range(3):
            for _ in range((15, 15, 11)[tone]):
                a, q = R.uniform(0, 2 * math.pi), math.sqrt(R.random()) * (58, 50, 38)[tone]
                x, y = cx + math.cos(a) * q + (0, 3, 11)[tone], cy + math.sin(a) * q * .86 + (9, 0, -15)[tone]
                lv = tone + light * 1.25 + R.uniform(-.55, .55)
                col = "#24482A" if lv < .7 else LEAF3 if lv < 1.35 else LEAF if lv < 2.1 else LEAF2 if lv < 2.75 else "#7FA44C"
                ls.append(f'<use href="#lf" transform="translate({x:.0f} {y:.0f}) rotate({math.degrees(math.atan2(y-cy, x-cx))+90+R.uniform(-60,60):.0f}) scale({R.uniform(.72,1.12):.2f})" fill="{col}"/>')
    out += ls; pears = []
    for cx, cy in sorted(clumps, key=lambda c: -c[1]):
        p = (cx + R.uniform(-22, 22), cy + 8)
        if cy > 230 and all(math.hypot(p[0] - q[0], p[1] - q[1]) > 108 for q in pears): pears.append(p)
    fall = min((p for p in pears if p[0] > 560), key=lambda p: -p[1])
    for p in pears:
        if p is not fall: out.append(f'<g transform="translate({p[0]:.0f} {p[1]:.0f}) rotate({R.uniform(-8,8):.0f})">{fruit_svg(.6)}</g>')
    return f'<defs><path id="lf" d="{leaf(27,14)}"/></defs>' + "".join(out), fall, len(ls)

def grass(seed=3):
    """The ground line: blades of grass on a strip of turf, tiles across the page."""
    R = random.Random(seed); b = []
    for i in range(300):
        x = i * 8 + R.uniform(-3, 3); h = R.uniform(5, 15); lean = R.uniform(-5, 5); w = R.uniform(1.4, 2.6)
        b.append(f"M{x-w:.1f} 20Q{x+lean*.2:.1f} {20-h*.6:.1f} {x+lean:.1f} {17-h:.1f}Q{x+w+lean*.3:.1f} {20-h*.5:.1f} {x+w:.1f} 20Z")
    return f'<svg class="grass" viewBox="0 0 2400 20" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path fill="{LEAF}" d="M0 15H2400V20H0Z{"".join(b)}"/></svg>'

def og(hero):
    """Page for the 1200 x 630 preview picture that messengers show under a link: the top of the home page with its horizon."""
    return f'''<!DOCTYPE html><html lang="cs"><head><meta charset="utf-8"><link rel="stylesheet" href="../public/assets/site.css"><link rel="stylesheet" href="../public/assets/folk.css"><script src="../public/assets/folk.js"></script>
<style>body{{width:1200px;height:630px;overflow:hidden}}.hero{{min-height:0;height:606px;padding-bottom:170px}}.hero .words{{padding:0}}.wordmark{{max-width:560px}}.hero .lead{{font-size:38px;margin-bottom:0}}.hero .intro,.fallen{{visibility:hidden;margin:0;height:0}}.treebox{{width:380px;min-width:0;left:73%}}.earth{{height:30px;border-top:0}}.hem{{display:none}}</style></head><body><header class="sky">{hero}</header><div class="earth"></div></body></html>'''

if __name__ == "__main__":      # a sheet to look at the drawings: python3 art.py > sheet.html
    inner, fall, n = tree(11)
    print(f'<body style="margin:0;background:#DCEAF0;color:{INK}"><div style="display:flex"><div style="width:620px;padding:40px">{wordmark()}<div style="width:120px;margin:30px 0">{wordmark()}</div><div style="width:150px">{emblem("")}</div><svg width="300" viewBox="-60 -20 120 110">{fruit_svg(1)}</svg><span style="display:inline-block;width:64px">{favicon()}</span><span style="display:inline-block;width:20px">{favicon()}</span><div style="background:#24482A;width:300px;padding:10px"><svg width="40" viewBox="-40 -10 80 100">{fruit_svg(1)}</svg><svg width="24" viewBox="-40 -10 80 100">{fruit_svg(1)}</svg></div></div><svg viewBox="120 0 660 1005" width="560">{inner}<g transform="translate({fall[0]:.0f} {fall[1]:.0f})">{fruit_svg(.6)}</g></svg></div></body>')
