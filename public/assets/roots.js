/* Draws the ancestors as roots. World units: x 0..1 across, y in years below the ground line. No libraries. */
(function () {
  "use strict";
  var Z = window.THEME || {};                 // another look (folk.js)
  var LAYERS = Z.layers || [ // year at the top of the layer, colour. Humus, loam, clay, marl, slate, bedrock
    [3000, "#2B2019"], [1868, "#47301F"], [1800, "#6B4326"], [1722, "#575040"], [1645, "#37424A"], [1572, "#232B31"]];
  var PEAR = [240, 210, 72], BARK = [143, 118, 80], ROOT = [236, 223, 190];
  function rnd(i) { var s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }
  function mix(a, b, t) { return "rgb(" + [0, 1, 2].map(function (i) { return Math.round(a[i] + (b[i] - a[i]) * t); }) + ")"; }

  function Roots(canvas, data) {
    this.c = canvas; this.g = canvas.getContext("2d"); this.P = data.people; this.ground = data.ground; this.data = data;
    this.front = 1e9; this.hi = null; this.lit = null; this.mark = null; this.foot = 88; this.cap = 1e9; this.links = []; this.sx = 1000; this.x0 = 0; this.trunk = 500; this.k = 18; this.wide = 1;
  }
  var R = Roots.prototype;
  R.X = function (p) { return this.x0 + p.x * this.sx; };
  R.Y = function (y) { return (this.ground - y) * this.k; };
  R.layout = function (o) { // o: x0, sx, trunk, k, wide, foot (width of the trunk at the ground)
    for (var n in o) this[n] = o[n];
    var self = this, P = this.P; this.links = [];
    var tops = P.map(function (p, i) { return i; }).filter(function (i) { return !P[i].c.length; }).sort(function (a, b) { return P[a].x - P[b].x; });
    function th(w) { return Math.pow(w, .56) * .95 * self.wide; }
    function add(i, xa, ya, xb, yb, wa, wb, p, child) {
      var n = Math.max(6, Math.min(34, Math.round(Math.abs(yb - ya) / 11 + Math.abs(xb - xa) / 26))), pts = [], amp = Math.min(9, Math.abs(yb - ya) * .06) * self.wide, ph = rnd(i) * 6.28, fr = 5 + rnd(i + 900) * 5;
      for (var s = 0; s <= n; s++) {
        var t = s / n, u = 1 - t, e = Math.sin(t * Math.PI);
        var x = u * u * u * xa + 3 * u * u * t * (xa + (xb - xa) * .12) + 3 * u * t * t * (xb + (xa - xb) * .08) + t * t * t * xb + e * amp * Math.sin(t * fr + ph);
        var y = u * u * u * ya + 3 * u * u * t * (ya + (yb - ya) * .42) + 3 * u * t * t * (yb - (yb - ya) * .4) + t * t * t * yb;
        pts.push([x, y, wa + (wb - wa) * t]);
      }
      self.links.push({ i: i, c: child, pts: pts, y0: Math.min(ya, yb), y1: Math.max(ya, yb), me: !!p.L, q: !!p.q || !!(p.qc && p.qc.indexOf(child) >= 0), u: !!p.u });
    }
    tops.forEach(function (i, n) {
      var p = P[i], f = tops.length > 1 ? n / (tops.length - 1) - .5 : 0;
      add(i, self.trunk + f * self.foot * Math.min(1, self.wide * 1.1), -4, self.X(p), self.Y(p.y), th(p.w) * (p.L ? 2.1 : 1.25), th(p.w) * (p.L ? 1.9 : 1), p, -1);
    });
    P.forEach(function (p, i) {
      p.c.forEach(function (c) {
        var ch = P[c], m = p.L ? 1.9 : 1;
        add(i, self.X(ch), self.Y(ch.y), self.X(p), self.Y(p.y), th(p.w) * m, Math.max(.9 * self.wide, th(p.w - 1) * m * .92), p, c);
      });
    });
    // root tips: people whose parents are not found yet
    var has = {}; P.forEach(function (p) { p.c.forEach(function (c) { has[c] = 1; }); });
    P.forEach(function (p, i) { if (!has[i]) { var L = 1.2 + rnd(i + 5) * 1.6; add(i + 5000, self.X(p), self.Y(p.y), self.X(p) + (rnd(i + 77) - .5) * 16 * self.wide, self.Y(p.y) + L * 11 * self.wide, (p.L ? 2.4 : 1) * self.wide, .1, { L: p.L, q: p.u, u: p.u }, i); } });
    this.links.sort(function (a, b) { return (a.me - b.me); });
  };
  R.along = function (i, year) { // point on the root of person i at a given year
    var y = this.Y(year), l = this.links.find(function (l) { return l.i === i; }); if (!l) return [this.X(this.P[i]), this.Y(this.P[i].y)];
    var b = l.pts[0]; l.pts.forEach(function (p) { if (Math.abs(p[1] - y) < Math.abs(b[1] - y)) b = p; }); return b;
  };
  R.soil = function (w, h, top, scale, left) { // layers of earth with wavy borders and a few stones
    var g = this.g, self = this;
    LAYERS.forEach(function (l, n) {
      var y = n ? self.Y(l[0]) : -1e6, ny = LAYERS[n + 1] ? self.Y(LAYERS[n + 1][0]) : 1e6;
      if ((ny - top) * scale < -60 || (y - top) * scale > h + 60) return;
      g.fillStyle = l[1]; g.beginPath(); g.moveTo(0, h + 80);
      for (var x = 0; x <= w + 24; x += 24) { var wx = x / scale + left; g.lineTo(x, (y + (n ? Math.sin(wx / 210 + n * 2.2) * 15 + Math.sin(wx / 67 + n) * 5 : 0) - top) * scale); }
      g.lineTo(w + 24, h + 80); g.fill();
      if (!n) return;
      if (l[2]) { if (Z.print && l[2] > 1) Z.print(g, left, top, scale); return; }      // indigo cloth: no stones
      g.fillStyle = "rgba(255,246,220,.07)";
      for (var s = 0; s < 26; s++) {
        var a = rnd(n * 100 + s), b = rnd(n * 100 + s + 50), sx = ((a * 2600 - 400) - left) * scale, sy = (y + 26 + b * b * Math.min(900, ny - y - 60) - top) * scale, r = (4 + rnd(s + n * 7) * 13) * scale;
        if (sx < -30 || sx > w + 30 || sy < -30 || sy > h + 30) continue;
        g.beginPath(); g.ellipse(sx, sy, r * 1.35, r * .85, a * 3, 0, 6.3); g.fill();
      }
    });
  };
  R.path = function (i) { var s = {}, q = [i]; while (q.length) { var a = q.pop(); if (s[a]) continue; s[a] = 1; this.P[a].c.forEach(function (c) { q.push(c); }); } return s; };
  R.draw = function (view) { // view: w, h, top, left, scale, dpr. Highlighted: the way up from this.hi, or this.lit (stays bright) and this.mark (drawn white, at most this.cap wide)
    var g = this.g, v = view, S = v.scale, self = this, hi = this.lit || (this.hi == null ? null : this.path(this.hi)), mark = this.mark || hi;
    g.setTransform(v.dpr, 0, 0, v.dpr, 0, 0); this.soil(v.w, v.h, v.top, S, v.left); g.lineCap = "round"; g.lineJoin = "round";
    var y0 = v.top - 20 / S, y1 = v.top + v.h / S + 20 / S;
    var skip = S < .6 ? 2 : 1;      // from far away fewer points are enough
    function stroke(l, on) { // neighbouring pieces with the same colour and nearly the same width go into one line
      var last = null, open = false, gap = false, end = l.pts.length - 1, hop = end > 12 && !l.q ? skip : 1;
      for (var n = 1, s0 = 0; s0 < end; n++) {
        var a = l.pts[s0], b = l.pts[s0 = Math.min(end, s0 + hop)], hi = Math.max(a[1], b[1]), lo = Math.min(a[1], b[1]);
        if (l.q && n % 2 && end > 6) { gap = true; continue; }
        if (hi < y0 || lo > y1 || lo > self.front) { if (open) { g.stroke(); open = false; } last = null; if (lo > self.front) return; continue; }
        var grow = Math.min(1, Math.max(0, (self.front - b[1]) / 130)), wd = (a[2] + b[2]) / 2 * (.25 + .75 * grow) * S; if (on) wd = Math.min(wd + 2.2, self.cap);
        wd = Math.max(.55, wd); wd = wd < 3 ? Math.round(wd * 3) / 3 : Math.round(wd * 2) / 2;
        var tone = on ? 99 : Math.round(Math.min(1, l.me ? b[1] / 160 + .25 : b[1] / 420) * 24), id = tone + "/" + wd;
        if (id !== last) {
          if (open) g.stroke();
          g.strokeStyle = on ? "#FFFBEA" : mix(BARK, l.me ? PEAR : ROOT, tone / 24); g.lineWidth = wd; g.beginPath(); g.moveTo((a[0] - v.left) * S, (a[1] - v.top) * S); last = id; open = true;
        } else if (gap) g.moveTo((a[0] - v.left) * S, (a[1] - v.top) * S);
        gap = false;
        g.lineTo((b[0] - v.left) * S, (b[1] - v.top) * S);
      }
      if (open) g.stroke();
    }
    this.links.forEach(function (l) {
      if (l.y1 < y0 || l.y0 > y1) return;
      g.lineCap = hi && !hi[l.i] ? "butt" : "round";      // round ends of see-through pieces would show as beads
      g.globalAlpha = (hi && !hi[l.i] ? .3 : 1) * (l.u && !l.q ? .72 : 1) * (l.i >= 5000 ? .7 : 1); stroke(l, false);
    });
    g.globalAlpha = 1; g.lineCap = "round";
    if (hi) this.links.forEach(function (l) { if (mark[l.i] && (l.c < 0 || mark[l.c]) && l.i < 5000) stroke(l, true); });
    // a small swelling where each person is
    this.P.forEach(function (p, i) {
      var y = self.Y(p.y); if (y < y0 || y > y1 || y > self.front) return;
      var r = Math.max(1.3, (p.L ? 5.5 : 1.5 + Math.pow(p.w, .4) * .42) * self.wide * S); if (hi && mark[i]) r += 1.6;
      g.globalAlpha = hi && !hi[i] ? .35 : 1; g.fillStyle = hi && mark[i] ? "#FFFBEA" : p.L ? mix(PEAR, PEAR, 0) : mix(ROOT, ROOT, 0);
      g.beginPath(); g.arc((self.X(p) - v.left) * S, (y - v.top) * S, r, 0, 6.3); g.fill();
    });
    g.globalAlpha = 1;
  };
  R.near = function (wx, wy, max) { // nearest person, or nearest root, in world units
    var b = null, d = max, self = this;
    this.P.forEach(function (p, i) { var e = Math.hypot(self.X(p) - wx, self.Y(p.y) - wy); if (e < d) { d = e; b = i; } });
    if (b == null) this.links.forEach(function (l) { if (l.i >= 5000 || wy < l.y0 - max || wy > l.y1 + max) return; l.pts.forEach(function (q) { var e = Math.hypot(q[0] - wx, q[1] - wy); if (e < d) { d = e; b = l.i; } }); });
    return b;
  };
  R.labels = function (view, list, size) { // greedy labels without overlaps
    var g = this.g, v = view, S = v.scale, self = this, used = v.blocked ? v.blocked.slice() : [];
    g.textBaseline = "middle"; g.lineJoin = "round";
    list.forEach(function (i) {
      var p = self.P[i], x = (self.X(p) - v.left) * S, y = (self.Y(p.y) - v.top) * S; if (x < -40 || x > v.w + 20 || y < -10 || y > v.h + 10 || self.Y(p.y) > self.front) return;
      g.font = (p.L ? "700 " : "400 ") + size + 'px "Clear Sans",sans-serif';
      var t = p.n, yr = (p.b && !p.ba ? "" : "~") + p.y, w = g.measureText(t + "  " + yr).width, gap = 9 + (p.L ? 5 : 0), spots = [[x + gap, y], [x - gap - w, y], [x - w / 2, y + size + 3], [x - w / 2, y - size - 3]];
      for (var s = 0; s < 4; s++) {
        var q = [spots[s][0] - 3, spots[s][1] - size * .62, spots[s][0] + w + 3, spots[s][1] + size * .62];
        if (q[2] > v.w - 4 || q[0] < 2) continue;
        if (used.some(function (u) { return q[0] < u[2] && q[2] > u[0] && q[1] < u[3] && q[3] > u[1]; })) continue;
        used.push(q); g.strokeStyle = Z.halo ? Z.halo(p.y) : "rgba(32,25,20,.82)"; g.lineWidth = 4; g.strokeText(t + "  " + yr, spots[s][0], spots[s][1]);
        g.fillStyle = p.L ? mix(PEAR, PEAR, 0) : "#F3E9D2"; g.fillText(t, spots[s][0], spots[s][1]);
        var tw = g.measureText(t + "  ").width; g.globalAlpha = .75; g.fillText(yr, spots[s][0] + tw, spots[s][1]); g.globalAlpha = 1; return;
      }
    });
  };
  R.alive = function (y) { return this.P.filter(function (p) { return p.y <= y && (p.d || p.y + 62) >= y; }).length; };
  window.Roots = Roots; window.LAYERS = LAYERS;
})();
