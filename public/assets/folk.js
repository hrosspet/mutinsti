/* The drawings of the site: a South Bohemian village in the manner of modrotisk, the blue printed cloth. Above the ground it stands on the horizon in blue;
   deep down the earth turns into indigo cloth that ends in a printed hem with lace: the same village at night. All motifs are drawn here. No libraries. */
(function () {
  "use strict";
  var doc = document.documentElement, PRINT = "#E6EDFF", NIGHT = "#0E1433";

  function dot(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); }

  // ---- edges, as pictures for the style sheet
  function svg(w, h, s) { return 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + " " + h + '">' + s + "</svg>") + '")'; }
  function circ(x, y, r, c) { return '<circle cx="' + n1(+x) + '" cy="' + n1(+y) + '" r="' + n1(r) + '"' + (c ? ' fill="' + c + '"' : "") + "/>"; }
  function lace() { // lace in the colour of the page below it, so that the cloth ends in lace without an edge
    var s = "", i, a, holes = ""; function hole(x, y, r) { return "M" + (x - r).toFixed(2) + " " + y.toFixed(2) + "a" + r + " " + r + " 0 1 0 " + 2 * r + " 0a" + r + " " + r + " 0 1 0 " + -2 * r + " 0Z"; }
    for (i = 0; i < 9; i++) { a = Math.PI * (i + .5) / 9; holes += hole(30 - Math.cos(a) * 22.5, 34 - Math.sin(a) * 22.5, 2); }
    for (i = 0; i < 7; i++) { a = Math.PI * i / 6; holes += hole(30 - Math.cos(a) * 12, 32 - Math.sin(a) * 12, 2.7); } holes += hole(30, 31, 3.2);
    for (i = 0; i < 10; i++) { holes += hole(3 + i * 6, 40.5, 1.5); s += circ(3 + i * 6, 49, 3); }
    for (i = 0; i < 11; i++) { a = Math.PI * (i + .5) / 11; s += circ(30 - Math.cos(a) * 28.6, 34 - Math.sin(a) * 28.6, 2.5); }
    return svg(60, 52, '<g fill="#F6F9F5"><path fill-rule="evenodd" d="M0 49V34A30 29 0 0 1 60 34V49Z' + holes + '"/>' + s + "</g>"); }
  function seeds() { return svg(140, 140, '<g fill="' + PRINT + '" fill-opacity=".14">' + circ(35, 35, 1.6) + circ(105, 105, 1.6) + circ(105, 30, 1) + circ(32, 108, 1) + "</g>"); }

  // ---- the motifs of the prints. P: print, B: what shows through, MID: half tone, W: walls, O: windows, F: thin frame lines on the walls
  function n1(v) { return String(Math.round(v * 100) / 100); }
  function motifs(P, B, MID, W, O, F, LW) {
    W = W || P; O = O || B; F = F || B; LW = LW || 1; var BAR = O === W ? F : W;
    function at(x, y, k, s, m) { return '<g transform="translate(' + n1(x) + " " + n1(y) + ") scale(" + (m ? -k : k) + " " + k + ')">' + s + "</g>"; }
    function fill(d, c) { return '<path fill="' + (c || P) + '" d="' + d + '"/>'; }
    function stem(d, w, c) { return '<path fill="none" stroke="' + (c || P) + '" stroke-width="' + (w || 1.6) + '" stroke-linecap="round" stroke-linejoin="round" d="' + d + '"/>'; }
    function thin(d, w) { return '<path fill="none" stroke="' + F + '" stroke-width="' + n1((w || .9) * LW) + '" d="' + d + '"/>'; }
    // the left half of an outline from the foot to the top (x counted outwards from the middle); the right half is its mirror
    function sym(p) {
      var d = "", i, s, e; p.forEach(function (s, i) { d += (i ? s.length > 2 ? "C" : "L" : "M") + s.map(function (v, j) { return j % 2 ? v : -v; }).join(" "); });
      for (i = p.length - 1; i > 0; i--) { s = p[i]; e = p[i - 1].slice(-2); d += s.length > 2 ? "C" + [s[2], s[3], s[0], s[1], e[0], e[1]].join(" ") : "L" + e.join(" "); } return d; }
    function arch(x, y, w, h, r) { return "M" + n1(x - w / 2) + " " + y + "V" + n1(y - h + r) + "A" + w / 2 + " " + r + " 0 0 1 " + n1(x + w / 2) + " " + n1(y - h + r) + "V" + y + "Z"; }
    function pane(x, y, w, h) { return "M" + n1(x - w / 2) + " " + y + "v" + -h + "h" + w + "v" + h + "Z"; }
    function hole(d) { return fill(d, O) + (O === W ? thin(d, .8) : ""); } // where walls and windows have one colour, a line shows the window
    function roof(d, e) { return fill(d, MID) + (MID === W && e ? thin(e) : ""); }
    function disc(x, y, r) { return "M" + (x - r) + " " + y + "a" + r + " " + r + " 0 1 0 " + 2 * r + " 0a" + r + " " + r + " 0 1 0 " + -2 * r + " 0Z"; }
    function win(x, y, w, h) { return fill(pane(x, y, w, h), O) + '<path stroke="' + BAR + '" stroke-width="' + n1(.8 * LW) + '" d="M' + x + " " + y + "v" + -h + "M" + (x - w / 2) + " " + (y - h * .6) + "h" + w + '"/>' + thin(pane(x, y + 1.7, w + 3.4, h + 3.4), .8); }

    function base(h) { return MID === W ? "" : "M" + -h + " -4H" + h; }

    // ---- farm fronts of the rural baroque of South Bohemia. x: middle, y: ground. FRONT gives half of the width
    var FRONT = { a: 36, b: 31, c: 28 };
    function fronta(x, y, k) { // volutes at the shoulders, a round top with a fan window
      var o = sym([[36, 0], [36, -29], [34.5, -30], [37.5, -37, 33, -43, 26.5, -42.5], [18, -41.5, 14.5, -48, 14, -56.5], [16.2, -56.5], [16.2, -59], [13.4, -59], [13.4, -68, 7.5, -73.5, 0, -73.5]]) + "Z";
      return at(x, y, k, fill(o, W) + thin(o, 1.1) + thin("M-36 -29H36" + base(36) + "M-13.4 -57.8H13.4") + thin("M33.6 -32.5C34.5 -39 26 -40.5 25.8 -36.3C25.7 -33.2 30.3 -33 30 -35.9M-33.6 -32.5C-34.5 -39 -26 -40.5 -25.8 -36.3C-25.7 -33.2 -30.3 -33 -30 -35.9", 1) +
        win(-15.5, -10, 7, 9.5) + win(15.5, -10, 7, 9.5) + hole(pane(-7.5, -38, 4.4, 5.6) + pane(7.5, -38, 4.4, 5.6)) + hole("M-8 -60.6A8 8 0 0 1 8 -60.6Z") + '<path stroke="' + BAR + '" stroke-width="' + n1(.9 * LW) + '" d="M0 -60.6L-6.5 -65.6M0 -60.6L-2.7 -68.6M0 -60.6L2.7 -68.6M0 -60.6L6.5 -65.6"/>' + fill("M-2.6 -60.6A2.6 2.6 0 0 1 2.6 -60.6Z", W)); }
    function frontb(x, y, k) { // a bell in steps, a small round window and an empty plate for the year
      var o = sym([[31, 0], [31, -28], [29.5, -28], [29.5, -37], [27, -37], [18.5, -38, 17.2, -45, 16.8, -52], [18.6, -52], [18.6, -54.6], [13, -54.6], [9.6, -56, 9, -60, 8.8, -64], [10.4, -64], [10.4, -66.4], [8.4, -66.4], [8, -71.5, 3, -71.5, 0, -76]]) + "Z";
      return at(x, y, k, fill(o, W) + thin(o, 1.1) + thin("M-31 -28H31" + base(31) + "M-16 -53.3H16M-8 -65.2H8") + win(-13, -10, 7, 9.5) + win(13, -10, 7, 9.5) + hole(disc(0, -46, 3.3) + disc(0, -59.5, 1.5)) + thin("M-9 -32.5V-38.5H9V-32.5Z")); }
    function frontc(x, y, k) { // a plain pointed gable, the edge of the roof in tiles
      return at(x, y, k, fill("M-28 0V-26L0 -61L28 -26V0Z", W) + thin("M-28 0V-27H28V0" + base(28), 1.1) + roof("M-32.5 -23.5L0 -66L32.5 -23.5L28.5 -21.5L0 -59L-28.5 -21.5Z", "M-28.5 -21.5L0 -59L28.5 -21.5") + win(-12, -10, 7, 9) + win(12, -10, 7, 9) + hole(pane(-6.5, -33, 4.4, 5.6) + pane(6.5, -33, 4.4, 5.6) + disc(0, -47, 2))); }
    function yard(x, y, w, k, g, d) { // the wall of the yard, tiles on it, g: middle of the gate, d: middle of the small door
      var c = "M-1 -20.5V-24H" + (g - 15) + "C" + (g - 9) + " -24 " + (g - 7) + " -29 " + g + " -29S" + (g + 9) + " -24 " + (g + 15) + " -24H" + (w + 1) + "V-20.5H" + (g + 14) + "C" + (g + 8) + " -20.5 " + (g + 6) + " -25.5 " + g + " -25.5S" + (g - 8) + " -20.5 " + (g - 14) + " -20.5Z";
      return at(x, y, k, fill("M0 0V-22H" + w + "V0Z", W) + (MID === W ? "" : stem(c, 1.8, B)) + roof(c, "M0 -20.5H" + (g - 14) + "C" + (g - 8) + " -20.5 " + (g - 6) + " -25.5 " + g + " -25.5S" + (g + 8) + " -20.5 " + (g + 14) + " -20.5H" + w) +
        fill(arch(g, 0, 17, 18.5, 7.5), O) + thin(arch(g, 0, 20.5, 20.3, 9.2), .8) + '<path stroke="' + BAR + '" stroke-width="' + n1(.9 * LW) + '" d="M' + g + " 0V-18.5M" + (g - 8.5) + " -10.5H" + (g + 8.5) + '"/>' + (d ? fill(arch(d, 0, 6.5, 13, 3.2), O) + thin(arch(d, 0, 9.5, 14.6, 4.7), .8) : "")); }
    function barn(x, y, w, k) { return at(x, y, k, fill("M" + (w - 15) + " -38V-48H" + (w - 9) + "V-38Z", W) + fill("M0 -21L9 -43H" + (w - 5) + "L" + (w + 4) + " -21Z", MID) + stem("M7 -37.5H" + (w - 2) + "M4.5 -31.5H" + w + (MID === W ? "" : "M2 -25.5H" + (w + 2)), LW, B)); }

    // ---- the water mill. The wheel is a group of its own, class "wheel", around 0 0
    function wheel(r, c, w) { c = c || P; w = w || 1.6; var s = "", i, a, p = function (q, b) { return n1(Math.cos(b) * q) + " " + n1(Math.sin(b) * q); };
      for (i = 0; i < 12; i++) { a = i * Math.PI / 6; s += "M" + p(r * .8, a) + "L" + p(r * 1.13, a); if (i % 2) s += "M0 0L" + p(r * .8, a); }
      return '<g class="wheel" fill="none" stroke="' + c + '" stroke-width="' + w + '"><circle r="' + n1(r * .98) + '"/><circle r="' + n1(r * .8) + '"/><path d="' + s + '"/><circle r="' + n1(r * .15) + '" fill="' + c + '"/></g>'; }
    function mill(x, y, k) {
      return at(x, y, k, fill("M44 -44V-60H51V-44Z", W) + fill("M0 0V-25H66V0Z", W) + thin("M0 0V-25H66V0M0 -4H66", 1.1) + fill("M-6 -23.5L7 -44L14 -52H52L59 -44L72 -23.5Z", MID) + stem("M10.5 -46H55.5M5.5 -39H60.5M1 -32H65", 1, B) + fill("M26 -34V-41L33 -46L40 -41V-34Z", W) + fill(pane(33, -34, 5, 5.5), O) +
        win(13, -9.5, 7, 9) + win(53, -9.5, 7, 9) + fill(arch(33, 0, 9, 16, 4.5), O) + thin(arch(33, 0, 12, 17.7, 6), .8) +
        // the mill race: held back by a small dam with a sluice gate, below it the wheel stands in the stream
        willow(-97, 1, 46) + stem("M-2 9V3.5C16 1.5 58 1.5 84 4.5", 1.4) + stem("M-25 -2H0", 2.2) + '<g transform="translate(-25 -2)">' + wheel(22) + "</g>" +
        fill("M-106 0H-59C-52 0 -54 9.5 -47 9.5q5 -3 10 0t10 0t10 0t10 0t10 0t10 0t10 0t10 0t10 0t10 0t10 0C66 9.5 67 13 64 13H72C75 13 75 16.5 72 16.5H58C61 16.5 61 20 58 20H48C51 20 51 24 48 24H-48C-56 24 -58 16 -66 16H-92C-95 16 -95 12.5 -92 12.5H-101C-104 12.5 -104 9 -101 9H-112C-115 9 -115 5.5 -112 5.5H-106C-109 5.5 -109 0 -106 0Z", MID) +
        stem("M-98 4.5H-80M-86 9.5H-68M-42 16H-24M-12 15H12M-32 20H-6M6 20H30M28 15H50", 1.1, B) + stem("M-56 3C-51 4 -53 12 -48 15", 1.1, B) +
        fill("M-70 -10H-60V3H-70Z") + stem("M-71 9V-19M-59 9V-19M-74 -19H-56", 2) + stem("M-65 -10V-24M-68 -24H-62", 1.4)); }

    // ---- St Gotthard in Bubenec: a square tower with clocks under arched cornices, a low round cap, a curved gable over the front
    function church(x, y, k) {
      var gable = "M-27 0V-43H-22C-17 -53 -9 -57.5 0 -57.5S17 -53 22 -43H27V0";
      return at(x, y, k, fill("M20 0V-43H86V0Z", W) + fill("M-31 -42L-17 -62H66L91 -42Z", MID) + stem("M28 -56H72M28 -49.5H81", 1, B) +
        fill("M-14 -98C-13 -109 -6 -114 4 -114S22 -109 23 -98Z", MID) + stem("M4 -114V-128M-.5 -123.5H8.5", 1.7) +
        fill("M-15 -48V-93H25V-48Z", W) + fill("M-18 -91.5V-94.5H-13C-12 -102.5 -8 -106.5 -2 -106.5S8 -102.5 9 -94.5H13C13.5 -101 15 -104.5 18.5 -104.5S23.5 -101 24.5 -94.5H28V-91.5Z", W) + thin("M-18 -91.5H-10M6 -91.5H15M22 -91.5H28M11.5 -91.5V-48", .9) +
        '<circle cx="-2" cy="-95.5" r="6.5" fill="' + O + '"/><path stroke="' + W + '" stroke-width="1.2" fill="none" d="M-2 -100V-95.5L1.5 -93.5"/><ellipse cx="18.5" cy="-95" rx="3.4" ry="5.8" fill="' + O + '"/>' +
        fill(gable + "Z", W) + thin(gable + "M-22 -43H22M-16 -46C-11 -51.5 -5 -53 0 -53S11 -51.5 16 -46Z", 1) +
        fill(arch(-2, -66, 6.5, 15, 3.2) + arch(18.5, -66, 4, 14, 2) + arch(0, -22, 6.5, 14, 3.2) + pane(0, 0, 8.5, 13.5) + arch(39, -12, 6, 20, 3) + arch(55, -12, 6, 20, 3) + arch(71, -12, 6, 20, 3), O) + thin("M-6 0V-15.5H6V0M-7.5 -17.5H7.5", .9)); }

    // ---- trees, reeds and water
    function linden(x, y, h) { return at(x, y, h / 60, stem("M0 0V-30", 2.6) + fill("M0 -61C6 -61 9 -58 10 -54C16 -54 19 -49 18 -44C23 -41 24 -34 20 -30C20 -23 14 -19 8 -20C4 -16 -4 -16 -8 -20C-14 -19 -20 -23 -20 -30C-24 -34 -23 -41 -18 -44C-19 -49 -16 -54 -10 -54C-9 -58 -6 -61 0 -61Z", MID) + stem("M0 -15V-50M0 -24L-11 -34M0 -24L11 -34M0 -35L-8 -44M0 -35L8 -44", 1.4, B)); }
    function willow(x, y, h) { return at(x, y, h / 58, stem("M0 0V-34M0 -18L-6 -32M0 -20L6 -33", 2.8) + fill("M0 -58C12 -60 20 -52 22 -44C28 -36 28 -20 26 -8C24 -11 23 -14 21.5 -17C21 -12 20 -9 18.5 -6C17 -10 16 -15 14.5 -19C14 -14 13 -11 11.5 -9C10 -14 9 -18 7.5 -22C6 -19 3 -17 0 -17S-6 -19 -7.5 -22C-9 -18 -10 -14 -11.5 -9C-13 -11 -14 -14 -14.5 -19C-16 -15 -17 -10 -18.5 -6C-20 -9 -21 -12 -21.5 -17C-23 -14 -24 -11 -26 -8C-28 -20 -28 -36 -22 -44C-20 -52 -12 -60 0 -58Z", MID) + stem("M-3 -52C-14 -50 -20 -38 -21.5 -20M-2 -47C-10 -45 -14 -34 -14.5 -22M3 -52C14 -50 20 -38 21.5 -20M2 -47C10 -45 14 -34 14.5 -22M0 -44V-24", 1.2, B)); }
    function reeds(x, y, k, m) { return at(x, y, k, stem("M0 2C0 -14 -1 -26 -3 -40M6 2C7 -12 8 -22 11 -31M-6 2C-7 -8 -9 -16 -13 -24", 1.2) + stem("M-2 2C-4 -12 -10 -20 -18 -26M3 2C5 -14 4 -26 6 -36M9 2C11 -10 16 -16 23 -20", 1.1, MID) + '<g fill="' + P + '"><ellipse cx="-2.6" cy="-35" rx="2" ry="5.5" transform="rotate(-4 -2.6 -35)"/><ellipse cx="10" cy="-27.5" rx="1.9" ry="4.8" transform="rotate(16 10 -27.5)"/><ellipse cx="-11" cy="-20" rx="1.8" ry="4.4" transform="rotate(-20 -11 -20)"/></g>', m); }
    function pond(x, y, w, mir) { // short lines within an ellipse; mir: the middles of the gables that are mirrored in it
      return stem([[0, .2, .44], [0, .56, .8], [4.5, .06, .22], [4.5, .36, .62], [4.5, .78, .94], [9, .01, .26], [9, .46, .58], [9, .72, .99], [13.5, .09, .36], [13.5, .62, .9], [18, .3, .5], [18, .62, .74]].map(function (r) { return "M" + n1(x + w * r[1]) + " " + n1(y + r[0]) + "H" + n1(x + w * r[2]); }).join(""), 1.1) +
        stem((mir || []).map(function (m) { return [15, 11, 9, 4].map(function (h, i) { return "M" + n1(m - h) + " " + n1(y + 2.25 + i * 4.5) + "H" + n1(m + h); }).join(""); }).join(""), 1.5, MID); }
    function ground(x, w, y) { return stem("M" + x + " " + y + "C" + n1(x + w * .2) + " " + (y - 6) + " " + n1(x + w * .78) + " " + (y - 6) + " " + (x + w) + " " + y, 1.5); }
    function carp(x, y, k, m) {
      return at(x, y, k, fill("M22 -13C27 -21 36 -20 47 -11L44 -6L22 -9ZM18 8L25 16L30 8ZM41 5L48 12L49 3Z", MID) + fill("M0 1C5 -9 17 -15 29 -14C41 -13 49 -6 56 -3.5C61 -9 67 -12 73 -12C69 -6 69 4 73 11C66 10 61 6 56 2.5C48 8 36 11 24 10.5C12 10 4 7 0 1Z") + stem("M1 3L-3.5 6.5M3 5L1 9.5", 1.1) +
        '<circle cx="7.5" cy="-3" r="1.7" fill="' + B + '"/>' + stem("M14 -10C18 -4 18 4 14 8", 1.2, B) + stem("M22 -7C25 -5 25 -2 22 0C25 2 25 5 22 7M29 -10C32 -8 32 -5 29 -3C32 -1 32 2 29 4M36 -7C39 -5 39 -2 36 0C39 2 39 5 36 7M43 -5C46 -3 46 0 43 2M50 -3C52 -1 52 0 50 2M62 -2L68 -7M61 0H68M62 1.5L68 6", 1, B), m); }

    // ---- the beaver at his tree. Only in the hem
    function beaver(x, y, k) {
      return at(x, y, k, stem("M31 0C30.5 -8 30.5 -14 30.8 -17M30.8 -27C31 -40 33 -52 36 -66", 4) + fill("M28.8 -15.5L33 -15.5L31.7 -21.5L33 -28L29 -28L30.3 -21.5Z") + stem("M32 -42L24 -51M33.5 -50L43 -59M31.5 -36L41 -43", 1.4) + '<g fill="' + MID + '"><ellipse cx="22" cy="-54" rx="3" ry="5" transform="rotate(-38 22 -54)"/><ellipse cx="45" cy="-62" rx="3" ry="5" transform="rotate(42 45 -62)"/><ellipse cx="43.5" cy="-45" rx="3" ry="5" transform="rotate(55 43.5 -45)"/><ellipse cx="37" cy="-71" rx="3" ry="5.5" transform="rotate(10 37 -71)"/></g>' +
        fill("M4 -1C-4 -7 -17 -9 -23 -5.5C-27 -3 -25 1 -19 1.5C-11 2 -1 2 4 -1Z", MID) + stem("M-20 -6L-15 1M-14 -7L-8 1M-8 -6L-2 1M-22 -1L-16 -6.5M-17 1L-9 -6.5M-10 1L-4 -4.5", .8, B) +
        fill("M2 0C-4 -7 -3 -20 7 -25C8 -31 14 -33.5 19 -31.5C24 -30 27.5 -26.5 27.5 -23.5C27 -21 23 -20 20 -20C22 -14 22 -7 20 -3L25 -1.5V0Z") + '<circle cx="10.5" cy="-31" r="2.6" fill="' + P + '"/><circle cx="10.5" cy="-31" r="1" fill="' + B + '"/><circle cx="19" cy="-27.3" r="1.15" fill="' + B + '"/>' + stem("M22.5 -22.6L27 -23.6", .9, B) + stem("M13 -13C17 -16.5 22 -16 28.5 -17", 5, B) + stem("M22.5 -22.6L27 -23.6", .9, B) + stem("M13 -13C17 -16.5 22 -16 28.5 -17", 2.8) + stem("M6 -2C4 -9 10 -12 14 -8", 1, B) +
        fill("M36 -1L41 -3L42 -1L37 1ZM24 2L28 4L27 5.5L23 3.5ZM35 4L39 3L39.5 4.8L35.5 5.8Z")); }

    function vladar(x, y, k) { return at(x, y, k, stem("M0 0C5 0 18 -1 28 -3 37 -5 46 -9 55 -13 64 -16 75 -21 82 -25 90 -28 95 -32 101 -34 107 -37 112 -39 119 -40 126 -40 136 -38 144 -37 151 -37 158 -37 165 -38 172 -39 178 -41 183 -42 189 -43 194 -45 199 -45 203 -45 207 -43 212 -41 217 -39 223 -33 229 -30 235 -26 241 -23 248 -20 254 -18 259 -16 266 -14 273 -12 280 -11 290 -8 301 -6 323 -1 330 0M113 -32C107 -26 102 -22 95 -18M203 -36C209 -29 215 -24 223 -20M160 -29C157 -25 156 -22 152 -19", n1(1.4 / k), MID)); }

    // ---- between the groups: twigs of linden with fruit, flowers
    function leafy(x, y, a, k) { return '<g transform="translate(' + x + " " + y + ") rotate(" + a + ") scale(" + k + ')">' + fill("M0 -3C-4 4 -14 6 -21 -1C-30 -11 -26 -25 -17 -35C-10 -43 -3 -46 1 -58C4 -46 11 -42 18 -33C26 -23 29 -10 21 -1C14 5 4 4 0 -3Z") + fill("M3 -4C9 1 17 0 20 -6C24 -14 20 -24 13 -31C13 -20 9 -11 3 -4Z", MID) + stem("M0 8V-44M0 -8L-17 -14M0 -8L16 -12M0 -19L-17 -27M0 -19L17 -25M0 -30L-11 -37M0 -30L11 -36", 1.7, B) + stem("M0 10V-3", 1.7) + "</g>"; }
    function limes(x, y, a, k) { return '<g transform="translate(' + x + " " + y + ") rotate(" + a + ") scale(" + k + ')">' + fill("M0 0C7 5 11 17 7 33C0 28 -4 12 0 0Z", MID) + stem("M0 0C-1 12 -5 18 -7 26M-4 17C-9 19 -13 22 -15 27M-4 17C-2 21 -1 26 0 31M-2 11C-9 11 -15 12 -19 16", 1.3) + [[-7, 29], [-16, 30], [0, 34], [-21, 18]].map(function (p) { return circ(p[0], p[1], 3.7, P) + circ(p[0] + 1, p[1] + 1, 1, B); }).join("") + "</g>"; }
    function curl(x, y, k, m) { return '<path transform="translate(' + x + " " + y + ") scale(" + k * (m || 1) + " " + k + ')" fill="none" stroke="' + P + '" stroke-width="' + n1(1.3 / k) + '" stroke-linecap="round" d="M0 0C8 -8 20 -10 24 -1C27 7 16 12 13 5C11 0 18 -2 19 2"/>'; }
    function flower(x, y, r) { var s = ""; for (var i = 0; i < 8; i++) s += '<ellipse transform="translate(' + x + " " + y + ") rotate(" + i * 45 + ')" cx="0" cy="' + n1(-r * .66) + '" rx="' + n1(r * .25) + '" ry="' + n1(r * .4) + '" fill="' + (i % 2 ? MID : P) + '"/>'; return s + circ(x, y, r * .24, P) + circ(x, y, r * .1, B); }
    return { stem: stem, thin: thin, fill: fill, sym: sym, FRONT: FRONT, a: fronta, b: frontb, c: frontc, yard: yard, barn: barn, wheel: wheel, mill: mill, church: church, linden: linden, willow: willow, reeds: reeds, pond: pond, ground: ground, carp: carp, vladar: vladar, beaver: beaver, leafy: leafy, limes: limes, curl: curl, flower: flower };
  }

  // the hem: St Gotthard, a carp, the mill, farms at a pond, twigs of linden, printed in white. The picture repeats after 1680 px
  function hem() {
    var P = PRINT, MID = "#9FB2E6", M = motifs(P, NIGHT, MID), o = "", g = 166, L = 1680, x, twig;
    for (x = 4; x < L; x += 8) o += circ(x, 16, 1.5, P) + circ(x, 198, 1.5, P) + circ(x + 4, 205, 1, P);
    // a twig of linden across the seam, drawn at both ends
    twig = M.stem("M-100 122C-70 66 -36 70 -2 110S76 160 114 104S168 74 192 96") + M.leafy(-58, 80, -20, .78) + M.leafy(26, 142, 166, .74) + M.leafy(130, 84, 16, .88) + M.limes(-16, 96, -8, .95) + M.limes(80, 138, 14, .8) + M.limes(174, 82, -10, .85) + M.curl(6, 108, 1) + M.curl(104, 116, 1, -1) + M.curl(-34, 82, .8) + M.stem("M62 86C66 102 60 120 68 141", 1.2) + M.flower(62, 72, 14) + M.flower(-74, 150, 11) + M.flower(-14, 54, 9) + M.flower(160, 150, 12);
    o += twig + '<g transform="translate(' + L + ' 0)">' + twig + "</g>";
    // the church
    o += M.ground(228, 176, g + 1) + M.linden(248, g - 2, 50) + M.church(290, g - 3, 1) + M.stem("M254 172H370M276 177.5H352", 1.1);
    // the carp
    o += M.carp(478, 142, 1.2) + M.reeds(464, g + 2, 1.2) + M.reeds(582, g + 4, .95, 1) + M.stem("M488 158H506M482 163H532M548 163H570M494 172H518M530 172H576M478 181H542M506 190H564", 1.1) + M.flower(518, 68, 13) + M.curl(538, 72, 1) + M.curl(498, 72, 1, -1);
    // the mill
    o += M.mill(812, g - 7, 1.24);
    // a beaver
    o += M.ground(938, 88, g + 3) + M.beaver(966, g, 1.04);
    // flowers in the middle
    o += '<g transform="translate(-10 0)">' + M.stem("M1060 126C1094 68 1132 76 1162 112S1218 154 1248 112") + M.leafy(1096, 90, -24, .78) + M.leafy(1204, 134, 168, .74) + M.flower(1148, 80, 17) + M.flower(1236, 82, 12) + M.flower(1084, 150, 12) + M.limes(1176, 122, 0, .9) + M.curl(1238, 121, .8) + M.curl(1108, 116, 1) + M.flower(1194, 56, 9) + "</g>";
    // the farms at the pond
    o += M.linden(1284, g, 60) + M.barn(1382, g, 52, 1.22) + M.yard(1379, g, 62, 1.22, 18, 44) + M.a(1339, g, 1.24) + M.b(1490, g, 1.24) + M.willow(1550, g, 58) + M.pond(1308, g + 6, 236, [1339, 1490]) + M.reeds(1284, g + 16, .7) + M.reeds(1548, g + 17, .55, 1);
    return svg(L, 214, o); }

  // ---- the hem by day, for the horizon: the same groups in blue on the sky. Every group stands on y = 0
  var DAY = { P: "#5C80BD", B: "#DCEAF0", MID: "#7C9DD0", W: "#FFFFFF", O: "#5C80BD", F: "#7C9DD0" };
  function groups() {
    var M = motifs(DAY.P, DAY.B, DAY.MID, DAY.W, DAY.O, DAY.F);
    return { // name: [width, picture]
      farms: [330, M.linden(22, 0, 54) + M.barn(108, 0, 54, 1) + M.yard(106, 0, 62, 1, 18, 44) + M.a(72, 0, 1) + M.b(196, 0, 1) + M.c(258, 0, 1) + M.willow(304, 0, 48) + M.pond(50, 7, 232, [72, 196]) + M.reeds(32, 17, .62)],
      farm: [172, M.linden(20, 0, 50) + M.barn(106, 0, 52, 1) + M.yard(104, 0, 62, 1, 18, 44) + M.a(70, 0, 1) + M.pond(40, 7, 116, [70]) + M.reeds(29, 15, .55)],
      church: [178, M.linden(20, 0, 48) + M.church(66, 0, .95) + M.willow(162, 0, 42) + M.ground(4, 172, 4)],
      mill: [208, M.mill(121, 0, 1)],
      vladar: [330, M.vladar(0, 0, 1)],
      trees: [92, M.linden(20, 0, 44) + M.linden(48, 0, 56) + M.willow(76, 0, 42) + M.ground(0, 96, 3)],
      hills: [330, M.stem("M0 0C40 -20 70 -34 104 -36C136 -36 150 -22 176 -24C206 -36 226 -46 252 -44C284 -38 304 -18 330 -4", 1.4, DAY.MID)] };
  }
  function place(list, k) { var G = groups(); return list.map(function (t) { return '<g transform="translate(' + t[1].toFixed(1) + " " + t[2].toFixed(1) + ") scale(" + (k * (t[3] || 1)).toFixed(3) + ')">' + G[t[0]][1] + "</g>"; }).join(""); }

  // ---- a row of farm fronts as the upper edge of a section, in its colour (--front-wall in the style sheet) with white frames. Repeats after 1600 px, 150 px high
  function fronts() {
    var C = getComputedStyle(doc).getPropertyValue("--front-wall").trim() || "#E9C9A9", L = "#FAFBF7", M = motifs(C, L, C, C, C, L, .62), row = [["a", 1.86], ["yard", 1.8], ["b", 1.84], ["c", 1.8], ["yard", 1.8], ["a", 1.7], ["c", 1.66], ["yard", 1.7], ["b", 1.9], ["yard", 1.8]], y = 151, x, fixed = 0, walls = 0, back = "", front = "", w;
    row.forEach(function (r) { if (M.FRONT[r[0]]) fixed += 2 * M.FRONT[r[0]] * r[1]; else walls++; }); w = (1600 - fixed) / walls; x = 0;
    row.forEach(function (r) { var k = r[1], h = M.FRONT[r[0]];
      if (h) { front += M[r[0]](x + h * k, y, k); x += 2 * h * k; } else { back += M.barn(x, y, w / k - 5, k) + M.yard(x, y, w / k, k, w / k * .36, w / k * .76); x += w; } });
    return svg(1600, 150, '<linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop stop-color="' + C + '" stop-opacity="0"/><stop offset="1" stop-color="' + C + '"/></linearGradient>' + back + front + '<path fill="url(#f)" d="M0 122H1600V150H0Z"/>'); } // the lines fade out before the section begins

  // ---- what the scripts of the tree and the home page take from here
  var BLUE = [[3000, "#2B2019"], [1868, "#47301F"], [1800, "#6B4326"], [1722, "#4B4148"], [1645, "#2C3558", 1], [1572, "#171E45", 1], [1527, NIGHT, 2]];
  var tile = document.createElement("canvas"), tg = tile.getContext("2d"); tile.width = tile.height = 280; tg.scale(2, 2); tg.fillStyle = "rgba(230,237,255,.14)"; [[35, 35, 1.6], [105, 105, 1.6], [105, 30, 1], [32, 108, 1]].forEach(function (d) { dot(tg, d[0], d[1], d[2]); });
  window.THEME = { layers: BLUE, halo: function (y) { return y < 1646 ? "rgba(15,19,48,.86)" : "rgba(32,25,20,.82)"; },
    print: function (g, left, top, scale) { var s = scale / Math.pow(2, Math.round(Math.log2(scale))), m = g.createPattern(tile, "repeat"); m.setTransform(new DOMMatrix([s / 2, 0, 0, s / 2, -left * scale, -top * scale])); g.fillStyle = m; g.fill(); },
    land: function (g, w, x, y, k) { // the tree page: one village beside the crown, only hills and trees further out. x, y: foot of the trunk on the screen, k: scale of the crown
      if (!scene) scene = [LAND, HILLS].map(function (o) { var m = new Image(); m.onload = function () { dispatchEvent(new Event("resize")); }; m.src = svg(o.w, o.h, place(o.list, 1)).slice(5, -2); return m; });
      if (!scene[0].naturalWidth || !scene[1].naturalWidth) return;
      var T = LAND.w * k, a = x - T / 2, i; g.save(); g.globalAlpha = k < .45 ? .95 : .7;
      for (i = -Math.ceil(a / T); a + i * T < w; i++) { // the hills are mirrored on the left
        var l = a + i * T; if (l + T <= 0) continue;
        g.save(); g.translate(i < 0 ? l + T : l, y - LAND.h * k); g.scale(i < 0 ? -k : k, k); g.drawImage(scene[i ? 1 : 0], 0, 0, LAND.w, LAND.h); g.restore();
      } g.restore();
    } };
  var scene = null, LAND = { w: 2800, h: 260, list: [["church", 530, 232], ["mill", 845, 227], ["farms", 1630, 232], ["vladar", 2010, 214, .95]] }, HILLS = { w: 2800, h: 260, list: [["hills", 120, 214], ["trees", 560, 234], ["hills", 860, 214, 1.15], ["trees", 1420, 234], ["trees", 1690, 234, .8], ["hills", 1980, 214, .9], ["trees", 2480, 234]] };

  // the mill wheel beside the rhyme
  function rhyme() { var c = "currentColor", M = motifs(c, "none", c);
    return '<svg viewBox="0 0 180 182" aria-hidden="true"><clipPath id="above"><path d="M0 0H180V134H164q-8 -7 -16 0t-16 0t-16 0t-16 0t-16 0t-16 0t-16 0H0Z"/></clipPath><g clip-path="url(#above)"><g transform="translate(106 100)">' + M.wheel(56, c, 4) + "</g></g>" +
      M.stem("M2 112H24M10 122H22M38 112C48 112 44 134 52 134q8 -7 16 0t16 0t16 0t16 0t16 0t16 0t16 0M66 148q8 -7 16 0t16 0t16 0t16 0M88 161q8 -7 16 0t16 0", 2.6) + M.fill("M25 88H37V120H25Z") + M.stem("M22 142V72M40 142V72M16 72H46M31 88V60M25 60H37", 3) + "</svg>"; }

  // ---- the page
  doc.classList.add("folk"); [["lace", lace()], ["hem", hem()], ["seeds", seeds()], ["fronts", fronts()]].forEach(function (v) { doc.style.setProperty("--" + v[0], v[1]); });
  function dress() {
    var lost = document.querySelector(".lost"), L = lost && motifs("currentColor", "#F6F9F5", "#7C9DD0"); if (lost) lost.insertAdjacentHTML("afterbegin", '<svg viewBox="-28 -80 90 90" aria-hidden="true">' + L.beaver(0, 0, 1) + "</svg>"); // the page for wrong addresses
    var earth = document.querySelector(".earth"), hero = document.querySelector(".hero"), e; if (!earth) return;
    e = document.createElement("div"); e.className = "hem"; e.setAttribute("aria-hidden", "true"); earth.parentNode.insertBefore(e, earth.nextSibling);
    var v = document.createElement("div"); v.className = "village"; v.setAttribute("aria-hidden", "true"); hero.insertBefore(v, hero.firstChild);
    function put() { // the groups of the hem along the horizon, as many as fit beside the tree
      var r = hero.getBoundingClientRect(), box = document.querySelector(".treebox").getBoundingClientRect(), motto = hero.querySelector(".fallen").getBoundingClientRect(), last = hero.querySelector(".words").lastElementChild.getBoundingClientRect(), w = Math.round(r.width), T = box.left + box.width / 2, c = box.width / 2, h, list, k;
      if (w <= 860) { h = 300; k = .66; list = [["farm", 6, h - (r.bottom - motto.top) - 22], ["mill", w - 208 * k - 4, h - 46]]; }
      else {
        var from = r.width * .05 - 12, room = T - c * .2 - from, free = r.bottom - last.bottom - 30, G = groups(), names = ["farms", "church", "mill"], sum; k = Math.max(.8, Math.min(1.15, free / 175, room / 850)); h = 300;
        while ((sum = names.reduce(function (a, n) { return a + G[n][0] * k; }, 0)) + names.length * 24 > room) names.pop();
        var gap = (room - sum) / names.length, x = from; list = names.map(function (n) { var t = [n, x, h - 46]; x += G[n][0] * k + gap; return t; });
        var at = T + c * .3, m = Math.min(1.2, (w - 14 - at) / 330 / k); list.push(["vladar", at, h - (r.bottom - motto.top) - 22, m]);
      }
      v.innerHTML = '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + " " + h + '">' + place(list, k) + "</svg>"; turn();
    }
    // the wheels turn with the page: once in 1200 px. Nothing moves by itself
    var still = matchMedia("(prefers-reduced-motion:reduce)"), asked = false;
    function turn() { asked = false; if (still.matches) return;
      [v, verse].forEach(function (b) { var q = b && b.querySelector(".wheel"), r = q && b.getBoundingClientRect(); if (q && r.bottom > 0 && r.top < innerHeight) q.setAttribute("transform", "rotate(" + (scrollY * .3 % 360).toFixed(1) + ")"); }); }
    var verse = document.querySelector(".verse"); if (verse) verse.insertAdjacentHTML("afterbegin", rhyme());
    addEventListener("scroll", function () { if (!asked) { asked = true; requestAnimationFrame(turn); } }, { passive: true });
    put(); addEventListener("resize", put); if (document.fonts) document.fonts.ready.then(put);
  }
  document.addEventListener("DOMContentLoaded", dress);
})();
