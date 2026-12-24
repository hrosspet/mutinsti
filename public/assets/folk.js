/* The folk look of the site: motifs of Slovak embroidery and of modrotisk, the blue printed cloth. Above the ground a village on the horizon;
   deep down the earth turns into indigo cloth that ends in a printed hem with lace: the same village at night. All motifs are drawn here. No libraries. */
(function () {
  "use strict";
  var doc = document.documentElement, PRINT = "#E6EDFF", NIGHT = "#0E1433";
  function seeded(a) { return function () { a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  function dot(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); }

  // ---- edges, as pictures for the style sheet
  function svg(w, h, s) { return 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + " " + h + '">' + s + "</svg>") + '")'; }
  function circ(x, y, r, c) { return '<circle cx="' + (+x).toFixed(1) + '" cy="' + (+y).toFixed(1) + '" r="' + r + '"' + (c ? ' fill="' + c + '"' : "") + "/>"; }
  function lace() { // lace in the colour of the page below it, so that the cloth ends in lace without an edge
    var s = "", i, a, holes = ""; function hole(x, y, r) { return "M" + (x - r).toFixed(2) + " " + y.toFixed(2) + "a" + r + " " + r + " 0 1 0 " + 2 * r + " 0a" + r + " " + r + " 0 1 0 " + -2 * r + " 0Z"; }
    for (i = 0; i < 9; i++) { a = Math.PI * (i + .5) / 9; holes += hole(30 - Math.cos(a) * 22.5, 34 - Math.sin(a) * 22.5, 2); }
    for (i = 0; i < 7; i++) { a = Math.PI * i / 6; holes += hole(30 - Math.cos(a) * 12, 32 - Math.sin(a) * 12, 2.7); } holes += hole(30, 31, 3.2);
    for (i = 0; i < 10; i++) { holes += hole(3 + i * 6, 40.5, 1.5); s += circ(3 + i * 6, 49, 3); }
    for (i = 0; i < 11; i++) { a = Math.PI * (i + .5) / 11; s += circ(30 - Math.cos(a) * 28.6, 34 - Math.sin(a) * 28.6, 2.5); }
    return svg(60, 52, '<g fill="#F6F9F5"><path fill-rule="evenodd" d="M0 49V34A30 29 0 0 1 60 34V49Z' + holes + '"/>' + s + "</g>"); }
  function seeds() { return svg(140, 140, '<g fill="' + PRINT + '" fill-opacity=".14">' + circ(35, 35, 1.6) + circ(105, 105, 1.6) + circ(105, 30, 1) + circ(32, 108, 1) + "</g>"); }

  // ---- the motifs of the prints. P: print, B: what shows through, MID: half tone
  function motifs(P, B, MID, R, W, O) { // W: walls, O: windows, if they differ from P and B
    W = W || P; O = O || B;
    function leafy(x, y, a, k) { // vine leaf with veins
      return '<g transform="translate(' + x + " " + y + ") rotate(" + a + ") scale(" + k + ')"><path fill="' + P + '" d="M0 0C-7 3 -13 0 -14 -6C-22 -5 -27 -11 -23 -18C-30 -23 -29 -32 -21 -34C-21 -42 -13 -46 -7 -42C-5 -50 -1 -54 0 -58C1 -54 5 -50 7 -42C13 -46 21 -42 21 -34C29 -32 30 -23 23 -18C27 -11 22 -5 14 -6C13 0 7 3 0 0Z"/><path fill="' + MID + '" d="M2 -4C9 -3 13 -6 12 -10C19 -10 21 -15 17 -20C10 -17 5 -11 2 -4ZM-3 -20C-9 -24 -15 -26 -20 -24C-19 -19 -12 -15 -3 -17Z"/><path fill="none" stroke="' + B + '" stroke-width="1.7" stroke-linecap="round" d="M0 0V-48M0 -12L-17 -13M0 -12L17 -13M0 -20L-21 -27M0 -20L21 -27M0 -30L-12 -39M0 -30L12 -39"/></g>'; }
    function grapes(x, y, k) { var s = '<g transform="translate(' + x + " " + y + ") scale(" + k + ')"><path fill="none" stroke="' + P + '" stroke-width="1.6" d="M0 -10C2 -6 0 -3 0 0"/>'; [5, 5, 4, 3, 2, 1].forEach(function (n, r) { for (var i = 0; i < n; i++) { var gx = (i - (n - 1) / 2) * 7.4 + (r === 1 ? 3 : 0), gy = r * 6.4 + 3; s += circ(gx, gy, 3.7, (i + r) % 3 ? P : MID) + circ(gx + 1, gy + 1, 1, B); } }); return s + "</g>"; }
    function curl(x, y, k, m) { return '<path transform="translate(' + x + " " + y + ") scale(" + k * (m || 1) + " " + k + ')" fill="none" stroke="' + P + '" stroke-width="' + 1.3 / k + '" stroke-linecap="round" d="M0 0C8 -8 20 -10 24 -1C27 7 16 12 13 5C11 0 18 -2 19 2"/>'; }
    function flower(x, y, r) { var s = ""; for (var i = 0; i < 8; i++) s += '<ellipse transform="translate(' + x + " " + y + ") rotate(" + i * 45 + ')" cx="0" cy="' + -r * .66 + '" rx="' + r * .25 + '" ry="' + r * .4 + '" fill="' + (i % 2 ? MID : P) + '"/>'; return s + circ(x, y, r * .24, P) + circ(x, y, r * .1, B); }
    function stem(d, w) { return '<path fill="none" stroke="' + P + '" stroke-width="' + (w || 1.6) + '" stroke-linecap="round" d="' + d + '"/>'; }
    function hill(x, w, y) { var s = stem("M" + x + " " + y + "C" + (x + w * .2) + " " + (y - 13) + " " + (x + w * .75) + " " + (y - 13) + " " + (x + w) + " " + y); for (var i = 1; i < 5; i++) s += stem("M" + (x + w * (.12 + .03 * i + R() * .1)) + " " + (y - 6 + i * 4.6) + "H" + (x + w * (.86 - .04 * i - R() * .1)), 1); return s; }
    function church(x, y, k) { return '<g transform="translate(' + x + " " + y + ") scale(" + k + ')"><path fill="' + W + '" d="M-15 0V-62H15V0Z"/><path fill="' + MID + '" d="M-18 -62C-12 -70 -9 -78 -8 -88C-5 -92 5 -92 8 -88C9 -78 12 -70 18 -62Z"/><path fill="' + P + '" d="M-7 -90C-7 -98 -2 -102 0 -116C2 -102 7 -98 7 -90Z"/><path stroke="' + P + '" stroke-width="1.8" d="M0 -114V-130M-5 -125H5"/><path fill="' + W + '" d="M15 0V-36H72V0Z"/><path fill="' + MID + '" d="M13 -36L25 -58H66L76 -36Z"/><path fill="' + W + '" d="M72 0V-28C80 -28 84 -22 84 -14V0Z"/><g fill="' + O + '"><path d="M-5 0V-14A5 5 0 0 1 5 -14V0ZM-4 -44V-50A4 4 0 0 1 4 -50V-44ZM26 -9V-22A4 5 0 0 1 34 -22V-9ZM42 -9V-22A4 5 0 0 1 50 -22V-9ZM58 -9V-22A4 5 0 0 1 66 -22V-9Z"/>' + circ(0, -30, 3.4) + '</g><path stroke="' + B + '" stroke-width="1" d="M-15 -38H15M-15 -58H15M28 -52H64M24 -46H69M20 -41H73"/></g>'; }
    function house(x, y, w, k) { return '<g transform="translate(' + x + " " + y + ") scale(" + k + ')"><path fill="' + W + '" d="M0 0V-20H' + w + 'V0Z"/><path fill="' + MID + '" d="M-5 -19L8 -40H' + (w - 8) + "L" + (w + 5) + ' -19Z"/><path fill="' + W + '" d="M' + (w - 16) + " -36V-48H" + (w - 10) + 'V-36Z"/><g fill="' + O + '"><path d="M7 -6V-14H14V-6ZM' + (w - 14) + " -6V-14H" + (w - 7) + "V-6ZM" + (w / 2 - 3.5) + " 0V-13H" + (w / 2 + 3.5) + 'V0Z"/></g><path stroke="' + B + '" stroke-width=".9" d="M4 -33H' + (w - 4) + "M0 -27H" + w + '"/></g>'; }
    function fir(x, y, h) { var s = stem("M" + x + " " + y + "V" + (y - h), 1.5); for (var i = 0; i < 5; i++) { var v = y - h + (i + .6) * h / 6, w = 3 + i * h / 17; s += stem("M" + (x - w) + " " + (v + w * .7) + "L" + x + " " + v + "L" + (x + w) + " " + (v + w * .7), 1.5); } return s; }
    return { leafy: leafy, grapes: grapes, curl: curl, flower: flower, stem: stem, hill: hill, church: church, house: house, fir: fir };
  }
  // the hem: vine, flowers, a village with its church, printed in white
  function hem() {
    var P = PRINT, MID = "#9FB2E6", o = "", M = motifs(P, NIGHT, MID, seeded(21)), leafy = M.leafy, grapes = M.grapes, curl = M.curl, flower = M.flower, stem = M.stem, hill = M.hill, church = M.church, house = M.house, fir = M.fir;
    var g = 166, x; for (x = 4; x < 1200; x += 8) o += circ(x, 16, 1.5, P) + circ(x, 198, 1.5, P) + circ(x + 4, 205, 1, P);
    // vine
    o += stem("M0 120C40 70 80 70 118 110S200 160 246 104S330 66 372 100") + leafy(52, 84, -18, .82) + leafy(152, 134, 158, .74) + leafy(262, 92, 12, .9) + grapes(98, 104, .92) + grapes(318, 88, .86) + grapes(206, 150, .5) + curl(120, 96, 1) + curl(236, 116, 1, -1) + curl(8, 112, .9) + curl(344, 78, .9) + flower(196, 74, 14) + flower(30, 150, 11) + flower(352, 150, 12) + stem("M196 88C200 104 196 118 206 136", 1.2) + flower(108, 58, 9);
    // the church on its hill
    o += hill(392, 250, g) + church(486, g - 8, .95) + fir(430, g - 5, 34) + fir(446, g - 7, 46) + fir(590, g - 7, 44) + fir(606, g - 4, 32);
    // flowers in the middle
    o += stem("M650 128C690 70 730 78 760 112S820 156 850 118") + leafy(690, 92, -24, .74) + leafy(800, 134, 168, .7) + flower(742, 86, 17) + flower(828, 90, 12) + flower(668, 148, 12) + grapes(772, 116, .8) + curl(840, 122, .9) + curl(700, 120, 1);
    // three houses under the hills
    o += '<path fill="none" stroke="' + MID + '" stroke-width="1.4" d="M872 118C900 92 924 74 950 66C972 84 986 88 1004 78C1024 58 1040 50 1058 58C1090 78 1110 98 1150 116"/>' + hill(868, 296, g) + house(908, g - 6, 48, 1) + house(972, g - 10, 40, 1.08) + house(1034, g - 9, 56, 1) + fir(894, g - 2, 40) + fir(1106, g - 6, 48) + fir(1122, g - 4, 36) + stem("M1164 134C1176 128 1188 128 1200 120") + leafy(1178, 122, 20, .5);
    return svg(1200, 214, o); }

  // ---- the hem by day, for the horizon: the same groups in blue on the sky. Every group stands on y = 0
  var DAY = { P: "#5C80BD", B: "#DCEAF0", MID: "#7C9DD0", W: "#FFFFFF", O: "#5C80BD" };
  function groups() {
    var M = motifs(DAY.P, DAY.B, DAY.MID, seeded(21), DAY.W, DAY.O), line = function (d) { return '<path fill="none" stroke="' + DAY.MID + '" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" d="' + d + '"/>'; };
    return { // name: [width, picture]
      church: [250, M.hill(0, 250, 0) + M.church(94, -8, .95) + M.fir(38, -5, 34) + M.fir(54, -7, 46) + M.fir(198, -7, 44) + M.fir(214, -4, 32)],
      houses: [296, line("M4 -48C32 -74 56 -92 82 -100C104 -82 118 -78 136 -88C156 -108 172 -116 190 -108C222 -88 242 -68 282 -50") + M.hill(0, 296, 0) + M.house(40, -6, 48, 1) + M.house(104, -10, 40, 1.08) + M.house(166, -9, 56, 1) + M.fir(26, -2, 40) + M.fir(238, -6, 48) + M.fir(254, -4, 36)],
      two: [190, M.hill(0, 190, 0) + M.house(34, -6, 48, 1) + M.house(98, -8, 40, 1.08) + M.fir(20, -2, 40) + M.fir(158, -5, 44)],
      vine: [216, M.stem("M0 -44C40 -102 80 -94 110 -60S170 -16 200 -54") + M.leafy(40, -80, -24, .74) + M.leafy(150, -38, 168, .7) + M.flower(92, -86, 17) + M.flower(178, -82, 12) + M.flower(18, -24, 12) + M.grapes(122, -56, .8) + M.curl(190, -50, .9) + M.curl(50, -52, 1)],
      peak: [330, line("M0 0C28 -8 52 -30 74 -50C82 -57 86 -62 90 -72L104 -78L112 -98L130 -104L138 -117L152 -114L165 -124L180 -118L190 -106L208 -100L218 -80L234 -70C258 -52 286 -18 330 0") + line("M128 -88L122 -68M160 -100L158 -76M192 -88L200 -70")],
      hills: [330, line("M0 0C40 -34 66 -58 98 -62C130 -62 142 -38 168 -40C200 -64 222 -84 250 -80C284 -70 300 -34 330 -8") ],
      firs: [96, M.hill(0, 96, 0) + M.fir(26, -4, 36) + M.fir(44, -6, 50) + M.fir(64, -5, 40)] };
  }
  function place(list, k) { var G = groups(); return list.map(function (t) { return '<g transform="translate(' + t[1].toFixed(1) + " " + t[2].toFixed(1) + ") scale(" + (k * (t[3] || 1)).toFixed(3) + ')">' + G[t[0]][1] + "</g>"; }).join(""); }

  // ---- what the scripts of the tree and the home page take from here
  var BLUE = [[3000, "#2B2019"], [1868, "#47301F"], [1800, "#6B4326"], [1722, "#4B4148"], [1645, "#2C3558", 1], [1572, "#171E45", 1], [1527, NIGHT, 2]];
  var tile = document.createElement("canvas"), tg = tile.getContext("2d"); tile.width = tile.height = 280; tg.scale(2, 2); tg.fillStyle = "rgba(230,237,255,.14)"; [[35, 35, 1.6], [105, 105, 1.6], [105, 30, 1], [32, 108, 1]].forEach(function (d) { dot(tg, d[0], d[1], d[2]); });
  window.THEME = { layers: BLUE, halo: function (y) { return y < 1646 ? "rgba(15,19,48,.86)" : "rgba(32,25,20,.82)"; },
    print: function (g, left, top, scale) { var s = scale / Math.pow(2, Math.round(Math.log2(scale))), m = g.createPattern(tile, "repeat"); m.setTransform(new DOMMatrix([s / 2, 0, 0, s / 2, -left * scale, -top * scale])); g.fillStyle = m; g.fill(); },
    land: function (g, w, x, y, k) { // the tree page: one village beside the crown, only hills and firs further out. x, y: foot of the trunk on the screen, k: scale of the crown
      if (!scene) scene = [LAND, HILLS].map(function (o) { var m = new Image(); m.onload = function () { dispatchEvent(new Event("resize")); }; m.src = svg(o.w, o.h, place(o.list, 1)).slice(5, -2); return m; });
      if (!scene[0].naturalWidth || !scene[1].naturalWidth) return;
      var T = LAND.w * k, a = x - T / 2, i; g.save(); g.globalAlpha = k < .45 ? .95 : .7;
      for (i = -Math.ceil(a / T); a + i * T < w; i++) { // the hills are mirrored on the left
        var l = a + i * T; if (l + T <= 0) continue;
        g.save(); g.translate(i < 0 ? l + T : l, y - LAND.h * k); g.scale(i < 0 ? -k : k, k); g.drawImage(scene[i ? 1 : 0], 0, 0, LAND.w, LAND.h); g.restore();
      } g.restore();
    } };
  var scene = null, LAND = { w: 2800, h: 260, list: [["church", 452, 236], ["firs", 900, 236], ["two", 1690, 236], ["peak", 2080, 214]] }, HILLS = { w: 2800, h: 260, list: [["hills", 120, 214], ["firs", 560, 236], ["hills", 860, 214, 1.15], ["firs", 1420, 236], ["firs", 1690, 236, .8], ["hills", 1980, 214, .9], ["firs", 2480, 236]] };

  // the pear tree of the song: nothing on it
  function bare() {
    var INK = "#17351F", s = "", arm = function (d, w) { ["", ' transform="matrix(-1 0 0 1 180 0)"'].forEach(function (t) { s += '<path' + t + ' stroke-width="' + w + '" d="' + d + '"/>'; }); };
    arm("M90 118C88 98 70 94 56 92C36 89 26 74 34 62C40 53 53 58 50 67C48 72 42 70 43 66", 4);
    arm("M90 92C86 76 70 72 60 62C48 50 52 32 66 32C77 32 79 46 70 48C65 49 63 43 67 41", 3.4);
    arm("M90 84C89 62 86 50 77 36C68 22 74 8 84 10C92 12 91 23 84 22", 2.8); s += '<path stroke-width="2.4" d="M90 84V34"/>';
    arm("M56 92C44 94 32 102 20 100C8 98 8 84 17 83C24 82 26 91 20 92", 3); arm("M60 62C54 62 46 58 42 50", 2.4); arm("M36 88C30 84 22 76 20 68", 2.2); 
    return '<svg viewBox="0 0 180 176" aria-hidden="true"><g fill="none" stroke="' + INK + '" stroke-linecap="round">' + s + '</g><path fill="' + INK + '" d="M88.600 66H91.400C94 104 95 142 107 166H73C85 142 86 104 88.600 66Z"/><g fill="none" stroke="' + INK + '" stroke-width="2" stroke-linecap="round"><path d="M22 167H158M44 172H138"/></g></svg>'; }

  // ---- the page
  doc.classList.add("folk"); [["lace", lace()], ["hem", hem()], ["seeds", seeds()]].forEach(function (v) { doc.style.setProperty("--" + v[0], v[1]); });
  function dress() {
    var earth = document.querySelector(".earth"), hero = document.querySelector(".hero"), e; if (!earth) return;
    e = document.createElement("div"); e.className = "hem"; e.setAttribute("aria-hidden", "true"); earth.parentNode.insertBefore(e, earth.nextSibling);
    var v = document.createElement("div"); v.className = "village"; v.setAttribute("aria-hidden", "true"); hero.insertBefore(v, hero.firstChild);
    function put() { // the groups of the hem along the horizon, as many as fit beside the tree
      var r = hero.getBoundingClientRect(), box = document.querySelector(".treebox").getBoundingClientRect(), motto = hero.querySelector(".fallen").getBoundingClientRect(), last = hero.querySelector(".words").lastElementChild.getBoundingClientRect(), w = Math.round(r.width), T = box.left + box.width / 2, c = box.width / 2, h, list, k;
      if (w <= 860) { h = 300; k = .66; list = [["two", 6, h - (r.bottom - motto.top) - 22], ["church", w - 250 * k - 4, h - 46]]; }
      else {
        var from = r.width * .05 - 12, room = T - c * .2 - from, free = r.bottom - last.bottom - 30, G = groups(), names = ["houses", "church", "vine"], sum; k = Math.max(.8, Math.min(1.15, free / 175, room / 850)); h = 300;
        while ((sum = names.reduce(function (a, n) { return a + G[n][0] * k; }, 0)) + names.length * 24 > room) names.pop();
        var gap = (room - sum) / names.length, x = from; list = names.map(function (n) { var t = [n, x, h - (n === "vine" ? 40 : 46)]; x += G[n][0] * k + gap; return t; });
        var at = T + c * .3, m = Math.min(1.2, (w - 14 - at) / 330 / k); list.push(["peak", at, h - (r.bottom - motto.top) - 22, m]);
      }
      v.innerHTML = '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + " " + h + '">' + place(list, k) + "</svg>";
    }
    var verse = document.querySelector(".verse"); if (verse) verse.insertAdjacentHTML("afterbegin", bare());
    put(); addEventListener("resize", put); if (document.fonts) document.fonts.ready.then(put);
  }
  document.addEventListener("DOMContentLoaded", dress);
})();
