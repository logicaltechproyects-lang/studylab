// theme-boot.js — runs before the page is drawn, so the app opens in the right colors (no flash).
// Themes: "day" (light graphite), "night" (warm amber, low blue light) or "classic" (original neon).
(function () {
  var t = localStorage.getItem("studylab.theme") || "day";
  if (t !== "classic") document.documentElement.dataset.theme = t;
})();
