#!/usr/bin/env python3
"""Draws the wordmark (the two carons are pairs of pear leaves), the arms, the favicon and the pear tree."""
import json, math, os, random, sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, "..", "public", "assets")
FONT = os.path.join(HERE, "fonts_src", "lmroman10-bold.otf")
INK, LEAF, LEAF2, LEAF3, PEAR, BLUSH, BARK = "#17351F", "#3F6E38", "#5C8A3E", "#2C5530", "#E3C643", "#C9783A", "#8F7650"

def leaf(L, W):   # a pear leaf from (0,0) pointing up, finely pointed
    return f"M0 0C{W*.75:.1f} {-L*.18:.1f} {W*.62:.1f} {-L*.72:.1f} {W*.04:.1f} {-L:.1f}C{-W*.6:.1f} {-L*.74:.1f} {-W*.72:.1f} {-L*.2:.1f} 0 0Z"

def pear(s=1):    # hanging from its stalk at (0,0)
    p = lambda *v: " ".join(f"{a*s:.1f}" for a in v)
    body = f"M{p(0,16)}C{p(9,16)} {p(10,27)} {p(13,36)}C{p(17,46)} {p(25,53)} {p(25,68)}C{p(25,84)} {p(14,93)} {p(0,93)}C{p(-14,93)} {p(-25,84)} {p(-25,68)}C{p(-25,53)} {p(-17,46)} {p(-13,36)}C{p(-10,27)} {p(-9,16)} {p(0,16)}Z"
    return body

def wordmark():
    f = TTFont(FONT); gs, cm, hm = f.getGlyphSet(), f.getBestCmap(), f["hmtx"]
    x, parts, leaves = 0, [], []
    for ch in "Hrosso":
        g = cm[ord(ch)]; pen = SVGPathPen(gs); gs[g].draw(TransformPen(pen, (1, 0, 0, -1, int(x), 0)))
        parts.append(pen.getCommands()); w = hm[g][0]
        if ch == "s":
            c = x + w / 2 + 6
            for a, L, W, col in ((-52, 262, 118, "var(--leaf,%s)" % LEAF), (50, 285, 124, "var(--leaf2,%s)" % LEAF2)):
                leaves.append(f'<g transform="translate({c:.0f} -512) rotate({a})"><path d="{leaf(L, W)}" fill="{col}"/><path d="M0 -14L{W*.02:.0f} {-L*.86:.0f}" stroke="var(--rib,#DCEAF0)" stroke-width="9" stroke-linecap="round" fill="none"/></g>')
        x += w
    return f'<svg class="wordmark" xmlns="http://www.w3.org/2000/svg" viewBox="20 -745 {x-40} 765" role="img" aria-label="Hroššo"><path fill="currentColor" d="{"".join(parts)}"/>{"".join(leaves)}</svg>'

def pear_svg(s=1, shine=True):
    return (f'<path d="M0 {18*s:.1f}C{-1*s:.1f} {10*s:.1f} {1*s:.1f} {4*s:.1f} {4*s:.1f} {-6*s:.1f}" stroke="#5A4327" stroke-width="{3.4*s:.1f}" fill="none" stroke-linecap="round"/>'
            f'<path d="{pear(s)}" fill="{PEAR}"/>' + (f'<path d="M{13*s:.1f} {52*s:.1f}C{22*s:.1f} {60*s:.1f} {21*s:.1f} {80*s:.1f} {8*s:.1f} {88*s:.1f}C{15*s:.1f} {76*s:.1f} {17*s:.1f} {64*s:.1f} {13*s:.1f} {52*s:.1f}Z" fill="{BLUSH}" opacity=".55"/>' if shine else ""))

