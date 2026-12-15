// Runs before first paint so the saved theme never flashes. External file: the extension CSP forbids inline scripts.
(function () {
  var saved = null;
  try {
    saved = localStorage.getItem("bellix-theme");
  } catch (e) {}
  var dark = saved ? saved === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  if (location.hash === "#studio") document.documentElement.dataset.view = "studio";
})();
