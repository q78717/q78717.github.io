// q78717.github.io page helpers. Theme switching lives in theme.js (load it
// first); this keeps an embedded font specimen in step with the page theme.
(function () {
  var root = document.documentElement;
  var SPECIMEN_ORIGIN = "https://q78717.github.io";

  // Tell an embedded specimen which theme to show (null = follow the OS).
  function syncFrame(frame) {
    if (!frame || !frame.contentWindow) return;
    frame.contentWindow.postMessage({ type: "rv-theme", theme: root.getAttribute("data-theme") }, SPECIMEN_ORIGIN);
  }

  document.addEventListener("DOMContentLoaded", function () {
    var frame = document.querySelector(".specimen-frame");
    if (!frame) return;
    frame.addEventListener("load", function () { syncFrame(frame); });
    window.addEventListener("message", function (e) {
      if (e.origin === SPECIMEN_ORIGIN && e.data && e.data.type === "rv-theme-ready") syncFrame(frame);
    });
    window.addEventListener("rv-themechange", function () { syncFrame(frame); });
  });
})();
