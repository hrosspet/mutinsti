/* The fruit tree above the ground: a family tree that is computed from the list in living.js. No libraries.
   Own units: about one pixel at the first view, x 0 = middle of the trunk, y 0 = ground, up is negative.
   Every person hangs on the branch that comes from their parents; couples sit where two branches meet.
   Somebody can have children with two people: then those two stand on both sides, and every child's branch starts between its own parents. */
(function () {
  "use strict";
  var BARK = "#8F7650", EDGE = "#1D3A22", LIT = "#FFFBEA", TONES = ["#24482A", "#2C5530", "#3F6E38", "#5C8A3E", "#7FA44C"], BLUSH = "#C9783A", FONT = '"Clear Sans",sans-serif';
  var DROOP = [92, 82, 62, 44, 20];         // how much lower each generation hangs at the sides than in the middle, youngest first
  var PH = 45;                              // height of a pear with its stalk
  // the shapes of the home page (build/art.py)
  function leaf(L, W) { return "M0 0C" + [W * .75, -L * .18, W * .62, -L * .72, W * .04, -L].join(" ") + "C" + [-W * .6, -L * .74, -W * .72, -L * .2, 0, 0].join(" ") + "Z"; }
  var PEAR = new Path2D("M0 16C9 16 10 27 13 36C17 46 25 53 25 68C25 84 14 93 0 93C-14 93 -25 84 -25 68C-25 53 -17 46 -13 36C-10 27 -9 16 0 16Z"), CHEEK = new Path2D("M13 52C22 60 21 80 8 88C15 76 17 64 13 52Z"), STALK = new Path2D("M0 18C-1 10 1 4 4 -6"), LEAF = new Path2D(leaf(27, 14)), OLD = new Path2D(leaf(36, 19)), RIB = new Path2D("M0 -3L.6 -29");
  var APPLE = (window.UI || {}).fruit === "apple", RED = "#C24A33", SUNNY = "#EBB650", ROUND = new Path2D("M0 25C4 18 12 14 20 16C31 19 35 32 33 46C30 61 20 73 9 73C5 73 3 71 0 71C-3 71 -5 73 -9 73C-20 73 -30 61 -33 46C-35 32 -31 19 -20 16C-12 14 -4 18 0 25Z"), SIDE = new Path2D("M20 16C31 19 35 32 33 46C30 61 20 73 9 73C17 65 22 54 23 42C24 32 23 23 20 16Z"), STEM = new Path2D("M0 26C-1 17 1 8 5 -4");
  var big = 1.16, WIDE = APPLE ? .37 : .22;             // half the width of the fruit, in heights
  function seeded(a) { return function () { a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function mean(a) { return a.reduce(function (s, v) { return s + v; }, 0) / a.length; }
  function bez(a, b, c, d, n) { var o = []; for (var i = 0; i <= n; i++) { var t = i / n, u = 1 - t; o.push([u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]]); } return o; }

  function Crown(living, roots) { // living: window.LIVING or undefined; roots: x of every ancestor, 0..1
    this.P = living ? living.people.map(function (p) { return p.step ? Object.assign({}, p, { own: p.parents, parents: p.parents.concat(p.step) }) : p; }) : [];     // in the drawing a step-parent counts as a parent; own: the parents by birth, for the cards
    this.n = this.P.length; this.rx = roots; this.K = 1.4; this.x0 = 0; this.boxes = []; this.cache = null;
    var P = this.P, kids = P.map(function () { return []; }); P.forEach(function (p, i) { p.parents.forEach(function (q) { kids[q].push(i); }); }); this.kids = kids;
  }
  var C = Crown.prototype;

  // ---- who stands where
  function flip(u) { u.m.reverse(); u.c.reverse(); }
  C.order = function () { // rows of couples and singles, youngest row = 0, in the order with the fewest crossing branches
    var P = this.P, self = this, unit = [], of = [], rows = [], beside = {};
    P.forEach(function (p) { // the other parent of a child, where the two are not partners: this one joins the couple from the other side (u.e); u.c is the couple itself
      var a = p.parents[0], b = p.parents[1]; if (b == null || P[a].partner === b) return; function free(k) { return P[k].partner == null && !P[k].parents.length && !P[k].roots.length; } if (free(a)) beside[a] = b; else if (free(b)) beside[b] = a;
    });
    P.forEach(function (p, i) { if (of[i] != null || beside[i] != null) return; var m = p.partner != null && P[p.partner] && of[p.partner] == null ? [i, p.partner] : [i]; m.forEach(function (k) { of[k] = unit.length; }); unit.push({ m: m, c: m.slice(), g: p.gen, id: unit.length }); });
    Object.keys(beside).forEach(function (e) { var u = unit[of[beside[e]]]; u.e = +e; of[e] = u.id; if (u.m[0] === beside[e]) u.m.unshift(u.e); else u.m.push(u.e); });
    for (var g = 0; g < 5; g++) rows[g] = unit.filter(function (u) { return u.g === g; });
    unit.forEach(function (u) { var r = []; u.m.forEach(function (k) { P[k].roots.forEach(function (q) { r.push(self.rx[q]); }); }); u.r = r.length ? mean(r) : null; });
    var base = rows[3].length ? 3 : rows[4].length ? 4 : 2, now = [], pos;
    function put(row) { var n = 0; row.forEach(function (u) { u.m.forEach(function (k) { pos[k] = n++; }); n += .5; }); }
    function from(k) { var q = P[k].parents.filter(function (x) { return pos[x] != null; }); return q.length ? mean(q.map(function (x) { return pos[x]; })) : null; }
    function place(perm) { // sets the order of every row, returns the cost
      var cost = 0, edges = []; pos = []; put(perm); now[base] = perm;
      for (var g = base + 1; g < 5; g++) {
        rows[g].forEach(function (u) { var a = []; u.m.forEach(function (k) { self.kids[k].forEach(function (c) { if (pos[c] != null) a.push(pos[c]); }); }); u.k = a.length ? mean(a) : 1e3; });
        now[g] = rows[g].slice().sort(function (a, b) { return a.k - b.k; }); put(now[g]);
      }
      for (g = base - 1; g >= 0; g--) {
        var n = rows[g + 1].length * 2 || 1;
        rows[g].forEach(function (u) { var a = u.m.map(from), b = a.filter(function (v) { return v != null; }); u.k = b.length ? mean(b) : (u.r != null ? u.r : .5) * n; if (b.length > 1 && a[0] > a[1]) flip(u); });
        now[g] = rows[g].slice().sort(function (a, b) { return a.k - b.k || a.id - b.id; }); put(now[g]);
      }
      P.forEach(function (p, i) { if (p.parents.length) edges.push([from(i), pos[i], p.gen, P[p.parents[0]].gen]); });
      for (var i = 0; i < edges.length; i++) { cost += Math.abs(edges[i][0] - edges[i][1]) * .02; for (var j = 0; j < i; j++) if (edges[i][2] === edges[j][2] && edges[i][3] === edges[j][3] && (edges[i][0] - edges[j][0]) * (edges[i][1] - edges[j][1]) < 0) cost += 10; }
      for (i = 0; i < perm.length; i++) for (j = 0; j < i; j++) if (perm[i].r != null && perm[j].r != null) cost += Math.max(0, perm[j].r - perm[i].r);
      return cost;
    }
    var best = 1e9, keep = [], all = rows[base].slice().sort(function (a, b) { return (a.r == null ? .5 : a.r) - (b.r == null ? .5 : b.r); });
    (function perm(head, rest) { if (!rest.length || all.length > 7) { var c = place(head.concat(rest)); if (c < best - 1e-9) { best = c; keep = head.concat(rest); } return; } rest.forEach(function (u, i) { perm(head.concat([u]), rest.slice(0, i).concat(rest.slice(i + 1))); }); })([], all);
    place(keep); this.unit = unit; this.of = of; this.cost = best; return now;
  };

  C.layout = function (o) { // o: x0 (world), portrait, tall (how much higher the crown is then), k (pixels per unit at the first view: names need more units when it is small)
    this.x0 = o.x0; this.tall = !!o.portrait; if (APPLE) { big = this.tall ? .94 : 1.16; WIDE = .32 * big; } var P = this.P, self = this, kids = this.kids, kx = this.tall ? .6 : 1, ky = this.ky = this.tall ? o.tall : 1; this.ph = this.tall ? .86 : 1; this.k0 = o.k;
    var u1 = this.tall ? 1 : 1 / o.k, lh = 33 * u1, step = 97 + lh, low = 335, stag = this.tall ? 92 : Math.max(46, lh), ROW = [low + 3 * step - 6, low + 2 * step, low + step, low, low - 115];       // height of each generation; every other pear of the youngest row hangs higher by stag
    this.X = []; this.Y = []; this.wood = []; this.spots = []; var th = 122 * ky;
    this.trunk = new Path2D("M-92 5C-54 " + -th * .3 + " -44 " + -th * .62 + " -41 " + -th + "L41 " + -th + "C44 " + -th * .62 + " 54 " + -th * .3 + " 92 5Z");
    if (!this.n) { this.wild(kx, ky); return; }
    var g = document.createElement("canvas").getContext("2d"); g.font = "400 13px " + FONT;
    this.text = P.map(function (p) { var w = p.n.split(" "); return w.length < 2 ? w : [w.slice(0, -1).join(" "), w[w.length - 1]]; }); this.years = P.map(function (p) { return p.dead && p.b ? p.d ? p.b + "–" + p.d : "* " + p.b : ""; });
    this.tw = this.text.map(function (t) { return Math.max.apply(null, t.map(function (s) { return g.measureText(s).width; })); });
    var W = this.tw.map(function (w) { return Math.max(38, w * u1 + 5); }), rows = this.order(), unit = this.unit, of = this.of, x = this.X, size = P.map(function () { return 1; });
    for (var q = 1; q < 5; q++) P.forEach(function (p, i) { if (p.gen === q) size[i] = 1 + kids[i].reduce(function (s, k) { return s + size[k]; }, 0); });
    function bough(i) { return 2.6 + 2.5 * Math.pow(size[i] - 1, .62); }           // how thick the branch of a person is
    function above(i) { return P[i].parents.length > 0; }
    var up = [], n0 = 0; rows[0].forEach(function (u) { u.m.forEach(function (k) { up[k] = n0++ % 2; }); });
    function gap(row, a, b, same) { // space between neighbours in a row
      if (row === 0) { var hi = up[a] ? a : b, low = up[a] ? b : a; return Math.max(W[hi] / 2 + PH * WIDE + 11, W[low] / 2 + 9); }
      return W[a] / 2 + W[b] / 2 + (same ? 9 + (unit[of[a]].e === a || unit[of[a]].e === b ? bough(above(a) ? a : b) + 14 : above(a) || above(b) ? 0 : bough(a) + 14) : 15 + Math.max(bough(a), bough(b)));
    }
    function set(u) { u.m.forEach(function (k, j) { x[k] = u.x + u.o[j]; }); }
    function wide(u) { var s = 0; u.o = u.m.map(function (k, j) { if (j) s += gap(u.g, u.m[j - 1], k, true); return s; }); u.w = s; u.o = u.o.map(function (v) { return v - s / 2; }); }      // where they stand in their group
    rows.forEach(function (r, g) { r.forEach(function (u, i) { wide(u); u.x = i * 100 - r.length * 50; set(u); }); });
    function px(i) { return mean(P[i].parents.map(function (q) { return x[q]; })); }
    function relax(rounds) {
      for (var n = 0; n < rounds; n++) for (var gg = 0; gg < 5; gg++) {
        var g = n % 2 ? gg : 4 - gg, r = rows[g], off = 0, blocks = [], i = 0;
        r.forEach(function (u) { // where this couple would like to be
          var s = u.x * .2, w = .2, c = []; u.m.forEach(function (k, j) { if (above(k)) { s += px(k) - u.o[j]; w++; } kids[k].forEach(function (q) { if (c.indexOf(q) < 0) c.push(q); }); });
          if (c.length) { s += 1.3 * mean(c.map(function (q) { return x[q]; })); w += 1.3; } u.d = s / w; u.q = w;
        });
        r.forEach(function (u, i) { // the nearest places to the wishes that keep the order and the spaces
          if (i) { var a = r[i - 1]; off += a.w / 2 + u.w / 2 + gap(g, a.m[a.m.length - 1], u.m[0], false); } u.off = off;
          blocks.push({ s: (u.d - off) * u.q, w: u.q, n: 1 }); for (var p, q; blocks.length > 1 && (q = blocks[blocks.length - 1], p = blocks[blocks.length - 2], q.s / q.w < p.s / p.w);) { blocks.pop(); p.s += q.s; p.w += q.w; p.n += q.n; }
        });
        blocks.forEach(function (b) { for (var k = 0; k < b.n; k++, i++) { r[i].x = b.s / b.w + r[i].off; set(r[i]); } });
      }
    }
    relax(60);
    unit.forEach(function (u) { // the one who was born on this branch sits on the side the branch comes from
      if (u.m.length !== 2) return; var a = above(u.m[0]), b = above(u.m[1]); if (a === b) return; var k = a ? 0 : 1; if ((px(u.m[k]) < u.x) !== (k === 0)) { flip(u); wide(u); set(u); }
    });
    relax(60);
    var lo = 1e9, hi = -1e9; P.forEach(function (p, i) { lo = Math.min(lo, x[i] - W[i] / 2); hi = Math.max(hi, x[i] + W[i] / 2); }); var mid = (lo + hi) / 2, half = (hi - lo) / 2;
    unit.forEach(function (u) { u.x -= mid; set(u); });
    var y = this.Y; rows.forEach(function (r, g) { var n = 0; r.forEach(function (u) {
      var t = u.x / half, free = u.m.every(function (k) { return !kids[k].length; }), h = ROW[g] - DROOP[g] * t * t; if (g === 1 && free) h += n++ % 2 ? 58 : 22; else if (g) n = 0; if (u.e != null) h += 20;        // room for the branch below the name
      u.m.forEach(function (k) { y[k] = -h * ky - (up[k] ? stag : 0); });
    }); });
    var young = [].concat.apply([], rows[0].map(function (u) { return u.m; })); young.forEach(function (k, n) { // where two names stand above each other the upper one has to be high enough
      if (up[k]) [young[n - 1], young[n + 1]].forEach(function (q) { if (q != null && Math.abs(x[q] - x[k]) < (W[q] + W[k]) / 2 + 4) y[k] = Math.min(y[k], y[q] - stag); });
    });
    unit.forEach(function (u) { u.x *= kx; }); x.forEach(function (v, i) { x[i] = v * kx; });
    // ---- the wood
    var ph = PH * this.ph, wood = this.wood, J = [], E = [], foot = [];
    function side(i) { return W[i] / 2 * kx; }
    function limb(pts, w0, w1, info) { info.pts = pts; info.w0 = w0; info.w1 = w1; info.path = shape(pts, w0, w1); wood.push(info); }
    unit.forEach(function (u) { // where the children's branches begin
      var m = u.c, ks = [].concat(kids[m[0]], m.length > 1 ? kids[m[1]] : []), c = ks.length ? mean(ks.map(function (k) { return x[k]; })) : u.x, from = above(m[0]) ? px(m[0]) : 0;
      if (u.e != null) { var h = m.filter(function (k) { return Math.abs(u.m.indexOf(k) - u.m.indexOf(u.e)) === 1; })[0]; u.h = h; E[u.id] = [(x[u.e] + side(u.e) * (x[h] > x[u.e] ? 1 : -1) + x[h] + side(h) * (x[h] > x[u.e] ? -1 : 1)) / 2, y[h] - 14]; }
      if (m.length > 1) J[u.id] = [(x[m[0]] + x[m[1]]) / 2, (y[m[0]] + y[m[1]]) / 2 - 13];
      else { u.s = Math.abs(c - u.x) > 14 ? (c > u.x ? 1 : -1) : from >= u.x ? 1 : -1; J[u.id] = [u.x + u.s * (side(m[0]) + bough(m[0]) / 2 + 2), y[m[0]] - 12]; }
    });
    function start(k) { var q = P[k].parents, u = unit[of[q[0]]]; if (u.e != null && q.indexOf(u.e) >= 0) return E[u.id]; if (q.length > 1 || u.c.length < 2) return J[u.id]; return [x[q[0]] + (q[0] === u.c[0] ? -1 : 1) * 5, y[q[0]] - 8]; }     // child of only one of the two
    function arch(p, k, s) { return bez(p, [p[0], p[1] - (p[1] - y[k]) * .75], [x[k] + s * side(k) * .7, y[k] - 5], [x[k], y[k] - 3], 7).slice(1); }
    function rise(a, b, n) { var dx = b[0] - a[0], dy = b[1] - a[1], f = Math.min(1, Math.abs(dx) / 150); return bez(a, [a[0] + dx * (.1 + .42 * f), a[1] + dy * (.5 - .3 * f)], [b[0] - dx * .04, b[1] - dy * (.5 + .12 * f)], b, n); }       // first outward, then up
    function hop(k, j) { return bez([x[k], y[k] - 3], [x[k] + (j[0] - x[k]) * .4, y[k] - 3], [j[0] - (j[0] - x[k]) * .3, j[1] + 3], j, 5).slice(1); }
    unit.forEach(function (u) { if (!u.m.some(above)) foot.push({ u: u, k: null }); else u.m.forEach(function (k) { if (!above(k) && P[k].roots.length) foot.push({ u: u, k: k }); }); });
    foot.forEach(function (f) { f.x = f.k == null ? J[f.u.id][0] : x[f.k]; }); foot.sort(function (a, b) { return a.x - b.x; });
    foot.forEach(function (f, i) { // from the trunk
      var t = foot.length > 1 ? i / (foot.length - 1) * 2 - 1 : 0, u = f.u, w = bough(f.k == null ? u.m[0] : f.k), a = [t * 16, (-46 - 56 * (1 - Math.abs(t))) * ky], end = J[u.id], last = [], s, dx, dy;
      if (f.k != null) { s = f.k === u.m[0] ? -1 : 1; end = [x[f.k] + s * (side(f.k) + w * .7 + 4), y[f.k] + 26]; last = arch(end, f.k, s).concat(hop(f.k, J[u.id])); }
      dx = end[0] - a[0]; dy = end[1] - a[1];
      var F = Math.min(1, Math.abs(dx) / 420); limb(bez(a, [a[0] + dx * (.1 + .34 * F), a[1] + dy * (.62 - .42 * F)], [end[0] - dx * .04, end[1] - dy * (.5 + .1 * F)], end, 22).concat(last), Math.max(25 + w * .75, 80 / foot.length), Math.max(4, w * .9), { trunk: u.m, to: f.k });
    });
    var tl = 0, tr = 0; wood.forEach(function (l) { // the trunk ends as wide as the branches are together at that height
      var n = l.pts.findIndex(function (q) { return q[1] < -th; }), q = l.pts[n], w = (l.w0 + (l.w1 - l.w0) * Math.pow(n / l.pts.length, .7)) / 2; if (q) { tl = Math.min(tl, q[0] - w); tr = Math.max(tr, q[0] + w); } });
    this.trunk = new Path2D("M-92 5C-54 " + -th * .3 + " " + (tl - 6) + " " + -th * .62 + " " + tl + " " + -th + "L" + tr + " " + -th + "C" + (tr + 6) + " " + -th * .62 + " 54 " + -th * .3 + " 92 5Z");
    P.forEach(function (p, k) { // from the parents
      if (!above(k)) return; var u = unit[of[k]], a = start(k), w = bough(k), two = u.c.length > 1, more = kids[k].length, trio = u.h === k, s = a[0] < x[k] ? -1 : 1, end, pts, tail, mid, j = J[u.id];
      if (trio) s = x[u.e] < x[k] ? -1 : 1; else if (two && above(u.c[0]) && above(u.c[1])) s = k === u.c[0] ? -1 : 1; else if (!two && more) s = u.s; else if (Math.abs(a[0] - x[k]) < 9) s = x[k] > 0 ? -1 : 1;
      end = [x[k] + s * (side(k) + w * .6 + 1.5), y[k] + ph + (p.gen === 0 ? lh * .3 : -10)]; if (up[k]) { mid = [x[k], y[k] + ph + lh + 10]; pts = rise(a, mid, 12).concat(bez(mid, [mid[0], mid[1] - 9], [end[0], end[1] + 12], end, 6).slice(1)); } else pts = rise(a, end, 16);
      if (trio) { // past the fork to the other parent, to this person, and from there on to the partner
        end[0] = E[u.id][0]; pts = rise(a, end, 16); limb(pts.concat(bez(end, [end[0], end[1] - 14], [end[0], E[u.id][1] + 14], E[u.id], 5).slice(1), bez(E[u.id], [E[u.id][0], E[u.id][1] - 5], [x[k] + s * 9, y[k] - 9], [x[k], y[k] - 3], 5).slice(1)), w * 1.18, w * .86, { kid: k, from: p.parents, cut: 99 });
        if (two) limb([[x[k], y[k] - 3]].concat(hop(k, j)), w * .86, w * .7, { spur: k, of: j }); return;
      }
      tail = two ? arch(end, k, s).concat(hop(k, j)) : more ? bez(end, [end[0], end[1] - 14], [j[0], j[1] + 14], j, 4).slice(1) : arch(end, k, s);
      limb(pts.concat(tail), more ? w * 1.18 : 4.2, more ? w * .86 : 2.1, { kid: k, from: p.parents, cut: pts.length + (two ? 6 : 99) });
    });
    unit.forEach(function (u) { // short spurs for those who do not hang on a branch of their own
      u.m.forEach(function (k) {
        if (k !== u.e && (u.c.length > 1 ? above(k) || foot.some(function (f) { return f.k === k; }) : above(k))) return; var j = k === u.e ? E[u.id] : J[u.id];
        limb(bez(j, [j[0] + (x[k] - j[0]) * .35, j[1] - 5], [x[k] - (x[k] - j[0]) * .3, y[k] - 7], [x[k], y[k] - 1], 6), 4.6, 2.6, { spur: k });
      });
    });
    wood.sort(function (a, b) { return (b.trunk ? 1 : 0) - (a.trunk ? 1 : 0) || a.w0 - b.w0; });
    P.forEach(function (p, i) { self.spots.push([x[i], y[i] + 6], [x[i], y[i] + ph + 14]); }); wood.forEach(function (l) { l.pts.forEach(function (q, i) { if (i % 3 === 0 && q[1] < -190 * ky) self.spots.push(q); }); });
    this.leaves(66, .92);
  };
  function shape(pts, w0, w1) { // a branch that gets thinner
    var n = pts.length - 1, l = [], r = [], len = [0], i; for (i = 1; i <= n; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    for (i = 0; i <= n; i++) { var a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)], t = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2, w = (w0 + (w1 - w0) * Math.pow(len[i] / len[n], .7)) / 2; l.push([pts[i][0] + Math.cos(t) * w, pts[i][1] + Math.sin(t) * w]); r.push([pts[i][0] - Math.cos(t) * w, pts[i][1] - Math.sin(t) * w]); }
    var p = new Path2D(); p.moveTo(l[0][0], l[0][1]); smooth(p, l); p.lineTo(r[n][0], r[n][1]); smooth(p, r.reverse()); p.closePath(); return p;
  }
  function smooth(p, q) { for (var i = 1, n = q.length - 1; i < n; i++) p.quadraticCurveTo(q[i][0], q[i][1], (q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2); p.lineTo(q[n][0], q[n][1]); }
  C.wild = function (kx, ky) { // no list of people: the same tree without names
    var self = this; this.fruit = []; this.tw = []; this.text = []; this.years = [];
    for (var i = 0; i < 13; i++) {
      var t = i / 6 - 1, e = [t * 480 * kx, (-640 + 330 * t * t + (i % 2 ? 70 : 0)) * ky], a = [t * 25, -80 * ky], l = bez(a, [a[0] + e[0] * .12, a[1] + (e[1] - a[1]) * .6], [e[0] * .8, e[1] + 120 * ky], e, 20), w = 26 - 9 * Math.abs(t);
      this.wood.push({ pts: l, w0: w, w1: 3, path: shape(l, w, 3) }); l.forEach(function (q, n) { if (n > 8) self.spots.push(q); }); this.fruit.push(e, [l[14][0] + 30 * kx, l[14][1]]);
    }
    this.leaves(66, .92);
  };
  C.leaves = function (step, k) { // clumps of leaves in a round crown around everybody; quiet and dark behind the branches, lit at the rim
    var R = seeded(29), Q = this.spots, ky = this.ky, cy = mean(Q.map(function (q) { return q[1]; })) + 30, N = 90, r = [], i, n, self = this, out = [], clumps = [], calm = {}, cell = 26;
    for (i = 0; i < N; i++) r.push(0);
    Q.forEach(function (q) { var a = Math.atan2(q[1] - cy, q[0]), d = Math.hypot(q[0], q[1] - cy) + 52; for (var s = 0; s < N; s++) { var b = s / N * 2 * Math.PI - Math.PI, e = Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))); if (e < .42) r[s] = Math.max(r[s], d * Math.cos(e * 1.15)); } });
    for (n = 0; n < 5; n++) r = r.map(function (v, i) { return (r[(i + N - 1) % N] + 2 * v + r[(i + 1) % N]) / 4; });
    function rim(x, y) { var a = (Math.atan2(y - cy, x) + Math.PI) / (2 * Math.PI) * N, i = Math.floor(a), f = a - i; return r[i % N] * (1 - f) + r[(i + 1) % N] * f - Math.hypot(x, y - cy); }        // distance to the outline
    var bx = Math.max.apply(null, r) + 20;
    for (n = 0; n < 16000; n++) { var x = (R() * 2 - 1) * bx, y = cy + (R() * 2 - 1) * bx, d = rim(x, y); if (d < 26 || y > -128 * ky) continue; if (clumps.every(function (c) { return Math.hypot(c[0] - x, (c[1] - y) * 1.1) > step; })) clumps.push([x, y, d, y + R() * 50 - 25]); }
    clumps.sort(function (a, b) { return a[3] - b[3]; });
    // behind names, pears and branches the leaves stay dark
    function mark(x, y, t) { var q = Math.floor(x / cell) + "/" + Math.floor(y / cell); calm[q] = Math.min(t, calm[q] == null ? 9 : calm[q]); } function quiet(x, y) { var q = calm[Math.floor(x / cell) + "/" + Math.floor(y / cell)]; return q == null ? 4 : q; }
    var u1 = this.tall ? 1 : 1 / this.k0; this.wood.forEach(function (l) { l.pts.forEach(function (q) { mark(q[0], q[1], 1.6); }); });
    this.X.forEach(function (x, i) { var w = self.tw[i] * u1 / 2 + 8, h = PH + (self.text[i].length + (self.years[i] ? 1 : 0)) * 16 * u1; for (var a = -w; a <= w; a += 8) for (var b = 0; b <= h + 6; b += 8) mark(x + a, self.Y[i] + b, .6); });
    function put(x, y, turn, lv) { var col = lv < .7 ? 0 : lv < 1.35 ? 1 : lv < 2.1 ? 2 : lv < 2.75 ? 3 : 4, q = quiet(x, y); if (col > q) col = Math.floor(q + R()); out.push([x, y, turn, (.72 + R() * .4) * k, col]); }
    clumps.forEach(function (c) {
      var light = .5 + .34 * c[0] / bx - .42 * (c[1] - cy) / (bx * .62) - .3 * Math.min(1, c[2] / 160);
      [[15, 56, 0, 9], [15, 48, 3, 0], [11, 37, 10, -14]].forEach(function (t, tone) {
        for (var m = 0; m < t[0]; m++) { var a = R() * 2 * Math.PI, q = Math.sqrt(R()) * t[1], x = c[0] + Math.cos(a) * q + t[2], y = c[1] + Math.sin(a) * q * .86 + t[3]; put(x, y, Math.atan2(y - c[1], x - c[0]) + Math.PI / 2 + R() * 2.1 - 1.05, tone + light * 1.25 + R() * 1.1 - .55); }
      });
    });
    this.X.forEach(function (x, i) { var w = self.tw[i] * u1 / 2 + 6, h = (self.text[i].length + (self.years[i] ? 1 : 0)) * 16 * u1; for (var n = 0; n < w * h / 38; n++) put(x + (R() * 2 - 1) * w, self.Y[i] + PH * self.ph + 8 + R() * h, R() * 6.3, 0); });        // no holes behind the names
    var b = this.b = { l: 1e9, r: -1e9, t: 1e9 }; out.forEach(function (l) { b.l = Math.min(b.l, l[0] - 30); b.r = Math.max(b.r, l[0] + 30); b.t = Math.min(b.t, l[1] - 30); });
    this.lf = out; this.cache = null;
  };
  C.wx = function (i) { return this.x0 + this.X[i] * this.K; };
  C.wy = function (i) { return (this.Y[i] + PH * .5) * this.K; };
  C.box = function () { return { l: this.x0 + this.b.l * this.K, r: this.x0 + this.b.r * this.K, t: this.b.t * this.K }; };

  // ---- drawing
  C.paint = function (g, k, ox, oy, w, h) { // all leaves in sight; k: pixels per unit
    this.lf.forEach(function (l) { var x = (l[0] - ox) * k, y = (l[1] - oy) * k, m = 26 * k; if (x < -m || y < -m || x > w + m || y > h + m) return; var s = Math.sin(l[2]) * l[3] * k, c = Math.cos(l[2]) * l[3] * k; g.setTransform(c, s, -s, c, x, y); g.fillStyle = TONES[l[4]]; g.fill(LEAF); });
  };
  C.foliage = function (g, v, k) { // while something moves a picture of the leaves is enough; standing still they are drawn sharp
    var b = this.b, ox = (v.left - this.x0) / this.K, oy = v.top / this.K, px = k * v.dpr;
    if (!this.cache) { var c = this.cache = document.createElement("canvas"), q = this.res = Math.min(2.2, v.first * v.dpr * 1.15, 4000 / (b.r - b.l)); c.width = Math.ceil((b.r - b.l) * q); c.height = Math.ceil(-b.t * q); this.paint(c.getContext("2d"), q, b.l, b.t, c.width, c.height); }
    if (!v.moving && this.soft(v)) { this.paint(g, px, ox, oy, v.w * v.dpr, v.h * v.dpr); return; }
    g.setTransform(v.dpr, 0, 0, v.dpr, 0, 0); g.imageSmoothingQuality = "high"; g.drawImage(this.cache, (b.l - ox) * k, (b.t - oy) * k, (b.r - b.l) * k, -b.t * k);
  };
  C.soft = function (v) { return v.scale * this.K * v.dpr > (this.res || 9) * 1.35; };         // true: the picture is too small for this zoom
  C.draw = function (g, v, lit) { // v as in Roots.draw, plus first (scale of the first view in own units) and moving; lit: result of way()
    var k = this.k = v.scale * this.K, self = this, tx = (this.x0 - v.left) * v.scale, ty = -v.top * v.scale, s = PH / 93 * this.ph; this.boxes = []; if (ty < 0) return;
    this.foliage(g, v, k);
    g.setTransform(v.dpr * k, 0, 0, v.dpr * k, tx * v.dpr, ty * v.dpr); g.lineCap = "round"; g.lineJoin = "round"; g.fillStyle = BARK;
    g.strokeStyle = EDGE; g.lineWidth = 2.4 / Math.max(1, k); g.globalAlpha = .55; this.wood.forEach(function (l) { if (!l.trunk) g.stroke(l.path); }); g.globalAlpha = 1; g.fill(this.trunk); this.wood.forEach(function (l) { g.fill(l.path); });
    if (lit) { // the way through the branches, and through the trunk down to the roots
      g.strokeStyle = LIT;
      this.wood.forEach(function (l, i) {
        var n = lit.w[i]; if (!n) return; g.lineWidth = Math.max(2.2 / k, Math.min(5, l.w1 * .55 + 1)); g.beginPath(); g.moveTo(l.pts[0][0], l.pts[0][1]); smooth(g, l.pts.slice(0, n)); g.stroke();
        lit.roots.forEach(function (r) { if (r.wood !== i) return; var a = (r.x - self.x0) / self.K, b = l.pts[0], c = l.pts[1], d = -b[1] * .4 / Math.hypot(c[0] - b[0], c[1] - b[1]); g.beginPath(); g.moveTo(a, 0); g.bezierCurveTo(a * .8, b[1] * .4, b[0] - (c[0] - b[0]) * d, b[1] - (c[1] - b[1]) * d, b[0], b[1]); g.stroke(); });
      });
    }
    if (!this.n) this.fruit.forEach(function (q) { g.save(); g.translate(q[0], q[1]); g.scale(s, s); fruit(g); g.restore(); });
    this.P.forEach(function (p, i) {
      var on = lit && lit.p[i]; g.save(); g.globalAlpha = lit && !on && !(APPLE && !p.dead) ? .42 : 1; g.translate(self.X[i], self.Y[i]); g.scale(s, s);
      if (p.dead) { // a leaf that has turned
        g.rotate(Math.PI + (i % 2 ? .16 : -.16)); g.scale(2.1, 2.1); g.fillStyle = on ? LIT : "#B9A860"; g.fill(OLD); g.strokeStyle = on ? "#B9A860" : "#8F7B3C"; g.lineWidth = 1.3; g.stroke(RIB);
      } else { g.save(); g.rotate(i % 2 ? .95 : -.95); g.scale(1.25, 1.25); g.fillStyle = TONES[3]; g.fill(LEAF); g.restore(); fruit(g, on, lit && !on); }
      g.restore();
    });
    g.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
  };
  function fruit(g, on, dim) { // hangs from (0, 0), 93 high
    if (!APPLE) { if (on) { g.strokeStyle = LIT; g.lineWidth = 7; g.stroke(PEAR); } pear(g); return; }
    g.save(); g.translate(0, 4); g.scale(big, big); if (on) { g.strokeStyle = LIT; g.lineWidth = 6; g.stroke(ROUND); } g.strokeStyle = "#5A4327"; g.lineWidth = 3.6; g.stroke(STEM); g.fillStyle = dim ? "#6E4030" : RED; g.fill(ROUND); g.fillStyle = dim ? "#7F6A3C" : SUNNY; g.fill(SIDE); g.restore();
  }
  function pear(g) { var a = g.globalAlpha; g.strokeStyle = "#5A4327"; g.lineWidth = 4; g.stroke(STALK); g.fillStyle = "#E3C643"; g.fill(PEAR); g.globalAlpha = a * .55; g.fillStyle = BLUSH; g.fill(CHEEK); g.globalAlpha = a; }
  C.names = function (g, v, lit, now) { // two short lines under each pear; whoever does not fit waits until there is room, and from far away nobody is named. now: the person selected
    var S = v.scale, first = now ? [now - 1] : [], self = this, k = this.k, px = Math.max(13, Math.min(17, 13 * Math.pow(k, .45))), lh = px * 1.12, used = [], late = [], ps = PH * this.ph * k; if (v.top > 0) return;
    g.textBaseline = "middle"; g.textAlign = "center"; g.lineJoin = "round";
    var at = this.P.map(function (p, i) { return [(self.wx(i) - v.left) * S, (self.Y[i] * self.K - v.top) * S]; });
    var order = this.rank = this.rank || this.P.map(function (p, i) { return i; }).sort(function (a, b) { return self.P[b].gen - self.P[a].gen || a - b; });
    if (lit) { first = first.concat(order.filter(function (i) { return lit.p[i] && first.indexOf(i) < 0; })); order = first.concat(order.filter(function (i) { return first.indexOf(i) < 0; })); }
    var body = at.map(function (q) { return [q[0] - ps * WIDE, q[1] + ps * .12, q[0] + ps * WIDE, q[1] + ps * .95]; });
    this.boxes = body.map(function (b, i) { return { i: i, b: [b[0] - 4, b[1] - 4, b[2] + 4, b[3] + 3] }; }); this.shown = 0;
    order.forEach(function (i, n) {
      if (k < v.first * .72 && !(lit && lit.p[i])) return; var t = self.text[i], w = self.tw[i] * px / 13, x = at[i][0], y = at[i][1] + ps + px * .72 + 1, q = [x - w / 2 - 2, y - px * .6, x + w / 2 + 2, y + lh * (t.length - 1) + px * .56];
      function hits(u) { return q[0] < u[2] && q[2] > u[0] && q[1] < u[3] && q[3] > u[1]; }
      if ((n || !now) && (used.some(hits) || body.some(function (b, j) { return j !== i && hits(b); }))) return;
      used.push(q); self.shown++; if (q[2] < 0 || q[0] > v.w || q[3] < 0 || q[1] > v.h) return; self.boxes.push({ i: i, b: q });
      var on = lit && lit.p[i]; g.font = (on ? "700 " : "400 ") + px + "px " + FONT; g.globalAlpha = lit && !on ? .5 : 1; g.strokeStyle = "rgba(29,58,34,.88)"; g.lineWidth = 4; g.fillStyle = on ? LIT : self.P[i].dead ? "#CFD6B4" : "#F6F9F5";
      t.forEach(function (s, n) { g.strokeText(s, x, y + n * lh); }); t.forEach(function (s, n) { g.fillText(s, x, y + n * lh); });
      if (self.years[i]) late.push([i, x, y + t.length * lh, g.globalAlpha, g.fillStyle]);
    });
    late.forEach(function (o) { // years of those who are no longer living, where there is still room
      var w = px * 2.7, q = [o[1] - w, o[2] - px * .5, o[1] + w, o[2] + px * .5]; if (used.concat(body).some(function (u) { return q[0] < u[2] && q[2] > u[0] && q[1] < u[3] && q[3] > u[1]; })) return; used.push(q);
      g.font = "400 " + (px - 1) + "px " + FONT; g.globalAlpha = o[3]; g.strokeText(self.years[o[0]], o[1], o[2]); g.globalAlpha = o[3] * .82; g.fillStyle = o[4]; g.fillText(self.years[o[0]], o[1], o[2]);
    });
    g.globalAlpha = 1; g.textAlign = "left";
  };
  C.near = function (sx, sy, max) { // person under the pointer, in screen units: the pear or the name
    var b = null, d = max; this.boxes.forEach(function (o) { var q = o.b, e = Math.hypot(Math.max(q[0] - sx, 0, sx - q[2]), Math.max(q[1] - sy, 0, sy - q[3])); if (e < d) { d = e; b = o.i; } }); return b;
  };
  C.way = function (up, down, tops) { // which pieces of wood belong to these people. up: people above the ground, down: ancestors below it, tops: where a root meets the trunk (world x)
    var P = this.P, kids = this.kids, w = this.wood.map(function () { return 0; }), roots = [];
    function rooted(k) { return P[k].roots.some(function (r) { return down[r]; }); }
    function onward(k) { return kids[k].some(function (c) { return up[c]; }); }
    this.wood.forEach(function (l, i) {
      if (l.kid != null && up[l.kid] && (l.from.some(function (q) { return up[q]; }) || rooted(l.kid))) w[i] = onward(l.kid) ? l.pts.length : Math.min(l.pts.length, l.cut);
      if (l.spur != null && up[l.spur] && (l.of ? kids[l.spur].some(function (c) { return up[c] && (P[c].parents.length < 2 || P[c].parents.indexOf(P[l.spur].partner) >= 0); }) : onward(l.spur) || rooted(l.spur))) w[i] = l.pts.length;
      if (!l.trunk) return; var m = l.to != null ? [l.to] : l.trunk, src = m.concat(l.to == null ? P.map(function (p, c) { return c; }).filter(function (c) { return P[c].parents.some(function (q) { return m.indexOf(q) >= 0; }); }) : []);
      src.forEach(function (k) { if (up[k] && rooted(k)) { w[i] = l.pts.length; P[k].roots.forEach(function (r) { if (down[r] && tops[r] != null) roots.push({ x: tops[r], wood: i }); }); } });
    });
    return { p: up, w: w, roots: roots };
  };
  window.Crown = Crown;
})();
