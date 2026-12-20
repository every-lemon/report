/* Research — shared catalogue behaviour for the landing page and /briefs/.
 * - Landing: latest-brief tile, the six newest cards, stats, topic + newsletter forms.
 * - Catalogue: every brief with live search and series filter chips.
 * Reads window.LIBRARY from assets/library-data.js.
 */
(function () {
  var lib = window.LIBRARY || { briefs: [] };
  var briefs = (lib.briefs || []).slice();
  var root = document.documentElement;
  root.classList.add("js");

  function $(id) { return document.getElementById(id); }
  function pad(n) { return n < 10 ? "0" + n : String(n); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function bits(hex, nBits, start) {
    hex = (hex || "").replace(/[^0-9a-f]/gi, "");
    var out = "", need = Math.min(nBits || 128, hex.length * 4);
    for (var i = 0; i < need; i++) {
      var nibble = parseInt(hex.charAt(i >> 2) || "0", 16);
      var bit = (nibble >> (3 - (i & 3))) & 1;
      out += '<i' + (bit ? ' class="on"' : '') + ' style="--i:' + (start + i) + '"></i>';
    }
    return out;
  }
  function haystack(b) {
    return [b.title, b.subtitle, b.summary, b.series, b.vol, (b.tags || []).join(" ")].join(" ").toLowerCase();
  }

  /* ---------- latest brief tile ---------- */
  var latest = briefs[0];
  if (latest) {
    var tile = $("latest");
    if (tile) {
      tile.href = latest.href;
      tile.setAttribute("aria-label", "Latest brief: " + latest.title);
      tile.innerHTML =
        '<div class="latest-copy">' +
          '<p class="eyebrow">Latest brief <span class="dot-sep" aria-hidden="true">·</span> Vol. ' + esc(latest.vol) + ' <span class="dot-sep" aria-hidden="true">·</span> ' + esc(latest.series) + '</p>' +
          '<h3>' + esc(latest.title) + '</h3>' +
          '<p class="latest-sub">' + esc(latest.subtitle) + '</p>' +
          '<span class="text-link">Read the brief <span class="chev" aria-hidden="true">›</span></span>' +
        '</div>' +
        '<div class="latest-visual" aria-hidden="true">' +
          '<div class="mini-bits">' + bits(latest.motif, 128, 0) + '</div>' +
          '<p class="latest-fig"><b>Fig. 0</b> — SHA-256(“' + esc(latest.id) + '”) as a bit strip</p>' +
        '</div>';
    }
  }

  /* ---------- stats ---------- */
  var setText = function (id, v) { var el = $(id); if (el) el.textContent = String(v); };
  if (briefs.length) {
    var internet = briefs.filter(function (b) { return /internet/i.test(b.series || ""); }).length;
    var hardware = briefs.filter(function (b) { return /hardware/i.test(b.series || ""); }).length;
    var sources = briefs.reduce(function (n, b) { return n + (b.sources || 0); }, 0);
    setText("stat-briefs", briefs.length);
    setText("stat-internet", internet);
    setText("stat-hardware", hardware);
    setText("stat-sources", sources);
    setText("all-count", briefs.length);
    setText("all-count-2", briefs.length);
    setText("cat-total", briefs.length);
  }

  /* ---------- brief cards ---------- */
  function card(b, idx) {
    var el = document.createElement("article");
    el.className = "card-brief";
    el.setAttribute("data-reveal", "");
    el.dataset.series = b.series || "";
    el.dataset.hay = haystack(b);
    el.style.setProperty("--rd", Math.min(idx % 2, 1) * 90 + "ms");
    el.innerHTML =
      '<a class="card-link" href="' + esc(b.href) + '" aria-label="Read ' + esc(b.title) + '"></a>' +
      '<div class="card-visual" aria-hidden="true">' +
        '<span class="card-vol">Vol. ' + esc(b.vol) + '</span>' +
        '<div class="mini-bits">' + bits(b.motif, 128, 0) + '</div>' +
        '<span class="card-series">' + esc(b.series) + ' series</span>' +
      '</div>' +
      '<div class="card-body">' +
        '<p class="eyebrow">' + esc(b.series) + ' <span class="dot-sep" aria-hidden="true">·</span> ' + esc(b.dateLabel) + '</p>' +
        '<h3>' + esc(b.title) + '</h3>' +
        '<p class="card-sub">' + esc(b.subtitle) + '</p>' +
        '<p class="card-sum">' + esc(b.summary) + '</p>' +
        '<ul class="tags" aria-label="Topics">' + (b.tags || []).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join("") + '</ul>' +
        '<div class="card-foot">' +
          '<span class="card-meta">' + esc(b.sections) + ' sections · ' + esc(b.sources) + ' sources</span>' +
          '<span class="text-link">Read <span class="chev" aria-hidden="true">›</span></span>' +
        '</div>' +
      '</div>';
    return el;
  }

  var list = $("briefs-grid");
  var revealTargets = [];
  if (list) {
    var limit = parseInt(list.getAttribute("data-limit") || "0", 10);
    var shownBriefs = limit > 0 ? briefs.slice(0, limit) : briefs;
    shownBriefs.forEach(function (b, i) {
      var el = card(b, i);
      list.appendChild(el);
      revealTargets.push(el);
    });

    var hasFilters = !!$("chips");
    if (hasFilters) {
      var state = { q: "", series: "All" };
      var chipsRow = $("chips");
      var seriesList = ["All"];
      briefs.forEach(function (b) { if (b.series && seriesList.indexOf(b.series) === -1) seriesList.push(b.series); });
      seriesList.forEach(function (s) {
        var n = s === "All" ? briefs.length : briefs.filter(function (b) { return b.series === s; }).length;
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "filter-chip";
        btn.dataset.series = s;
        btn.setAttribute("aria-pressed", s === state.series ? "true" : "false");
        btn.innerHTML = esc(s) + '<span class="n">' + n + '</span>';
        btn.addEventListener("click", function () {
          state.series = s;
          Array.prototype.forEach.call(chipsRow.querySelectorAll(".filter-chip"), function (c) {
            c.setAttribute("aria-pressed", c.dataset.series === s ? "true" : "false");
          });
          render();
        });
        chipsRow.appendChild(btn);
      });

      var render = function () {
        var shown = 0;
        Array.prototype.forEach.call(list.children, function (el) {
          var okSeries = state.series === "All" || el.dataset.series === state.series;
          var okQuery = !state.q || el.dataset.hay.indexOf(state.q) !== -1;
          var show = okSeries && okQuery;
          el.classList.toggle("is-hidden", !show);
          if (show) {
            shown++;
            el.classList.add("in");
          }
        });
        var empty = $("empty");
        if (empty) empty.hidden = shown !== 0;
        var count = $("count");
        if (count) {
          count.textContent = "Showing " + shown + " of " + briefs.length + " brief" + (briefs.length === 1 ? "" : "s") +
            (state.series === "All" ? "" : " in " + state.series) +
            (state.q ? " matching “" + state.q + "”" : "");
        }
      };
      var q = $("q");
      if (q) q.addEventListener("input", function (e) { state.q = e.target.value.trim().toLowerCase(); render(); });
      var clear = $("clear");
      if (clear) clear.addEventListener("click", function () { state.q = ""; state.series = "All"; if (q) { q.value = ""; q.focus(); } Array.prototype.forEach.call(chipsRow.querySelectorAll(".filter-chip"), function (c) { c.setAttribute("aria-pressed", c.dataset.series === "All" ? "true" : "false"); }); render(); });
      render();
    }
  }

  /* ---------- topics: suggest + recent ---------- */
  var recentList = $("recent-topics");
  var recentLabel = $("recent-label");
  function renderTopics(items) {
    if (!recentList) return;
    recentList.innerHTML = "";
    (items || []).forEach(function (t, i) {
      var li = document.createElement("li");
      li.textContent = t.topic;
      li.style.animationDelay = Math.min(i, 7) * 40 + "ms";
      recentList.appendChild(li);
    });
    if (recentLabel) recentLabel.hidden = !(items && items.length);
  }
  if (recentList) {
    fetch("/api/topics", { headers: { accept: "application/json" } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) { if (data && data.topics) renderTopics(data.topics); })
      .catch(function () { /* no stored topics yet */ });
  }
  var topicForm = $("topic-form");
  if (topicForm) {
    var topicInput = $("topic-input"), topicMsg = $("topic-msg"), topicBtn = $("topic-btn");
    var say = function (el, text, kind) { if (!el) return; el.textContent = text; el.className = "form-msg" + (kind ? " " + kind : ""); };
    topicForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var topic = (topicInput.value || "").replace(/\s+/g, " ").trim();
      if (topic.length < 3) { say(topicMsg, "Please describe the topic in a few words.", "err"); topicInput.focus(); return; }
      topicBtn.disabled = true;
      var label = topicBtn.textContent; topicBtn.textContent = "Sending…";
      fetch("/api/topics", {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({ topic: topic }),
      })
        .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, data: d }; }); })
        .then(function (res) {
          if (!res.ok || !res.data.ok) throw new Error((res.data && res.data.error) || "Please try again.");
          say(topicMsg, res.data.duplicate ? "That topic is already on the list — thanks for the nudge." : "Thanks — your topic is on the list.", "ok");
          topicInput.value = "";
          renderTopics(res.data.topics);
        })
        .catch(function (err) { say(topicMsg, err.message || "Could not send that just now. Please try again.", "err"); })
        .then(function () { topicBtn.disabled = false; topicBtn.textContent = label; });
    });
  }

  /* ---------- newsletter ---------- */
  var newsForm = $("news-form");
  if (newsForm) {
    var newsEmail = $("news-email"), newsMsg = $("news-msg"), newsBtn = $("news-btn");
    var sayNews = function (text, kind) { if (!newsMsg) return; newsMsg.textContent = text; newsMsg.className = "form-msg" + (kind ? " " + kind : ""); };
    newsForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var email = (newsEmail.value || "").trim();
      if (!/^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/.test(email)) { sayNews("Please enter a valid email address.", "err"); newsEmail.focus(); return; }
      newsBtn.disabled = true;
      var label = newsBtn.textContent; newsBtn.textContent = "Joining…";
      fetch("/api/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({ email: email }),
      })
        .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, data: d }; }); })
        .then(function (res) {
          if (!res.ok || !res.data.ok) throw new Error((res.data && res.data.error) || "Please try again.");
          var live = $("news-live"), done = $("news-done");
          if (live && done) { live.hidden = true; done.hidden = false; }
          else sayNews("You’re on the list.", "ok");
        })
        .catch(function (err) {
          sayNews(err.message || "Could not join just now. Please try again.", "err");
          newsBtn.disabled = false; newsBtn.textContent = label;
        });
    });
  }

  /* ---------- scroll reveals ---------- */
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var revealEls = document.querySelectorAll("[data-reveal]");
  if (reduce || !("IntersectionObserver" in window)) {
    Array.prototype.forEach.call(revealEls, function (el) { el.classList.add("in"); });
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add("in");
        io.unobserve(entry.target);
      }
    });
  }, { rootMargin: "0px 0px -7% 0px", threshold: 0.08 });
  Array.prototype.forEach.call(revealEls, function (el) {
    var r = el.getBoundingClientRect();
    if (r.top < window.innerHeight * 0.94) { el.classList.add("in"); return; }
    io.observe(el);
  });
})();
