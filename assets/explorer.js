// rv explorer: three panes — file tree · contents (headings of the open page) · tabbed viewer.
// Pairs with the .rv-explorer styles in theme.css. Used by wip-research and q-notes index pages.
//
// Page markup: <div class="rv-explorer" id="rvExplorer"></div>, then a manifest and this script:
//   window.RV_EXPLORER = {
//     title: "wip-research", subtitle: "…",
//     items: [{ path: "topics/family/ap-vs-ib/ap-vs-ib-paper-draft.html",
//               group: ["family", "ap-vs-ib"], label: "AP vs IB (paper)", meta: "2026-12-05" }, …]
//   };
// - An item with about: true (a folder's About page) is shown as an (i) link on its folder's name.
// - Clicking a file opens it in a new tab in the right pane (or focuses its tab).
// - Contents lists h1–h4 of the active tab, grouped by in-page tab (.rv-tabs). It reads them live from
//   same-origin pages, else from the item's optional toc: [{id, text, level, group?}] (pages opened from
//   disk or another origin). Clicking goes to #id, so theme.js in the page opens the right tab.
// - Open tabs are kept in the URL hash (#open=path|path&active=path), so views can be bookmarked.
// - Files and Contents can be collapsed to a thin rail (button in each pane heading); the choice is kept
//   in localStorage ("rv-explorer-panes") and only saved on click.
// - On screens up to 800px wide it is a plain file list: picking a file opens it as a page.
(function () {
  "use strict";
  var cfg = window.RV_EXPLORER || { items: [] };
  var root = document.getElementById("rvExplorer");
  if (!root) return;

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    for (var k in attrs || {}) {
      if (k === "text") n.textContent = attrs[k];
      else if (k === "class") n.className = attrs[k];
      else n.setAttribute(k, attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c) n.appendChild(c); });
    return n;
  }

  // ---------- layout ----------
  var toggle = el("button", { class: "toggle", type: "button", id: "themeToggle", "aria-label": "Toggle theme" });
  toggle.innerHTML = '<svg class="icon-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>' +
    '<svg class="icon-sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="5"/><path d="M12 1v3M12 20v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M1 12h3M20 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" stroke="currentColor" stroke-width="2"/></svg>';
  var title = el("h1");
  title.appendChild(document.createTextNode(cfg.title || "Files"));
  title.appendChild(el("span", { class: "dot", text: "." }));
  var head = el("header", { class: "rv-ex-head" }, [title, el("span", { class: "rv-ex-sub", text: cfg.subtitle || (cfg.items.length + " files") }), toggle]);
  var tree = el("nav", { class: "rv-ex-pane rv-ex-tree", id: "rvExTree", "aria-label": "Files" }, [paneHead("tree", "Files", "rvExTree")]);
  var tocList = el("div");
  var toc = el("nav", { class: "rv-ex-pane rv-ex-toc", id: "rvExToc", "aria-label": "Contents" }, [paneHead("toc", "Contents", "rvExToc"), tocList]);
  var tabs = el("div", { class: "rv-ex-tabs", role: "tablist" });
  var frames = el("div", { class: "rv-ex-frames" });
  var view = el("section", { class: "rv-ex-pane rv-ex-view" }, [tabs, frames]);
  root.append(head, tree, toc, view);

  // ---------- collapsible panes ----------
  // Pane heading = name + a button that folds the pane to a thin rail (class is-<key>-collapsed on the root).
  function paneHead(key, name, id) {
    var b = el("button", { class: "rv-ex-collapse", type: "button", "aria-controls": id, "data-pane": key });
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    b.addEventListener("click", function () {
      setCollapsed(key, !root.classList.contains("is-" + key + "-collapsed"));
      savePanes();
    });
    return el("h2", {}, [el("span", { text: name }), b]);
  }
  function setCollapsed(key, on) {
    root.classList.toggle("is-" + key + "-collapsed", on);
    var b = root.querySelector('.rv-ex-collapse[data-pane="' + key + '"]');
    if (!b) return;
    var name = key === "tree" ? "Files" : "Contents";
    b.setAttribute("aria-expanded", on ? "false" : "true");
    b.setAttribute("aria-label", (on ? "Show " : "Hide ") + name);
    b.title = (on ? "Show " : "Hide ") + name;
  }
  var PANES_KEY = "rv-explorer-panes";
  function savePanes() {
    try {
      localStorage.setItem(PANES_KEY, JSON.stringify({
        tree: root.classList.contains("is-tree-collapsed"), toc: root.classList.contains("is-toc-collapsed")
      }));
    } catch (e) { /* storage blocked: the choice just isn't kept */ }
  }
  var panes = {};
  try { panes = JSON.parse(localStorage.getItem(PANES_KEY) || "{}") || {}; } catch (e) { panes = {}; }
  setCollapsed("tree", !!panes.tree);
  setCollapsed("toc", !!panes.toc);

  // Phones and small tablets (matches the theme.css breakpoint): no panes or tabs.
  var narrowQ = window.matchMedia ? matchMedia("(max-width: 800px)") : null;
  function narrow() { return !!(narrowQ && narrowQ.matches); }

  // ---------- file tree ----------
  var nodes = {};
  function branch(path) {
    var key = path.join("/");
    if (nodes[key]) return nodes[key];
    var parent = path.length > 1 ? branch(path.slice(0, -1)) : tree;
    var d = el("details", { "data-key": key }, [el("summary", { text: path[path.length - 1] })]);
    if (path.length === 1) d.open = true;
    parent.appendChild(d);
    nodes[key] = d;
    return d;
  }
  var fileButtons = {};
  var INFO_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="2"/>' +
    '<path d="M12 10.5v6.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="7.2" r="1.35" fill="currentColor"/></svg>';
  cfg.items.forEach(function (it) {
    // About pages ({about: true}) become an (i) link on their folder's name instead of a row of their own.
    if (it.about && it.group && it.group.length) {
      var a = el("a", { class: "rv-ex-about", href: it.path, title: it.label || "About", "aria-label": it.label || "About" });
      a.innerHTML = INFO_SVG;
      a.addEventListener("click", function (e) {
        e.preventDefault(); e.stopPropagation();          // don't toggle the folder
        if (narrow()) { location.href = it.path; return; }
        open(it.path, true);
      });
      // Keep the (i) on the same line as the name's last part, so long names wrap before it, not between.
      var sum = branch(it.group).querySelector("summary"), name = sum.textContent;
      var cut = Math.max(name.lastIndexOf("-"), name.lastIndexOf(" ")) + 1;
      sum.textContent = name.slice(0, cut);
      sum.appendChild(el("span", { class: "rv-ex-keep", text: name.slice(cut) }, [a]));
      fileButtons[it.path] = a;
      return;
    }
    var b = el("button", { class: "rv-ex-file", type: "button", title: it.path }, [
      document.createTextNode(it.label || it.path.split("/").pop()),
      it.meta ? el("small", { text: it.meta }) : null
    ]);
    b.addEventListener("click", function () {
      if (narrow()) { location.href = it.path; return; }   // phones: open as a normal page
      open(it.path, true);
    });
    (it.group && it.group.length ? branch(it.group) : tree).appendChild(b);
    fileButtons[it.path] = b;
  });
  if (!cfg.items.length) tree.appendChild(el("p", { class: "rv-ex-empty", text: "No files yet." }));

  // ---------- tabs ----------
  var open_ = [];          // [{path, tab, frame, toc}]
  var active = null;
  var empty = el("p", { class: "rv-ex-empty", text: "Pick a file on the left. Each one opens in its own tab here." });
  frames.appendChild(empty);

  function find(path) { for (var i = 0; i < open_.length; i++) if (open_[i].path === path) return open_[i]; return null; }
  function label(path) {
    for (var i = 0; i < cfg.items.length; i++) if (cfg.items[i].path === path) return cfg.items[i].label || path;
    return path.split("/").pop();
  }

  function open(path, focus) {
    var t = find(path);
    if (!t) {
      var frame = el("iframe", { src: path, title: label(path) });
      var name = el("span", { text: label(path) });
      var pop = el("a", { class: "pop", href: path, target: "_blank", rel: "noopener", title: "Open in a new browser tab", text: "↗" });
      var x = el("button", { class: "x", type: "button", "aria-label": "Close tab", text: "×" });
      var tab = el("div", { class: "rv-ex-tab", role: "tab", tabindex: "0", title: path }, [name, pop, x]);
      t = { path: path, tab: tab, frame: frame, toc: null };
      tab.addEventListener("click", function (e) { if (e.target !== x && e.target !== pop) activate(t); });
      tab.addEventListener("keydown", function (e) { if (e.key === "Enter") activate(t); });
      x.addEventListener("click", function () { close(t); });
      frame.addEventListener("load", function () { t.toc = readToc(frame, path); if (active === t) renderToc(t); });
      tabs.appendChild(tab);
      frames.appendChild(frame);
      open_.push(t);
    }
    if (focus !== false) activate(t);
    save();
    return t;
  }

  function activate(t) {
    active = t;
    open_.forEach(function (o) {
      o.tab.classList.toggle("is-active", o === t);
      o.tab.setAttribute("aria-selected", o === t ? "true" : "false");
      o.frame.classList.toggle("is-active", o === t);
    });
    Object.keys(fileButtons).forEach(function (p) { fileButtons[p].classList.toggle("is-active", p === t.path); });
    var b = fileButtons[t.path];
    if (b) { for (var d = b.closest("details"); d; d = d.parentElement && d.parentElement.closest("details")) d.open = true; }
    empty.style.display = "none";
    renderToc(t);
    save();
  }

  function close(t) {
    var i = open_.indexOf(t);
    open_.splice(i, 1);
    t.tab.remove();
    t.frame.remove();
    if (active === t) {
      active = null;
      if (open_.length) activate(open_[Math.min(i, open_.length - 1)]);
      else { empty.style.display = ""; renderToc(null); Object.keys(fileButtons).forEach(function (p) { fileButtons[p].classList.remove("is-active"); }); }
    }
    save();
  }

  // ---------- contents ----------
  function tabGroup(h) {
    var panel = h.closest ? h.closest(".rv-tab-panel") : null;
    if (!panel) return null;
    var tabs = panel.parentNode, panels = tabs.querySelectorAll(":scope > .rv-tab-panel"), labels = tabs.querySelectorAll(":scope > label");
    for (var i = 0; i < panels.length; i++) if (panels[i] === panel && labels[i]) return labels[i].textContent.trim();
    return null;
  }
  function itemToc(path) {
    for (var i = 0; i < cfg.items.length; i++) if (cfg.items[i].path === path) return cfg.items[i].toc || null;
    return null;
  }
  function readToc(frame, path) {
    try {
      var doc = frame.contentDocument;
      if (!doc || !doc.body) return itemToc(path);
      var hs = doc.querySelectorAll("h1, h2, h3, h4");
      return Array.prototype.map.call(hs, function (h, i) {
        if (!h.id) h.id = "rv-h-" + i;
        return { id: h.id, text: h.textContent.trim(), level: +h.tagName[1], group: tabGroup(h) };
      }).filter(function (h) { return h.text; });
    } catch (e) { return itemToc(path); }   // page opened from disk or another origin
  }
  function goTo(t, id) {
    try {
      var w = t.frame.contentWindow, el = t.frame.contentDocument.getElementById(id);
      if (w.location.hash === "#" + id && el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      else w.location.hash = id;                       // theme.js in the page opens the tab holding #id
    } catch (err) { t.frame.src = t.path.split("#")[0] + "#" + encodeURIComponent(id); }
  }
  function renderToc(t) {
    tocList.textContent = "";
    if (!t) { tocList.appendChild(el("p", { class: "rv-ex-empty", text: "Open a file to see its headings." })); return; }
    if (t.toc === null) t.toc = readToc(t.frame, t.path);
    if (!t.toc || !t.toc.length) { tocList.appendChild(el("p", { class: "rv-ex-empty", text: "No headings in this file." })); return; }
    var ul = el("ul"), group = null;
    t.toc.forEach(function (h) {
      if ((h.group || null) !== group) { group = h.group || null; if (group) ul.appendChild(el("li", { class: "grp", text: group })); }
      var a = el("a", { href: "#", class: "lvl-" + h.level, text: h.text });
      a.addEventListener("click", function (e) { e.preventDefault(); goTo(t, h.id); });
      ul.appendChild(el("li", {}, [a]));
    });
    tocList.appendChild(ul);
  }

  // ---------- URL state ----------
  function save() {
    var h = open_.length ? "open=" + open_.map(function (o) { return encodeURIComponent(o.path); }).join("|") +
      (active ? "&active=" + encodeURIComponent(active.path) : "") : "";
    if (history.replaceState) history.replaceState(null, "", h ? "#" + h : location.pathname + location.search);
  }
  function restore() {
    var m = /open=([^&]*)/.exec(location.hash), a = /active=([^&]*)/.exec(location.hash);
    if (!m) { renderToc(null); return; }
    m[1].split("|").filter(Boolean).forEach(function (p) { open(decodeURIComponent(p), false); });
    var t = a && find(decodeURIComponent(a[1]));
    if (t || open_.length) activate(t || open_[open_.length - 1]);
  }
  restore();
  window.rvExplorer = { open: open };
})();
