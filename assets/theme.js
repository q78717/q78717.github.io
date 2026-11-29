// rv shared theme switcher (pairs with theme.css). Load in <head>, not deferred,
// so a saved theme applies before first paint.
//
// - Saved choice: localStorage "theme" = "light" | "dark" -> <html data-theme>.
//   Saved only on an explicit toggle click, never on load.
// - Toggle: any element with id="themeToggle" or [data-theme-toggle]
//   (event delegation, so buttons rendered later by a framework work too).
// - On change: window "rv-themechange" event, detail { theme, explicit }.
// - API: window.rvTheme.effective() -> "light" | "dark"; .set(theme)
(function () {
  var root = document.documentElement;
  var media = window.matchMedia ? matchMedia("(prefers-color-scheme: dark)") : null;

  function saved() {
    try { var t = localStorage.getItem("theme"); return t === "light" || t === "dark" ? t : null; } catch (e) { return null; }
  }
  function effective() {
    return root.getAttribute("data-theme") || (media && media.matches ? "dark" : "light");
  }
  function emit() {
    var ev;
    try { ev = new CustomEvent("rv-themechange", { detail: { theme: effective(), explicit: root.getAttribute("data-theme") } }); }
    catch (e) { ev = document.createEvent("CustomEvent"); ev.initCustomEvent("rv-themechange", false, false, { theme: effective(), explicit: root.getAttribute("data-theme") }); }
    window.dispatchEvent(ev);
  }
  function set(theme) {
    root.setAttribute("data-theme", theme);
    try { localStorage.setItem("theme", theme); } catch (e) {}
    emit();
  }

  var t = saved();
  if (t) root.setAttribute("data-theme", t);

  document.addEventListener("click", function (e) {
    var el = e.target && e.target.closest ? e.target.closest("#themeToggle, [data-theme-toggle]") : null;
    if (!el) return;
    set(effective() === "dark" ? "light" : "dark");
  });
  // Following the OS: re-announce when it flips.
  if (media) {
    var onOs = function () { if (!root.getAttribute("data-theme")) emit(); };
    if (media.addEventListener) media.addEventListener("change", onOs); else if (media.addListener) media.addListener(onOs);
  }

  window.rvTheme = { effective: effective, set: set };
})();
