(function () {
  var base = String(window.SURPRISEX_API_BASE || "").trim().replace(/\/$/, "");
  if (!base) { console.error("SurpriseX API URL is not configured. Set SURPRISEX_API_URL in the Render Static Site environment."); }
  window.SURPRISEX_API_BASE = base;
})();
