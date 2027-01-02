// rv-plot.js: clean charts for rv pages, in the house style adopted 2026-12-27
// (rules: wip-research/.claude/agents/guardian-style.md). Plain SVG, no library.
// Data is drawn clean: no frame, dotted grid, about three y ticks, x labels at the ends,
// thin round-joined lines, focus series in denim, others faint, red only for one event or
// point, a shaded band for uncertainty, labels at the line ends, a crosshair with a
// text-colour tooltip. Colours come from theme.css classes (.rv-plot …), so a theme
// change needs no redraw. Charts redraw themselves when their container changes width.
//
//   rvPlot.line(el, { series, events, band, y, x, height, title, tip, onPoint })
//   rvPlot.multiples(el, { items, height, y, columns })   small multiples with reading lines
//   rvPlot.spark(el, values, { width, height })           tiny trend line
//   rvPlot.reading(latest, note)                          one reading line (returns <p>)
//   rvPlot.csvLink(file, head, rows, text)                CSV download link (returns <a>)
//
// x values are numbers or ISO dates ("2026", "2026-12", "2026-12-27"); dates show as
// yyyy-mm-dd in tooltips. A y value of null leaves a gap.
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.rvPlot = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  var DAY = 864e5;

  /* ---------- pure helpers (tested in tests/rv-plot.test.mjs) ---------- */

  // "2026" | "2026-12" | "2026-12-27" | number → number (ms for dates). Anything else → NaN.
  function toX(v) {
    if (typeof v === "number") return v;
    var m = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?$/.exec(String(v));
    return m ? Date.UTC(+m[1], m[2] ? m[2] - 1 : 0, m[3] ? +m[3] : 1) : NaN;
  }
  function isDate(v) { return typeof v === "string" && !isNaN(toX(v)); }
  function fmtDate(ms) { return new Date(ms).toISOString().slice(0, 10); }
  // Numbers with commas from 1,000; up to two decimals below 100.
  function fmtNum(v) {
    if (v == null || isNaN(v)) return "–";
    var a = Math.abs(v), d = a >= 100 ? 0 : a >= 10 ? 1 : 2;
    return Number(v.toFixed(d)).toLocaleString("en-US", { maximumFractionDigits: d });
  }
  // About n "nice" ticks (1, 2, 2.5, 5 × 10^k) covering [lo, hi].
  function ticks(lo, hi, n) {
    n = n || 3;
    if (!(hi > lo)) return [lo];
    // Try n − 1 intervals first; if that leaves much empty room, one more, smaller interval.
    var out = niceTicks(lo, hi, Math.max(1, n - 1));
    if (n > 2 && out[out.length - 1] - out[0] > 1.5 * (hi - lo)) out = niceTicks(lo, hi, n);
    return out;
  }
  function niceTicks(lo, hi, parts) {
    var raw = (hi - lo) / parts, p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p;
    var step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
    var out = [], t = Math.floor(lo / step + 1e-9) * step;
    for (; t <= hi + step * 1e-9; t += step) out.push(Number(t.toFixed(10)));
    if (out[out.length - 1] < hi - step * 1e-9) out.push(Number((out[out.length - 1] + step).toFixed(10)));
    return out;
  }
  function extent(vals) {
    var lo = Infinity, hi = -Infinity;
    vals.forEach(function (v) { if (v != null && !isNaN(v)) { if (v < lo) lo = v; if (v > hi) hi = v; } });
    return lo === Infinity ? [0, 1] : lo === hi ? [lo - 1, hi + 1] : [lo, hi];
  }
  // Push labels apart (sorted by y) so none sits closer than gap; keeps them inside [top, bottom].
  function spread(ys, gap, top, bottom) {
    var order = ys.map(function (y, i) { return [y, i]; }).sort(function (a, b) { return a[0] - b[0]; });
    var out = ys.slice();
    order.forEach(function (o, k) { var y = Math.max(o[0], top); if (k) y = Math.max(y, out[order[k - 1][1]] + gap); out[o[1]] = y; });
    for (var k = order.length - 1; k >= 0; k--) {
      var i = order[k][1], cap = k === order.length - 1 ? bottom : out[order[k + 1][1]] - gap;
      if (out[i] > cap) out[i] = cap;
    }
    return out;
  }
  // Index of the value in sorted xs nearest to x.
  function nearest(xs, x) {
    var lo = 0, hi = xs.length - 1;
    while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (xs[mid] < x) lo = mid; else hi = mid; }
    return Math.abs(xs[hi] - x) < Math.abs(xs[lo] - x) ? hi : lo;
  }

  /* ---------- DOM helpers ---------- */

  function svgEl(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function htmlEl(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function text(parent, x, y, s, cls, anchor) {
    var t = svgEl("text", { x: x, y: y, class: cls, "text-anchor": anchor || "start" }, parent);
    t.textContent = s;
    return t;
  }
  function target(el) { return typeof el === "string" ? document.querySelector(el) : el; }
  function path(pts) {
    var d = "", pen = false;
    pts.forEach(function (p) {
      if (p[1] == null || isNaN(p[1])) { pen = false; return; }
      d += (pen ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1);
      pen = true;
    });
    return d;
  }
  // Redraw when the box changes width (not height, which the chart itself sets).
  function watch(box, draw) {
    var w = -1;
    function go() { var now = box.clientWidth; if (now && now !== w) { w = now; draw(now); } }
    if (typeof ResizeObserver === "function") new ResizeObserver(go).observe(box);
    else window.addEventListener("resize", go);
    go();
    return function () { w = -1; go(); };
  }
  function labelWidth(s, px) { return String(s).length * px * 0.58; }

  /* ---------- line chart ---------- */

  // opts.series: [{ name, data: [[x, y], …], focus, faint, highlight: x }]
  // opts.band: [[x, lo, hi], …] (shaded likely range, drawn behind the focus series)
  // opts.events: [{ x, label }] (dashed vertical line; the first is red, later ones muted)
  // opts.y: { min, max, ticks: 3 | [v…], format, log }   opts.x: { format, labels: [x…] }
  // opts.tip(x, rows) → string for the tooltip body; opts.onPoint(x, rows) on hover or tap.
  function line(el, opts) {
    var box = target(el);
    if (!box) return null;
    opts = opts || {};
    box.classList.add("rv-plot");
    box.removeAttribute("aria-busy");
    var series = (opts.series || []).map(function (s, i) {
      return { name: s.name, focus: s.focus != null ? s.focus : i === 0 && !s.faint, faint: !!s.faint, highlight: s.highlight,
        pts: (s.data || []).map(function (d) { return [toX(d[0]), d[1], d[0]]; }).filter(function (p) { return !isNaN(p[0]); }).sort(function (a, b) { return a[0] - b[0]; }) };
    });
    var band = (opts.band || []).map(function (b) { return [toX(b[0]), b[1], b[2]]; }).sort(function (a, b) { return a[0] - b[0]; });
    var events = (opts.events || []).map(function (e) { return { x: toX(e.x), label: e.label }; });
    var yo = opts.y || {}, xo = opts.x || {}, log = !!yo.log;
    var dates = (opts.series || []).some(function (s) { return s.data && s.data.length && isDate(s.data[0][0]); });
    var fx = xo.format || (dates ? function (v) { return fmtDate(v).slice(0, 4); } : fmtNum);
    var fy = yo.format || fmtNum;
    var tipDate = dates ? fmtDate : fx;

    var svg = svgEl("svg", { role: "img", "aria-label": opts.title || "Chart", tabindex: 0, class: "rv-plot-svg" });
    var tip = htmlEl("div", "rv-plot-tip");
    tip.hidden = true;
    box.replaceChildren(svg, tip);

    var state = null;
    function draw(W) {
      svg.replaceChildren();
      var small = W < 600, H = opts.height || (small ? 240 : 300), fs = small ? 11 : 12;
      var allX = [], allY = [];
      series.forEach(function (s) { s.pts.forEach(function (p) { allX.push(p[0]); allY.push(p[1]); }); });
      band.forEach(function (b) { allX.push(b[0]); allY.push(b[1], b[2]); });
      var xr = extent(allX), yr = extent(allY);
      if (xo.min != null) xr[0] = toX(xo.min);
      if (xo.max != null) xr[1] = toX(xo.max);
      var yl = yo.min != null ? yo.min : log ? yr[0] : Math.min(0, yr[0]), yh = yo.max != null ? yo.max : yr[1];
      var tv = Array.isArray(yo.ticks) ? yo.ticks : log ? logTicks(yl, yh) : ticks(yl, yh, yo.ticks || 3);
      if (!Array.isArray(yo.ticks) && !log) { yl = Math.min(yl, tv[0]); yh = Math.max(yh, tv[tv.length - 1]); }
      var Y = log ? function (v) { return Math.log10(Math.max(v, 1e-12)); } : function (v) { return v; };
      var ends = series.filter(function (s) { return s.name && s.pts.length; });
      var rEnd = ends.length && !opts.noEndLabels ? Math.min(small ? 90 : 140, 8 + Math.max.apply(null, ends.map(function (s) { return labelWidth(s.name, fs); }))) : 0;
      var m = { l: 8 + Math.max.apply(null, tv.map(function (v) { return labelWidth(fy(v), fs); })), r: 10 + rEnd, t: 14, b: 26 };
      var x = function (v) { return m.l + (v - xr[0]) / (xr[1] - xr[0] || 1) * (W - m.l - m.r); };
      var y = function (v) { return H - m.b - (Y(v) - Y(yl)) / (Y(yh) - Y(yl) || 1) * (H - m.t - m.b); };
      svg.setAttribute("viewBox", "0 0 " + W + " " + H);
      svg.setAttribute("height", H);

      tv.forEach(function (v) {
        svgEl("line", { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), class: "grid" }, svg);
        text(svg, m.l - 6, y(v) + fs * 0.35, fy(v), "tick", "end");
      });
      var xl = xo.labels ? xo.labels.map(toX) : [xr[0], xr[1]];
      xl.forEach(function (v, i) { text(svg, x(v), H - 8, fx(v), "tick", xl.length > 1 && i === xl.length - 1 ? "end" : i === 0 ? "start" : "middle"); });

      if (band.length > 1) {
        svgEl("path", { class: "band", d: path(band.map(function (b) { return [x(b[0]), y(b[2])]; })) +
          band.slice().reverse().map(function (b) { return "L" + x(b[0]).toFixed(1) + " " + y(b[1]).toFixed(1); }).join("") + "Z" }, svg);
      }
      events.forEach(function (e, i) {
        var ex = x(e.x);
        svgEl("line", { x1: ex, x2: ex, y1: m.t, y2: H - m.b, class: i ? "event muted" : "event" }, svg);
        if (e.label) text(svg, ex + (ex > W / 2 ? -4 : 4), m.t + fs, e.label, "event-label", ex > W / 2 ? "end" : "start");
      });
      // Faint series first, focus last, so the denim line sits on top.
      series.slice().sort(function (a, b) { return a.focus - b.focus; }).forEach(function (s) {
        svgEl("path", { class: "line" + (s.focus ? " focus" : " faint"), d: path(s.pts.map(function (p) { return [x(p[0]), p[1] == null ? null : y(p[1])]; })) }, svg);
        if (s.highlight != null) {
          var hx = toX(s.highlight), hp = s.pts[nearest(s.pts.map(function (p) { return p[0]; }), hx)];
          if (hp && hp[1] != null) svgEl("circle", { cx: x(hp[0]), cy: y(hp[1]), r: 3.5, class: "dot hi" }, svg);
        }
      });
      if (rEnd) {
        var last = ends.map(function (s) { for (var i = s.pts.length - 1; i >= 0; i--) if (s.pts[i][1] != null) return s.pts[i]; return s.pts[0]; });
        var ly = spread(last.map(function (p) { return y(p[1]); }), fs + 2, m.t, H - m.b);
        ends.forEach(function (s, i) { text(svg, W - m.r + 6, ly[i] + fs * 0.35, s.name, "end-label" + (s.focus ? " focus" : ""), "start"); });
      }

      var xs = [];
      series.forEach(function (s) { s.pts.forEach(function (p) { if (p[1] != null && xs.indexOf(p[0]) < 0) xs.push(p[0]); }); });
      xs.sort(function (a, b) { return a - b; });
      var cross = svgEl("line", { y1: m.t, y2: H - m.b, class: "cross", visibility: "hidden" }, svg);
      var dots = svgEl("g", { class: "cross-dots" }, svg);
      state = { xs: xs, x: x, y: y, W: W, cross: cross, dots: dots };
    }

    function rowsAt(xv) {
      return series.map(function (s) {
        var xs = s.pts.map(function (p) { return p[0]; }), i = xs.length ? nearest(xs, xv) : -1;
        return i >= 0 && s.pts[i][0] === xv ? { name: s.name, value: s.pts[i][1], raw: s.pts[i][2], focus: s.focus } : null;
      }).filter(function (r) { return r && r.value != null; });
    }
    function show(i) {
      if (!state || !state.xs.length) return;
      i = Math.max(0, Math.min(state.xs.length - 1, i));
      state.at = i;
      var xv = state.xs[i], px = state.x(xv), rows = rowsAt(xv);
      state.cross.setAttribute("x1", px); state.cross.setAttribute("x2", px); state.cross.setAttribute("visibility", "visible");
      state.dots.replaceChildren();
      rows.forEach(function (r) { svgEl("circle", { cx: px, cy: state.y(r.value), r: 3, class: "dot" + (r.focus ? " focus" : "") }, state.dots); });
      var body = opts.tip ? opts.tip(xv, rows) : rows.map(function (r) { return (r.name ? r.name + ": " : "") + fy(r.value); }).join(" · ");
      tip.replaceChildren(htmlEl("b", "", tipDate(xv)), document.createTextNode(body));
      tip.hidden = false;
      // SVG elements have no offsetLeft/offsetTop: place the tip from the two boxes' rects.
      var sr = svg.getBoundingClientRect(), br = box.getBoundingClientRect(), k = sr.width / state.W || 1;
      var ox = sr.left - br.left, oy = sr.top - br.top, sx = px * k + ox;
      var top = (rows.length ? Math.min.apply(null, rows.map(function (r) { return state.y(r.value); })) * k : 0) + oy;
      tip.style.left = Math.max(0, sx > box.clientWidth / 2 ? sx - tip.offsetWidth - 12 : sx + 12) + "px";
      tip.style.top = Math.max(0, top - tip.offsetHeight - 8) + "px";
      if (opts.onPoint) opts.onPoint(xv, rows);
    }
    function hide() { if (!state) return; state.cross.setAttribute("visibility", "hidden"); state.dots.replaceChildren(); tip.hidden = true; }
    function fromPointer(e) {
      if (!state || !state.xs.length) return;
      var r = svg.getBoundingClientRect(), px = (e.clientX - r.left) * state.W / r.width;
      var xv = state.xs[0] + (px - state.x(state.xs[0])) / (state.x(state.xs[state.xs.length - 1]) - state.x(state.xs[0]) || 1) * (state.xs[state.xs.length - 1] - state.xs[0]);
      show(nearest(state.xs, xv));
    }
    svg.addEventListener("pointermove", fromPointer);
    svg.addEventListener("pointerdown", fromPointer);
    svg.addEventListener("pointerleave", function (e) { if (e.pointerType !== "touch") hide(); });
    svg.addEventListener("blur", hide);
    svg.addEventListener("keydown", function (e) {
      if (!state || !state.xs.length) return;
      var i = state.at == null ? state.xs.length - 1 : state.at;
      if (e.key === "ArrowLeft") i--; else if (e.key === "ArrowRight") i++; else if (e.key === "Home") i = 0; else if (e.key === "End") i = state.xs.length - 1; else if (e.key === "Escape") { hide(); return; } else return;
      e.preventDefault(); show(i);
    });
    document.addEventListener("pointerdown", function (e) { if (!box.contains(e.target)) hide(); });

    var redraw = watch(box, function (w) { hide(); draw(w); });
    return { svg: svg, redraw: redraw, show: show, hide: hide };
  }
  function logTicks(lo, hi) {
    var out = [];
    for (var p = Math.floor(Math.log10(Math.max(lo, 1e-12))); p <= Math.ceil(Math.log10(Math.max(hi, 1e-12))); p++) out.push(Math.pow(10, p));
    return out;
  }

  /* ---------- small multiples ---------- */

  // opts.items: [{ title, data: [[x, y], …], latest, note, highlight }]; each cell draws its
  // own series in denim with every other item faint behind it (opts.others === false turns
  // that off). Shared y range unless opts.y says otherwise. Four or five columns (opts.columns),
  // two on phones; set by CSS.
  function multiples(el, opts) {
    var box = target(el);
    if (!box) return null;
    opts = opts || {};
    box.classList.add("rv-multiples");
    box.removeAttribute("aria-busy");
    if (opts.columns) box.style.setProperty("--rv-cols", opts.columns);
    var items = opts.items || [], shared = opts.y || {};
    if (shared.min == null || shared.max == null) {
      var e = extent([].concat.apply([], items.map(function (it) { return (it.data || []).map(function (d) { return d[1]; }); })));
      var lo = Math.min(0, e[0]), hi = ticks(lo, e[1], 3).pop();
      shared = Object.assign({ min: lo, max: hi, ticks: [lo, hi] }, shared);
    }
    var charts = [];
    box.replaceChildren.apply(box, items.map(function (it, i) {
      var cell = htmlEl("figure", "rv-mini"), h = htmlEl("figcaption", "rv-mini-title", it.title), plot = htmlEl("div", "rv-mini-plot");
      cell.append(h, plot);
      var last = (it.data || []).filter(function (d) { return d[1] != null; }).pop();
      cell.append(reading(it.latest != null ? it.latest : last ? (opts.y && opts.y.format || fmtNum)(last[1]) : "–", it.note || ""));
      var series = [{ name: "", data: it.data || [], focus: true, highlight: it.highlight }];
      if (opts.others !== false) items.forEach(function (o, j) { if (j !== i) series.push({ name: "", data: o.data || [], faint: true, focus: false }); });
      charts.push(function () { return line(plot, { series: series, y: shared, x: opts.x, height: opts.height || 90, title: it.title, noEndLabels: true, tip: opts.tip }); });
      return cell;
    }));
    charts = charts.map(function (f) { return f(); });
    return { charts: charts };
  }

  /* ---------- tiny trend line and reading line ---------- */

  function spark(el, values, opts) {
    var box = target(el);
    if (!box) return null;
    opts = opts || {};
    var W = opts.width || 96, H = opts.height || 28, pad = 3;
    var e = extent(values), n = values.length;
    var svg = svgEl("svg", { class: "rv-spark", viewBox: "0 0 " + W + " " + H, width: W, height: H, role: "img", "aria-label": opts.label || "Trend" });
    var pts = values.map(function (v, i) { return [pad + i / Math.max(1, n - 1) * (W - 2 * pad), v == null ? null : H - pad - (v - e[0]) / (e[1] - e[0] || 1) * (H - 2 * pad)]; });
    svgEl("path", { class: "line focus", d: path(pts) }, svg);
    var end = pts.filter(function (p) { return p[1] != null; }).pop();
    if (end) svgEl("circle", { cx: end[0], cy: end[1], r: 2.2, class: "dot focus" }, svg);
    box.replaceChildren(svg);
    return svg;
  }

  function reading(latest, note) {
    var p = htmlEl("p", "rv-plot-read");
    p.append(htmlEl("span", "rv-plot-latest", latest), htmlEl("span", "rv-plot-note", note || ""));
    return p;
  }

  function csvLink(file, head, rows, label) {
    var q = function (v) { return /[",\n]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : v; };
    var a = htmlEl("a", "rv-plot-csv", label || "Download the data (CSV)");
    a.href = "data:text/csv;charset=utf-8," + encodeURIComponent([head].concat(rows).map(function (r) { return r.map(q).join(","); }).join("\n") + "\n");
    a.download = file;
    return a;
  }

  return { line: line, multiples: multiples, spark: spark, reading: reading, csvLink: csvLink,
    _: { toX: toX, fmtDate: fmtDate, fmtNum: fmtNum, ticks: ticks, extent: extent, spread: spread, nearest: nearest, logTicks: logTicks } };
});
