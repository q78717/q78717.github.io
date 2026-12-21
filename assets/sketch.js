// rv hand-drawn frames (pairs with the "brand look" section of theme.css).
// Load in <head>, not deferred, so a saved look applies before first paint.
//
// - Every .rv-sketch gets a frame drawn by rough.js (same folder; loaded only
//   when the page has one). Frames follow size changes. If rough.js cannot
//   load, panels keep the plain border from theme.css.
// - Look: localStorage "look" = "simple" -> <html data-look="simple">.
//   Saved only on a click on a [data-look-toggle] element.
// - API: window.rvSketch.refresh() after adding panels; .look() -> "hand" | "simple".
(function () {
  var NS = "http://www.w3.org/2000/svg", root = document.documentElement;
  var src = document.currentScript && document.currentScript.src;
  var loading = false, count = 0, seeds = new WeakMap();

  try { if (localStorage.getItem("look") === "simple") root.setAttribute("data-look", "simple"); } catch (e) {}

  function look() { return root.getAttribute("data-look") === "simple" ? "simple" : "hand"; }

  function draw(box) {
    var w = box.offsetWidth, h = box.offsetHeight;
    if (!w || !h) return;
    var svg = box.querySelector(":scope > .rv-frame");
    if (!svg) {
      svg = document.createElementNS(NS, "svg");
      svg.setAttribute("class", "rv-frame");
      svg.setAttribute("aria-hidden", "true");
      box.appendChild(svg);
    }
    if (!seeds.has(box)) seeds.set(box, ++count * 101); // same wobble on every redraw
    svg.textContent = "";
    svg.appendChild(window.rough.svg(svg).rectangle(2, 2, w - 4, h - 4, {
      stroke: "var(--fg)", strokeWidth: 1.6, fill: "var(--card)", fillStyle: "solid",
      roughness: 1.6, bowing: 0.6, seed: seeds.get(box)
    }));
    box.classList.add("is-sketched");
  }

  var sizes = window.ResizeObserver && new ResizeObserver(function (list) {
    list.forEach(function (e) { draw(e.target); });
  });

  function refresh() {
    var boxes = document.querySelectorAll(".rv-sketch");
    if (!boxes.length) return;
    if (!window.rough) {
      if (loading || !src) return;
      loading = true;
      var s = document.createElement("script");
      s.src = new URL("rough.js", src).href;
      s.onload = refresh;
      s.onerror = function () { loading = false; };
      document.head.appendChild(s);
      return;
    }
    boxes.forEach(function (b) { draw(b); if (sizes) sizes.observe(b, { box: "border-box" }); });
  }

  document.addEventListener("click", function (e) {
    var el = e.target && e.target.closest ? e.target.closest("[data-look-toggle]") : null;
    if (!el) return;
    var next = look() === "simple" ? "hand" : "simple";
    if (next === "simple") root.setAttribute("data-look", "simple"); else root.removeAttribute("data-look");
    try { localStorage.setItem("look", next); } catch (err) {}
  });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", refresh); else refresh();
  window.rvSketch = { refresh: refresh, look: look };
})();
