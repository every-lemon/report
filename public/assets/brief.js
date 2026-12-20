/* Research — shared behaviour for every brief.
 * 1. Draws the cover motif from a real SHA-256 digest (data-hex on #bits).
 * 2. Adds the light/dark toggle to the top bar.
 * 3. Reading-progress bar in the top chrome.
 * 4. Builds the "On this page" rail on wide screens and keeps it in sync.
 * 5. Restrained fade-up reveals, with a small stagger on lists and cards.
 */
(function () {
  var root = document.documentElement;
  root.classList.add("js");

  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- 1 · cover bits ---- */
  var wrap = document.getElementById("bits");
  if (wrap) {
    var hex = (wrap.getAttribute("data-hex") || "").replace(/[^0-9a-f]/gi, "");
    var frag = document.createDocumentFragment();
    for (var i = 0; i < hex.length; i++) {
      var n = parseInt(hex.charAt(i), 16);
      for (var b = 3; b >= 0; b--) {
        var cell = document.createElement("i");
        if ((n >> b) & 1) cell.className = "on";
        cell.style.setProperty("--i", String(i * 4 + (3 - b)));
        frag.appendChild(cell);
      }
    }
    wrap.appendChild(frag);
  }

  /* ---- 2 · theme toggle ---- */
  var nav = document.querySelector(".topbar .topnav");
  if (nav && !nav.querySelector(".theme-toggle")) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "theme-toggle";
    btn.setAttribute("data-theme-toggle", "");
    btn.setAttribute("aria-label", "Switch to dark appearance");
    btn.setAttribute("title", "Dark appearance");
    btn.innerHTML =
      '<svg class="ti ti-sun" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="4.2" stroke="currentColor" stroke-width="1.7"/><path d="M12 2.6v2.1M12 19.3v2.1M2.6 12h2.1M19.3 12h2.1M5.4 5.4l1.5 1.5M17.1 17.1l1.5 1.5M18.6 5.4l-1.5 1.5M6.9 17.1l-1.5 1.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>' +
      '<svg class="ti ti-moon" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20.2 14.6A8.4 8.4 0 0 1 9.4 3.8a8.4 8.4 0 1 0 10.8 10.8Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>';
    nav.appendChild(btn);
    if (window.ResearchTheme) {
      var dark = window.ResearchTheme.get() === "dark";
      btn.setAttribute("aria-pressed", dark ? "true" : "false");
      btn.setAttribute("aria-label", dark ? "Switch to light appearance" : "Switch to dark appearance");
      btn.setAttribute("title", dark ? "Light appearance" : "Dark appearance");
    }
    // Clicks are handled by the delegated listener in theme.js (loaded in <head>).
  }

  /* ---- 3 · reading progress ---- */
  var bar = document.getElementById("bar");
  if (bar) {
    var progress = function () {
      var h = document.documentElement;
      var max = h.scrollHeight - window.innerHeight;
      bar.style.transform = "scaleX(" + (max > 0 ? Math.max(0, Math.min(1, window.scrollY / max)) : 0) + ")";
    };
    window.addEventListener("scroll", progress, { passive: true });
    window.addEventListener("resize", progress);
    progress();
  }

  /* ---- 4 · "On this page" rail ---- */
  var toc = document.querySelector(".toc-list");
  var navTicking = false;
  if (toc) {
    var items = [];
    Array.prototype.forEach.call(toc.querySelectorAll('a[href^="#"]'), function (a) {
      var id = a.getAttribute("href").slice(1);
      var sec = document.getElementById(id);
      if (!sec) return;
      var t = a.querySelector(".t");
      var num = a.querySelector(".n");
      items.push({
        id: id,
        title: t ? t.textContent.trim() : id,
        num: num ? num.textContent.trim() : "",
        el: sec
      });
    });

    if (items.length >= 2) {
      var aside = document.createElement("aside");
      aside.className = "onpage no-print";
      aside.setAttribute("aria-label", "On this page");
      aside.innerHTML =
        '<span class="op-k">On this page</span>' +
        '<ol><i class="op-ind" aria-hidden="true"></i>' +
        items.map(function (it) {
          return '<li><a href="#' + it.id + '" data-id="' + it.id + '"><b>' + it.num + '</b>' + it.title.replace(/&/g, "&amp;").replace(/</g, "&lt;") + '</a></li>';
        }).join("") +
        '</ol>';
      document.body.appendChild(aside);

      var railLinks = aside.querySelectorAll("a[data-id]");
      var ind = aside.querySelector(".op-ind");
      var active = -2;

      var setActive = function (idx) {
        if (idx === active) return;
        active = idx;
        Array.prototype.forEach.call(railLinks, function (a, i) {
          var on = i === idx;
          a.classList.toggle("active", on);
          if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
        });
        if (idx < 0) { ind.style.opacity = "0"; return; }
        var link = railLinks[idx];
        ind.style.opacity = "1";
        ind.style.transform = "translateY(" + link.offsetTop + "px)";
        ind.style.height = link.offsetHeight + "px";
      };

      var spy = function () {
        navTicking = false;
        var line = 132; // px from the top of the viewport where a heading counts as reached
        var cur = -1;
        for (var k = 0; k < items.length; k++) {
          if (items[k].el.getBoundingClientRect().top - line <= 0) cur = k;
        }
        if (window.innerHeight + window.scrollY >= root.scrollHeight - 6) cur = items.length - 1;
        setActive(cur);
      };
      var requestSpy = function () {
        if (!navTicking) { navTicking = true; window.requestAnimationFrame(spy); }
      };
      window.addEventListener("scroll", requestSpy, { passive: true });
      window.addEventListener("resize", function () { active = -2; requestSpy(); });
      spy();

      // Re-measure the indicator once fonts have settled (wrapping can change heights).
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(function () { active = -2; spy(); });
      }
    }
  }

  /* ---- 5 · reveals ---- */
  if (reduce || !("IntersectionObserver" in window)) return;

  var blocks = document.querySelectorAll(".chapter > *, .toc > h2, .toc > .toc-list, .toc > .toc-note, .toc > .abstract");
  if (!blocks.length) return;

  var STAGGER = ".stat, .takeaways > li, .trio > .card, .duo > .card, .flow > .stage, .cases > .case, .check > li, .modes > .mode, .codes > .code, .refs ol > li";

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add("in");
        io.unobserve(entry.target);
      }
    });
  }, { rootMargin: "0px 0px -6% 0px", threshold: 0.06 });

  // Small stagger between siblings that enter together.
  var groups = new Map();
  Array.prototype.forEach.call(blocks, function (el) {
    var parent = el.parentNode;
    var n = groups.get(parent) || 0;
    groups.set(parent, n + 1);
    el.classList.add("reveal");
    el.style.setProperty("--rd", Math.min(n, 5) * 55 + "ms");

    // Children of this block animate in one after another when it is revealed.
    var kids = el.querySelectorAll(STAGGER);
    for (var k = 0; k < kids.length && k < 14; k++) kids[k].style.setProperty("--i", String(k));

    io.observe(el);
  });

  // Anything already above the fold shows immediately without animation delay.
  window.requestAnimationFrame(function () {
    Array.prototype.forEach.call(blocks, function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.9) {
        el.style.setProperty("--rd", "0ms");
        el.classList.add("in");
      }
    });
  });
})();
