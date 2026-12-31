(function () {
  "use strict";
  var D = window.FAM, U = window.UI, Z = window.THEME || {}, P = D.people, cv = document.getElementById("map"), R = new Roots(cv, D), W, H, dpr, S = 1, L = 0, T = 0, sel = null, hover = null, card = document.getElementById("card"), q = document.getElementById("q"), list = document.getElementById("hits");
  var parents = P.map(function () { return []; }); P.forEach(function (p, i) { p.c.forEach(function (c) { parents[c].push(i); }); });
  var order = P.map(function (p, i) { return i; }).sort(function (a, b) { return (P[b].L ? 1e4 : 0) + P[b].w - (P[a].L ? 1e4 : 0) - P[a].w; });
  var WX = Math.max(3600, P.length * 5.6), KY = 6.2, tales = window.TALES || {};
  R.layout({ x0: 0, sx: WX, trunk: (function (t) { return t.reduce(function (a, p) { return a + p.x / t.length; }, 0); })(P.filter(function (p) { return !p.c.length; })) * WX, k: KY, wide: 1.5, foot: 170 });
  // the people above the ground get the numbers after the ancestors: N, N + 1 ... Without living.js the tree has no names
  var N = P.length, C = new Crown(window.LIVING, P.map(function (p) { return p.x; })), A = C.P, bar = document.querySelector(".bar"), over = [].slice.call(document.querySelectorAll(".helpline,.zoom")), first = 1, untouched = true, stir = 0, rest, top = 66, tops = {};
  R.links.forEach(function (l) { if (l.c === -1) tops[l.i] = l.pts[0][0]; });
  var above = P.map(function (p, i) { return A.map(function (a, k) { return k; }).filter(function (k) { return A[k].roots.indexOf(i) >= 0; }); });        // children of an ancestor who are above the ground
  function bounds() { return { l: -90, r: WX + 90, t: C.box().t, b: R.Y(D.first) + 80 }; }
  var tick = false; function ask() { if (!tick) { tick = true; requestAnimationFrame(draw); } }
  function touch() { untouched = false; stir = performance.now(); }
  var way = null; function light(i) { // everybody on the direct line of person i, up and down
    if (i == null) return null; if (way && way.i === i) return way; var up = {}, down = {}, mark = {}, q;
    function young(k) { if (up[k]) return; up[k] = 1; C.kids[k].forEach(young); } function deep(k) { if (down[k]) return; down[k] = 1; parents[k].forEach(deep); }
    if (i < N) { down = mark = R.path(i); for (q in down) above[q].forEach(young); }
    else { young(i - N); delete up[i - N]; (function old(k) { if (up[k]) return; up[k] = 1; A[k].roots.forEach(function (r) { mark[r] = 1; deep(r); }); A[k].parents.forEach(old); })(i - N); }
    way = C.way(up, down, tops); way.i = i; way.down = down; way.mark = mark; return way;
  }
  var blades = (function () { // grass as on the home page, 2400 units wide
    var p = new Path2D("M0 -4H2400V6H0Z"), i, x, h, l, w; function r(n) { var s = Math.sin((i + 1) * 91.7 + n * 37.3) * 43758.5453; return s - Math.floor(s); }
    for (i = 0; i < 300; i++) { x = i * 8 + r(1) * 6 - 3; h = 5 + r(2) * 10; l = r(3) * 10 - 5; w = 1.4 + r(4) * 1.2; p.addPath(new Path2D("M" + (x - w) + " 1Q" + (x + l * .2) + " " + (1 - h * .6) + " " + (x + l) + " " + (-2 - h) + "Q" + (x + w + l * .3) + " " + (1 - h * .5) + " " + (x + w) + " 1Z")); } return p;
  })();
  function draw() {
    tick = false; var v = { w: W, h: H, top: T, left: L, scale: S, dpr: dpr, first: first }, g = R.g, now = sel == null ? hover : sel, lit = light(now), k = S * C.K, gy = -T * S;
    v.moving = C.soft(v) && performance.now() - stir < 130; clearTimeout(rest); if (v.moving) rest = setTimeout(ask, 150);
    R.lit = lit && lit.down; R.mark = lit && lit.mark; R.cap = Math.max(4, 7 * S); R.draw(v);
    if (gy > 0) { g.fillStyle = "#DCEAF0"; g.fillRect(0, 0, W, gy); if (Z.land) Z.land(g, W, (R.trunk - L) * S, gy, k); }
    C.draw(g, v, lit);
    if (gy > -20 && gy < H + 40) { // the ground line
      g.fillStyle = "#3F6E38"; for (var x = Math.floor(L / C.K / 2400) * 2400, z = Math.max(k, .3); (x * C.K - L) * S < W; x += 2400) { g.setTransform(dpr * k, 0, 0, dpr * z, (x * C.K - L) * S * dpr, gy * dpr); g.fill(blades); } g.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    document.body.classList.toggle("aloft", gy > H - 44);
    g.font = '400 13px "Clear Sans",sans-serif'; g.textBaseline = "middle"; // years on the left edge
    var step = KY * S * 10 > 34 ? 10 : KY * S * 25 > 34 ? 25 : 50;
    for (var y = 1500; y <= D.ground; y += step) { var yy = (R.Y(y) - T) * S; if (yy < Math.max(top, gy + 6) + 8 || yy > H - 20) continue; g.fillStyle = "rgba(243,233,210,.62)"; g.fillText(y, 10, yy); g.fillStyle = "rgba(243,233,210,.12)"; g.fillRect(46, yy, W, 1); }
    var l = order.filter(function (i) { return P[i].L || P[i].w > 30 / Math.pow(S, 2.4) - 3; });
    if (now != null && now < N) { var hp = lit.down; l = order.filter(function (i) { return hp[i]; }).concat(S > 1.1 ? l.filter(function (i) { return !hp[i]; }) : []); }
    R.labels({ w: W, h: H, top: T, left: L, scale: S, blocked: [[0, 0, 44, H], [0, 0, W, Math.max(top, gy + 6)]].concat(over.map(function (e) { var b = e.getBoundingClientRect(); return [b.left - 6, b.top - 4, b.right + 6, b.bottom + 4]; }).filter(function (b) { return b[3] > b[1] + 9; }), card.hidden || W < 861 ? [] : [[W - 376, 0, W, 84 + card.offsetHeight]]) }, l, 14);
    C.names(g, v, lit, now >= N ? now - N + 1 : 0);
  }
  function clamp() { var b = bounds(), vw = W / S, vh = H / S; L = Math.min(b.r - vw * .35, Math.max(b.l - vw * .65, L)); T = Math.min(b.b - vh * .4, Math.max(b.t - vh * .5, T)); }
  function fit() { var b = bounds(), h = H - top - 10; S = Math.max(W < 860 ? h / (b.b - b.t) : 0, Math.min(W / (b.r - b.l), h / (b.b - b.t))); L = (b.l + b.r) / 2 - W / S / 2; if (W < 860) L = R.trunk - W / S / 2; T = b.t - (top + 6) / S; ask(); }
  function start() { // first view: the whole crown, and the roots begin below it
    top = bar.offsetHeight; var tall = W < 700 && H > W, soil = Math.max(84, H * .115), free = H - top - 8 - soil, k = Math.floor(Math.max(.52, Math.min(1.16, (free - 132) / 752, (free - 99) / 798)) * 50) / 50, b;        // the crown gets higher when the names need more units
    if (C.x0 !== R.trunk || C.tall !== tall || !tall && C.k0 !== k) C.layout({ x0: R.trunk, portrait: tall, k: k, tall: Math.max(1.1, Math.min(2.1, free / (W - 20) * 1.18)) }); b = C.box();
    S = Math.min((W - 20) / (b.r - b.l), free / -b.t); first = S * C.K; L = (b.l + b.r) / 2 - W / S / 2; T = -Math.min(H - soil, top + 8 - b.t * S + Math.max(0, H - soil - top - 8 + b.t * S) * .3) / S; ask();
  }
  function zoom(f, x, y) { touch(); var n = Math.min(7, Math.max(.16, S * f)); L += x / S - x / n; T += y / S - y / n; S = n; clamp(); ask(); }
  function size() { W = innerWidth; H = innerHeight; dpr = Math.min(2, devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr; ask(); }
  function wx(i) { return i < N ? R.X(P[i]) : C.wx(i - N); } function wy(i) { return i < N ? R.Y(P[i].y) : C.wy(i - N); }
  var fly; function go(i, z) {
    cancelAnimationFrame(fly); var s0 = S, s1 = Math.max(S, z || (i < N ? 1.5 : C.tall ? 1.15 : .82)), sheet = W < 861, tx = wx(i) - (W / 2 - (sheet ? 0 : 150)) / s1, ty = wy(i) - (sheet ? H * .28 : H * .5) / s1, l0 = L, t0 = T, a = performance.now(), ms = matchMedia("(prefers-reduced-motion:reduce)").matches ? 0 : 650; untouched = false;
    if (i >= N) { var b = C.box(), m = 20 / s1; tx = Math.max(b.l - m, Math.min(tx, b.r + m - (W - (sheet ? 0 : 386)) / s1)); ty = Math.max(ty, b.t - (top + 8) / s1); }        // no empty sky beside the crown
    (function f(t) { var e = ms ? Math.min(1, (t - a) / ms) : 1; e = e < 0 ? 0 : 1 - Math.pow(1 - e, 3); S = s0 + (s1 - s0) * e; L = l0 + (tx - l0) * e; T = t0 + (ty - t0) * e; if (e < 1) stir = performance.now(); draw(); if (e < 1) fly = requestAnimationFrame(f); })(a);
  }
  function hidden(i) { var x = (wx(i) - L) * S, y = (wy(i) - T) * S; return W < 861 ? y > H - card.offsetHeight - 60 : x > W - 430 && y < 100 + card.offsetHeight; }        // under the card
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function span(p) { return (p.b ? (p.ba ? U.about + " " : "") + p.b : U.about + " " + p.y) + (p.d ? "–" + (p.db ? "?" : (p.da ? U.about + " " : "") + p.d) : ""); }
  function died(p) { return p.d ? ", " + (p.db ? U.diedby.replace("{y}", p.d) : U.died + " " + (p.da ? U.about + " " : "") + p.d) : ""; }          // db: only called dead by then; da: the entry is only probably theirs
  function who(i) { return i < N ? P[i] : A[i - N]; }
  function link(i) { var b = el("button", "p", who(i).n), d = el("dd"); b.type = "button"; b.onclick = function () { open(i, true); }; d.appendChild(b); if (i < N) d.appendChild(document.createTextNode(" (" + span(P[i]) + ")")); return d; }
  function open(i, move) {
    sel = i; var p = who(i); card.hidden = false; card.innerHTML = ""; card.scrollTop = 0; var x = el("button", "x", "×"); x.type = "button"; x.setAttribute("aria-label", U.close); x.onclick = close; card.appendChild(x);
    if (i < N) ancestor(i, p); else living(i - N, p);
    history.replaceState(null, "", i < N ? "#" + p.i : location.pathname + location.search);        // nobody above the ground gets into the address
    if (move || hidden(i)) go(i, move ? 0 : S); else ask();
  }
  function living(k, p) {
    var d = el("dl"), up = function (j) { return j + N; }, a = function (t, l) { if (!l.length) return; d.appendChild(el("dt", "", t)); l.forEach(function (j) { d.appendChild(link(j)); }); };
    card.appendChild(el("h2", "", p.n)); if (p.born) card.appendChild(el("div", "", U.nee.replace("{s}", p.born))); if (p.dead) card.appendChild(el("div", "", p.b || p.d ? [p.b && U.born + " " + p.b, p.d && U.died + " " + p.d].filter(Boolean).join(", ") : U.dead));
    if (p.town) { d.appendChild(el("dt", "", U.town)); d.appendChild(el("dd", "", p.town)); }
    a(U.parents, (p.own || p.parents).map(up).concat(p.roots)); (p.step || []).forEach(function (q) { a(U.step[A[q].s], [up(q)]); }); if (p.partner != null) a(U.partner, [up(p.partner)]);
    a(U.siblings, A.map(function (q, j) { return j; }).filter(function (j) { return j !== k && (A[j].parents.some(function (x) { return p.parents.indexOf(x) >= 0; }) || A[j].roots.some(function (x) { return p.roots.indexOf(x) >= 0; })); }).map(up));
    a(U.children, C.kids[k].filter(function (j) { return (A[j].step || []).indexOf(k) < 0; }).map(up)); A.forEach(function (q, j) { if ((q.step || []).indexOf(k) >= 0) a(U.stepchild[q.s], [up(j)]); }); card.appendChild(d);
  }
  function ancestor(i, p) {
    card.appendChild(el("h2", "", p.n + (p.nq ? " (?)" : ""))); var born = p.b ? U.born + " " + (p.ba ? U.about + " " : "") + p.b : U.est.replace("{y}", p.y); card.appendChild(el("div", "", born + died(p)));
    if (p.h) card.appendChild(el("div", "", (p.nm ? U.nomaiden : U.husband).replace("{s}", p.h)));
    if (p.mn) card.appendChild(el("div", "", U.mn));
    if (p.q || p.u) card.appendChild(el("p", "warn", p.q ? U.unproven : U.unproven2));
    if (tales[i]) { for (var n = 0; n < tales[i].length; n += 2) { var t = el("div", "tale"); t.appendChild(el("b", "", tales[i][n])); t.appendChild(document.createTextNode(tales[i][n + 1])); card.appendChild(t); } }
    var d = el("dl"), a = function (k, v) { d.appendChild(el("dt", "", k)); d.appendChild(v); };
    if (p.p) a(U.village, el("dd", "", p.p)); if (p.t) a(U.trade, el("dd", "", p.t.map(function (k) { return U.trades[k] || k; }).join(", ")));
    d.appendChild(el("dt", "", U.parents)); if (parents[i].length) parents[i].forEach(function (k) { d.appendChild(link(k)); }); else d.appendChild(el("dd", "", U.noparents));
    var c = p.c.concat(above[i].map(function (k) { return k + N; })); d.appendChild(el("dt", "", c.length > 1 ? U.children : U.child)); if (c.length) c.forEach(function (k) { d.appendChild(link(k)); }); else d.appendChild(el("dd", "", U.private));
    card.appendChild(d); var s = el("p", "src-l"), l = el("a", "", U.sources[1]); l.href = U.sources[0] + "#" + p.i; s.appendChild(l); card.appendChild(s);
  }
  function close() { sel = null; card.hidden = true; history.replaceState(null, "", location.pathname); ask(); cv.focus(); }
  // pointer: drag, pinch, click
  var pts = {}, moved = 0, dist = 0;
  function at(e) { var m = e.pointerType === "mouse", k = C.near(e.clientX, e.clientY, m ? 6 : 16); if (k != null) return k + N; if (e.clientY < -T * S) return null; return R.near(e.clientX / S + L, e.clientY / S + T, (e.pointerType === "mouse" ? 12 : 26) / S); }
  cv.addEventListener("pointerdown", function (e) { cv.setPointerCapture(e.pointerId); pts[e.pointerId] = [e.clientX, e.clientY]; if (Object.keys(pts).length === 1) moved = 0; dist = 0; cancelAnimationFrame(fly); });
  cv.addEventListener("pointermove", function (e) {
    var o = pts[e.pointerId]; if (!o) { if (e.pointerType === "mouse") { var h = at(e); if (h !== hover) { hover = h; cv.classList.toggle("hit", h != null); ask(); } } return; }
    var k = Object.keys(pts), dx = e.clientX - o[0], dy = e.clientY - o[1]; pts[e.pointerId] = [e.clientX, e.clientY]; moved += Math.abs(dx) + Math.abs(dy);
    if (k.length > 1) { var a = pts[k[0]], b = pts[k[1]], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (dist) zoom(d / dist, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); dist = d; }
    if (moved > 5) { cv.classList.add("grab"); touch(); L -= dx / S / k.length; T -= dy / S / k.length; clamp(); ask(); }
  });
  function up(e) { if (pts[e.pointerId] && Object.keys(pts).length === 1 && moved < 6 && e.type === "pointerup") { var i = at(e); if (i != null) open(i); else if (sel != null) close(); } delete pts[e.pointerId]; dist = 0; cv.classList.remove("grab"); }
  cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
  cv.addEventListener("wheel", function (e) { e.preventDefault(); if (e.ctrlKey || Math.abs(e.deltaX) < 1) zoom(Math.exp(-e.deltaY * (e.ctrlKey ? .012 : .0022)), e.clientX, e.clientY); else { touch(); L += e.deltaX / S; T += e.deltaY / S; clamp(); ask(); } }, { passive: false });
  cv.addEventListener("keydown", function (e) { var m = { ArrowLeft: [-60, 0], ArrowRight: [60, 0], ArrowUp: [0, -60], ArrowDown: [0, 60] }[e.key]; if (m) { touch(); L += m[0] / S; T += m[1] / S; clamp(); ask(); e.preventDefault(); } if (e.key === "+" || e.key === "=") zoom(1.3, W / 2, H / 2); if (e.key === "-") zoom(1 / 1.3, W / 2, H / 2); });
  addEventListener("keydown", function (e) { if (e.key === "Escape") { if (!list.hidden) { list.hidden = true; q.value = ""; } else if (sel != null) close(); } });
  document.getElementById("zin").onclick = function () { zoom(1.45, W / 2, H / 2); }; document.getElementById("zout").onclick = function () { zoom(1 / 1.45, W / 2, H / 2); }; document.getElementById("fit").onclick = function () { cancelAnimationFrame(fly); untouched = false; fit(); };
  function flat(s) { return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); }
  var hay = P.map(function (p) { return flat(p.n + " " + (p.h || "") + " " + (p.p || "") + " " + (p.dp || "")); });
  hay = hay.concat(A.map(function (p) { return flat(p.n + " " + (p.born || "") + " " + (p.town || "")); }));
  function line(i) { var p = who(i); return p.n + (i < N ? ", " + span(p) + (p.p ? ", " + p.p : "") : (p.born ? ", " + U.nee.replace("{s}", p.born) : "") + (p.b && p.d ? ", " + p.b + "–" + p.d : "") + (p.town ? ", " + p.town : "")); }
  var all = A.map(function (p, k) { return k + N; }).concat(order);
  q.addEventListener("input", function () {
    var w = flat(q.value).split(/\s+/).filter(Boolean); list.innerHTML = ""; list.hidden = !w.length; if (!w.length) return;
    var f = all.filter(function (i) { return w.every(function (x) { return hay[i].indexOf(x) >= 0; }); }).slice(0, 40);
    if (!f.length) { var n = el("li"); n.appendChild(el("span", "", U.noresult)); list.appendChild(n); }
    f.forEach(function (i) { var l = el("li"), b = el("button", "", line(i)); b.type = "button"; b.onclick = function () { list.hidden = true; q.value = ""; open(i, true); }; l.appendChild(b); list.appendChild(l); });
  });
  q.form.addEventListener("submit", function (e) { e.preventDefault(); var b = list.querySelector("button"); if (b) b.click(); });
  function again() { var o = [S, L, T]; start(); if (!untouched) { S = o[0]; L = o[1]; T = o[2]; clamp(); } }
  addEventListener("resize", function () { size(); again(); }); function hash() { var h = location.hash.slice(1), i = P.findIndex(function (p) { return p.i === h; }); if (i >= 0) open(i, true); }
  addEventListener("hashchange", hash); size(); start(); if (location.hash) hash();
  if (document.fonts) document.fonts.ready.then(function () { C.x0 = null; again(); });        // the widths of the names decide who stands where
})();
