/* Research — colour theme (light / dark).
 * Loaded synchronously in <head> so the saved choice is applied before first paint.
 * The CSS also honours prefers-color-scheme, so the page is readable without JS;
 * this script only adds persistence and the toggle button.
 */
(function () {
  var KEY = "research-theme";
  var root = document.documentElement;
  root.classList.add("js");

  var mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

  function saved() {
    try {
      var v = localStorage.getItem(KEY);
      return v === "light" || v === "dark" ? v : null;
    } catch (e) { return null; }
  }
  function system() { return mq && mq.matches ? "dark" : "light"; }
  function apply(t) {
    root.setAttribute("data-theme", t);
    root.style.colorScheme = t;
  }

  apply(saved() || system());

  try {
    if (mq && mq.addEventListener) {
      mq.addEventListener("change", function () { if (!saved()) apply(system()); });
    }
  } catch (e) { /* older browsers */ }

  function syncButtons() {
    var dark = root.getAttribute("data-theme") === "dark";
    Array.prototype.forEach.call(document.querySelectorAll("[data-theme-toggle]"), function (btn) {
      btn.setAttribute("aria-pressed", dark ? "true" : "false");
      btn.setAttribute("aria-label", dark ? "Switch to light appearance" : "Switch to dark appearance");
      btn.setAttribute("title", dark ? "Light appearance" : "Dark appearance");
    });
  }

  window.ResearchTheme = {
    get: function () { return root.getAttribute("data-theme") === "dark" ? "dark" : "light"; },
    set: function (t) {
      t = t === "dark" ? "dark" : "light";
      try { localStorage.setItem(KEY, t); } catch (e) { /* private mode */ }
      apply(t);
      syncButtons();
    },
    toggle: function () { this.set(this.get() === "dark" ? "light" : "dark"); }
  };

  /* The toggle button is plain HTML (`<button data-theme-toggle>`), so this
     works for the landing page, the catalogue, search and every brief. */
  document.addEventListener("DOMContentLoaded", function () {
    syncButtons();
    document.addEventListener("click", function (e) {
      var btn = e.target && e.target.closest ? e.target.closest("[data-theme-toggle]") : null;
      if (!btn) return;
      window.ResearchTheme.toggle();
    });
  });
})();
