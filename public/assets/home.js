(function () {
  "use strict";
  var D = window.FAM, U = window.UI, earth = document.getElementById("roots"), cv = earth.querySelector("canvas"), R = new Roots(cv, D);
  var hud = earth.querySelector(".hud"), hy = hud.querySelector("b"), hn = hud.querySelector("span"), tip = earth.querySelector(".tip"), stories = [].slice.call(earth.querySelectorAll(".story"));
  var still = matchMedia("(prefers-reduced-motion:reduce)").matches, W, H, K, dpr, small, maxFront = 0, order,
    thin = Math.min(1, Math.sqrt(500 / D.people.length)), big = Math.max(4, D.people.length / 100);      // a bigger tree gets thinner roots and names only on the bigger ones
  function size() {
    W = earth.clientWidth; H = Math.max(window.innerHeight, cv.clientHeight); small = W <= 860; dpr = Math.min(2, window.devicePixelRatio || 1); K = (small ? 30 : 24) * Math.min(1.3, Math.max(1, stories.length / 27));          // pixels per year: with more stories the years need more room, so that a story stands near its year
    cv.width = W * dpr; cv.height = H * dpr;
    var tr = document.querySelector(".treebox").getBoundingClientRect(), trunk = tr.left + tr.width / 2;
    if (small) R.layout({ x0: 14, sx: W - 28, trunk: trunk, k: K, wide: .72 * thin });
    else { var x0 = Math.max(470, W * .335), m = Math.max(30, W * .035); R.layout({ x0: x0, sx: W - x0 - m, trunk: trunk, k: K, wide: Math.min(1.25, W / 1300) * thin }); }
    // stories stand at the year they happened; where they would overlap, the whole group is spread evenly around its years
    var y = small ? 420 : 330, gap = small ? 84 : 44, off = 0, groups = [];
    stories.forEach(function (s) {
      groups.push({ sum: R.Y(+s.dataset.y) - 12 - off, n: 1 }); off += s.offsetHeight + gap;
      for (var a, b; groups.length > 1 && (b = groups[groups.length - 1], a = groups[groups.length - 2], b.sum / b.n < a.sum / a.n);) { groups.pop(); a.sum += b.sum; a.n += b.n; }
    });
    off = 0; var places = []; groups.forEach(function (g) { for (var n = 0; n < g.n; n++) places.push(g.sum / g.n); });
    stories.forEach(function (s, i) {
      y = Math.max(y, places[i] + off); off += s.offsetHeight + gap; s.style.top = y + "px"; s._y = y;
      var c = LAYERS[0][1]; LAYERS.forEach(function (l, n) { if (n && R.Y(l[0]) < y + 60) c = l[1]; }); s.style.setProperty("--layer", c);
      y += s.offsetHeight + gap;
    });
    var end = Math.max(y + 460, R.Y(D.first) + 560); earth.style.height = end + "px";
    order = D.people.map(function (p, i) { return i; }).sort(function (a, b) { return (D.people[b].L ? 1e4 : 0) + D.people[b].w - (D.people[a].L ? 1e4 : 0) - D.people[a].w; });
    draw();
  }
  var tick = false;
  function draw() {
    tick = false; var top = Math.max(0, Math.min(-earth.getBoundingClientRect().top, earth.offsetHeight - H)), raw = -earth.getBoundingClientRect().top;
    if (raw < -H * 1.1 || raw > earth.offsetHeight) return;
    maxFront = Math.max(maxFront, raw + H * .93); R.front = still ? 1e9 : maxFront;
    var v = { w: W, h: H, top: top, left: 0, scale: 1, dpr: dpr }; R.draw(v); var g = R.g;
    if (!small) stories.forEach(function (s) { // hairline from the story to the root it belongs to
      var p = R.along(+s.dataset.i, +s.dataset.y); if (Math.max(p[1], s._y) < top - 60 || Math.min(p[1], s._y) > top + H + 60) return;
      var ax = s.offsetLeft + s.offsetWidth + 14, ay = s._y + 40 - top, f = Math.min(1, Math.max(0, (R.front - p[1]) / 90)); if (!f) return;
      g.globalAlpha = .8 * f; g.strokeStyle = "#F3E9D2"; g.lineWidth = 1; g.beginPath(); g.moveTo(ax, ay); g.lineTo(ax + 22, ay); g.lineTo(p[0], p[1] - top); g.stroke();
      g.fillStyle = "#F3E9D2"; g.beginPath(); g.arc(p[0], p[1] - top, 5, 0, 6.3); g.fill(); g.fillStyle = "#2B2019"; g.beginPath(); g.arc(p[0], p[1] - top, 2.3, 0, 6.3); g.fill(); g.globalAlpha = 1;
    });
    if (!small) R.labels({ w: W, h: H, top: top, left: 0, scale: 1, blocked: [[0, -1e4, R.x0 - 60, 1e5], [W - 250, H - 125, W, H]] }, order.filter(function (i) { var p = D.people[i]; return p.L || p.w > (p.y < 1640 ? 0 : p.y < 1700 ? 3 : big); })      /* few people that deep: room for more names */, 14);
    var year = Math.round(D.ground - (raw + H * .5) / K); hud.classList.toggle("on", raw > -H * .35 && year >= D.first - 3);
    hy.textContent = year; var n = R.alive(year); hn.textContent = n === 1 ? U.hud1 : U.hud.replace("{n}", n);
  }
  function ask() { if (!tick) { tick = true; requestAnimationFrame(draw); } }
  addEventListener("scroll", ask, { passive: true }); var rt; addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { if (earth.clientWidth !== W || Math.abs(innerHeight - H) > 140) size(); }, 120); });
  // who is it?
  function show(e, tap) {
    var b = earth.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, i = (e.target.closest && e.target.closest(".story,.groundnote,.bottom")) ? null : R.near(x, y, tap ? 26 : 15);
    if (i !== R.hi) { R.hi = i; ask(); }
    if (i == null) { tip.style.display = "none"; cv.style.cursor = ""; return null; }
    var p = D.people[i]; tip.innerHTML = ""; var s = document.createElement("b"); s.textContent = p.n; tip.appendChild(s);
    tip.appendChild(document.createTextNode(" " + (p.b ? (p.ba ? "~" : "") + p.b : "~" + p.y) + (p.d ? "–" + (p.db ? "?" : (p.da ? "~" : "") + p.d) : "") + (p.p ? ", " + p.p : "")));
    if (tap) { var a = document.createElement("a"); a.href = U.tree + "#" + p.i; a.textContent = U.open; tip.appendChild(document.createElement("br")); tip.appendChild(a); }
    tip.style.display = "block"; var hw = tip.offsetWidth / 2 + 8; tip.style.left = Math.min(W - hw, Math.max(hw, x)) + "px"; tip.style.top = y + "px"; cv.style.cursor = "pointer"; return i;
  }
  earth.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse") show(e); });
  earth.addEventListener("pointerleave", function () { if (R.hi != null) { R.hi = null; ask(); } tip.style.display = "none"; });
  earth.addEventListener("click", function (e) { if (e.target.closest("a")) return; var t = window.matchMedia("(hover:none)").matches, i = show(e, t); if (i != null && !t) location.href = U.tree + "#" + D.people[i].i; });
  // the one fruit that falls: an apple comes to rest on its side, a pear lies longer
  var drop = document.getElementById("drop"), motto = document.querySelector(".fallen");
  if (drop) {
    var y0 = +drop.dataset.y, apple = U.fruit === "apple", tilt = apple ? 64 : 76, y1 = apple ? 968 : 966, x0 = +drop.dataset.x;
    if (still || !drop.animate) { drop.setAttribute("transform", "translate(" + (x0 + 42) + " " + (y1 - 4) + ") rotate(" + tilt + ")"); motto.style.opacity = 1; }
    else {
      motto.style.opacity = 0;
      setTimeout(function () {
        var t0 = performance.now(), dy = y1 - y0;
        (function f(t) {
          var s = (t - t0) / 1000, a, r, x;
          if (s < .9) { r = Math.sin(s * 9) * 7 * s; a = 0; x = 0; }
          else { var q = s - .9, T = Math.sqrt(2 * dy / 1500); if (q < T) { a = 750 * q * q; r = 12 * q; x = 0; } else { var b = q - T, T2 = .34; a = dy; r = Math.min(tilt, 12 * T + b * 170); x = Math.min(42, b * 95); if (b < T2) a -= 4 * 34 * (b / T2) * (1 - b / T2); if (b > .5) { drop.setAttribute("transform", "translate(" + (x0 + 42) + " " + (y1 - 4) + ") rotate(" + tilt + ")"); motto.style.transition = "opacity .8s"; motto.style.opacity = 1; return; } } }
          drop.setAttribute("transform", "translate(" + (x0 + x) + " " + (y0 + a) + ") rotate(" + r + ")"); requestAnimationFrame(f);
        })(t0);
      }, 1100);
    }
  }
  // the realm
  var svg = document.getElementById("realm-map"), rg = document.getElementById("realm-year"), out = document.getElementById("realm-out"), btn = document.getElementById("realm-play"), dots = {}, NS = "http://www.w3.org/2000/svg", layer = svg.querySelector(".dots");
  var home = D.people.map(function (p) { var q = p, n = 0; while (q && !q.p && n++ < 20) q = q.c.length ? D.people[q.c[0]] : null; return q && q.p; });
  Object.keys(D.places).forEach(function (k) { var c = document.createElementNS(NS, "circle"), t = document.createElementNS(NS, "title"); t.textContent = k; c.setAttribute("cx", D.places[k][0]); c.setAttribute("cy", D.places[k][1]); c.setAttribute("r", 0); c.setAttribute("class", "dot"); c.appendChild(t); layer.appendChild(c); dots[k] = c; });
  function realm(y) {
    var cnt = {}, me = {}, all = 0;
    D.people.forEach(function (p, i) { if (p.y > y || (p.d || p.y + 62) < y) return; all++; var h = home[i]; if (!h) return; if (p.dp && p.d && y > p.y + 35 && p.p) h = p.dp; cnt[h] = (cnt[h] || 0) + 1; if (p.L) me[h] = 1; });
    for (var k in dots) { dots[k].setAttribute("r", cnt[k] ? (3.5 + Math.sqrt(cnt[k]) * 3.3) * (small ? 1.4 : 1) : 0); dots[k].setAttribute("class", "dot" + (me[k] ? " me" : "")); if (me[k] && dots[k].nextSibling) layer.appendChild(dots[k]); }
    out.textContent = U.realm.replace("{y}", y).replace("{n}", all).replace("{v}", Object.keys(cnt).length); rg.value = y;
  }
  rg.addEventListener("input", function () { stop(); realm(+rg.value); });
  var run = null; function stop() { if (run) { cancelAnimationFrame(run); run = null; } btn.textContent = U.play; }
  btn.addEventListener("click", function () {
    if (run) { stop(); return; } btn.textContent = U.pause; var t0 = performance.now(), a = +rg.min, b = +rg.max;
    (function f(t) { var y = Math.round(a + (t - t0) / 1000 * 26); if (y >= b) { realm(b); stop(); return; } realm(y); run = requestAnimationFrame(f); })(t0);
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(size); size(); realm(+rg.value);
})();
