/* The family tree in three dimensions. Left-right and front-back are the real map, down is time. Plain WebGL, no libraries.
   Below the ground: a root goes down at the village where somebody was born (family.js).
   Above the ground: a branch reaches out over the town where people live now (living.js; without that file the tree is only a tree). */
(function () {
  "use strict";
  var D = window.FAM, M = window.MAP, U = window.UI, P = D.people, K = 1.75, AX, AZ, FOV = 34 * Math.PI / 180;
  var cv = document.getElementById("gl"), ov = document.getElementById("over"), g2 = ov.getContext("2d"), gl = cv.getContext("webgl", { antialias: true, alpha: false });
  if (!gl || !gl.getExtension("OES_element_index_uint")) { document.getElementById("no3d").hidden = false; return; }
  var A = window.LIVING && window.LIVING.people.map(function (p) { return p.step ? Object.assign({}, p, { own: p.parents, parents: p.parents.concat(p.step) }) : p; }) || [], NP = P.length, NA = A.length; // people have one numbering: first the ancestors, then the people above the ground, then the pieces of wood
  var calm = matchMedia("(prefers-reduced-motion:reduce)").matches, touch = matchMedia("(hover:none)").matches;
  var PEAR = [.95, .83, .30], BARK = [.56, .46, .31], ROOT = [.93, .88, .75];
  function rnd(i) { var s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }
  function mix3(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function hex(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16) / 255; }); }
  function Y(year) { return (year - D.ground) * K; }
  // the map as large as the picture needs it: the villages lie 220 units from the trunk on average, whatever part of the world the map shows. Everything on it grows or shrinks together
  (function () {
    var n = 0, s = 0; P.forEach(function (p) { var m = p.p && D.places[p.p]; if (m) { n++; s += Math.hypot(m[0] - M.tree[0], m[1] - M.tree[1]); } }); s = n && s ? Math.max(.6, Math.min(2.2, 220 * n / s)) : 1;
    function big(m) { return [m[0] * s, m[1] * s]; } function all(o) { Object.keys(o).forEach(function (k) { o[k] = big(o[k]); }); } all(D.places); if (NA) all(window.LIVING.towns); M.tris = M.tris.map(big); M.rings = M.rings.map(function (r) { return r.map(big); }); M.tree = big(M.tree); AX = M.tree[0]; AZ = M.tree[1];
  })();
  // the fruit: ph = how far the name hangs below the branch (in the units of the crown), w, up, down = its size round its middle, pick = the colour of the chosen one
  var APPLE = U.fruit === "apple", FR = APPLE ? { ph: 38, w: 8.6, up: 8.6, down: 8.6, bx: 16, pick: "1.,.80,.16" } : { ph: 41, w: 5, up: 11, down: 9, bx: 11, pick: "1.,.52,.10" };

  // ---- where everybody stands: at their village, one beside the other; a line that stays in a village goes straight down
  var parents = P.map(function () { return []; }); P.forEach(function (p, i) { p.c.forEach(function (c) { parents[c].push(i); }); });
  var pos = [], off = [], vil = [], cnt = {};
  P.forEach(function (p, i) {
    var q = p, n = 0; while (q && !q.p && n++ < 20) q = q.c.length ? P[q.c[0]] : null; var v = vil[i] = q ? q.p : null, c = p.c[0], heir = false;
    if (c != null && vil[c] === v) { var ps = parents[c].slice().sort(function (a, b) { return (P[b].L ? 999 : P[b].w) - (P[a].L ? 999 : P[a].w); }); heir = ps[0] === i; }
    if (heir) off[i] = [off[c][0] + (rnd(i) - .5) * 1.6, off[c][1] + (rnd(i + 50) - .5) * 1.6];
    else { var k = cnt[v] = (cnt[v] || 0) + 1, r = 3 * Math.sqrt(k), a = k * 2.39996; off[i] = [Math.cos(a) * r, Math.sin(a) * r]; }
    var m = v ? D.places[v] : [AX + (rnd(i) - .5) * 90, AZ + 30 + rnd(i + 9) * 40]; pos[i] = [m[0] - AX + off[i][0], Y(p.y), m[1] - AZ + off[i][1]];
  });

  // ---- geometry
  var V = [], N = [], C = [], I = [], B = [], F = [], n0 = 0; // position, normal, colour, person, bark (direction round the root, distance along it, strength), indices
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; } function norm(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function ease(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  function wob(x, s) { var i = Math.floor(x), f = ease(0, 1, x - i); return (rnd(i + s) * (1 - f) + rnd(i + 1 + s) * f) * 2 - 1; } // smooth random line between -1 and 1
  // skin (optional): a, z = the first or last ring lies level, so that two roots meet without a gap, k = strength of the bark pattern, tw(s) = how far the section has turned after the distance s, m(a, s, t, n) = [radius factor, brightness]
  function tube(pts, rad, col, id, sides, skin) {
    var base = n0, u = null, s = 0, L = pts.length - 1, k = skin ? skin.k : 0, m = skin && skin.m;
    pts.forEach(function (p, i) {
      if (i) s += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1], p[2] - pts[i - 1][2]);
      var t = norm(sub(pts[Math.min(L, i + 1)], pts[Math.max(0, i - 1)])); if (!u) u = norm(cross(t, Math.abs(t[1]) > .8 ? [1, 0, 0] : [0, 1, 0]));
      if (m) { var up1 = Math.max(skin.z ? 1 - (L - i) * .28 : 0, skin.a ? 1 - i * .28 : 0); if (up1 > 0) t = norm(mix3(t, [0, -1, 0], up1)); }
      var w = cross(t, u); u = norm(cross(w, t)); w = norm(cross(t, u)); var r = rad(i / L), c = col(p, i / L), tw = m ? skin.tw(s) : 0;
      for (var q = 0; q < sides; q++) {
        var a = q / sides * 6.28319, x = Math.cos(a + tw), y = Math.sin(a + tw), n = [u[0] * x + w[0] * y, u[1] * x + w[1] * y, u[2] * x + w[2] * y], f = m ? m(a, s, i / L, n) : [1, 1];
        V.push(p[0] + n[0] * r * f[0], p[1] + n[1] * r * f[0], p[2] + n[2] * r * f[0]); N.push(n[0], n[1], n[2]); C.push(c[0] * f[1], c[1] * f[1], c[2] * f[1]); B.push(Math.cos(a), Math.sin(a), s, k); I.push(typeof id === "function" ? id(i / L) : id); n0++;
      }
      if (i) for (q = 0; q < sides; q++) { var a0 = base + (i - 1) * sides + q, a1 = base + (i - 1) * sides + (q + 1) % sides; F.push(a0, a1, a0 + sides, a1, a1 + sides, a0 + sides); }
    });
    if (m) for (var i = skin.a ? 1 : 0; i <= (skin.z ? L - 1 : L); i++) for (var q = 0; q < sides; q++) { // the real normals of the ridged surface
      var o = base + i * sides, g = function (v) { return [V[v * 3], V[v * 3 + 1], V[v * 3 + 2]]; }, b = (o + q) * 3, e = norm(cross(sub(g(o + (q + 1) % sides), g(o + (q + sides - 1) % sides)), sub(g(base + Math.min(L, i + 1) * sides + q), g(base + Math.max(0, i - 1) * sides + q))));
      if (e[0] * N[b] + e[1] * N[b + 1] + e[2] * N[b + 2] < 0) e = [-e[0], -e[1], -e[2]]; N[b] = e[0]; N[b + 1] = e[1]; N[b + 2] = e[2];
    }
  }
  // the skin of a thick root: a few grooves run along it, wind round it, open and close; it swells and flattens, and beside the trunk it stands on edge
  function gnarl(id, amt, turn, foot) {
    var g = [0, 1, 2, 3, 4].map(function (j) { return (j + .62 * rnd(id * 7 + j + 2000)) / 5 * 6.28319; }), S = id * 100;
    return { k: Math.min(1, amt * 1.3), tw: function (s) { return s * turn + .5 * wob(s / 26, S + 3000); }, m: function (a, s, t, n) {
      var d = 0, e = amt * (1 - .9 * ease(.8, 1, t)) * (foot ? 1 : .1 + .9 * ease(0, .2, t)); g.forEach(function (q, j) { var w = Math.abs(a - q); w = Math.min(w, 6.28319 - w) / .34; d += Math.max(0, .5 + .75 * wob(s / 24 + 9 * j, S + 4000)) * Math.exp(-w * w); });
      return [(1 + e * (.1 - .36 * d + .1 * Math.cos(a - s / 37 + id) + .1 * Math.cos(2 * a + s / 29) + .13 * wob(s / 13, S + 5000))) * (1 + foot * Math.exp(-s / 24) * n[1] * n[1]), 1 + e * (.08 - .5 * d)];
    } };
  }
  var slim = Math.min(1, Math.sqrt(500 / P.length));      // a bigger tree gets thinner roots, the name line keeps its size
  function thick(p) { return Math.pow(p.w, .5) * .42 * (p.L ? 1.9 : slim) + (p.L ? 1.1 : .34); }
  function tint(p) { return function (q) { return p.L ? mix3(BARK, PEAR, Math.max(0, Math.min(1, -q[1] / 26 + .15))) : mix3(BARK, ROOT, Math.max(0, Math.min(1, -q[1] / 130))); }; }
  var lines = []; // a few points of every root, for finding the root under the pointer
  function root(i, a, b, ra, rb, top, open) { // open: this link is not proven
    var p = P[i], big = rb > 2 && !open, h = Math.hypot(b[0] - a[0], b[2] - a[2]), len = Math.abs(b[1] - a[1]) + h, n = Math.max(7, Math.min(26, Math.round(len / (p.w > 3 ? 7 : 9)))) * (big ? 2 : 1), ph = rnd(i) * 6.28, ph2 = rnd(i + 300) * 6.28, amp = Math.min(3.4, len * .035), fr = 5 + rnd(i + 900) * 5, pts = [];
    for (var s = 0; s <= n; s++) {
      var t = s / n, e = Math.min(1, t / .72), k = e * e * (3 - 2 * e), q = Math.sin(t * Math.PI);
      pts.push([a[0] + (b[0] - a[0]) * k + q * amp * Math.sin(t * fr + ph), a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * k + q * amp * Math.sin(t * fr * .8 + ph2)]);
    }
    var col = tint(p), sides = p.w > 25 || p.L ? 9 : p.w > 3 ? 6 : 5, r = Math.max(.6, rb), skin = big ? gnarl(i, Math.min(.75, rb * .2), (rnd(i + 70) < .5 ? -1 : 1) * .022, 0) : null; if (big) skin.a = skin.z = 1;
    var cut = r > 1.3 ? [[0, .07, .22, .78, .93, 1], [.25, .72, 1, 1, .72, .25], 7] : [[0, .12, .88, 1], [.3, 1, 1, .3], 5];      // a dash with rounded ends
    if (open) for (s = 0; s + 1 < pts.length; s += 2) tube(cut[0].map(function (t) { return mix3(pts[s], pts[s + 1], t); }), function (t) { return r * cut[1][Math.round(t * (cut[1].length - 1))]; }, col, i, cut[2]);
    else tube(pts, function (t) { return ra + (rb - ra) * t + (big ? (top - ra) * (1 - ease(0, .3, t)) : 0); }, col, i, big ? 15 : sides, skin);
    lines.push([i, pts]);
  }
  // the first roots leave the trunk along the ground: they wander, dip, and two that go the same way wind round each other for a while
  var tops = P.map(function (p, i) { return i; }).filter(function (i) { return !P[i].c.length; }), foot = [], go = {};
  function broad(i) { return thick(P[i]) * 1.5 + .8; }
  tops.forEach(function (i) {
    var mate = null, o = pos[i], big = thick(P[i]) > 2; if (big) tops.forEach(function (j) { if (j !== i && thick(P[j]) > 2 && Math.hypot(pos[j][0] - o[0], pos[j][2] - o[2]) < 40) mate = j; });
    if (mate != null) o = mix3(o, pos[mate], .5); var g = go[mate == null ? i : Math.min(i, mate)] || { S: i * 100 + 7000, o: o, ang: Math.atan2(o[2], o[0]), r: mate == null ? 0 : (broad(i) + broad(mate)) * .42, w: 0, turn: 0 }; g.w = Math.max(g.w, broad(i) + g.r); go[i] = g;
  });
  // neighbours leave the trunk a little further apart than their villages lie, so that they do not run through each other
  for (var n1 = 0; n1 < 40; n1++) tops.forEach(function (i) { tops.forEach(function (j) { var a = go[i], b = go[j]; if (a === b || a.w < 4 || b.w < 4) return; var d = a.ang + a.turn - b.ang - b.turn; d = Math.atan2(Math.sin(d), Math.cos(d)); var miss = (a.w + b.w) / 24 - Math.abs(d); if (miss > 0) a.turn = Math.max(-.4, Math.min(.4, a.turn + (d < 0 ? -1 : 1) * miss * .1)); }); });
  function first(i) {
    var p = P[i], b = pos[i], rb = thick(p), ra = broad(i), big = rb > 2, G = go[i], ang = G.ang, h = Math.hypot(b[0], b[2]), S = G.S, amp = Math.max(2.4, Math.min(6, h * .035)), n = Math.round((h - b[1]) / (big ? 3.4 : 5)), pts = [], o = G.o, rm = G.r, ph0 = S === i * 100 + 7000 ? 0 : Math.PI, sx = -Math.sin(ang), sz = Math.cos(ang);
    for (var s = 0; s <= n; s++) {
      var t = s / n, k = Math.sin(t * Math.PI / 2), d = h * k, g = d + t * t * -b[1], env = Math.pow(Math.sin(t * Math.PI), .7), own = ease(.45, .95, t), e = mix3(o, b, own), ph = ph0 + 3.7 * ease(.08, .85, t), R = rm * ease(-.05, .06, t) * (1 - ease(.5, .95, t));
      var side = env * (amp * wob(g / 40, S) + 1.7 * wob(g / 13, S + 40)) + R * Math.cos(ph) + G.turn * d * Math.exp(-d / 45) * (1 - t), y = 5 + (e[1] - 5) * Math.pow(t, 1.9) + 8 * Math.exp(-d / 9) + env * (2.6 * wob(g / 31, S + 60) + 1.1 * wob(g / 12, S + 80)) + R * .7 * Math.sin(ph);
      pts.push(s === n ? b.slice() : [e[0] * k + sx * side, y, e[2] * k + sz * side]);
    }
    var col = tint(p), skin = gnarl(i, big ? 1 : .6, (rnd(i + 70) < .5 ? -1 : 1) * .02, .5); skin.z = big; foot.push([Math.atan2(pts[4][2], pts[4][0]), ra]);
    tube(pts, function (t) { return (ra + (rb - ra) * t) * (.35 + .65 * ease(0, 15 / h, t * 1.5)); }, col, i, big ? 26 : 10, skin); lines.push([i, pts]);
    // thin rootlets: only decoration, always much thinner than any root that stands for a person
    for (var j = 0, m = big ? 12 : 3; j < m; j++) {
      var q = S + i + j * 9 + 500, at = Math.round(n * (.1 + .75 * (j + rnd(q)) / m)), c = pts[at], dir = norm(sub(pts[Math.min(n, at + 2)], c)), sd = j % 2 ? 1 : -1, v = [dir[0] * .7 - dir[2] * sd, -.25, dir[2] * .7 + dir[0] * sd], l = [c], st = 1.6 + rnd(q + 1) * 2.4;
      for (s = 0; s < 9; s++) { v = norm([v[0] + (rnd(q + s * 3 + 11) - .5) * .9, v[1] - .16 + (rnd(q + s * 3 + 12) - .5) * .5, v[2] + (rnd(q + s * 3 + 13) - .5) * .9]); var z = l[l.length - 1], w = s ? st : ra * .8; l.push([z[0] + v[0] * w, z[1] + v[1] * w, z[2] + v[2] * w]); }
      tube(l, function (t) { return .46 * (1 - t) + .05; }, function (q) { return mix3(col(q), [.2, .15, .1], .25); }, i, 4);
    }
  }
  tops.forEach(first);
  // where two thick roots meet at a person, a round knot closes the gap between their ends
  P.forEach(function (p, i) { var r = thick(p) * .96; if (r < 2 || p.q || !parents[i].length) return; tube([-1, -.92, -.7, -.38, 0, .38, .7, .92, 1].map(function (v) { return [pos[i][0], pos[i][1] - v * r, pos[i][2]]; }), function (t) { return [.02, .39, .71, .92, 1, .92, .71, .39, .02][Math.round(t * 8)] * r; }, tint(p), i, 14, { k: .4, tw: function () { return 0; }, m: function () { return [1, 1]; } }); });
  P.forEach(function (p, i) { p.c.forEach(function (c) { root(i, pos[c], pos[i], Math.min(thick(P[c]), thick(p) * 1.12), thick(p), thick(P[c]), p.q || !!p.qc && p.qc.indexOf(c) >= 0); }); });
  P.forEach(function (p, i) { if (parents[i].length) return; var l = 9 + rnd(i) * 13, e = [pos[i][0] + (rnd(i + 3) - .5) * 9, pos[i][1] - l, pos[i][2] + (rnd(i + 4) - .5) * 9], m = [(pos[i][0] + e[0]) / 2 + (rnd(i + 5) - .5) * 3, pos[i][1] - l * .55, (pos[i][2] + e[2]) / 2]; tube([pos[i], m, e], function (t) { return thick(p) * (1 - t) + .06; }, function () { return p.L ? PEAR : ROOT; }, i, 5); });

  // ---- the pear tree
  // without living.js: a round crown with pears that are nobody. With people the trunk divides into the branches of the family (below)
  var LEAVES = ["#24482A", "#2C5530", "#3F6E38", "#5C8A3E", "#7FA44C"].map(hex), Hc = 178, RX = 74, RY = 104, clump = [], R0 = 1000;
  // the trunk: its foot reaches out to every big root, and the ridges between them run up and fade
  var TR = [[-8, .3, 0], [-7, 5.5, 0], [-4.5, 9.5, 0], [-1, 12, 0], [4, 12, 0], [14, 10.2, 0], [50, 8.6, 1], [110, 6.6, -1], [180, 3.8, 2], [250, 1, 0]], END = 250, ys = [], bole = gnarl(77, .55, .006, 0), bm = bole.m;
  if (NA) { TR = [[-8, .3, 0], [-7, 5.5, 0], [-4.5, 9.8, 0], [-1, 14, 0], [5, 16.5, 0], [15, 15.8, 0], [30, 15.2, 0], [44, 14.4, 0], [55, 12, 0], [63, 7, 0], [67, .3, 0], [68, .1, 0]]; END = 67; }
  for (var y9 = -8; y9 < END; y9 += y9 < 0 ? 1.2 : y9 < 36 || NA ? 2.6 : 8) ys.push(y9); ys.push(END);
  function trunk(y, c) { for (var i = 0; i < TR.length - 2 && y > TR[i + 1][0]; i++); return TR[i][c] + (TR[i + 1][c] - TR[i][c]) * (y - TR[i][0]) / (TR[i + 1][0] - TR[i][0]); }
  bole.m = function (a, s, t, n) { var y = s - 8, f = bm(a, s, .5, n), o = 0, an = Math.atan2(n[2], n[0]); foot.forEach(function (r) { var d = Math.abs(an - r[0]); d = Math.min(d, 6.28319 - d) / (.1 + r[1] * .045); o = Math.max(o, r[1] * Math.exp(-d * d)); }); return [f[0] + o * .05 * Math.exp(-Math.abs(y) / 13), f[1]]; };
  var bole0 = n0, twig0 = [];
  tube(ys.map(function (y) { return [trunk(y, 2), y, 0]; }), function (t) { return trunk(ys[Math.round(t * (ys.length - 1))], 1); }, function () { return BARK; }, -1, 36, bole);
  for (var t0 = 0; !NA && t0 < 5000 && clump.length < 62; t0++) {
    var u = rnd(R0++) * 2 - 1, an = rnd(R0++) * 6.283, rr = Math.pow(rnd(R0++), .42), yy = u * rr, xr = Math.sqrt(Math.max(0, 1 - u * u)) * rr, wdt = 1 - .28 * Math.max(0, yy);
    var c = [Math.cos(an) * xr * RX * wdt, Hc + yy * RY, Math.sin(an) * xr * RX * wdt]; if (clump.every(function (o) { return Math.hypot(o[0] - c[0], o[1] - c[1], o[2] - c[2]) > 25; })) clump.push(c);
  }
  function low(c) { return Math.max(62, c[1] - 26 - Math.hypot(c[0], c[2]) * .75); } // where the twig to these leaves starts on the trunk
  function leaf(q, d, sd, nx, L, w, col, id) {
    var b = n0; [[0, 0], [.42, w], [.42, -w], [1, 0]].forEach(function (v) { V.push(q[0] + d[0] * L * v[0] + sd[0] * v[1], q[1] + d[1] * L * v[0] + sd[1] * v[1], q[2] + d[2] * L * v[0] + sd[2] * v[1]); N.push(nx[0], nx[1], nx[2]); C.push(col[0], col[1], col[2]); B.push(0, 0, 0, 0); I.push(id); n0++; });
    F.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
  }
  clump.forEach(function (c, j) {
    var y0 = low(c); twig0[j] = n0; tube([[0, y0, 0], [c[0] * .35, y0 + (c[1] - y0) * .5, c[2] * .35], c], function (t) { return 2.9 * (1 - t) + .5; }, function () { return BARK; }, -1, 5, { k: .5 });
    for (var l = 0; l < 46; l++) {
      var s = j * 100 + l + 5000, a = rnd(s) * 6.283, z = rnd(s + .3) * 2 - 1, r = 21 * Math.pow(rnd(s + .6), .4), o = [Math.cos(a) * Math.sqrt(1 - z * z) * r, z * r * .85, Math.sin(a) * Math.sqrt(1 - z * z) * r], q = [c[0] + o[0], c[1] + o[1], c[2] + o[2]];
      var d = norm([o[0] + (rnd(s + .1) - .5) * 22, o[1] + (rnd(s + .2) - .72) * 22, o[2] + (rnd(s + .4) - .5) * 22]), sd = norm(cross(d, [rnd(s + .7) - .5, .9, rnd(s + .8) - .5])), nn = norm(cross(sd, d)); if (nn[1] < 0) nn = [-nn[0], -nn[1], -nn[2]];
      var L = 9 + rnd(s + .9) * 5, w = L * .3, out = norm([q[0], (q[1] - Hc) * .8, q[2]]), sh = .5 + .5 * Math.min(1, Math.hypot(q[0] / RX, (q[1] - Hc) / RY, q[2] / RX)), col = LEAVES[Math.max(0, Math.min(4, Math.floor(sh * 3.1 + (q[1] - Hc) / RY * .9 + rnd(s + .55) * 1.5)))];
      leaf(q, d, sd, norm([nn[0] * .45 + out[0], nn[1] * .45 + out[1] + .25, nn[2] * .45 + out[2]]), L, w, col, -1);
    }
  });
  var prof = [[0, .3], [2, 3.2], [6, 3.6], [11, 5], [16, 7.4], [21, 7.6], [25, 5.4], [27, .3]], hung = []; hung.no = [];
  function bare0(c, j) { var o = norm([c[0], 0, c[2]]), x = c[0] + o[0] * 15, z = c[2] + o[2] * 15, y = c[1] - 8; fruit(x, y, z, .86, hung.no[j], -1); tube([[x, y + 9, z], [x + .8, y + 4, z], [x, y - 1, z]], function () { return .7; }, function () { return [.35, .26, .15]; }, -1, 4); } // a fruit that is nobody
  function fruit(x, y, z, k, j, id) { (APPLE ? apple : pear)(x, y, z, k, j, id); }
  // an apple: a little wider than high, with a hollow at the stalk and a small one below, tile red with a yellow side. rim = depth below the end of the stalk and radius
  var rim = [[3.4, .2], [2.3, 1.5], [.9, 3.2], [.1, 5.4], [1, 8], [3.6, 10.1], [7.4, 11], [11.2, 10.2], [14.4, 8.1], [16.6, 5.6], [17.5, 3.4], [17, 1.8], [16.4, .2]];
  function apple(x, y, z, k, j, id) {
    var b = n0, sides = 16, tilt = (rnd(j + 31) - .5) * .22, sun = (rnd(j + 32) < .5 ? -1 : 1) * (.75 + .7 * rnd(j + 33)), RED = [.74, .235, .16], RED2 = [.62, .165, .135], YEL = [.93, .74, .30];
    rim.forEach(function (q, i) {
      var a = rim[Math.max(0, i - 1)], c = rim[Math.min(rim.length - 1, i + 1)], nr = c[0] - a[0], ny = c[1] - a[1], l = Math.hypot(nr, ny) || 1; nr /= l; ny /= l;
      for (var s = 0; s < sides; s++) {
        var t = s / sides * 6.28319, u = Math.sin(t), w = Math.cos(t), r = q[1] * k * (1 + .035 * Math.cos(5 * t + j) * ease(8, 17, q[0])), h = -q[0] * k; V.push(x + u * r + h * tilt, y + h, z + w * r); N.push(u * nr, ny, w * nr); B.push(0, 0, 0, 0); I.push(id); n0++;
        var side = ease(.45, 1.15, Math.cos(t - sun)) * ease(1, 7, q[1]) * .9 + .3 * ease(12, 17, q[0]), v = mix3(mix3(RED, RED2, .5 + .5 * Math.sin(t * 7 + j * 3)), YEL, Math.min(1, side)); if (i < 3) v = mix3(v, [.55, .42, .16], .75 - i * .3); C.push(v[0], v[1], v[2]);
      }
      if (i) for (s = 0; s < sides; s++) { var p0 = b + (i - 1) * sides + s, p1 = b + (i - 1) * sides + (s + 1) % sides; F.push(p0, p1, p0 + sides, p1, p1 + sides, p0 + sides); }
    });
  }
  function pear(x, y, z, k, j, id) { tube(prof.map(function (q) { return [x, y - q[0] * k, z]; }), function (t) { return prof[Math.round(t * 7)][1] * k; }, function (q, t) { return mix3([.93, .82, .32], [.80, .55, .22], t > .5 && rnd(j) > .5 ? .35 : 0); }, id, 12); }
  clump.slice().sort(function (a, b) { return Math.hypot(b[0], b[2]) - Math.hypot(a[0], a[2]); }).forEach(function (c, j) {
    if (hung.length > 15 || hung.some(function (h) { return Math.hypot(h[0] - c[0], h[1] - c[1], h[2] - c[2]) < 52; })) return; hung.push(c); hung.no.push(j);
  });

  // ---- the people above the ground. Everything here follows from living.js: no town, name or direction is fixed.
  // The order is that of the roots, turned upside down: a generation is a layer, the youngest hang highest, and a child's branch begins where the branches of its parents meet.
  // The crown is first laid out flat, as it is seen in the first view (own units u: one pixel there, up is negative). Then every household moves towards the depth of its town
  // along the line of sight, so that the first view stays exactly as it was laid out and the tree still has depth when it is turned.
  var woods = [], SMALL = innerWidth < 861, SU = 1.57, TOP = 640, HALF = 400, MID = 0, kidsUp = {}, marks = [], bits = [], tip = [], text = [], homes = [], STEM = [.40, .31, .18], DRY = [.80, .62, .32], DRYD = [.60, .43, .20], nestOf = [], unitOf = []; // the joint a child comes from, and that of a person and their partner
  function wid(n) { return NP + NA + n; }
  function kidsOf(k) { return A.map(function (_, c) { return c; }).filter(function (c) { return A[c].parents.indexOf(k) >= 0; }); }
  A.forEach(function (p, k) { p.roots.forEach(function (r) { (kidsUp[r] = kidsUp[r] || []).push(k); }); });
  // the first view: everything between the bar and the ground line, and a strip of the first roots; ppu = pixels per unit
  function whole() {
    var w = innerWidth, h = innerHeight, t = Math.tan(FOV / 2), y, d;
    if (!NA) { y = w > 860 ? 42 : 8; d = w > 860 ? Math.max(900, (294 - y) / t / (1 - 190 / h)) : Math.max(1250, (294 - y) / t / (1 - 230 / h)); return { y: y, dist: d, pitch: .1 }; }
    if (!SMALL) { var soil = 190, u = Math.min((h - 60 - soil) / (TOP / SU), (w - 24) / 2 / HALF); return { x: 0, y: (h / 2 - soil) / u, dist: h / 2 / t / u, pitch: .02 }; }
    // a phone: as high as the free sky, at least readable; wider than the screen, so it starts with the first household of the list in the middle
    u = Math.max((h - 296) * SU / TOP, .9); soil = Math.min(236, h - 60 - TOP / SU * u); var v = w / 2 / u; return { x: HALF > v ? Math.max(v - HALF, Math.min(HALF - v, MID)) : 0, y: (h / 2 - soil) / u, dist: h / 2 / t / u, pitch: .02 };
  }
  if (NA) [].forEach.call(document.querySelectorAll(".liv"), function (e) { e.hidden = false; }); // the words that are only true with people in the tree
  if (NA) (function () {
    var TOWN = window.LIVING.towns, EAST = 60, PH = FR.ph, LH = SMALL ? 41 : 32, WS = SMALL ? 1.27 : 1, GEN = 1 + Math.max.apply(null, A.map(function (p) { return p.gen; })), ROW = [], STAG = SMALL ? [86, 94] : [0, 0], WIDE = 590, x = [], y = [], z = [], kids = A.map(function (_, k) { return kidsOf(k); });
    function mean(a) { return a.reduce(function (s, v) { return s + v; }, 0) / a.length; }
    function where(k) { return TOWN[A[k].town] ? A[k].town : ""; } function above(k) { return A[k].parents.length > 0; }
    function folk(k) { return kids[k].reduce(function (l, c) { return l.concat(folk(c)); }, [k]); }
    text = A.map(function (p) { var w = p.n.split(" "); return w.length < 2 ? w : [w.slice(0, -1).join(" "), w[w.length - 1]]; });
    var g = document.createElement("canvas").getContext("2d"); g.font = '400 14px "Clear Sans",sans-serif'; var W0 = text.map(function (t, k) { return Math.max(A[k].dead && A[k].d ? 70 : 38, Math.max.apply(null, t.map(function (s) { return g.measureText(s).width; })) * 1.03 + 5) * WS; });

    // by[g] = h: g has a child with h, but they are not partners, and nobody of g's own family is in the tree. Then g stands beside h, on the side away from h's partner;
    // from between the two rises the branch of their child, and only this child, h and h's partner have a joint of their own. nest = the joint a child comes from
    var by = []; A.forEach(function (p) { var a = p.parents[0], b = p.parents[1]; if (b == null || A[a].partner === b || A[b].partner === a) return; if (lone(a) && by[b] == null) by[a] = b; else if (lone(b) && by[a] == null) by[b] = a; });
    function lone(k) { return A[k].partner == null && !above(k) && !A[k].roots.length; }
    function nest(k) { var q = A[k].parents, g = q.filter(function (o) { return by[o] != null && q.indexOf(by[o]) >= 0; })[0]; return unit[of[g == null ? q[0] : g]]; }
    function beside(r) { // the row with these people in their place
      var o = r.filter(function (u) { return by[u.m[0]] == null; }); r.forEach(function (u) { var h = by[u.m[0]], i = 0; if (h == null) return; while (i < o.length && o[i].m.indexOf(h) < 0) i++; if (i === o.length) o.push(u); else o.splice(o[i].m.length > 1 && o[i].m[0] === h ? i : i + 1, 0, u); }); return o;
    }

    // ---- who stands beside whom: couples and singles, the rows in the order with the fewest crossing branches, and where that leaves a choice from west to east
    var unit = [], of = [], rows = A.slice(0, GEN).map(function () { return []; }), now = [], at = [], best = 1e9, keep = [];
    A.forEach(function (p, i) { if (of[i] != null) return; var m = p.partner != null && of[p.partner] == null ? [i, p.partner] : [i], l = []; m.forEach(function (k) { of[k] = unit.length; folk(k).forEach(function (c) { if (where(c)) l.push(TOWN[where(c)][0] / 1000); }); }); unit.push({ m: m, g: p.gen, id: unit.length, r: l.length ? mean(l) : AX / 1000 }); });
    unit.forEach(function (u) { rows[u.g].push(u); }); var base = 0; rows.forEach(function (r, g) { function first(r) { return r.filter(function (u) { return !u.m.some(above) && by[u.m[0]] == null; }).length; } if (g && first(r) >= first(rows[base])) base = g; }); // the order starts from the generation in which most families begin
    function put(row) { var n = 0; row.forEach(function (u) { u.m.forEach(function (k) { at[k] = n++; }); n += .5; }); }
    function from(k) { var q = A[k].parents.filter(function (o) { return at[o] != null; }); return q.length ? mean(q.map(function (o) { return at[o]; })) : null; }
    function place(perm) {
      var cost = 0, e = []; at = []; now[base] = perm = beside(perm); put(perm);
      for (var g = base + 1; g < GEN; g++) { rows[g].forEach(function (u) { var a = []; u.m.forEach(function (k) { kids[k].forEach(function (c) { if (at[c] != null) a.push(at[c]); }); }); u.k = a.length ? mean(a) : 1e3; }); now[g] = beside(rows[g].slice().sort(function (a, b) { return a.k - b.k; })); put(now[g]); }
      for (g = base - 1; g >= 0; g--) {
        rows[g].forEach(function (u) { var a = u.m.map(from), b = a.filter(function (v) { return v != null; }); u.k = b.length ? mean(b) : u.r * 20; if (b.length > 1 && a[0] > a[1]) u.m.reverse(); });
        now[g] = beside(rows[g].slice().sort(function (a, b) { return a.k - b.k || a.r - b.r || a.id - b.id; })); put(now[g]);
      }
      A.forEach(function (p, i) { if (above(i)) e.push([from(i), at[i], p.gen, A[p.parents[0]].gen]); });
      e.forEach(function (a, i) { cost += Math.abs(a[0] - a[1]) * .02; for (var j = 0; j < i; j++) { var b = e[j]; if (a[2] === b[2] && a[3] === b[3] && (a[0] - b[0]) * (a[1] - b[1]) < 0) cost += 10; } });
      perm.forEach(function (a, i) { for (var j = 0; j < i; j++) cost += Math.max(0, perm[j].r - a.r) * EAST; }); return cost;
    }
    (function perm(head, rest) { if (!rest.length || rows[base].length > 7) { var l = head.concat(rest, rows[base].filter(function (u) { return by[u.m[0]] != null; })), c = place(l); if (c < best - 1e-9) { best = c; keep = l; } return; } rest.forEach(function (u, i) { perm(head.concat([u]), rest.slice(0, i).concat(rest.slice(i + 1))); }); })([], rows[base].filter(function (u) { return by[u.m[0]] == null; }).sort(function (a, b) { return a.r - b.r; }));
    place(keep); rows = now; A.forEach(function (_, k) { unitOf[k] = of[k]; if (above(k)) nestOf[k] = nest(k).id; });

    // ---- how far apart: every row as close to the wishes of parents and children as the names allow
    var size = A.map(function () { return 1; }), hi = [], way = [], stemOf = [], fams = [], high = 1, air = 0; for (var q1 = 1; q1 < GEN; q1++) A.forEach(function (p, i) { if (p.gen === q1) size[i] = folk(i).length; });
    function bough(i) { return 3 + 2.7 * Math.pow(size[i] - 1, .62); }
    function kin2(a, b) { return above(a) && above(b) && A[a].parents.length === A[b].parents.length && A[a].parents.every(function (q) { return A[b].parents.indexOf(q) >= 0; }); } // the same parents
    function brood(k) { return A.map(function (_, i) { return i; }).filter(function (i) { return i === k || kin2(i, k); }); }
    var line0 = []; rows[0].forEach(function (u) { line0 = line0.concat(u.m); }); line0.forEach(function (k, i) { // on a phone two heights by turns; of three children the middle one hangs higher, above the stem
      var n = 0, j = i; if (!SMALL) { hi[k] = 0; return; } while (j > 0 && kin2(line0[j - 1], k)) { j--; n++; } j = i; while (j < line0.length - 1 && kin2(line0[j + 1], k)) j++; var all = n + 1 + j - i; hi[k] = high = all > 3 ? 0 : all === 3 ? n % 2 : 1 - high;
    }); if (SMALL) rows[1].forEach(function (u) { var h = u.m.some(function (k) { return kids[k].length; }) ? 1 : 0; u.m.forEach(function (k) { hi[k] = h; }); });
    function gap(row, a, b, same) { if (by[a] === b || by[b] === a) { var h = by[a] === b ? b : a; return W0[a] / 2 + W0[b] / 2 + (above(h) ? bough(h) * 1.2 + 27 : 20) + air * .4; } return tight(row, a, b, same) + air * (same ? .22 : stemOf[a] != null && stemOf[a] === stemOf[b] ? .6 : 1); }
    function tight(row, a, b, same) { var n = (way[a] === 1 ? 1 : 0) + (way[b] === -1 ? 1 : 0), one = stemOf[a] != null && stemOf[a] === stemOf[b]; if (row === 0 && !hi[a] === !hi[b]) return W0[a] / 2 + W0[b] / 2 + (one ? n > 1 ? 24 : 18 : Math.max(18, 8 + 12 * n)); if (row === 0) { var t = hi[a] ? a : b, l = hi[a] ? b : a; return Math.max(W0[t] / 2 + 25, W0[l] / 2 + 12); } if (row === 1 && !same && !hi[a] !== !hi[b]) { t = hi[a] ? a : b; l = hi[a] ? b : a; return Math.max(W0[l] / 2 + bough(t) + 20, W0[t] / 2 + 18 + bough(t)); } return W0[a] / 2 + W0[b] / 2 + (same ? (SMALL ? 18 : 10) + (above(a) && above(b) ? 0 : above(a) || above(b) ? limbed(a, b) : bough(a) + 42) : (row > 2 ? 24 : SMALL ? 44 : 20) + Math.max(bough(a), bough(b)) + .7 * Math.min(bough(a), bough(b)) + (n > 1 && !one && kin2(a, b) ? 16 : 0)); }
    function limbed(a, b) { var o = above(a) ? b : a; return A[o].roots.length ? bough(a) + 10 : 0; } // both have a branch of their own: one of them runs between the two
    function set(u) { x[u.m[0]] = u.x - u.w / 2; if (u.m.length > 1) x[u.m[1]] = u.x + u.w / 2; }
    rows.forEach(function (r, g) { r.forEach(function (u, i) { u.w = u.m.length > 1 ? gap(g, u.m[0], u.m[1], true) : 0; u.x = i * 100 - r.length * 50; set(u); }); });
    function px(i) { return mean(A[i].parents.map(function (q) { return x[q]; })); }
    function lane(k) { // the side of this person that is free of branches which come from further away; 0 = both
      var r = [], i; rows[A[k].gen].forEach(function (u) { r = r.concat(u.m); }); i = r.indexOf(k); return i > 0 && above(r[i - 1]) && px(r[i - 1]) > x[r[i - 1]] + 80 ? 1 : i < r.length - 1 && above(r[i + 1]) && px(r[i + 1]) < x[r[i + 1]] - 80 ? -1 : 0;
    }
    function heirs(u) { return A.map(function (_, c) { return c; }).filter(function (c) { return above(c) && nest(c) === u; }); }
    function hand(u) { // on which side of a single person their children's branch begins
      var k = u.m[0], l = heirs(u); if (by[k] != null) return x[by[k]] < u.x ? -1 : 1; var c = l.length ? mean(l.map(function (q) { return way[q] && unit[of[q]].m.length > 1 ? footx(q) : x[q]; })) : u.x; if (!above(k) && Math.abs(c - u.x) < (l.length === 1 && unit[of[l[0]]].m.length > 1 ? 25 : 70)) return u.x > 0 ? -1 : 1;
      return Math.abs(c - u.x) > 14 ? (c > u.x ? 1 : -1) : l.length === 1 && lane(l[0]) || lane(k) || (above(k) && px(k) >= u.x ? 1 : -1);
    }
    // on which side of their name everybody's branch comes up, and which brothers and sisters share the stem up to the height of the pears (the others part right above their parents)
    function jx(u) { return u.m.length > 1 ? u.x : by[u.m[0]] != null ? u.x + u.s * (W0[u.m[0]] / 2 + 7) : u.x + u.s * (side(u.m[0]) + bough(u.m[0]) / 2 + 2); }
    function ways() {
      unit.forEach(function (u) { u.s = hand(u); }); stemOf = []; fams = []; var order = []; rows.forEach(function (r) { r.forEach(function (u) { u.m.forEach(function (k) { order.push(k); }); }); });
      A.forEach(function (p, k) {
        if (!above(k)) return; var u = unit[of[k]], v = nest(k), a = p.parents.length > 1 || v.m.length < 2 ? jx(v) : x[p.parents[0]], two = u.m.length > 1, s = a < x[k] ? -1 : 1;
        if (two && (above(u.m[0]) && above(u.m[1]) || !A[u.m[k === u.m[0] ? 1 : 0]].roots.length)) s = k === u.m[0] ? -1 : 1; else if (!two && kids[k].length) s = u.s; else if (!two && lane(k) && Math.abs(a - x[k]) < 60) s = lane(k); else if (Math.abs(a - x[k]) < 9) s = x[k] > 0 ? -1 : 1; way[k] = s;
      });
      A.forEach(function (_, k) {
        if (!above(k)) return; var l = brood(k).sort(function (a, b) { return order.indexOf(a) - order.indexOf(b); }), n = l.length; if (n < 2 || l[0] !== k) return; var top = l.filter(function (c) { return hi[c]; }), f = { m: l, v: nest(k), h: null }, close = l.every(function (c, i) { return !i || order.indexOf(c) === order.indexOf(l[i - 1]) + 1; });
        function loose(c) { return unit[of[c]].m.length < 2 && !kids[c].length; } function free(c, s) { var u = unit[of[c]]; return loose(c) || (u.m.length > 1 ? c === u.m[s < 0 ? 0 : 1] : u.s === s); }
        if (close && top.length === 1 && n < 4 && (n < 3 || top[0] === l[1])) { f.h = top[0]; l.forEach(function (c) { if (c !== f.h) way[c] = order.indexOf(c) < order.indexOf(f.h) ? 1 : -1; }); }
        else if (close && !top.length && (n === 2 ? free(l[0], 1) && free(l[1], -1) : n < 5 && l.every(loose))) { // the stem comes up between two of them, for three on the side where the parents' joint is
          f.h = -1; f.i = n === 3 && jx(f.v) > x[l[1]] ? 1 : n > 3 ? 1 : 0; l.forEach(function (c, i) { way[c] = i > f.i ? -1 : 1; });
        }
        else if (n > 2) { if (loose(l[0])) way[l[0]] = -1; if (loose(l[n - 1])) way[l[n - 1]] = 1; }
        fams.push(f); if (f.h != null) l.forEach(function (c) { stemOf[c] = f; });
      });
      if (!SMALL) order.forEach(function (b, i) { var a = order[i - 1]; if (!i || !above(a) || !above(b) || stemOf[a] || stemOf[b] || kin2(a, b) || nest(a) !== nest(b) || !A[a].parents.some(function (q) { return A[b].parents.indexOf(q) >= 0; }) || kids[a].concat(kids[b]).length || brood(a).length + brood(b).length > 2) return; way[a] = 1; way[b] = -1; stemOf[a] = stemOf[b] = i; }); // half-siblings: each a branch of their own, side by side between the two
    }
    function footx(k) { return x[k] + way[k] * (side(k) + bough(k) * .6 + 2); } function middle(f) { var n = f.m.length - 1; return (footx(f.m[Math.floor(n / 2)]) + footx(f.m[Math.ceil(n / 2)])) / 2; } // where the middle one of the branches comes up
    function relax(rounds) {
      for (var n = 0; n < rounds; n++) for (var gg = 0; gg < GEN; gg++) {
        var g = n % 2 ? gg : GEN - 1 - gg, r = rows[g], off = 0, blocks = [], i = 0;
        r.forEach(function (u) { var s = u.x * .2, w = .2, c = []; u.m.forEach(function (k, j) { if (above(k)) { s += px(k) - (j ? 1 : -1) * u.w / 2; w++; } kids[k].forEach(function (q) { if (c.indexOf(q) < 0) c.push(q); }); }); if (c.length) { s += 1.3 * mean(c.map(function (q) { return x[q]; })); w += 1.3; } u.d = s / w; u.q = w; });
        r.forEach(function (u, i) {
          if (i) { var a = r[i - 1]; off += a.w / 2 + u.w / 2 + gap(g, a.m[a.m.length - 1], u.m[0], false); } u.off = off;
          blocks.push({ s: (u.d - off) * u.q, w: u.q, n: 1 }); for (var p, q; blocks.length > 1 && (q = blocks[blocks.length - 1], p = blocks[blocks.length - 2], q.s / q.w < p.s / p.w);) { blocks.pop(); p.s += q.s; p.w += q.w; p.n += q.n; }
        });
        blocks.forEach(function (b) { for (var k = 0; k < b.n; k++, i++) { r[i].x = b.s / b.w + r[i].off; set(r[i]); } });
      }
      var l = 1e9, m = -1e9; A.forEach(function (_, i) { l = Math.min(l, x[i] - W0[i] / 2); m = Math.max(m, x[i] + W0[i] / 2); }); unit.forEach(function (u) { u.x -= (l + m) / 2; set(u); }); // the trunk stands at 0, in the middle
    }
    relax(60); ways(); relax(60);
    [0, 1].forEach(function () {
      unit.slice().sort(function (a, b) { return b.g - a.g; }).forEach(function (u) { // the one who was born on this branch sits on the side it comes from; a partner with a limb of their own out of the trunk sits nearer to the trunk
        if (u.m.length < 2) return; var a = above(u.m[0]), b = above(u.m[1]), k = a ? 0 : 1, left, q, v; if (a === b) return; q = A[u.m[k]].parents; v = nest(u.m[k]);
        left = A[u.m[1 - k]].roots.length ? u.x < 0 : (q.length < 2 && v.m.length < 2 ? v.x + hand(v) * (W0[q[0]] / 2 + 8) : px(u.m[k])) < u.x; if (left !== (k === 0)) { u.m.reverse(); set(u); rows[u.g] = beside(rows[u.g]); }
      });
      if (by.length) for (var g = GEN - 2; g >= 0; g--) { rows[g].forEach(function (u) { var l = u.m.filter(above).map(px); u.k = l.length ? mean(l) : u.x; }); if (g < base) rows[g] = beside(rows[g].sort(function (a, b) { return a.k - b.k; })); rows[g].forEach(function (u, i) { u.x = i ? Math.max(u.x, rows[g][i - 1].x + 1) : u.x; set(u); }); } // the children of somebody with two families follow the seats of their parents
      ways(); relax(60);
    });
    ways(); relax(60);
    if (!SMALL) for (var n6 = 0; n6 < 6; n6++) { // a small family stands further apart, so that the crown is as wide as the picture
      var wide = 0; A.forEach(function (_, i) { wide = Math.max(wide, Math.abs(x[i]) + W0[i] / 2); }); if (wide > WIDE - 6 && (!air || wide < WIDE + 6)) break; air = Math.max(0, air + (WIDE - wide) * 1.7 / Math.max.apply(null, rows.map(function (r) { return r.length; }))); air = Math.min(air, 80);
      unit.forEach(function (u) { if (u.m.length > 1) u.w = gap(u.g, u.m[0], u.m[1], true); }); relax(60); ways(); relax(30);
    }
    fams.slice().sort(function (a, b) { return a.v.g - b.v.g; }).forEach(function (f) { // the parents of a low fan move under its middle branch, as far as there is room in their row
      if (f.h != null) return; var u = f.v, r = rows[u.g], i = r.indexOf(u), a = r[i - 1], b = r[i + 1], to = u.x + middle(f) - jx(u); if (b) to = Math.min(to, b.x - b.w / 2 - u.w / 2 - gap(u.g, u.m[u.m.length - 1], b.m[0], false)); if (a) to = Math.max(to, a.x + a.w / 2 + u.w / 2 + gap(u.g, a.m[a.m.length - 1], u.m[0], false)); u.x = to; set(u);
    });
    // the heights, from the ground up: a generation needs more room where a stem of several children parts below its names, and on a phone where the names hang at two heights
    for (var g3 = GEN - 1; g3 >= 0; g3--) ROW[g3] = g3 === GEN - 1 ? (SMALL ? 152 : 142) : ROW[g3 + 1] + PH - 41 + (SMALL ? [212, 124][g3] || 112 : fams.some(function (f) { return f.h == null && f.v.g === g3 + 1; }) ? 126 : 103);
    TOP = ROW[0] + (SMALL ? 134 : 44); function droop(g) { var l = GEN - 1 - g; return SMALL ? Math.min(10, 4 + 4 * l) : [4, 16, 28][l] || (g ? 34 : 32); }
    var lo = 1e9, up1 = -1e9; A.forEach(function (p, i) { lo = Math.min(lo, x[i] - W0[i] / 2); up1 = Math.max(up1, x[i] + W0[i] / 2); }); var mid = (lo + up1) / 2, half = (up1 - lo) / 2;
    unit.forEach(function (u) { u.x -= mid; set(u); }); rows.forEach(function (r, g) { r.forEach(function (u) { var t = u.x / half, h = ROW[g] - droop(g) * t * t; u.m.forEach(function (k) { y[k] = -(h + (hi[k] ? STAG[g] : 0)); }); }); });
    HALF = (half + 14) / SU;

    // ---- households: partners and those of their children who live in the same town and have no partner or child there themselves
    var home = [], houses = [], towns = {}; function near2(a, b) { return !A[a].dead && !A[b].dead && where(a) === where(b); }
    A.forEach(function (p, k) { if (p.dead) return; if (p.partner != null && near2(k, p.partner)) home[k] = Math.min(k, p.partner); else if (kids[k].some(function (c) { return near2(c, k); })) home[k] = k; });
    A.forEach(function (p, k) { if (p.dead) return; if (home[k] == null) { var q = p.parents.filter(function (q) { return near2(q, k); })[0]; home[k] = q == null ? k : home[q]; } var h = houses.filter(function (h) { return h.id === home[k]; })[0]; if (!h) houses.push(h = { id: home[k], m: [], town: where(k) }); h.m.push(k); });
    houses.forEach(function (h) { h.m.sort(function (a, b) { return A[b].gen - A[a].gen || a - b; }); h.x = mean(h.m.map(function (k) { return x[k]; })); if (!h.town) return; var m = TOWN[h.town], t = towns[h.town] = towns[h.town] || { n: h.town, x: m[0] - AX, z: m[1] - AZ, h: [] }; t.h.push(h); });
    houses.forEach(function (h) { if (h.id === home[0]) MID = h.x / SU; });
    // depth: that of the town; several households of one town stand one behind the other, and each faces outwards, so that it can also be read from its own side
    Object.keys(towns).forEach(function (n) { var t = towns[n]; t.h.sort(function (a, b) { return Math.abs(b.x) - Math.abs(a.x); }).forEach(function (h, i) { h.z = t.z * .8 + (i - (t.h.length - 1) / 2) * 44; }); });
    houses.filter(function (h) { return h.z == null; }).sort(function (a, b) { return a.x - b.x; }).forEach(function (h, i) { h.z = i % 2 ? 36 : -36; }); // whose town is not known: by turns a little in front and behind
    houses.forEach(function (h) { h.m.forEach(function (k) { z[k] = h.z - (x[k] - h.x) / SU * .55 * (h.x < 0 ? -1 : 1); }); }); by.forEach(function (h, g) { z[g] = z[h] + 14; });
    for (var g4 = 1; g4 < GEN; g4++) A.forEach(function (p, k) { if (!p.dead || p.gen !== g4) return; var c = kids[k].filter(function (q) { return z[q] != null; }), v = c.length ? mean(c.map(function (q) { return z[q]; })) * .6 : p.partner != null && z[p.partner] != null ? z[p.partner] : 0; z[k] = v; });
    unit.forEach(function (u) { if (u.m.length < 2 || !A[u.m[0]].dead && !A[u.m[1]].dead) return; var v = mean(u.m.map(function (k) { return z[k]; })), d = u.w / SU * .22 * (u.x < 0 ? 1 : -1); z[u.m[0]] = v - d; z[u.m[1]] = v + d; });

    // from the flat picture into space
    var V0 = whole(), EY = V0.y + Math.sin(V0.pitch) * V0.dist, EZ = Math.cos(V0.pitch) * V0.dist;
    function at3(q, depth) { var t = (EZ - depth) / EZ; return [q[0] / SU * t, EY + (-q[1] / SU - EY) * t, depth]; }
    function shrink(depth) { return (EZ - depth) / EZ; }

    // ---- the wood
    function bez(a, b, c, d, n) { var o = []; for (var i = 0; i <= n; i++) { var t = i / n, u = 1 - t; o.push([u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]]); } return o; }
    function side(i) { return W0[i] / 2 + 6; } var J = [], jz = [], feet = [], dots = [];
    function fine(p) { var o = []; p.forEach(function (b, i) { if (!i) { o.push(b); return; } var a = p[i - 1], z0 = p[Math.max(0, i - 2)], c = p[Math.min(p.length - 1, i + 1)]; o.push([0, 1, 2].map(function (j) { return (9 * (a[j] + b[j]) - z0[j] - c[j]) / 16; }), b); }); return o; }
    // one piece of wood: q = points of the flat picture, za and zb = depth at its ends, w0 and w1 = its width there (u). It is only noted here and built when all are known
    function limb(q, za, zb, w0, w1, info, collar) {
      var S = bits.length * 37 + 9000, l = { q: q, z: [za, zb], w: w1, w0: w0, info: info, collar: collar || 0, on: null, S: S, s: [0], x: [], dark: [], off: q.map(function () { return 0; }) }; q.forEach(function (v, i) { if (i) l.s.push(l.s[i - 1] + Math.hypot(v[0] - q[i - 1][0], v[1] - q[i - 1][1])); });
      l.deep = function (i) { var t = i / (q.length - 1); return za + (zb - za) * ease(0, 1, t) + Math.sin(t * Math.PI) * 5 * wob(t * 3, S) + l.off[i]; }; dots.push(l); info.n = bits.length; bits.push(info); return l;
    }
    function wood(u) { // the wood that arrives at the joint of u: its width, and whether it comes from below (1) or from the sides (0)
      var m = u.m; if (by[m[0]] != null) return [4.2, 0]; if (!m.some(above)) return [Math.max(4, bough(m[0]) * .92), feet.some(function (f) { return f.u === u && f.k == null; }) || m.length < 2 ? 1 : 0];
      return [Math.max.apply(null, m.map(function (k) { return above(k) || feet.some(function (f) { return f.k === k; }) ? Math.max(4, bough(k) * .86) : 3; })), m.length < 2 ? 1 : 0];
    }
    function crossings() { // where two branches cross in the flat picture, the thinner one passes in front with a little distance, without leaves, and leaves a shadow on the other
      var long = dots.filter(function (l) { return l.info.trunk || l.info.stem || l.info.kid != null; }); long.forEach(function (a, i) { for (var j = 0; j < i; j++) { var b = long[j]; for (var m = 1; m < a.q.length; m++) for (var n = 1; n < b.q.length; n++) {
        var p = a.q[m - 1], q = a.q[m], r = b.q[n - 1], s = b.q[n]; if (Math.max(p[0], q[0]) < Math.min(r[0], s[0]) || Math.min(p[0], q[0]) > Math.max(r[0], s[0]) || Math.max(p[1], q[1]) < Math.min(r[1], s[1]) || Math.min(p[1], q[1]) > Math.max(r[1], s[1])) continue;
        var dx = q[0] - p[0], dy = q[1] - p[1], ex = s[0] - r[0], ey = s[1] - r[1], k = dx * ey - dy * ex; if (Math.abs(k) < 1e-6) continue; var t = ((r[0] - p[0]) * ey - (r[1] - p[1]) * ex) / k, u = ((r[0] - p[0]) * dy - (r[1] - p[1]) * dx) / k; if (t < 0 || t > 1 || u < 0 || u > 1) continue;
        var sa = a.s[m - 1] + t * (a.s[m] - a.s[m - 1]), sb = b.s[n - 1] + u * (b.s[n] - b.s[n - 1]), end = 24; if (Math.min(sa, sb, a.s[a.s.length - 1] - sa, b.s[b.s.length - 1] - sb) < end) continue; // they only meet at a joint
        var f = a.w <= b.w ? [a, sa, m, b, sb, n] : [b, sb, n, a, sa, m], gap = (f[0].w + f[3].w) / 2 / SU + 12, more = Math.max(0, gap - (f[0].deep(f[2]) - f[3].deep(f[5]))); f[0].s.forEach(function (v, c) { f[0].off[c] += more * Math.exp(-Math.pow((v - f[1]) / 62, 2)) * ease(0, 24, Math.min(v, f[0].s[f[0].s.length - 1] - v)); });
        f[0].x.push(f[1]); f[3].x.push(f[4]); f[3].dark.push([f[4], f[0].w]);
      } } });
    }
    function build(l) {
      var p = l.q.map(function (v, i) { return at3(v, l.deep(i)); }), r0 = l.w0 / 2 / SU, r1 = l.w / 2 / SU, fat = r0 > 2.6, L = l.s[l.s.length - 1], on = 0, r2 = r0;
      if (l.on) { var c = Math.abs(l.q[2][l.on[1]] - l.q[0][l.on[1]]) / (Math.hypot(l.q[2][0] - l.q[0][0], l.q[2][1] - l.q[0][1]) || 1); on = ease(.35, .8, c); r2 = Math.min(r0, l.on[0] / 2 / SU * 1.05); } // on = 1: it goes on in the direction of the wood before it, then it begins as wide as that; 0: it stands on it, with a collar
      var rad = function (t) { var r = r0 + (r1 - r0) * Math.pow(t, .7); return (r + (r2 - r) * on * (1 - ease(0, 20 + l.w0 * 1.6, t * L))) * (1 + l.collar * (1 - on) * Math.exp(-t * 9)); };
      woods.push({ n: l.info.n, p: p, r: p.map(function (_, i) { return rad(i / (p.length - 1)); }) });
      var pp = fat ? fine(p) : p, n = pp.length - 1, R = pp.map(function (_, i) { return rad(i / n); }), T = pp.map(function (_, i) { return i / n; }), DOME = [[.45, .89], [.8, .6], [.97, .26], [1, .03]];
      [0, n].forEach(function (e) { var o = pp[e], v = norm(sub(o, pp[e ? e - 1 : 1])), r = R[e]; e = e ? 1 : 0; l.cap = l.cap || []; l.cap[e] = DOME.map(function (c) { return [[0, 1, 2].map(function (j) { return o[j] + v[j] * r * c[0]; }), r * c[1]]; }); }); // round ends
      l.cap[0].forEach(function (c) { pp = [c[0]].concat(pp); R.unshift(c[1]); T.unshift(0); }); l.cap[1].forEach(function (c) { pp = pp.concat([c[0]]); R.push(c[1]); T.push(1); }); n = pp.length - 1;
      tube(pp, function (t) { return R[Math.round(t * n)]; }, function (_, t) { t = T[Math.round(t * n)]; var c = 1; l.dark.forEach(function (d) { c *= 1 - .42 * Math.exp(-Math.pow((t * L - d[0]) / (d[1] * 1.1 + 2), 2)); }); return c > .995 ? BARK : BARK.map(function (v) { return v * c; }); }, wid(l.info.n), r0 > 6 ? 12 : fat ? 8 : 5, fat ? gnarl(l.S, .5, .02, 0) : { k: .6 });
    }
    function knot(q, d, w) { var r = w / 2 / SU, c = at3(q, d); bits.push({ knot: 1 }); tube([-1, -.7, 0, .7, 1].map(function (v) { return [c[0], c[1] - v * r, c[2]]; }), function (t) { return [.03, .71, 1, .71, .03][Math.round(t * 4)] * r; }, function () { return BARK; }, wid(bits.length - 1), 10, { k: .5 }); return bits.length - 1; }
    bits.push({ bole: 1 }); for (var b0 = bole0; b0 < bole0 + ys.length * 36; b0++) I[b0] = wid(0);
    unit.forEach(function (u) { // where the children's branches begin
      var m = u.m; J[u.id] = m.length > 1 ? [u.x, (y[m[0]] + y[m[1]]) / 2 - 13] : [jx(u), y[m[0]] - (by[m[0]] == null ? 12 : 21)];
      jz[u.id] = mean(m.concat(by[m[0]] == null ? [] : by[m[0]]).map(function (k) { return z[k]; })); u.kids = heirs(u).length;
    });
    function start(k) { var q = A[k].parents, u = nest(k); if (q.length > 1 || u.m.length < 2) return J[u.id].concat(jz[u.id]); return [x[q[0]] + (q[0] === u.m[0] ? -1 : 1) * 5, y[q[0]] - 8, z[q[0]]]; } // child of only one of the two
    function arch(p, k, s) { return bez(p, [p[0], p[1] - (p[1] - y[k]) * .75], [x[k] + s * side(k) * .7, y[k] - 5], [x[k], y[k] - 3], 7).slice(1); }
    function rise(a, b, n) { var dx = b[0] - a[0], dy = b[1] - a[1], f = ease(8, 40, Math.abs(dx)); return bez(a, [a[0] + dx * (.1 + .7 * f + .14 * ease(90, 200, Math.abs(dx))), a[1] + dy * (.5 - .5 * f) + 5 * ease(60, 140, Math.abs(dx))], [b[0], b[1] - dy * (.5 + .5 * f)], b, n); } // first outward, then up
    function spur(j, k) { return bez(j, [j[0] + (x[k] - j[0]) * .35, j[1] - 5], [x[k] - (x[k] - j[0]) * .3, y[k] - 7], [x[k], y[k] - 1], 6); }
    function hop(k, j) { return bez([x[k], y[k] - 3], [x[k] + (j[0] - x[k]) * .4, y[k] - 3], [j[0] - (j[0] - x[k]) * .3, j[1] + 3], j, 5); }
    unit.forEach(function (u) { if (by[u.m[0]] != null) return; if (!u.m.some(above)) feet.push({ u: u, k: null }); else u.m.forEach(function (k) { if (!above(k) && A[k].roots.length) feet.push({ u: u, k: k }); }); });
    feet.forEach(function (f) { f.x = f.k == null ? J[f.u.id][0] : x[f.k]; }); feet.sort(function (a, b) { return a.x - b.x; });
    feet.forEach(function (f, i) { // out of the trunk
      var t = feet.length > 1 ? i / (feet.length - 1) * 2 - 1 : 0, u = f.u, w = bough(f.k == null ? u.m[0] : f.k), a = [t * 7, -(44 + 46 * (1 - Math.abs(t)))], end = J[u.id], tail = null, s, dx, dy, F, ze = jz[u.id];
      if (f.k != null) { s = f.k === u.m[0] ? -1 : 1; end = [x[f.k] + s * (side(f.k) + w * .7 + 3), y[f.k] + 26]; tail = arch(end, f.k, s); ze = z[f.k]; }
      dx = end[0] - a[0]; dy = end[1] - a[1]; F = ease(10, 130, Math.abs(dx)); // first along the ground, then in one wide curve up between the names
      var up = 1 - Math.abs(t); limb((up > .4 ? [[a[0], a[1] + 30 * up]] : []).concat(bez(a, [a[0] + dx * (.1 + .56 * F) * (1 - .45 * up), a[1] + dy * (.34 - .16 * F) - 6 * F - 4 * up], [end[0] + dx * .015, a[1] + dy * (.55 - .41 * F)], end, 26), tail || []), 0, ze, 21 + w * .85 - 3 * up, Math.max(4, w * .92), { trunk: u.m, to: f.k }, .15);
      if (tail) limb(hop(f.k, J[u.id]), z[f.k], jz[u.id], Math.max(4, w * .9), Math.max(4, w * .85), { tail: f.k, at: u.id });
    });
    function bare(k) { var u = unit[of[k]]; return u.m.length < 2 && kids[k].length > 0 && kids[k].every(function (c) { return nest(c) !== u; }); } // no partner, and the branch of the children begins beside: the own branch ends at the fruit
    function foot(k) { return [footx(k), y[k] + PH + (A[k].gen === 0 ? LH * .3 : -10)]; } // where a branch turns up beside the name
    function under(k, end) { var m = [x[k], y[k] + PH + LH + 24]; return [m].concat(bez(m, [m[0] + (end[0] - m[0]) * .3, m[1] - 7], [end[0], m[1] - 2], end, 8).slice(1)); } // on a phone: up under the name and round it
    function leap(p, k) { return bez(p, [p[0], y[k] - 30], [x[k] - (x[k] - p[0]) * .2, y[k] - 36], [x[k], y[k] - 3], 14).slice(1); } // over the head of the one between
    fams.forEach(function (f) { // the common stem of brothers and sisters, and the one point where it parts
      var l = f.m, a = start(l[0]), w = Math.sqrt(l.reduce(function (s, k) { return s + Math.pow(kids[k].length ? bough(k) : 5.4, 2); }, 0)) * 1.06, ends = l.map(foot), n = l.length, q, zc = mean(l.map(function (k) { return z[k]; })), low = l.filter(function (k) { return k !== f.h; });
      if (f.h == null) { var c = function (v) { return Math.max(-30, Math.min(30, v - a[0])); }; f.p = [a[0] + c(middle(f)), Math.max(a[1] - 24, Math.min(a[1] - 9, Math.max.apply(null, l.map(function (k) { return y[k] + PH + LH + (hi[k] ? STAG[A[k].gen] : 0) + bough(k) * .55 + (SMALL ? 9 : 1); }))))]; f.z = a[2] + (zc - a[2]) * .2; q = bez(a, [a[0], a[1] - 7], [f.p[0] - (f.p[0] - a[0]) * .3, f.p[1] + 8], f.p, 6); }
      else { var fat = l.slice().sort(function (b, c) { return bough(c) - bough(b); })[0]; f.p = f.h < 0 ? [n > 2 || bough(l[0]) === bough(l[1]) ? (ends[f.i][0] + ends[f.i + 1][0]) / 2 : foot(fat)[0], (ends[f.i][1] + ends[f.i + 1][1]) / 2] : [x[f.h], mean(low.map(function (k) { return y[k]; })) + PH - 10]; f.z = zc; q = rise(a, f.p, 16); }
      limb(q, a[2], f.z, w * 1.08, w * .94, { stem: l }, .4).on = wood(nest(l[0])); bits[knot(f.p, f.z, w * 1.04)].stem = l; l.forEach(function (k) { f[k] = 1; });
    });
    A.forEach(function (p, k) { // from the parents, or from where the common stem parts
      if (!above(k)) return; var u = unit[of[k]], f = fams.filter(function (f) { return f[k]; })[0], a = f ? f.p.concat(f.z) : start(k), w = bough(k), two = u.m.length > 1, more = kids[k].length, end = foot(k), pts, j = J[u.id], over = f && f.h < 0 && (f.m.indexOf(k) < f.i || f.m.indexOf(k) > f.i + 1), near = two && more && !over && by.indexOf(k) < 0 && (j[0] - x[k]) * way[k] > 0; // near: it comes up on the side of the joint and goes straight there, the fruit hangs on a spur
      if (f && f.h != null && k !== f.h) end = a.slice(0, 2);
      if (f && f.h != null) pts = k === f.h ? [end = a.slice(0, 2)].concat(under(k, foot(k))) : [end]; else if (hi[k]) { var m1 = [x[k], y[k] + PH + LH + 24]; m1[1] += (a[1] - m1[1]) * .7; pts = rise(a, m1, 10).concat([[x[k], (m1[1] + y[k] + PH + LH + 24) / 2]], under(k, end)); } else pts = rise(a, end, 16);
      end = pts[pts.length - 1]; if (two || !more || bare(k)) limb(pts.concat(over ? leap(end, k) : near ? bez(end, [end[0], end[1] - (end[1] - j[1]) * .6], [j[0] - (j[0] - end[0]) * .3, j[1] + 12], j, 7).slice(1) : arch(end, k, way[k])), a[2], near ? jz[u.id] : z[k], more ? w * 1.15 : 5.6, more ? w * .9 : 2.8, { kid: k }, f ? .25 : .5).on = f ? null : wood(nest(k)); else limb(pts, a[2], z[k], w * 1.15, w * .95, { kid: k }, f ? .25 : .5).on = f ? null : wood(nest(k));
      if (near) limb(spur(j, k), jz[u.id], z[k], 5, 3, { kid: k }, .3); else if (two) limb(hop(k, j), z[k], jz[u.id], more ? w * .9 : 3.4, more ? w * .86 : 3, { tail: k, at: u.id }); else if (more && !bare(k)) limb(bez(end, [end[0], end[1] - 14], [j[0], j[1] + 14], j, 5), z[k], jz[u.id], w * .95, w * .86, { tail: k, at: u.id });
    });
    unit.forEach(function (u) { // short spurs for those who do not hang on a branch of their own
      var j = J[u.id]; u.m.forEach(function (k) { if (u.m.length > 1 ? above(k) || feet.some(function (f) { return f.k === k; }) : above(k) && (!kids[k].length || bare(k))) return; limb(spur(j, k), jz[u.id], z[k], 5, 3, { spur: k, at: u.id }, .3); });
      if (by[u.m[0]] != null) { var h = by[u.m[0]], dx = j[0] - x[h]; limb(bez([x[h], y[h] - 4], [x[h] + dx * .22, y[h] - 27], [j[0] - dx * .3, j[1] - 8], j, 10), z[h], jz[u.id], 5.4, 4.2, { tail: h, at: u.id }); } // from above h over their own branch
      if (u.kids) { var b = bits[knot(j, jz[u.id], (by[u.m[0]] == null ? Math.max.apply(null, u.m.map(bough)) : 5.6) * 1.12)]; b.at = u.id; b.who = by[u.m[0]] == null ? u.m : u.m.concat(by[u.m[0]]); }
    });

    crossings(); dots.forEach(build);

    // ---- the fruit, and a dry leaf for everybody who is no longer living
    A.forEach(function (p, k) {
      var f = shrink(z[k]), t = at3([x[k], y[k] - 1], z[k]); tip[k] = at3([x[k], y[k] + PH], z[k]);
      if (p.dead) { dry(t, f, k); pos[NP + k] = at3([x[k], y[k] + PH * .55], z[k]); return; }
      var b = at3([x[k], y[k] + 9], z[k]); tube([t, [(t[0] + b[0]) / 2 + .5, (t[1] + b[1]) / 2, t[2]], [b[0], b[1] - 1.5, b[2]]], function () { return .75 * f; }, function () { return STEM; }, NP + k, 5); fruit(b[0], b[1] + (APPLE ? 1.4 * f : 0), b[2], (APPLE ? .88 : .8) * f, k, NP + k); if (APPLE) blade([(t[0] + b[0]) / 2 + .4 * f, (t[1] + b[1]) / 2 + .6 * f, t[2]], f, k); pos[NP + k] = at3([x[k], y[k] + PH * .6], z[k]);
    });
    function blade(o, f, k) { // the small leaf at the stalk of an apple
      var s = rnd(k + 60) < .5 ? -1 : 1, a = s * (.35 + .3 * rnd(k + 61)), v = [Math.cos(a) * s, Math.abs(Math.sin(a)), .35], l = norm(v), sd = norm(cross(l, [0, .35, 1])), nn = norm(cross(sd, l)); if (nn[2] < 0) nn = [-nn[0], -nn[1], -nn[2]]; bits.push({ blade: k }); var id = wid(bits.length - 1), b = n0, L = 8.2 * f, c0 = LEAVES[2 + (rnd(k + 62) < .5 ? 1 : 0)];
      [[0, 0], [.32, .2], [.32, -.2], [.66, .17], [.66, -.17], [1, 0], [.45, 0]].forEach(function (w) { var h = Math.abs(w[1]) * L * .4; V.push(o[0] + l[0] * L * w[0] + sd[0] * L * w[1] + nn[0] * h, o[1] + l[1] * L * w[0] + sd[1] * L * w[1] + nn[1] * h, o[2] + l[2] * L * w[0] + sd[2] * L * w[1] + nn[2] * h); N.push(nn[0], nn[1] + .3, nn[2]); var c = w[1] ? c0 : mix3(c0, [.13, .25, .13], .3); C.push(c[0], c[1], c[2]); B.push(0, 0, 0, 0); I.push(id); n0++; });
      F.push(b, b + 1, b + 6, b, b + 6, b + 2, b + 1, b + 3, b + 6, b + 6, b + 4, b + 2, b + 3, b + 5, b + 6, b + 6, b + 5, b + 4);
    }
    function dry(t, f, k) { // hangs down from its stalk, a little turned
      var a = (k % 2 ? 1 : -1) * .16, d = [Math.sin(a), -Math.cos(a), 0], s = [Math.cos(a), Math.sin(a), (k % 2 ? .3 : -.3)], L = 23 * f * PH / 41, st = 4 * f, o = [t[0] + d[0] * st, t[1] + d[1] * st, t[2]]; tube([t, o], function () { return .6 * f; }, function () { return DRYD; }, NP + k, 5);
      var out = [[0, 0], [.14, .13], [.36, .235], [.62, .19], [.84, .08], [1, 0]]; [1, -1].forEach(function (e) {
        var b = n0, n = norm([e * .45 * s[0], .25, .85]); out.forEach(function (v) { [0, 1].forEach(function (m) { var h = m * e * v[1] * L; V.push(o[0] + d[0] * L * v[0] + s[0] * h, o[1] + d[1] * L * v[0] + s[1] * h, o[2] + s[2] * h - m * v[1] * L * .35); N.push(n[0], n[1], n[2]); var c = mix3(DRY, DRYD, m * .45 + (e > 0 ? 0 : .25)); C.push(c[0], c[1], c[2]); B.push(0, 0, 0, 0); I.push(NP + k); n0++; }); });
        for (var i = 0; i < out.length - 1; i++) F.push(b + i * 2, b + i * 2 + 1, b + i * 2 + 2, b + i * 2 + 1, b + i * 2 + 3, b + i * 2 + 2);
      });
    }

    // ---- leaves: a few along the branches, more round the ends of the twigs, always a little behind and never in front of a pear or a name
    var boxes = []; A.forEach(function (p, k) { boxes.push([x[k] - FR.bx, y[k] + 9, x[k] + FR.bx, y[k] + PH], [x[k] - W0[k] / 2, y[k] + PH + 3, x[k] + W0[k] / 2, y[k] + PH + LH + (p.dead ? 16 : 3)]); });
    function free(a, b, m) { return !boxes.some(function (q) { return Math.max(a[0], b[0]) > q[0] - m && Math.min(a[0], b[0]) < q[2] + m && Math.max(a[1], b[1]) > q[1] - m && Math.min(a[1], b[1]) < q[3] + m; }); }
    var OUT = [[0, 0], [.3, .21], [.62, .22], [1, 0]];
    function sprout(q, d, a, L, s, n) { // a leaf that grows at q (flat picture) in the direction a, a little folded along its rib; false: no room for it
      var e = [q[0] + Math.cos(a) * L, q[1] + Math.sin(a) * L]; if (!free(q, e, 4) || e[1] > -64) return false; var o = at3(q, d - 1), v = sub(at3(e, d - 5 - 9 * rnd(s)), o), l = Math.hypot(v[0], v[1], v[2]), dir = norm(v), sd = norm(cross(dir, [rnd(s + .2) * .9 - .45, rnd(s + .3) * .9 - .45, 1])), nn = norm(cross(sd, dir)); if (nn[2] < 0) nn = [-nn[0], -nn[1], -nn[2]];
      var tone = Math.max(0, Math.min(4, Math.floor((-q[1] / TOP) * 2.2 + rnd(s + .5) * 2.4))), b = n0, col = LEAVES[tone]; OUT.forEach(function (w, i) { (w[1] ? [-1, 0, 1] : [0]).forEach(function (m) { var h = m * w[1] * l, c = mix3(col, [.13, .25, .13], m ? 0 : .3); V.push(o[0] + dir[0] * l * w[0] + sd[0] * h + nn[0] * Math.abs(h) * .4, o[1] + dir[1] * l * w[0] + sd[1] * h + nn[1] * Math.abs(h) * .4, o[2] + dir[2] * l * w[0] + sd[2] * h + nn[2] * Math.abs(h) * .4); var u = norm([nn[0] * .7 - sd[0] * m * .4, nn[1] * .6 - sd[1] * m * .4 + .45, nn[2] - sd[2] * m * .4]); N.push(u[0], u[1], u[2]); C.push(c[0], c[1], c[2]); B.push(0, 0, 0, 0); I.push(wid(n)); n0++; }); });
      F.push(b, b + 1, b + 2, b, b + 2, b + 3, b + 1, b + 2, b + 4, b + 2, b + 5, b + 4, b + 2, b + 3, b + 5, b + 3, b + 6, b + 5, b + 4, b + 5, b + 7, b + 5, b + 6, b + 7);
      return true;
    }
    function sprig(q, d, a, L, s, n) { // a short twig with leaves on both sides
      var e = [q[0] + Math.cos(a) * L, q[1] + Math.sin(a) * L]; if (!free(q, e, 6) || e[1] > -64 || e[1] < 12 - TOP) return; tube([at3(q, d), at3([(q[0] + e[0]) / 2 + Math.cos(a + 1.57) * L * .08, (q[1] + e[1]) / 2 + Math.sin(a + 1.57) * L * .08], d - 3), at3(e, d - 6)], function (t) { return 1.1 - .75 * t; }, function () { return BARK; }, wid(n), 4, { k: .5 });
      for (var t = .3, m = 1, c = 0; t < 1; t += .2, m = -m, c++) sprout([q[0] + (e[0] - q[0]) * t, q[1] + (e[1] - q[1]) * t], d - 5 * t, a + m * (.75 + .3 * rnd(s + c)), 13 + 6 * rnd(s + c + .4), s + c * 3.1, n); sprout(e, d - 6, a + rnd(s) * .4 - .2, 17, s + 21, n);
    }
    dots.forEach(function (l, i) {
      bits.push({ leaf: l.info.n }); var own = bits.length - 1, end = l.info.kid != null && !kids[l.info.kid].length, len = 0, s = i * 91 + 40000, last = l.q.length - 1, run = 0;
      l.q.forEach(function (q, j) {
        if (!j || l.x.some(function (v) { return Math.abs(l.s[j] - v) < 58; })) return; var p = l.q[j - 1], h = Math.hypot(q[0] - p[0], q[1] - p[1]), a = Math.atan2(q[1] - p[1], q[0] - p[0]), d = l.deep(j); len += h; run += h;
        if (end && j > last - 8) { [0, .5].forEach(function (f, g) { var o = Math.sin(a - 1.57) < 0 ? -1 : 1; [o, o, -o].forEach(function (e, m) { if (rnd(s + j * 9 + m + g * 40) < (m > 1 ? .7 : .12)) return; sprout([p[0] + h * f * Math.cos(a), p[1] + h * f * Math.sin(a)], d - m * 2, a + e * (.35 + 1.2 * rnd(s + j * 5 + m + g * 7)), 13 + 9 * rnd(s + j * 3 + m + g * 11), s + j * 11 + m + g * 60, own); }); }); return; }
        if (len < (l.info.trunk ? 26 : 15) || l.info.trunk && j < 8 || l.info.tail != null || l.info.stem && l.s[last] < 50) return; len = 0;
        [1, -1].forEach(function (e, m) { var r = rnd(s + j * 7 + m), at = [q[0] + Math.cos(a + e * 1.57) * l.w * .35, q[1] + Math.sin(a + e * 1.57) * l.w * .35]; if (r < .3) return; if (r > .62) sprig(at, d, a + e * (.75 + .4 * rnd(s + j * 5 + m)), 20 + 16 * rnd(s + j * 3 + m), s + j * 11 + m, own); else sprout(at, d, a + e * (.7 + .5 * rnd(s + j * 5 + m)), 14 + 6 * rnd(s + j * 3 + m), s + j * 11 + m, own); });
      });
    });

    // ---- the towns on the map
    Object.keys(towns).forEach(function (n) {
      var t = towns[n]; tube([[t.x, -.6, t.z], [t.x, .9, t.z], [t.x, 1.6, t.z]], function (v) { return [3.4, 3, .2][Math.round(v * 2)]; }, function () { return PEAR; }, -1, 16); marks.push({ n: n, p: [t.x, 1, t.z], who: t.h.map(function (h) { return h.m; }) });
      t.h.forEach(function (h) { // the plumb line: from between the partners, or from under the one who hangs lowest
        var a = h.m[0], b = h.m[1] != null && A[h.m[1]].gen === A[a].gen && A[a].partner === h.m[1] ? h.m[1] : null, top = b == null ? [x[a], y[a] + PH + LH + 5] : [(x[a] + x[b]) / 2, Math.max(y[a], y[b]) + 12], d = b == null ? z[a] : (z[a] + z[b]) / 2, p = at3(top, d), l = [], q = [t.x, 1, t.z];
        homes.push({ m: h.m, p: p, q: q, x: q[0] - p[0], l: l });
      });
    });
    [1, -1].forEach(function (e) { // a line that has further to go turns lower, so that it passes under the others and none runs along another
      homes.filter(function (h) { return (h.x < 0 ? -1 : 1) === e; }).sort(function (a, b) { return Math.abs(a.x) - Math.abs(b.x); }).forEach(function (h, i, all) {
        var p = h.p, q = h.q, ym = Math.min(100 - 62 * i / Math.max(1, all.length - 1), p[1] * .7), c = [[p[0], ym, p[2]], [p[0], ym * .62, p[2]], [p[0] + (q[0] - p[0]) * .2, ym * .62, p[2] + (q[2] - p[2]) * .2], q];
        for (var i1 = 0; i1 <= 10; i1++) h.l.push([p[0], p[1] + (ym - p[1]) * i1 / 10, p[2]]); for (i1 = 1; i1 <= 20; i1++) { var s = i1 / 20, u = 1 - s; h.l.push([0, 1, 2].map(function (k) { return u * u * u * c[0][k] + 3 * u * u * s * c[1][k] + 3 * u * s * s * c[2][k] + s * s * s * c[3][k]; })); }
      });
    });
  })();

  hung.forEach(bare0);

  // ---- shaders
  var HEAD = "precision highp float;uniform vec3 uCam,uTgt;uniform vec2 uRes;uniform float uTan,uK,uPitch,uYaw,uDist,uFront;" +
    "vec3 lay(float e,float w){vec3 c=vec3(.169,.125,.098);" + [[58, "#47301F"], [126, "#6B4326"], [204, "#575040"], [281, "#37424A"], [354, "#232B31"]].map(function (l, i) { return "c=mix(c,vec3(" + hex(l[1]).map(function (v) { return v.toFixed(3); }) + "),smoothstep(-.6,.6,e-" + l[0] + ".-3.*sin(w*.021+" + (i * 2.2).toFixed(1) + ")-1.4*sin(w*.063+" + i + ".)));"; }).join("") + "return c;}" +
    "vec3 bgd(vec2 f,float lo){vec2 p=f/uRes*2.-1.;vec3 d0=normalize(uTgt-uCam),r=normalize(cross(d0,vec3(0,1,0))),u=cross(r,d0);vec3 d=normalize(d0+r*p.x*uTan*uRes.x/uRes.y+u*p.y*uTan);" +
    "vec3 h=normalize(vec3(uTgt.x-uCam.x,0.,uTgt.z-uCam.z));float t=dot(uTgt-uCam,h)/max(dot(d,h),.03);vec3 q=uCam+d*t;float e=max(-q.y/uK,lo),w=dot(q-uTgt,r)+uYaw*260.;" +
    "vec3 c=lay(e,w);c=mix(c,vec3(.247,.431,.22),(1.-smoothstep(1.2,2.,e)));c=mix(c,vec3(.863,.918,.941),1.-smoothstep(-.2,.2,e));" +
    "float m=smoothstep(.42,.95,uPitch);return mix(c,vec3(.150,.120,.098)*(1.15-.35*dot(p,p)),m);}vec3 bg(vec2 f){return bgd(f,-1e4);}"; // bgd: the same picture, but never higher than the depth lo
  function prog(vs, fs) {
    var p = gl.createProgram(); [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, HEAD + fs]].forEach(function (s) { var o = gl.createShader(s[0]); gl.shaderSource(o, s[1]); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); });
    gl.linkProgram(p); var c = {}; return { p: p, u: function (n) { return c[n] || (c[n] = gl.getUniformLocation(p, n)); }, a: function (n) { return gl.getAttribLocation(p, n); } };
  }
  var FOG = "float f=smoothstep(uDist*.92,uDist*1.75,length(vP-uCam))*.72;";
  var pBg = prog("attribute vec2 a;void main(){gl_Position=vec4(a,.9999,1.);}", "void main(){gl_FragColor=vec4(bg(gl_FragCoord.xy),1.);}");
  var pMesh = prog("attribute vec3 aP,aN,aC;attribute vec4 aB;attribute float aH;uniform mat4 uVP;varying vec3 vP,vN,vC;varying vec4 vB;varying float vH;void main(){vP=aP;vN=aN;vC=aC;vB=aB;vH=aH;gl_Position=uVP*vec4(aP,1.);}",
    "uniform vec3 uL;uniform float uAny,uThru,uFar;uniform vec2 uRear,uVeil;varying vec3 vP,vN,vC;varying vec4 vB;varying float vH;" +
    "float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}" +
    "float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 o=vec2(0.,1.);return mix(mix(mix(h3(i),h3(i+o.yxx),f.x),mix(h3(i+o.xyx),h3(i+o.yyx),f.x),f.y),mix(mix(h3(i+o.xxy),h3(i+o.yxy),f.x),mix(h3(i+o.xyy),h3(i+o.yyy),f.x),f.y),f.z);}" +
    "vec3 sun(vec3 c,float k){return mix(c,c*vec3(1.30,1.25,1.14)+vec3(.085,.070,.042),k);}" + // the branches and roots of the chosen person: the same bark, as if the sun fell on it
    "void main(){float al=uThru*(1.-max(uVeil.x*smoothstep(10.,48.,vP.y),uVeil.y));if(al<.02||vP.y<uFront||uThru<1.&&(vH>1.5||vP.y>-6.))discard;vec3 n=normalize(vN);float l=.56+.5*max(dot(n,uL),0.)+.12*n.y;vec3 c=vC*l;" +
    // bark: long streaks that follow the twist of the root; they fade out where they would be finer than a pixel
    "if(vB.w>0.){float px=length(vP-uCam)*2.*uTan/uRes.y;vec3 q=vec3(vB.xy*2.6+20.,vB.z*.05);float a=ns(q),b=ns(vec3(vB.xy*8.+40.,vB.z*.13));c*=1.+vB.w*((a-.5)*.34+(b-.5)*.3*clamp(1.3-px*1.6,0.,1.)-.17*smoothstep(.6,1.,1.-abs(2.*ns(vec3(vB.xy*5.+60.,vB.z*.045))-1.))*clamp(1.2-px*2.,0.,1.));}" + FOG + "if(uFar>.5&&vH>1.5||uFar>.5&&vH<-.5&&vP.y>9.)f=max(f,smoothstep(uRear.x,uRear.y,-dot(vP.xz,vec2(sin(uYaw),cos(uYaw))))*(1.-smoothstep(.5,.9,uPitch))*.8);if(uAny>.5&&vH>-.5){if(vH>1.5){if(vH<2.9)c=vB.w>0.?sun(c,clamp(3.-vH,0.,1.)):mix(c,vec3(" + FR.pick + ")*(.6+.5*l),.85);if(vH>2.95)f=max(f,.76);}else if(vH>.5){c=sun(c,1.);f*=.25;}else{float h=smoothstep(-40.,4.,vP.y),d=mix(.68,.52,h);c=mix(c,bgd(gl_FragCoord.xy,3.),d);f=max(f-d,0.)/(1.-d)*(1.-.85*h);}}gl_FragColor=vec4(mix(c,bg(gl_FragCoord.xy),f),al);}");
  var pFlat = prog("attribute vec3 aP;uniform mat4 uVP;uniform float uY;varying vec3 vP;void main(){vP=vec3(aP.x,aP.y+uY,aP.z);gl_Position=uVP*vec4(vP,1.);}", "uniform vec4 uC;varying vec3 vP;void main(){float f=smoothstep(uDist*.9,uDist*2.2,length(vP-uCam));gl_FragColor=vec4(uC.rgb,uC.a*(1.-f*.8));}");
  var pDot = prog("attribute vec3 aP,aC;attribute float aS,aH;uniform mat4 uVP;uniform float uPx;varying vec3 vC,vP;varying float vH;void main(){vP=aP;vC=aC;vH=aH;gl_Position=uVP*vec4(aP,1.);gl_PointSize=max(2.5,aS*uPx/gl_Position.w)*(1.+max(aH,0.)*.5);}",
    "uniform float uAny;varying vec3 vC,vP;varying float vH;void main(){if(vP.y<uFront)discard;vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;" + FOG + "if(uAny>.5&&vH>-.5)f=vH>.5?0.:max(f,.6);vec3 c=vH>.5?vec3(1.,.985,.92):vC*(1.12-.32*r);gl_FragColor=vec4(mix(c,bg(gl_FragCoord.xy),f),1.-smoothstep(.75,1.,r));}");
  function buf(d, t) { var b = gl.createBuffer(); gl.bindBuffer(t || gl.ARRAY_BUFFER, b); gl.bufferData(t || gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; }
  function attr(p, n, b, s) { var l = p.a(n); if (l < 0) return; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, 0, 0); }
  var bV = buf(new Float32Array(V)), bN = buf(new Float32Array(N)), bC = buf(new Float32Array(C)), bB = buf(new Float32Array(B)), F3 = [[], [], []], bI = (F.forEach(function (_, k) { if (k % 3) return; var i = I[F[k]] - NP, l = F3[i < 0 || !NA ? 0 : i === NA ? 1 : 2]; l.push(F[k], F[k + 1], F[k + 2]); }), buf(new Uint32Array(F3[0].concat(F3[1], F3[2])), gl.ELEMENT_ARRAY_BUFFER)), hiA = new Float32Array(n0), bH = buf(hiA), bLit = gl.createBuffer(), nLit = 0, bQ = buf(new Float32Array([-1, -1, 3, -1, -1, 3]));
  var land = [], edge = []; M.tris.forEach(function (t) { land.push(t[0] - AX, 0, t[1] - AZ); }); M.rings.forEach(function (r) { r.forEach(function (a, i) { var b = r[(i + 1) % r.length]; edge.push(a[0] - AX, 0, a[1] - AZ, b[0] - AX, 0, b[1] - AZ); }); });
  var bLand = buf(new Float32Array(land)), bEdge = buf(new Float32Array(edge));
  var dp = [], dc = [], ds = []; P.forEach(function (p, i) { dp.push.apply(dp, pos[i]); dc.push.apply(dc, p.L ? PEAR : [.97, .93, .82]); ds.push(p.L ? 9 : thick(p) * 2 + 2.1); });
  var bDP = buf(new Float32Array(dp)), bDC = buf(new Float32Array(dc)), bDS = buf(new Float32Array(ds)), hiD = new Float32Array(P.length), bDH = buf(hiD);

  // ---- camera: yaw round the trunk, pitch, distance, and the point it looks at
  var ages = []; for (var a9 = Math.floor((D.ground - 1) / 100) * 100; a9 > D.first; a9 -= 100) ages.push(a9);
  var W, H, dpr, FARTHEST = Y(D.first) - 20, cam = { yaw: -.5, pitch: .1, dist: 900, x: 0, y: 40, z: 0, v: 0 }, goal = {}, front = calm ? -1e9 : 6, sel = null, hover = null, turning = !calm && !NA, VP, eye;
  Object.keys(cam).forEach(function (k) { goal[k] = cam[k]; });
  function mul(a, b) { var o = new Float32Array(16); for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) for (var k = 0; k < 4; k++) o[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k]; return o; }
  // the crown is wide and not deep: seen from the side it comes nearer to the eye. So the eye steps back there, and what has gone round to the far side gets pale
  var D1 = 900, rear = [1e4, 2e4]; function reachOf(yaw) { var a = -1e9, b = 1e9, s = Math.sin(yaw), c = Math.cos(yaw); for (var k = NP; k < NP + NA; k++) { var d = pos[k][0] * s + pos[k][2] * c; a = Math.max(a, d); b = Math.min(b, d); } return [a, b]; }
  function needs(yaw) { var f = H / 2 / Math.tan(FOV / 2), t = (H / 2 - 64) / f, u = W > 860 ? (W / 2 - 40) / f : 1e9, y = whole().y, s = Math.sin(yaw), c = Math.cos(yaw), m = -1e9; for (var k = NP; k < NP + NA; k++) { var p = pos[k]; m = Math.max(m, p[0] * s + p[2] * c + Math.max((p[1] + 26 - y) / t, Math.abs(p[0] * c - p[2] * s) / u)); } return m; }
  function bulge(yaw, y) { return NA ? Math.max(0, needs(yaw) - needs(0)) * ease(-90, 60, y) : 0; }
  function setCam() {
    var c = cam, cp = Math.cos(c.pitch); D1 = c.dist + bulge(c.yaw, c.y) * (1 - ease(.5, 1.2, c.pitch)); if (NA) { var q = reachOf(c.yaw), r1 = ease(300, 560, q[0] - q[1]), s0 = -q[0] + 340 - 90 * r1; rear = [s0, s0 + 240]; }
    eye = [c.x + Math.sin(c.yaw) * cp * D1, c.y + Math.sin(c.pitch) * D1, c.z + Math.cos(c.yaw) * cp * D1];
    var f = norm(sub([c.x, c.y, c.z], eye)), r = norm(cross(f, [0, 1, 0])), u = cross(r, f), n = 5, z = 6000, t = 1 / Math.tan(FOV / 2), dot = function (a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; };
    VP = mul(new Float32Array([t * H / W, 0, 0, 0, 0, t, 0, 0, 0, 0, (z + n) / (n - z), -1, 0, 0, 2 * z * n / (n - z), 0]), new Float32Array([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -dot(r, eye), -dot(u, eye), dot(f, eye), 1]));
  }
  function proj(p) { var w = VP[3] * p[0] + VP[7] * p[1] + VP[11] * p[2] + VP[15]; if (w < 5) return null; return [((VP[0] * p[0] + VP[4] * p[1] + VP[8] * p[2] + VP[12]) / w + 1) / 2 * W, (1 - (VP[1] * p[0] + VP[5] * p[1] + VP[9] * p[2] + VP[13]) / w) / 2 * H, w]; }
  function common(p) { gl.useProgram(p.p); gl.uniform3f(p.u("uCam"), eye[0], eye[1], eye[2]); gl.uniform3f(p.u("uTgt"), cam.x, cam.y, cam.z); gl.uniform2f(p.u("uRes"), W * dpr, H * dpr); gl.uniform1f(p.u("uTan"), Math.tan(FOV / 2)); gl.uniform1f(p.u("uK"), K); gl.uniform1f(p.u("uPitch"), cam.pitch); gl.uniform1f(p.u("uYaw"), cam.yaw); gl.uniform1f(p.u("uDist"), D1); gl.uniform1f(p.u("uFront"), front); gl.uniformMatrix4fv(p.u("uVP"), false, VP); gl.uniform1f(p.u("uAny"), sel != null || hover != null ? 1 : 0); gl.uniform1f(p.u("uFar"), NA ? 1 : 0); gl.uniform2f(p.u("uRear"), rear[0], rear[1]); }
  // how far the crown has faded out: under the ground and in a story (cam.v) from the trunk upwards, seen from above altogether, because there the map and the lists count
  var deep = 24; function veils() { var up1 = ease(.45, .85, cam.pitch); return NA ? [Math.max(cam.v, ease(deep, deep - 80, cam.y)) * (1 - up1), up1] : [0, 0]; }
  function year() { return Math.max(D.first, Math.min(D.ground, Math.round(D.ground + Math.min(0, cam.y) / K))); }
  function draw() {
    setCam(); gl.viewport(0, 0, W * dpr, H * dpr); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); common(pBg); attr(pBg, "a", bQ, 2); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); common(pMesh); var ly = cam.yaw + .75, L = norm([Math.sin(ly) * .75, .72, Math.cos(ly) * .75]); gl.uniform3f(pMesh.u("uL"), L[0], L[1], L[2]); gl.uniform1f(pMesh.u("uThru"), 1);
    var veil = veils(), far = veil[0] + veil[1] > 0; function mesh(k, n, a, b) { gl.uniform2f(pMesh.u("uVeil"), a, b); gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_INT, k * 4); }
    function skins() { attr(pMesh, "aP", bV, 3); attr(pMesh, "aN", bN, 3); attr(pMesh, "aC", bC, 3); attr(pMesh, "aB", bB, 4); attr(pMesh, "aH", bH, 1); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bI); gl.uniform3f(pMesh.u("uL"), L[0], L[1], L[2]); gl.uniform1f(pMesh.u("uThru"), 1); }
    skins(); mesh(0, F3[0].length + (far ? 0 : F3[1].length + F3[2].length), 0, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    // under the ground the chosen line shines through the roots in front of it
    if (nLit) { gl.uniform2f(pMesh.u("uVeil"), 0, 0); gl.uniform1f(pMesh.u("uThru"), .55); gl.depthFunc(gl.GREATER); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bLit); gl.drawElements(gl.TRIANGLES, nLit, gl.UNSIGNED_INT, 0); gl.depthFunc(gl.LESS); }
    common(pDot); gl.uniform1f(pDot.u("uPx"), H * dpr / 2 / Math.tan(FOV / 2)); attr(pDot, "aP", bDP, 3); attr(pDot, "aC", bDC, 3); attr(pDot, "aS", bDS, 1); attr(pDot, "aH", bDH, 1); gl.drawArrays(gl.POINTS, 0, P.length);
    common(pFlat); var up = Math.max(0, Math.min(1, (cam.pitch - .3) / .7)), near = Math.max(0, 1 - Math.max(0, -cam.y - 40) / 160); function flat(b, mode, n, y, c) { attr(pFlat, "aP", b, 3); gl.uniform1f(pFlat.u("uY"), y); gl.uniform4f(pFlat.u("uC"), c[0], c[1], c[2], c[3]); gl.drawArrays(mode, 0, n); }
    flat(bLand, gl.TRIANGLES, land.length / 3, 0, [.29, .47, .24, (.08 + .5 * up) * (.25 + .75 * near)]); flat(bEdge, gl.LINES, edge.length / 3, 0, [.75, .86, .62, .8]);
    ages.forEach(function (y) { if (y < 1900 && front < Y(y)) flat(bEdge, gl.LINES, edge.length / 3, Y(y), [.95, .91, .82, .2]); });
    if (cam.y < -8) { flat(bLand, gl.TRIANGLES, land.length / 3, cam.y, [.95, .91, .82, .045]); flat(bEdge, gl.LINES, edge.length / 3, cam.y, [.95, .91, .82, .55]); }
    if (far) { // half transparent: first only the depth, so that every branch hides what is behind it, then the colour
      common(pMesh); skins(); var a1 = F3[0].length, a2 = a1 + F3[1].length, gone = Math.max(veil[0], veil[1]); function both() { mesh(a1, F3[1].length, veil[0], 0); if (gone < .98) mesh(a2, F3[2].length, 0, gone); }
      gl.depthMask(true); gl.colorMask(false, false, false, false); both(); gl.colorMask(true, true, true, true); gl.depthMask(false); gl.depthFunc(gl.LEQUAL); both(); gl.depthFunc(gl.LESS);
    }
    [pMesh, pDot, pFlat, pBg].forEach(function (p) { ["aP", "aN", "aC", "aB", "aH", "aS", "a"].forEach(function (n) { var l = p.a(n); if (l >= 0) gl.disableVertexAttribArray(l); }); });
    overlay();
  }
  var order = P.map(function (p, i) { return i; }).sort(function (a, b) { return (P[b].L ? 1e4 : 0) + P[b].w - (P[a].L ? 1e4 : 0) - P[a].w; }), hud = document.querySelector(".hud3"), slider = document.getElementById("yr");
  function overlay() {
    g2.setTransform(dpr, 0, 0, dpr, 0, 0); g2.clearRect(0, 0, W, H); g2.textBaseline = "middle"; g2.lineJoin = "round"; var used = [[0, 0, W, 62]].concat(rows), hi = sel != null ? sel : hover, path = hi != null ? lamp : null, y = year();
    if (!card.hidden) used.push(W < 861 && hi >= NP ? [0, card.getBoundingClientRect().top - 6, W, H] : [W - 380, 60, W, H]);
    function put(t, x, yy, s, bold, col, al, both) { g2.font = (bold ? "700 " : "400 ") + s + 'px "Clear Sans",sans-serif'; var w = g2.measureText(t).width; return [[x + 9, yy], [x - 9 - w, yy], [x - w / 2, yy + s + 4]].slice(0, both ? 3 : 1).some(function (p) { var b = [p[0] - 3, p[1] - s * .62, p[0] + w + 3, p[1] + s * .62]; if (b[0] < 4 || b[2] > W - 4 || b[3] > H || used.some(function (u) { return b[0] < u[2] && b[2] > u[0] && b[1] < u[3] && b[3] > u[1]; })) return false; used.push(b); g2.globalAlpha = al; g2.strokeStyle = "rgba(32,25,20,.8)"; g2.lineWidth = 4; g2.strokeText(t, p[0], p[1]); g2.fillStyle = col; g2.fillText(t, p[0], p[1]); g2.globalAlpha = 1; return true; }); }
    function person(i, al) { if (pos[i][1] < front) return; var q = proj(pos[i]); if (!q || q[0] < 0 || q[0] > W || q[1] < 60 || q[1] > H) return; put(P[i].n + "  " + (P[i].b && !P[i].ba ? "" : "~") + P[i].y, q[0], q[1], 14, P[i].L, P[i].L ? "#F0D248" : "#F6EEDA", al, true); }
    if (NA) upper(used, hi, path);
    if (path) order.forEach(function (i) { if (path[i] > 0) person(i, 1); });
    order.forEach(function (i) { if (P[i].L && !path) person(i, 1); });
    var alive = {}, n = 0; P.forEach(function (p, i) { if (p.y <= y && (p.d || p.y + 62) >= y) { n++; if (vil[i]) alive[vil[i]] = (alive[vil[i]] || 0) + 1; } });
    if ((cam.pitch > .38 || cam.dist < 620) && !(hi >= NP)) Object.keys(alive).filter(function (v) { return veils()[0] > .5 || !marks.some(function (m) { return m.n === v; }); }).sort(function (a, b) { return alive[b] - alive[a]; }).forEach(function (v) { var m = D.places[v], q = proj([m[0] - AX, cam.y < -8 ? cam.y : 0, m[1] - AZ]); if (q) { put(v, q[0], q[1], 13, false, "#CFE3B8", .95, true); } });
    if (!path && cam.pitch < .9) order.forEach(function (i) { var d = Math.hypot(pos[i][0] - eye[0], pos[i][1] - eye[1], pos[i][2] - eye[2]); if (!P[i].L && d < cam.dist * .99 && P[i].w > cam.dist / 95 / slim / slim && Math.abs(pos[i][1] - cam.y) < cam.dist * .4) person(i, .9); });
    ages.forEach(function (c) { var q = proj([Math.cos(cam.yaw) * -cam.dist * .36 + cam.x, Y(c), Math.sin(cam.yaw) * cam.dist * .36 + cam.z]); if (q && front < Y(c) && cam.pitch < .5 && !rows.some(function (r) { return q[0] + 36 > r[0] && Math.max(14, q[0]) < r[2] && q[1] + 8 > r[1] && q[1] - 8 < r[3]; })) { g2.globalAlpha = .6; g2.font = '700 15px "Latin Modern",serif'; g2.fillStyle = "#F6EEDA"; g2.fillText(c, Math.max(14, q[0]), q[1]); g2.globalAlpha = 1; } });
    hud.querySelector("b").textContent = y; hud.querySelector("span").textContent = (n === 1 ? U.hud1 : U.hud.replace("{n}", n)); if (document.activeElement !== slider || !sliding) slider.value = y;
  }
  // names above the ground: under each pear, first name over surname; when the tree is turned and there is no room, beside the pear. A name never covers another name, a branch or another pear; then it is left out.
  // Who comes first: with somebody chosen that person and their relatives; otherwise the near side before the far side, on a phone the children and their parents first, then the order of living.js
  var tags = [], seat = [], drift = [], moving = false, glide = 1, shots = 0, order2 = [], tryNext = null;
  function scale(w) { return H / 2 / Math.tan(FOV / 2) / w; }
  function back(p) { return NA ? ease(rear[0], rear[1], -(p[0] * Math.sin(cam.yaw) + p[2] * Math.cos(cam.yaw))) * (1 - ease(.5, .9, cam.pitch)) : 0; } // how far this point has gone round to the far side; what is there gets pale
  function behind(p) { return back(p) > .6 || Math.hypot(p[0], p[2]) < 26 && p[1] < 60 && p[0] * eye[0] + p[2] * eye[2] < 0; }
  function upper(used, hi, path) {
    tags = []; if (cam.y < -260) return; var Q = [], own = [], big = scale(cam.dist) / 1.57, S = Math.max(W < 861 ? 12 : 12.5, Math.min(16.5, 14 * Math.min(big, Math.sqrt(big)))), lh = S * 1.1, night = cam.pitch > .8, some = hi >= NP || path && A.some(function (p, k) { return path[NP + k]; }), veil = veils(), clear = night ? 0 : 1 - Math.max(veil[0], veil[1]), fixed = sel != null;
    if (veil[0] > .5) return; if (clear < .05 && !night) return;
    A.forEach(function (p, k) { var v = pos[NP + k], q = proj(v), e = proj(tip[k]), r, on = path && path[NP + k] || 0; if (!q || !e) return; var o = { k: k, x: q[0], y: q[1], t: e[1], w: q[2], r: r = scale(q[2]), far: back(v), on: on, me: hi === NP + k || point === k }; if (night) { Q.push(o); return; } if (q[0] < -60 || q[0] > W + 60 || q[1] < 40 || q[1] > H + 40) return; Q.push(o); if (o.far < .6 && !(fixed && some && !on)) own.push([q[0] - r * FR.w, q[1] - r * FR.up, q[0] + r * FR.w, q[1] + r * FR.down, k, o]); });
    function meets(b, u) { return b[0] < u[2] && b[2] > u[0] && b[1] < u[3] && b[3] > u[1]; } function hits(b, k) { return used.some(function (u) { return meets(b, u); }) || own.some(function (u) { return u[4] !== k && meets(b, u); }); }
    function halo(t, x, y, col, al) { g2.globalAlpha = al; g2.strokeStyle = night ? "rgba(24,30,18,.9)" : "rgba(226,238,243,.92)"; g2.lineWidth = 4; g2.strokeText(t, x, y); g2.fillStyle = col; g2.fillText(t, x, y); g2.globalAlpha = 1; }
    marks.forEach(function (m) { m.box = null; });
    // the branches as they lie in the picture, to keep names off them
    var wood = []; if (!night) woods.forEach(function (w) { var l = null, lit = path && path[wid(w.n)] < 2.9; if (fixed && some && !lit) return; w.p.forEach(function (p, i) { var q = back(p) < .55 ? proj(p) : null, c = q && [q[0], q[1], Math.max(.5, w.r[i] * scale(q[2]) - 1.2)]; if (l && c) wood.push([l[0], l[1], c[0], c[1], Math.max(l[2], c[2])]); l = c; }); });
    function crossed(b) { return wood.some(function (s) { var r = s[4], x0 = b[0] + 2 - r, x1 = b[2] - 2 + r, y0 = b[1] + 1 - r, y1 = b[3] - 1 + r; if (Math.max(s[0], s[2]) < x0 || Math.min(s[0], s[2]) > x1 || Math.max(s[1], s[3]) < y0 || Math.min(s[1], s[3]) > y1) return false; var n = Math.ceil(Math.max(Math.abs(s[2] - s[0]), Math.abs(s[3] - s[1])) / 3) || 1; for (var i = 0; i <= n; i++) { var x = s[0] + (s[2] - s[0]) * i / n, y = s[1] + (s[3] - s[1]) * i / n; if (Math.hypot(Math.max(x0 + r - x, 0, x - x1 + r), Math.max(y0 + r - y, 0, y - y1 + r)) < r) return true; } return false; }); }
    if (night) lists(Q, used, path);
    // where the names go. Under the mouse nothing moves: the places are the same as without it, only the names that do not belong to this person disappear
    var few = W < 861; Q.sort(function (a, b) { return fixed && (b.me - a.me || (a.on || 9) - (b.on || 9)) || few && (A[a.k].gen > 1) - (A[b.k].gen > 1) || Math.round(a.w / 150) - Math.round(b.w / 150) || a.k - b.k; });
    function fit(o, force, keep) {
      var p = A[o.k], z = p.dead ? S - .5 : S, t = text[o.k], n = t.length, h = lh * (n - 1), w; g2.font = "400 " + z + 'px "Clear Sans",sans-serif'; w = Math.max.apply(null, t.map(function (s) { return g2.measureText(s).width; })); o.z = z; o.f = z + 'px "Clear Sans",sans-serif';
      var y = o.t + z * .72 + 2, g = o.r * (FR.w + 1) + 5, m = o.y - h / 2, c = [["center", o.x, y], ["left", o.x + g, m], ["right", o.x - g, m], ["left", o.x + g, m - lh * .9], ["right", o.x - g, m - lh * .9], ["left", o.x + g, m + lh * .9], ["right", o.x - g, m + lh * .9], ["center", o.x + w * .28, y], ["center", o.x - w * .28, y], ["center", o.x, y + lh * .7]];
      function test(i) { // 0 = under the pear, up to 9 = beside it, from 10 on = a little further away, with a line to the pear
        var q = c[i], a, e, l, b; if (i > 9) { a = (i - 10) % 16 * .3927; e = 26 + 17 * Math.floor((i - 10) / 16); var u = Math.cos(a), v = Math.sin(a); q = ["center", o.x + u * (e + w / 2), o.y + v * (e + h / 2 + z * .6) - h / 2]; }
        if (force) q[1] = Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, q[1])); l = q[0] === "center" ? q[1] - w / 2 : q[0] === "left" ? q[1] : q[1] - w; b = [l - 2, q[2] - z * .56, l + w + 2, q[2] + h + z * .52]; if (!force && (b[0] < 2 || b[2] > W - 2 || b[1] < 54 || hits(b, o.k) || crossed(b) || i && i < 10 && nearer(o, b) || i > 9 && own.some(function (u) { return u[4] !== o.k && gapTo(u[5], b) < u[5].r * FR.down + 9; }))) return false;
        if (i > 9) { e = [Math.max(b[0] + 4, Math.min(b[2] - 4, o.x)), Math.max(b[1], Math.min(b[3], o.y))]; a = Math.hypot(e[0] - o.x, e[1] - o.y) || 1; e = [o.x + (e[0] - o.x) / a * o.r * (FR.w + 1), o.y + (e[1] - o.y) / a * o.r * 8, e[0], e[1]]; for (u = .1; u < 1; u += .15) { v = [e[0] + (e[2] - e[0]) * u, e[1] + (e[3] - e[1]) * u]; if (hits([v[0] - 2, v[1] - 2, v[0] + 2, v[1] + 2], o.k)) return false; } o.line = e; }
        o.at = q; o.b = b; seat[o.k] = i; used.push(b); tags.push([[b[0] - 2, b[1] - 3, b[2] + 2, b[3] + 3], NP + o.k]); return true;
      }
      if (keep) { if (seat[o.k] != null && o.was) test(seat[o.k]); return; } if (test(0) || force || seat[o.k] && test(seat[o.k])) return; for (var i = 1, last = few || Math.abs(Math.sin(cam.yaw)) < .08 && !(fixed && o.on) ? 10 : 90; i < last; i++) if (test(i)) return;
    }
    function gapTo(o, b) { return Math.hypot(Math.max(b[0] - o.x, 0, o.x - b[2]), Math.max(b[1] - o.y, 0, o.y - b[3])); } function nearer(o, b) { var g = gapTo(o, b) + 5; return own.some(function (u) { return u[4] !== o.k && gapTo(u[5], b) < g; }); }
    function hidden(o) { return own.some(function (u) { return u[4] !== o.k && u[5].w < o.w - 4 && Math.abs(u[5].x - o.x) < o.r * FR.w && Math.abs(u[5].y - o.y) < o.r * FR.down; }); } // its pear is behind another one
    if (!night) { var open = Q.filter(function (o) { o.was = drift[o.k] && drift[o.k][2] === shots; return !(fixed && some && !o.on && !o.me || o.far > .6 || !(o.me || o.on) && hidden(o)); }); if (moving) open.forEach(function (o) { fit(o, false, true); }); open.forEach(function (o) { if (!o.b) fit(o); }); if (some) { Q.forEach(function (o) { if (o.b && !o.on && !o.me) used.splice(used.indexOf(o.b), 1); }); Q.forEach(function (o) { if (!o.b && o.on && o.far < .6) fit(o); }); } Q.forEach(function (o) { if (!o.b && o.me) fit(o, true); }); }
    var show1 = Q.filter(function (o) { return o.b && (!some || o.on || o.me); });
    show1.forEach(function (o) { var p = A[o.k], c = o.at, z = o.z, y = o.b[3], x = c[1]; if (!(p.b || p.d)) return; o.yr = p.d ? (p.b || "") + "–" + p.d : "* " + p.b; g2.font = "400 " + (z - 1.5) + 'px "Clear Sans",sans-serif'; var w = g2.measureText(o.yr).width, l = c[0] === "center" ? x - w / 2 : c[0] === "left" ? x : x - w, b = [l, y, l + w, y + z * .95]; if (hits(b, o.k) || crossed(b)) o.yr = ""; else used.push(b); });
    var signs = []; marks.forEach(function (m) { // the sign of a town: beside its mark, at the worst a little further down
      if (m.box) return; var q = proj(m.p), z = S + 1, w; if (!q || q[0] < 0 || q[0] > W || q[1] > H || m.p[1] < cam.y - 500) return; g2.font = "700 " + z + 'px "Clear Sans",sans-serif'; w = g2.measureText(m.n).width; var l = -w / 2;
      [[l, 15], [10, 1], [-10 - w, 1], [l, 32], [10, 18], [-10 - w, 18], [l, -15], [l, 49]].some(function (c) { var x = q[0] + c[0], y = q[1] + c[1], b = [x - 4, y - z * .6, x + w + 4, y + z * .6]; if (b[0] < 0 || b[2] > W || hits(b, -1)) return false; used.push(b); signs.push(function () { g2.font = "700 " + z + 'px "Clear Sans",sans-serif'; halo(m.n, x, y, night ? "#F0D248" : "#2E6B2B", 1); }); return true; });
    });
    if (!night) homes.forEach(function (h) { // one thin line from every household to its town; it stops before a name or a pear and goes on behind it
      var lit = some && h.m.some(function (k) { return hi === NP + k; }), al = (some ? lit ? 1 : 0 : .72) * (1 - back(h.l[0])) * clear; if (al < .05) return; var on = false, last = null; g2.beginPath();
      function stop(x, y) { return used.some(function (u) { return rows.indexOf(u) < 0 && x > u[0] - 3 && x < u[2] + 3 && y > u[1] - 2 && y < u[3] + 3; }) || own.some(function (u) { return x > u[0] && x < u[2] && y > u[1] && y < u[3]; }); }
      h.l.forEach(function (p, i) { var q = proj(p); if (!q) { on = false; last = null; return; } if (last) for (var j = 1; j <= 4; j++) { var x = last[0] + (q[0] - last[0]) * j / 4, y = last[1] + (q[1] - last[1]) * j / 4; if (stop(x, y)) on = false; else if (on) g2.lineTo(x, y); else { g2.moveTo(x, y); on = true; } } last = q; });
      g2.lineCap = "round"; [["rgba(232,242,238,.6)", lit ? 4.6 : 2.8], ["#2F6B3A", lit ? 2.2 : 1.25]].forEach(function (l, i) { g2.globalAlpha = al * (i || lit ? 1 : .45); g2.strokeStyle = l[0]; g2.lineWidth = l[1]; g2.setLineDash(lit ? [] : [3, 4]); g2.stroke(); }); g2.setLineDash([]);
      var e = proj(h.l[h.l.length - 1]); if (e && !stop(e[0], e[1] - 2)) { g2.fillStyle = "#2F6B3A"; g2.beginPath(); g2.arc(e[0], e[1], lit ? 3.2 : 2.2, 0, 7); g2.fill(); } g2.globalAlpha = 1;
    });
    // a name that has to change its place glides there, a new one fades in
    shots++; show1.forEach(function (o) {
      var x = (o.b[0] + o.b[2]) / 2 - o.x, y = (o.b[1] + o.b[3]) / 2 - o.y, s = drift[o.k]; if (!s || s[2] !== shots - 1) s = [x, y, 0, 0]; s = drift[o.k] = [s[0] + (x - s[0]) * glide, s[1] + (y - s[1]) * glide, shots, s[3] + (1 - s[3]) * glide]; o.in = s[3]; if (o.in < .97) dirty = true; else o.in = 1; o.sx = s[0] - x; o.sy = s[1] - y; if (Math.abs(o.sx) + Math.abs(o.sy) > .4) dirty = true; else o.sx = o.sy = 0;
    });
    show1.forEach(function (o) { if (!o.line) return; var l = o.line; [["rgba(226,238,243,.9)", 3], ["#14301D", 1]].forEach(function (c, i) { g2.globalAlpha = Math.max(0, 1 - o.far * 1.2) * clear * o.in * (i ? .75 : .8); g2.strokeStyle = c[0]; g2.lineWidth = c[1]; g2.beginPath(); g2.moveTo(l[0], l[1]); g2.lineTo(l[2] + o.sx, l[3] + o.sy); g2.stroke(); }); g2.globalAlpha = 1; });
    g2.textBaseline = "middle"; show1.forEach(function (o) { var p = A[o.k], c = o.at, al = Math.max(o.me ? 1 : 0, 1 - o.far * 1.2) * clear * o.in, col = p.dead ? "#66553A" : "#14301D"; g2.textAlign = c[0]; g2.font = (o.me ? "700 " : "400 ") + o.f; text[o.k].forEach(function (s, i) { halo(s, c[1] + o.sx, c[2] + o.sy + i * lh, col, al); }); if (o.yr) { g2.font = "400 " + (o.z - 1.5) + 'px "Clear Sans",sans-serif'; halo(o.yr, c[1] + o.sx, c[2] + o.sy + text[o.k].length * lh, col, al * .9); } });
    g2.textAlign = "left"; signs.forEach(function (f) { f(); });
  }
  // from above every town gets a list of its people next to the tree, household by household, with one line to its mark
  function lists(Q, used, path) {
      var z = W < 861 ? 12 : 14, lh = z + 3, mid = proj([0, 60, 0]), dots = marks.map(function (m) { var q = proj(m.p) || [-99, -99]; return [q[0] - 6, q[1] - 6, q[0] + 6, q[1] + 6, -1]; });
      function hit(b, l) { return l.some(function (u) { return b[0] < u[2] && b[2] > u[0] && b[1] < u[3] && b[3] > u[1]; }); }
      function cuts(l, b) { for (var t = 0; t < .96; t += .05) { var x = l[0] + (l[2] - l[0]) * t, y = l[1] + (l[3] - l[1]) * t; if (x > b[0] && x < b[2] && y > b[1] && y < b[3]) return true; } return false; }
      function side(l, x, y) { return (l[2] - l[0]) * (y - l[1]) - (l[3] - l[1]) * (x - l[0]); }
      function crossing(l, m) { return side(l, m[0], m[1]) * side(l, m[2], m[3]) < 0 && side(m, l[0], l[1]) * side(m, l[2], l[3]) < 0; }
      var L = marks.map(function (m) {
        var o = { m: m, x: 0, y: 0, n: 0, h: z + 6, w: 0, q: [] }; g2.font = "700 " + (z + 2) + 'px "Clear Sans",sans-serif'; o.w = g2.measureText(m.n).width; g2.font = "700 " + z + 'px "Clear Sans",sans-serif';
        m.who.forEach(function (h) { h.forEach(function (k) { o.w = Math.max(o.w, g2.measureText(A[k].n).width); o.h += lh; Q.forEach(function (p) { if (p.k === k) { o.n++; o.q.push(p); } }); }); o.h += 5; }); var t = proj(m.p) || [0, 0]; o.x = t[0]; o.y = t[1]; return o;
      }).filter(function (o) { return o.x > 0 && o.x < W && o.y > 56 && o.y < H; });
      function place(names) { // the towns in this order; the largest first where the order says nothing
        var all = [], lead = [], got = [], no = []; function at(o) { var n = names.indexOf(o.m.n); return n < 0 ? 1e4 - o.h : n; }
        L.slice().sort(function (a, b) { return at(a) - at(b); }).forEach(function (o) { var t = spot(o, all, lead); if (!t) { no.push(o.m.n); return; } all.push(t[0]); lead.push(t[1]); t.o = o; got.push(t); }); return { names: names, l: got, next: no.concat(got.map(function (t) { return t.o.m.n; })) };
      }
      function spot(o, all, lead) {
        var best = null, low = 1e9, out = Math.atan2(o.y - mid[1], o.x - mid[0]);
        function box(c) { var b = [c[0] - 5, c[1] - 4, c[0] + o.w + 5, c[1] + o.h], ax = Math.max(b[0], Math.min(b[2], o.x)), ay = Math.max(b[1], Math.min(b[3], o.y)); if (b[0] < 5 || b[2] > W - 5 || b[1] < 58 || b[3] > H - 6 || hit(b, used) || hit(b, dots) || hit(b, all)) return null; var l = [ax, ay, o.x, o.y]; if (all.some(function (u) { return cuts(l, u); }) || lead.some(function (u) { return crossing(l, u) || cuts(u, b); })) return null; return [b, l]; }
        for (var r = 20; r < 420; r += 14) for (var j = 0; j < 28; j++) {
          var a = out + j / 28 * 2 * Math.PI, cx = Math.cos(a), sy = Math.sin(a), c = [o.x + cx * (r + o.w / 2) - o.w / 2, o.y + sy * (r + o.h / 2) - o.h / 2], cost = r + 46 * (1 - Math.cos(a - out)) - (o.m.off && Math.hypot(c[0] - o.x - o.m.off[0], c[1] - o.y - o.m.off[1]) < 12 ? 40 : 0); if (cost >= low) continue; var t = box(c); if (t) { best = [t[0], t[1], c, cost]; low = cost; }
        }
        return best;
      }
      // the lists are set in the order that worked last time; when a town finds no room, it goes first in the next attempt
      var got = place(order2); if (got.l.length < L.length) { var alt = place(tryNext || got.next); tryNext = alt.next; function people(g) { return g.l.reduce(function (n, t) { return n + t.o.n; }, 0); } if (people(alt) > people(got)) { got = alt; order2 = alt.names; } }
      L.forEach(function (o) { o.m.off = null; }); got.l.forEach(function (best) { var o = best.o; o.c = best[2]; o.m.off = [o.c[0] - o.x, o.c[1] - o.y]; o.m.box = best;
        g2.lineCap = "round"; [["rgba(32,25,20,.7)", 4], ["#CFE3B8", 1.5]].forEach(function (l) { g2.strokeStyle = l[0]; g2.lineWidth = l[1]; g2.beginPath(); g2.moveTo(best[1][0], best[1][1]); g2.lineTo(best[1][2], best[1][3]); g2.stroke(); });
        o.right = best[1][0] < o.x - 4 && best[0][2] < o.x; g2.textAlign = o.right ? "right" : "left"; var x = o.right ? o.c[0] + o.w : o.c[0], y = o.c[1] + z * .6 + 2;
        function say(t, size, bold, col, al) { g2.font = (bold ? "700 " : "400 ") + size + 'px "Clear Sans",sans-serif'; g2.globalAlpha = al; g2.strokeStyle = "rgba(24,30,18,.9)"; g2.lineWidth = 4; g2.strokeText(t, x, y); g2.fillStyle = col; g2.fillText(t, x, y); g2.globalAlpha = 1; }
        say(o.m.n, z + 2, true, "#F0D248", 1); y += 3;
        o.m.who.forEach(function (h) { h.forEach(function (k) { y += lh; var q = o.q.filter(function (p) { return p.k === k; })[0], on = q ? q.on : 0; if (q) q.said = true; say(A[k].n, z, on === 2, "#F6EEDA", path && !on ? .7 : 1); tags.push([[best[0][0], y - lh / 2, best[0][2], y + lh / 2], NP + k]); }); y += 5; }); g2.textAlign = "left";
      });
      got.l.forEach(function (b) { used.push(b[0]); var l = b[1]; for (var i = 0; i <= 8; i++) { var x = l[0] + (l[2] - l[0]) * i / 8, y = l[1] + (l[3] - l[1]) * i / 8, r = i > 7 ? 8 : 3; used.push([x - r, y - r, x + r, y + r]); } });
    }
  function up(i) { var s = {}, q = [i]; while (q.length) { var a = q.pop(); if (s[a]) continue; s[a] = 1; P[a].c.forEach(function (c) { q.push(c); }); } return s; }
  // what lights up. An ancestor: the way up to the surface and on to their child above it. Somebody above the ground: strongly the way down to parents, grandparents and the first roots and up to children and grandchildren, weakly partner, brothers and sisters. Everything else gets pale
  function kin(i) { // 1 = in a line with this person, 2 = beside them
    var e = {}, k = i - NP, p = A[k]; A.forEach(function (o, c) { if (c !== k && (o.parents.some(function (q) { return p.parents.indexOf(q) >= 0; }) || o.roots.some(function (r) { return p.roots.indexOf(r) >= 0; }))) e[c] = 2; }); if (p.partner != null) e[p.partner] = 2;
    (function old(c) { e[c] = 1; A[c].parents.forEach(old); })(k); (function young(c) { e[c] = 1; kidsOf(c).forEach(young); })(k); return e;
  }
  function reach(i) {
    var s = {}, e = {}; if (i < NP) { s = up(i); (kidsUp[i] || []).forEach(function (c) { e[c] = 1; }); } else e = kin(i);
    function rooted(c) { return A[c].roots.some(function (r) { return i >= NP ? e[c] === 1 : s[r]; }); } function on(n, v) { s[wid(n)] = Math.min(s[wid(n)] || 9, v === 1 ? 2 : 2.45); }
    Object.keys(e).forEach(function (c) { c = +c; s[NP + c] = NP + c === i ? 2 : 2.9; if (i >= NP && e[c] === 1) A[c].roots.forEach(function (r) { s[r] = 1.2; var l = parents[r].slice(); while (l.length) { var x = l.pop(); if (!s[x]) { s[x] = -1; l.push.apply(l, parents[x]); } } }); });
    function onward(c, j) { var v = 9; kidsOf(c).forEach(function (q) { if (e[q] && nestOf[q] === j) v = Math.min(v, Math.max(e[c], e[q])); }); if (i >= NP && j === unitOf[c] && A[c].partner != null && e[A[c].partner] && (c === i - NP || A[c].partner === i - NP)) v = Math.min(v, 2); return v; }
    bits.forEach(function (b, n) {
      if (b.kid != null && e[b.kid] && (A[b.kid].parents.some(function (q) { return e[q]; }))) on(n, e[b.kid]);
      if (b.stem) b.stem.forEach(function (c) { if (e[c] && A[c].parents.some(function (q) { return e[q]; })) on(n, e[c]); });
      var c = b.tail != null ? b.tail : b.spur; if (c != null && e[c] && onward(c, b.at) < 9) on(n, onward(c, b.at));
      if (b.trunk) { var m = b.to != null ? [b.to] : b.trunk; if (m.some(function (c) { return e[c] && rooted(c); }) || b.to == null && A.some(function (p, c) { return e[c] && rooted(c) && p.parents.some(function (q) { return m.indexOf(q) >= 0; }); })) { on(n, 1); s[wid(0)] = 2.2; } }
    });
    bits.forEach(function (b, n) { if (b.blade != null && e[b.blade]) s[wid(n)] = 2.9; if (b.who) { var v = 9; b.who.forEach(function (c) { if (e[c]) v = Math.min(v, onward(c, b.at)); }); if (v < 9) on(n, v); } }); bits.forEach(function (b, n) { if (b.leaf != null && s[wid(b.leaf)] < 2.9) s[wid(n)] = 2.9; }); return s;
  }
  var lamp = {}; function light() {
    var i = sel != null ? sel : hover, s = lamp = i == null ? {} : reach(i), k; for (k = 0; k < n0; k++) hiA[k] = I[k] < 0 ? -1 : s[I[k]] || (I[k] < NP ? 0 : i == null ? 2.9 : 3); for (k = 0; k < P.length; k++) hiD[k] = s[k] || 0; gl.bindBuffer(gl.ARRAY_BUFFER, bH); gl.bufferData(gl.ARRAY_BUFFER, hiA, gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, bDH); gl.bufferData(gl.ARRAY_BUFFER, hiD, gl.DYNAMIC_DRAW);
    var lit = []; if (i != null) for (k = 0; k < F.length; k += 3) if (hiA[F[k]] > .5 && hiA[F[k]] < 1.5) lit.push(F[k], F[k + 1], F[k + 2]); nLit = lit.length; if (nLit) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bLit); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(lit), gl.DYNAMIC_DRAW); } }

  // ---- movement
  function lim() { goal.pitch = Math.max(-.1, Math.min(1.45, goal.pitch)); goal.dist = Math.max(170, Math.min(NA ? 3200 : 1700, goal.dist)); goal.y = Math.max(FARTHEST, Math.min(NA ? 460 : 110, goal.y)); }
  var last = 0, dirty = true; function wake() { dirty = true; }
  function loop(t) {
    var dt = Math.min(.05, (t - last) / 1000); last = t; if (turning && !down) { goal.yaw += dt * .11; dirty = true; } if (front > FARTHEST - 40) { front -= dt * (90 - front) * .62; dirty = true; }
    var e = calm ? 1 : 1 - Math.exp(-dt * 6.5), mv = 0; for (var k in cam) { var d = goal[k] - cam[k]; mv += Math.abs(d) * (k === "yaw" || k === "pitch" || k === "v" ? 200 : 1); cam[k] += d * e; } if (mv > .05) dirty = true; var going = mv > .6 || turning; if (moving && !going) dirty = true; moving = going; glide = calm ? 1 : 1 - Math.exp(-dt * 11);
    if (dirty) { dirty = false; draw(); } requestAnimationFrame(loop);
  }
  var rows = []; function measure() { rows = [].map.call(document.querySelectorAll(".left3,.z3,.hud3"), function (e) { var r = e.getBoundingClientRect(); return [r.left - 8, r.top - 6, r.right + 8, r.bottom + 6]; }); wake(); } // where the buttons are: no names there
  function size() { W = innerWidth; H = innerHeight; dpr = Math.min(2, devicePixelRatio || 1); [cv, ov].forEach(function (c) { c.width = W * dpr; c.height = H * dpr; }); measure(); }
  var down = 0, pts = {}, moved = 0, pinch = null, turnB = document.getElementById("turn"); function turn(on) { turning = on; turnB.textContent = on ? U.stop : U.turn; turnB.setAttribute("aria-pressed", on); measure(); }
  var point = null; // the pear under the mouse, also while somebody else is chosen
  function above(x, y, max) {
    var b = null, d = 1; tags.forEach(function (t) { if (x > t[0][0] && x < t[0][2] && y > t[0][1] && y < t[0][3]) b = t[1]; }); if (b != null) return b; var c = veils(); if (Math.max(c[0], c[1]) > .5) return b;
    A.forEach(function (p, k) { var q = proj(pos[NP + k]), r; if (!q || q[1] < 52 || behind(pos[NP + k])) return; r = scale(q[2]); var e = Math.hypot((q[0] - x) / Math.max(max, r * (FR.w + 3)), (q[1] - y) / Math.max(max, r * FR.up)) + q[2] / cam.dist * .05; if (e < d) { d = e; b = NP + k; } }); return b;
  }
  function at(x, y, max) { var b = above(x, y, max), d = max; if (b != null) return b; function t(i, p) { if (p[1] < front) return; var q = proj(p); if (!q) return; var e = Math.hypot(q[0] - x, q[1] - y) + q[2] / cam.dist * 3; if (e < d) { d = e; b = i; } } P.forEach(function (p, i) { t(i, pos[i]); }); if (b == null) lines.forEach(function (l) { l[1].forEach(function (p) { t(l[0], p); }); }); return b; }
  ov.addEventListener("pointerdown", function (e) { ov.setPointerCapture(e.pointerId); pts[e.pointerId] = [e.clientX, e.clientY]; down++; if (down === 1) moved = 0; pinch = null; if (turning) turn(false); });
  ov.addEventListener("pointermove", function (e) {
    var o = pts[e.pointerId]; if (!o) { if (e.pointerType !== "mouse") return; if (NA) { var a0 = above(e.clientX, e.clientY, 15); a0 = a0 == null ? null : a0 - NP; if (a0 !== point) { point = a0; if (sel != null) ov.style.cursor = a0 == null ? "" : "pointer"; wake(); } } if (sel == null) { var h = at(e.clientX, e.clientY, 15); if (h !== hover) { hover = h; ov.style.cursor = h == null ? "" : "pointer"; light(); wake(); } } return; }
    var dx = e.clientX - o[0], dy = e.clientY - o[1], k = Object.keys(pts); pts[e.pointerId] = [e.clientX, e.clientY]; moved += Math.abs(dx) + Math.abs(dy); if (moved < 5) return;
    if (k.length > 1) { var a = pts[k[0]], b = pts[k[1]], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) goal.dist *= pinch / d; pinch = d; goal.pitch += dy * .0025; goal.yaw -= dx * .002; }
    else { if (e.pointerType !== "mouse") dx = along(dx); goal.yaw -= dx * .0065; if (e.pointerType === "mouse") goal.pitch += dy * .006; else goal.y += dy * goal.dist / H * .62; } lim(); wake();
  });
  function along(dx) { // on a phone the crown is wider than the screen; what is left over of dx turns the tree
    if (!NA || W > 860 || cam.pitch > .5 || veils()[0] > .5 || !dx) return dx; var c = Math.cos(goal.yaw), s = Math.sin(goal.yaw), u = goal.dist * 2 * Math.tan(FOV / 2) / H, lo = 1e9, hi = -1e9, v = W / 2 * u; A.forEach(function (_, k) { var q = pos[NP + k], x = q[0] * c - q[2] * s; lo = Math.min(lo, x); hi = Math.max(hi, x); }); lo += v - 45; hi += 45 - v; if (lo >= hi) return dx;
    var a = goal.x * c - goal.z * s, b = a - dx * u; b = dx > 0 ? Math.min(a, Math.max(lo, b)) : Math.max(a, Math.min(hi, b)); goal.x += (b - a) * c; goal.z -= (b - a) * s; return dx + (b - a) / u;
  }
  function rel(e) { if (!pts[e.pointerId]) return; if (down === 1 && moved < 6 && e.type === "pointerup") { var i = at(e.clientX, e.clientY, e.pointerType === "mouse" ? 15 : 28); if (i != null) show(i, i >= NP && cam.pitch < .7); else close(); } delete pts[e.pointerId]; down = Math.max(0, down - 1); pinch = null; }
  ov.addEventListener("pointerup", rel); ov.addEventListener("pointercancel", rel);
  ov.addEventListener("wheel", function (e) { e.preventDefault(); if (e.ctrlKey || e.metaKey) { goal.dist *= Math.exp(e.deltaY * .01); } else { goal.y -= e.deltaY * goal.dist / H * .55; goal.yaw += e.deltaX * .003; } lim(); wake(); }, { passive: false });
  ov.addEventListener("keydown", function (e) { var m = { ArrowLeft: ["yaw", -.14], ArrowRight: ["yaw", .14], ArrowUp: ["y", 40], ArrowDown: ["y", -40], "+": ["dist", -90], "=": ["dist", -90], "-": ["dist", 90], PageUp: ["pitch", .12], PageDown: ["pitch", -.12] }[e.key]; if (m) { turn(false); goal[m[0]] += m[1]; lim(); wake(); e.preventDefault(); } });
  function near(a, b) { while (b - a > Math.PI) b -= 2 * Math.PI; while (b - a < -Math.PI) b += 2 * Math.PI; return b; }
  function fly(i) { var p = pos[i], sh = W > 860 ? .1 : 0; turn(false); goal.yaw = near(cam.yaw, Math.atan2(p[0], p[2]) - .35 + sh); goal.pitch = .2; goal.dist = W > 860 ? 520 : 640; goal.x = p[0] * .6; goal.z = p[2] * .6; goal.y = p[1] + 26 - (W > 860 ? 0 : 95); lim(); wake(); }
  // the person and all their relatives in the picture, beside the card
  function flyUp(k) {
    var l = Object.keys(kin(NP + k)).map(Number), wide = W > 860; if (!wide) l = l.filter(function (q) { return q === k || A[k].partner === q || A[k].parents.indexOf(q) >= 0 || A[q].parents.indexOf(k) >= 0 || A[q].parents.some(function (o) { return A[k].parents.indexOf(o) >= 0; }); }); var box = card.getBoundingClientRect(), R = wide ? [20, 76, W - 400, H - 120] : [6, 62, W - 6, Math.min(H - 60, box.top) - 8], f = H / 2 / Math.tan(FOV / 2), mx = 0, c, best = 1e9; turn(false);
    l.forEach(function (q) { mx += pos[NP + q][0] / l.length; }); [1, .7, .4, 0, -.4, -.8].forEach(function (t, i) { // a little from the side the person is on, but so that no relative hangs behind another one
      var a = aim(near(cam.yaw, t * Math.max(-.22, Math.min(.22, mx / 1500)))), v = i * .15; l.forEach(function (q, m) { l.forEach(function (o, n) { if (n < m && Math.abs(a.p[q][1] - a.p[o][1]) < 24 * a.p[q][2]) v += 4 * Math.pow(Math.max(0, 1 - Math.abs(a.p[q][0] - a.p[o][0]) / 66), 2); }); }); if (v < best) { best = v; c = a; }
    });
    delete c.p; c.dist = Math.max(300, c.dist - bulge(c.yaw, c.y)); for (var q in c) goal[q] = c[q]; lim(); deep = Math.min(24, goal.y - 30); wake();
    function aim(yaw) { var c = { yaw: yaw, pitch: .04, x: 0, y: 200, z: 0, dist: 900, p: {} }; for (var n = 0; n < 24; n++) {
      var sy = Math.sin(c.yaw), cy = Math.cos(c.yaw), sp = Math.sin(c.pitch), cp = Math.cos(c.pitch), b = [1e9, 1e9, -1e9, -1e9]; l.forEach(function (q) { var v = pos[NP + q], X = v[0] - c.x, Y1 = v[1] - c.y, Z = v[2] - c.z, w = c.dist - (X * sy * cp + Y1 * sp + Z * cy * cp), x = (X * cy - Z * sy) * f / w, y = -(Y1 * cp - (X * sy + Z * cy) * sp) * f / w, g = f / w; c.p[q] = [x, y, g]; b = [Math.min(b[0], x - 44), Math.min(b[1], y - 38 * g), Math.max(b[2], x + 44), Math.max(b[3], y + 14 * g + 48)]; });
      var u = c.dist / f, dx = ((b[0] + b[2]) / 2 - ((R[0] + R[2]) / 2 - W / 2)) * u; c.x += dx * cy; c.z -= dx * sy; c.y -= ((b[1] + b[3]) / 2 - ((R[1] + R[3]) / 2 - H / 2)) * u; c.dist = Math.max(wide ? 430 : whole().dist * .8, c.dist * Math.pow(Math.max((b[2] - b[0]) / (R[2] - R[0]), (b[3] - b[1]) / (R[3] - R[1])), .7));
    } return c; }
  }
  function home() { var w = whole(); free(); deep = 24; goal.x = w.x; goal.yaw = near(cam.yaw, 0); goal.pitch = w.pitch; goal.dist = w.dist; goal.y = w.y; wake(); }
  function free() { goal.x = goal.z = 0; }
  document.getElementById("side").onclick = function () { free(); deep = 24; var w = whole(); if (NA && SMALL) { goal.x = w.x; goal.yaw = near(cam.yaw, 0); } goal.pitch = NA ? w.pitch : .08; goal.dist = w.dist; goal.y = w.y; wake(); }; document.getElementById("above").onclick = function () { free(); goal.pitch = 1.35; goal.yaw = near(cam.yaw, 0); goal.y = NA ? 0 : Math.min(goal.y, 0); goal.dist = 1150; if (NA && W < 861) { var x = marks.map(function (m) { return m.p[0]; }).concat(0), z = marks.map(function (m) { return m.p[2]; }).concat(0), a = Math.min.apply(0, x), b = Math.max.apply(0, x); goal.x = (a + b) / 2; goal.z = (Math.min.apply(0, z) + Math.max.apply(0, z)) / 2; goal.dist = Math.max(1150, Math.min(2200, (b - a + 110) * .62 * H / W / Math.tan(FOV / 2))); } turn(false); wake(); };
  document.getElementById("zin").onclick = function () { goal.dist *= .72; lim(); wake(); }; document.getElementById("zout").onclick = function () { goal.dist *= 1.38; lim(); wake(); }; turnB.onclick = function () { if (!turning && sel == null) free(); turn(!turning); };
  var sliding = false; slider.addEventListener("input", function () { sliding = true; goal.y = Y(+slider.value); lim(); wake(); }); slider.addEventListener("change", function () { sliding = false; });

  // ---- card and stories
  var card = document.getElementById("card"), tales = window.TALES, at3 = -1, keys = window.TOUR; function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function span(p) { return (p.b ? (p.ba ? U.about + " " : "") + p.b : U.about + " " + p.y) + (p.d ? "–" + (p.db ? "?" : (p.da ? U.about + " " : "") + p.d) : ""); }
  function died(p) { return p.d ? ", " + (p.db ? U.diedby.replace("{y}", p.d) : U.died + " " + (p.da ? U.about + " " : "") + p.d) : ""; }          // db: only called dead by then; da: the entry is only probably theirs
  function link(i) { var b = el("button", "p", P[i].n), d = el("dd"); b.type = "button"; b.onclick = function () { show(i, true); }; d.appendChild(b); d.appendChild(document.createTextNode(" (" + span(P[i]) + ")")); return d; }
  function linkUp(k) { var b = el("button", "p", A[k].n), d = el("dd"); b.type = "button"; b.onclick = function () { show(NP + k, true); }; d.appendChild(b); return d; }
  function open(name) { card.hidden = false; card.innerHTML = ""; card.scrollTop = 0; var x = el("button", "x", "×"); x.type = "button"; x.setAttribute("aria-label", U.close); x.onclick = close; card.appendChild(x); card.appendChild(el("h2", "", name)); }
  function showUp(k, go) {
    sel = NP + k; hover = null; goal.v = 0; var p = A[k], d = el("dl"), folk = (p.own || p.parents).concat(p.roots.map(function (r) { return -1 - r; })); open(p.n);
    if (p.born) card.appendChild(el("div", "", U.nee.replace("{s}", p.born))); if (p.dead) card.appendChild(el("div", "", p.b || p.d ? [p.b && U.born + " " + p.b, p.d && U.died + " " + p.d].filter(Boolean).join(", ") : U.dead));
    function row(t, l) { if (!l.length) return; d.appendChild(el("dt", "", t)); l.forEach(function (q) { d.appendChild(q < 0 ? link(-1 - q) : linkUp(q)); }); }
    if (p.town) { d.appendChild(el("dt", "", U.town)); d.appendChild(el("dd", "", p.town)); } row(U.parents, folk); (p.step || []).forEach(function (q) { row(U.step[A[q].s], [q]); }); if (p.partner != null) row(U.partner, [p.partner]);
    row(U.siblings, A.map(function (_, c) { return c; }).filter(function (c) { return c !== k && (A[c].parents.some(function (q) { return p.parents.indexOf(q) >= 0; }) || A[c].roots.some(function (r) { return p.roots.indexOf(r) >= 0; })); })); var own = kidsOf(k).filter(function (c) { return (A[c].step || []).indexOf(k) < 0; }); row(own.length === 1 ? U.child : U.children, own); A.forEach(function (q, c) { if ((q.step || []).indexOf(k) >= 0) row(U.stepchild[q.s], [c]); });
    card.appendChild(d); light(); wake(); if (go) flyUp(k);
  }
  function show(i, go) {
    if (i >= NP) { showUp(i - NP, go); return; }
    sel = i; hover = null; deep = 24; goal.v = 1; var p = P[i], ups = kidsUp[i] || []; open(p.n + (p.nq ? " (?)" : ""));
    card.appendChild(el("div", "", (p.b ? U.born + " " + (p.ba ? U.about + " " : "") + p.b : U.est.replace("{y}", p.y)) + died(p))); if (p.h) card.appendChild(el("div", "", (p.nm ? U.nomaiden : U.husband).replace("{s}", p.h)));
    if (p.q || p.u) card.appendChild(el("p", "warn", p.q ? U.unproven : U.unproven2)); if (tales[i]) { for (var n = 0; n < tales[i].length; n += 2) { var t = el("div", "tale"); t.appendChild(el("b", "", tales[i][n])); t.appendChild(document.createTextNode(tales[i][n + 1])); card.appendChild(t); } if (W < 861) { var nb = el("button", "btn", document.getElementById("next").textContent); nb.type = "button"; nb.onclick = function () { tour(1); }; nb.style.marginTop = "14px"; card.appendChild(nb); } }
    var d = el("dl"), a = function (k, v) { d.appendChild(el("dt", "", k)); d.appendChild(v); }; if (p.p) a(U.village, el("dd", "", p.p)); if (p.t) a(U.trade, el("dd", "", p.t.map(function (k) { return U.trades[k] || k; }).join(", ")));
    d.appendChild(el("dt", "", U.parents)); if (parents[i].length) parents[i].forEach(function (k) { d.appendChild(link(k)); }); else d.appendChild(el("dd", "", U.noparents)); d.appendChild(el("dt", "", ups.length + p.c.length > 1 ? U.children : U.child)); p.c.forEach(function (k) { d.appendChild(link(k)); }); ups.forEach(function (k) { d.appendChild(linkUp(k)); }); if (!p.c.length && !ups.length) d.appendChild(el("dd", "", U.private)); card.appendChild(d); var s = el("p", "src-l"), l = el("a", "", U.sources[1]); l.href = U.sources[0] + "#" + p.i; s.appendChild(l); card.appendChild(s);
    light(); wake(); if (go) fly(i);
  }
  function close() { if (sel == null) return; var up1 = sel >= NP; sel = null; goal.v = 0; card.hidden = true; free(); if (up1 && cam.pitch < .7) home(); light(); wake(); }
  function tour(s) { front = -1e9; at3 = (at3 + s + keys.length) % keys.length; show(keys[at3], true); } document.getElementById("next").onclick = function () { tour(1); }; document.getElementById("prev").onclick = function () { tour(at3 < 0 ? 0 : -1); };
  addEventListener("keydown", function (e) { if (e.key === "Escape") close(); }); addEventListener("resize", function () { var w = W, h = H; size(); if (NA && (W !== w || Math.abs(H - h) > 120)) { if (sel != null && sel >= NP) flyUp(sel - NP); else if (sel == null && cam.pitch < .5) home(); } });
  window.R3 = { cam: cam, goal: goal, show: show, jump: function (o) { turn(false); for (var k in o) goal[k] = cam[k] = o[k]; front = -1e9; glide = 1; wake(); draw(); }, info: function () { return n0 + " points, " + F.length / 3 + " triangles"; } };
  size(); (function () { var w = whole(); cam.dist = goal.dist = w.dist; cam.y = goal.y = w.y; cam.pitch = goal.pitch = w.pitch; if (NA) { cam.yaw = goal.yaw = 0; cam.x = goal.x = w.x; }
  })(); turn(turning); light(); if (document.fonts) document.fonts.ready.then(measure); requestAnimationFrame(function (t) { last = t; loop(t); });
})();
