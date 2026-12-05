// Runs before the page draws, so there's no flash of the wrong theme.
// Dark is the default; light only if the user picked it in Settings.
(function () {
  var light = false;
  try { light = (JSON.parse(localStorage.getItem("prefs") || "{}").theme === "light"); } catch (e) {}
  if (light) {
    document.documentElement.setAttribute("data-theme", "light");
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute("content", "#f5f6f8");
  }
})();

// Count this visit once per browser session (anonymous: only totals are stored).
(function () {
  var first = false, newSession = false;
  try {
    if (!localStorage.getItem("nsf-visitor")) { first = true; localStorage.setItem("nsf-visitor", "1"); }
    if (!sessionStorage.getItem("nsf-visit")) { newSession = true; sessionStorage.setItem("nsf-visit", "1"); }
  } catch (e) { return; }
  if (!newSession) return;
  window.nsfVisit = fetch("/api/visit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ newVisitor: first }) })
    .then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
})();
