// Brand reference page (brand.html): sample doodles drawn with Rough.js, as on rvonai.com.
// Each <svg data-doodle="name" viewBox="0 0 240 180"> gets its drawing. rough.js is loaded
// by sketch.js; colours are theme tokens, so a theme change needs no redraw, a look change does.
(function () {
  var NS = "http://www.w3.org/2000/svg", root = document.documentElement;
  var INK = "var(--fg)", BLUE = "var(--link)", CARD = "var(--card)";
  function simple() { return root.getAttribute("data-look") === "simple"; }

  function pen(svg, seed) {
    var rc = window.rough.svg(svg), n = 0, flat = simple();
    function o(x) {
      var base = { stroke: INK, strokeWidth: 1.8, roughness: 1.3, bowing: 1.4, seed: seed + (++n), fillWeight: 1.26, hachureGap: 6.5, hachureAngle: -41 };
      Object.assign(base, x);
      if (flat) Object.assign(base, { roughness: 0, bowing: 0, disableMultiStroke: true, disableMultiStrokeFill: true, curveStepCount: 24, fillStyle: "solid" });
      return base;
    }
    function add(e) {
      svg.appendChild(e);
      if (flat) e.querySelectorAll('path[fill="' + BLUE + '"]').forEach(function (p) { p.setAttribute("fill-opacity", 0.28); });
      return e;
    }
    return {
      D: { fill: BLUE }, I: { fill: INK }, S: { fill: CARD, fillStyle: "solid" },
      l: function (a, b, c, d, x) { return add(rc.line(a, b, c, d, o(x))); },
      c: function (a, b, d, x) { return add(rc.circle(a, b, d, o(x))); },
      e: function (a, b, w, h, x) { return add(rc.ellipse(a, b, w, h, o(x))); },
      r: function (a, b, w, h, x) { return add(rc.rectangle(a, b, w, h, o(x))); },
      g: function (p, x) { return add(rc.polygon(p, o(x))); },
      v: function (p, x) { return add(rc.curve(p, o(x))); },
      p: function (d, x) { return add(rc.path(d, o(x))); },
      dot: function (a, b, d) { return add(rc.circle(a, b, d || 5, o({ fill: INK, fillStyle: "solid", roughness: 0.6 }))); },
      t: function (a, b, s, size) {
        var e = document.createElementNS(NS, "text");
        e.setAttribute("x", a); e.setAttribute("y", b); e.setAttribute("font-size", size || 18);
        e.setAttribute("text-anchor", "middle"); e.setAttribute("fill", INK); e.textContent = s;
        return add(e);
      }
    };
  }

  // Drawings from the AI Odyssey page (wip-research ai-odyssey/source/doodles.js).
  var DOODLES = {
    book: function (g) {
      g.p("M120 48 C96 30 58 30 34 42 L34 136 C58 124 96 124 120 142 Z", g.S);
      g.p("M120 48 C144 30 182 30 206 42 L206 136 C182 124 144 124 120 142 Z", g.S);
      for (var i = 0; i < 4; i++) { g.l(50, 60 + i * 16, 104, 64 + i * 16, { stroke: BLUE }); g.l(136, 64 + i * 16, 190, 60 + i * 16, { stroke: BLUE }); }
      g.l(120, 48, 120, 142);
    },
    rocket: function (g) {
      g.g([[92, 86], [68, 122], [94, 116]], g.I); g.g([[148, 86], [172, 122], [146, 116]], g.I);
      g.p("M120 8 C92 36 88 80 98 122 L142 122 C152 80 148 36 120 8 Z", g.S); g.c(120, 60, 30, g.D);
      g.v([[106, 126], [112, 150], [120, 170], [128, 150], [134, 126]]);
      g.dot(40, 40); g.dot(200, 30); g.dot(52, 92, 4); g.dot(204, 84, 4); g.l(186, 52, 196, 52); g.l(191, 47, 191, 57);
    },
    lantern: function (g) {
      g.l(120, 6, 120, 30); g.r(98, 30, 44, 10, g.I); g.e(120, 80, 120, 82, g.D); g.e(120, 80, 62, 82);
      g.l(120, 40, 120, 120); g.r(98, 120, 44, 10, g.I); g.l(108, 130, 106, 164); g.l(120, 130, 120, 170); g.l(132, 130, 134, 164);
    },
    magnifier: function (g) {
      g.t(120, 34, "river bank?", 24); g.c(112, 92, 72); g.c(112, 92, 58, g.D); g.l(140, 116, 182, 156, { strokeWidth: 5 });
      g.l(20, 92, 62, 92); g.l(62, 92, 52, 85); g.l(62, 92, 52, 99); g.l(220, 92, 166, 92); g.l(166, 92, 176, 85); g.l(166, 92, 176, 99);
    }
  };

  function drawAll() {
    if (!window.rough) return false;
    document.querySelectorAll("svg[data-doodle]").forEach(function (svg, i) {
      var fn = DOODLES[svg.getAttribute("data-doodle")];
      if (!fn) return;
      svg.textContent = "";
      fn(pen(svg, (i + 1) * 97));
    });
    return true;
  }

  // rough.js arrives asynchronously (sketch.js loads it); wait briefly for it.
  var tries = 0;
  (function wait() { if (!drawAll() && ++tries < 50) setTimeout(wait, 100); })();

  new MutationObserver(drawAll).observe(root, { attributes: true, attributeFilter: ["data-look"] });
})();

// Sample clean charts (rv-plot.js): made-up quarterly scores for four labs.
(function () {
  if (!window.rvPlot) return;
  var labs = ["Lab A", "Lab B", "Lab C", "Lab D"], base = [40, 34, 30, 22], rate = [5.2, 4.1, 3.6, 4.4];
  function series(k) {
    var out = [];
    for (var i = 0; i < 16; i++) {
      var q = "20" + (23 + Math.floor(i / 4)) + "-" + ["01", "04", "07", "10"][i % 4] + "-01";
      out.push([q, Math.round((base[k] + rate[k] * i + 3 * Math.sin(i * 1.7 + k)) * 10) / 10]);
    }
    return out;
  }
  var data = labs.map(function (_, k) { return series(k); });
  rvPlot.line("#br-chart", {
    title: "Sample score by lab",
    series: labs.map(function (name, k) { return { name: name, data: data[k], focus: k === 0 }; }),
    band: data[0].map(function (d) { return [d[0], d[1] - 4, d[1] + 4]; }),
    events: [{ x: "2025-01-01", label: "New test" }]
  });
  rvPlot.multiples("#br-minis", {
    items: labs.map(function (name, k) {
      var d = data[k], a = d[d.length - 5][1], b = d[d.length - 1][1];
      return { title: name, data: d, note: (b >= a ? "+" : "") + (b - a).toFixed(1) + " in a year" };
    })
  });
  rvPlot.spark("#br-spark", data[0].map(function (d) { return d[1]; }), { label: "Lab A trend" });
})();
