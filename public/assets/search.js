/* Research — search page.
 * Client-side search over window.LIBRARY (assets/library-data.js):
 * every word in the query must match somewhere; fields are weighted so a hit in
 * the title outranks a hit in the summary. Results update as you type and the
 * query is mirrored to the URL (?q=) so a search can be linked or reloaded.
 */
(function () {
  var briefs = (window.LIBRARY && window.LIBRARY.briefs) || [];
  var root = document.documentElement;
  root.classList.add("js");

  var input = document.getElementById("sq");
  var clearBtn = document.getElementById("s-clear");
  var results = document.getElementById("s-results");
  var meta = document.getElementById("s-meta");
  var none = document.getElementById("s-none");
  var noneTitle = document.getElementById("s-none-title");
  var noneText = document.getElementById("s-none-text");
  var chips = document.getElementById("s-chips");
  if (!input || !results) return;

  var SUGGESTIONS = ["TLS", "Passkeys", "Backups", "SIM", "DNS", "Secure Boot", "Ransomware", "Encryption"];

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function rxEsc(t) { return t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  function terms(q) {
    return String(q || "").toLowerCase().split(/\s+/).filter(function (t) { return t.length > 0; });
  }
  function highlight(text, toks) {
    text = String(text == null ? "" : text);
    if (!toks.length) return esc(text);
    var re = new RegExp("(" + toks.map(rxEsc).join("|") + ")", "ig");
    var out = "", last = 0, m;
    while ((m = re.exec(text))) {
      out += esc(text.slice(last, m.index)) + "<mark>" + esc(m[0]) + "</mark>";
      last = m.index + m[0].length;
      if (m.index === re.lastIndex) re.lastIndex++;
    }
    return out + esc(text.slice(last));
  }

  var FIELDS = [
    { key: "title", w: 14 },
    { key: "title", w: 10, strip: true },
    { key: "subtitle", w: 7 },
    { key: "tags", w: 6 },
    { key: "series", w: 4 },
    { key: "summary", w: 3 },
    { key: "vol", w: 2 }
  ];

  function score(b, toks) {
    var total = 0;
    var plainTitle = String(b.title || "").toLowerCase().replace(/[^a-z0-9 ]/g, " ");
    for (var i = 0; i < toks.length; i++) {
      var t = toks[i], hit = 0;
      for (var f = 0; f < FIELDS.length; f++) {
        var fl = FIELDS[f];
        var val = fl.strip ? plainTitle : String(b[fl.key] || "").toLowerCase();
        if (fl.key === "tags") val = (b.tags || []).join(" ").toLowerCase();
        if (fl.key === "vol") val = "vol " + String(b.vol || "").toLowerCase() + " volume " + String(b.vol || "").toLowerCase();
        var at = val.indexOf(t);
        if (at !== -1) {
          hit += fl.w;
          if (val.indexOf(t, at + 1) !== -1) hit += Math.round(fl.w / 3); // second mention, small bonus
        }
      }
      if (!hit) return -1; // every term must match
      total += hit;
    }
    return total;
  }

  function resultItem(b, idx, toks) {
    var li = document.createElement("li");
    li.className = "s-result";
    li.style.setProperty("--i", String(Math.min(idx, 12)));
    li.innerHTML =
      '<a class="s-link" href="../briefs/' + esc(b.id) + '/" aria-label="Read ' + esc(b.title) + '"></a>' +
      '<div class="s-result-top">' +
        '<span class="v">Vol. ' + esc(b.vol) + '</span><span class="dot-sep" aria-hidden="true">·</span>' +
        '<span>' + esc(b.series) + ' series</span><span class="dot-sep" aria-hidden="true">·</span>' +
        '<span>' + esc(b.dateLabel) + '</span>' +
      '</div>' +
      '<h2>' + highlight(b.title, toks) + '</h2>' +
      '<p class="s-sub">' + highlight(b.subtitle, toks) + '</p>' +
      '<p class="s-sum">' + highlight(b.summary, toks) + '</p>' +
      '<div class="s-foot">' +
        '<ul class="tags" aria-label="Topics">' + (b.tags || []).map(function (t) { return '<li>' + highlight(t, toks) + '</li>'; }).join("") + '</ul>' +
        '<span class="s-read">Read brief <span class="chev" aria-hidden="true">›</span></span>' +
      '</div>';
    return li;
  }

  var first = true;
  function render(q) {
    var toks = terms(q);
    var ql = toks.join(" ");
    var ranked;
    if (!toks.length) {
      ranked = briefs.slice();
    } else {
      ranked = briefs
        .map(function (b) { return { b: b, s: score(b, toks) }; })
        .filter(function (x) { return x.s >= 0; })
        .sort(function (a, b) { return b.s - a.s || String(b.b.vol).localeCompare(String(a.b.vol)); })
        .map(function (x) { return x.b; });
    }

    results.innerHTML = "";
    var frag = document.createDocumentFragment();
    ranked.forEach(function (b, i) { frag.appendChild(resultItem(b, i, toks)); });
    results.appendChild(frag);

    results.classList.toggle("animate", first);
    first = false;

    if (clearBtn) clearBtn.hidden = !q;
    if (none) none.hidden = ranked.length !== 0 || !toks.length;
    if (!ranked.length && noneTitle) {
      noneTitle.textContent = "No matches for “" + q.trim() + "”.";
      if (noneText) noneText.textContent = "Check the spelling, try a shorter word, or pick one of the suggested topics.";
    }

    if (meta) {
      if (!toks.length) meta.textContent = "All " + briefs.length + " briefs, newest first";
      else meta.textContent = ranked.length + " of " + briefs.length + " brief" + (briefs.length === 1 ? "" : "s") + " matching “" + q.trim() + "”";
    }

    Array.prototype.forEach.call(document.querySelectorAll("#s-chips [data-q]"), function (c) {
      c.setAttribute("aria-pressed", c.getAttribute("data-q").toLowerCase() === ql ? "true" : "false");
    });

    try {
      var url = new URL(window.location.href);
      if (q.trim()) url.searchParams.set("q", q.trim());
      else url.searchParams.delete("q");
      window.history.replaceState(null, "", url.toString());
    } catch (e) { /* file:// or old browser */ }
  }

  /* suggestion chips */
  if (chips) {
    SUGGESTIONS.forEach(function (s) {
      var li = document.createElement("li");
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "filter-chip";
      btn.setAttribute("data-q", s);
      btn.setAttribute("aria-pressed", "false");
      btn.textContent = s;
      li.appendChild(btn);
      chips.appendChild(li);
    });
    chips.addEventListener("click", function (e) {
      var btn = e.target.closest ? e.target.closest("[data-q]") : null;
      if (!btn) return;
      var v = btn.getAttribute("data-q");
      input.value = input.value.trim().toLowerCase() === v.toLowerCase() ? "" : v;
      render(input.value);
      input.focus();
    });
  }

  input.addEventListener("input", function () { render(input.value); });
  if (clearBtn) clearBtn.addEventListener("click", function () { input.value = ""; render(""); input.focus(); });

  document.addEventListener("keydown", function (e) {
    var el = document.activeElement;
    var typing = el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable);
    if (e.key === "/" && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      input.focus();
      input.select();
    } else if (e.key === "Escape" && el === input && input.value) {
      input.value = "";
      render("");
    }
  });

  /* initial query from ?q= */
  var start = "";
  try { start = new URLSearchParams(window.location.search).get("q") || ""; } catch (e) { /* older browser */ }
  input.value = start;
  render(start);
})();
