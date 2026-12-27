/* The page with the sources: opens the person named in the address, searches, enlarges the cut-outs. Without this script the page works too. The same file in all three family sites */
(function () {
  "use strict";
  var close = document.currentScript.dataset.close, form = document.querySelector(".src .find"), q = document.getElementById("q"), out = form.querySelector("output"), groups = [].slice.call(document.querySelectorAll("#all .grp")), abc = document.querySelector(".abc");
  function flat(s) { return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); }
  var hay = groups.map(function (g) { return [].map.call(g.querySelectorAll("details"), function (d) { return { d: d, t: flat(d.firstChild.textContent) }; }); });
  function find() {
    var w = flat(q.value).split(/\s+/).filter(Boolean), n = 0;
    groups.forEach(function (g, i) { var k = 0; hay[i].forEach(function (x) { var ok = w.every(function (y) { return x.t.indexOf(y) >= 0; }); x.d.hidden = !ok; if (ok) k++; }); g.hidden = !k; n += k; });
    abc.hidden = !!w.length; out.textContent = !w.length ? "" : n ? out.dataset.some.replace("{n}", n) : out.dataset.none;
  }
  form.hidden = false; q.addEventListener("input", find); form.addEventListener("submit", function (e) { e.preventDefault(); });
  function open() {
    var e = document.getElementById(decodeURIComponent(location.hash.slice(1))), d = e && e.closest("details"); if (!d) return;
    if (d.hidden || d.closest(".grp").hidden) { q.value = ""; find(); }
    d.open = true; d.scrollIntoView();
  }
  addEventListener("hashchange", open); if (location.hash) open(); else if (q.value) find();
  var box; document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest(".cut"); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || !window.HTMLDialogElement) return; e.preventDefault();
    if (!box) {
      box = document.createElement("dialog"); box.id = "large"; var b = document.createElement("button"); b.type = "button"; b.textContent = "×"; b.setAttribute("aria-label", close); box.appendChild(b); box.appendChild(new Image()); document.body.appendChild(box); box.addEventListener("click", function () { box.close(); });
    }
    var s = a.firstChild, i = box.querySelector("img"); i.src = a.href; i.alt = s.alt; i.width = s.getAttribute("width"); i.height = s.getAttribute("height"); box.showModal();
  });
})();