def arms():
    sh = "M10 8H190V118C190 178 146 214 100 234C54 214 10 178 10 118Z"
    return f'''<svg class="arms" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 244" role="img" aria-label="ARMSLABEL"><path d="{sh}" fill="{LEAF}"/><path d="{sh}" fill="none" stroke="{INK}" stroke-width="5"/>
<g transform="translate(100 58) scale(.93)"><g transform="rotate(-62)"><path d="{leaf(66,34)}" fill="#F7F9F4"/><path d="M0 -6L0 -56" stroke="{LEAF}" stroke-width="2.4"/></g><g transform="rotate(58)"><path d="{leaf(58,30)}" fill="#F7F9F4"/><path d="M0 -6L0 -49" stroke="{LEAF}" stroke-width="2.4"/></g><g transform="translate(0 -6)">{pear_svg(1.62)}</g></g></svg>'''

def favicon():
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><g transform="translate(31 9)"><g transform="rotate(62)"><path d="{leaf(27,14)}" fill="{LEAF}"/></g>{pear_svg(.57)}</g></svg>'

def tree(seed=11):
    """Pear tree, 900 x 1000, trunk base centred at x=450, y=1000. Returns (svg inner markup, where the falling pear hangs, leaf count)."""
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
        if p is not fall: out.append(f'<g transform="translate({p[0]:.0f} {p[1]:.0f}) rotate({R.uniform(-8,8):.0f})">{pear_svg(.6)}</g>')
    return f'<defs><path id="lf" d="{leaf(27,14)}"/></defs>' + "".join(out), fall, len(ls)

def grass(seed=3):
    """The ground line: blades of grass on a strip of turf, tiles across the page."""
    R = random.Random(seed); b = []
    for i in range(300):
        x = i * 8 + R.uniform(-3, 3); h = R.uniform(5, 15); lean = R.uniform(-5, 5); w = R.uniform(1.4, 2.6)
        b.append(f"M{x-w:.1f} 20Q{x+lean*.2:.1f} {20-h*.6:.1f} {x+lean:.1f} {17-h:.1f}Q{x+w+lean*.3:.1f} {20-h*.5:.1f} {x+w:.1f} 20Z")
    return f'<svg class="grass" viewBox="0 0 2400 20" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path fill="{LEAF}" d="M0 15H2400V20H0Z{"".join(b)}"/></svg>'

def og(lead):
    """Page for the 1200 x 630 preview picture that messengers show under a link."""
    inner, fall, _ = tree(json.load(open(os.path.join(HERE, "config.json")))["tree_seed"])
    return f'''<!DOCTYPE html><meta charset="utf-8"><style>@font-face{{font-family:LM;src:url(../public/fonts/lm-bold.woff2)}}body{{margin:0;width:1200px;height:630px;overflow:hidden;background:#DCEAF0;color:{INK};position:relative}}
.w{{position:absolute;left:70px;top:150px;width:600px}}p{{font:700 40px/1.2 LM;margin:34px 0 0;width:560px;text-wrap:balance}}.t{{position:absolute;left:705px;top:22px;width:372px}}.g{{position:absolute;left:0;right:0;top:572px;height:60px;background:#2B2019;border-top:7px solid {LEAF}}}</style>
<div class="w">{wordmark()}<p>{lead}</p></div><svg class="t" viewBox="120 0 660 1003">{inner}<g transform="translate({fall[0]:.0f} {fall[1]:.0f})">{pear_svg(.6)}</g></svg><div class="g"></div>'''

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    inner, fall, n = tree(int(sys.argv[1]) if len(sys.argv) > 1 else 11)
    print("leaves", n, "fall", fall, "bytes", len(inner))
    S = os.environ.get("PREVIEW")
    if S:
        open(S, "w").write(f'<body style="margin:0;background:#DCEAF0;color:#17351F"><div style="display:flex"><div style="width:560px;padding:40px">{wordmark()}<div style="width:150px;margin-top:40px">{arms()}</div><div style="width:64px">{favicon()}</div></div><svg viewBox="120 0 660 1005" width="560">{inner}<g transform="translate({fall[0]:.0f} {fall[1]:.0f})">{pear_svg(.6)}</g></svg></div></body>')
