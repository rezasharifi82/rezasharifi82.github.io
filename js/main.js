/* mrsharifi.me — small progressive enhancements. No framework, no tracking. */
(function () {
  "use strict";

  /* ---- Theme: prefers-color-scheme default, persisted manual toggle ---- */
  var root = document.documentElement;
  var KEY = "theme";
  try {
    var saved = localStorage.getItem(KEY);
    if (saved === "dark" || saved === "light") root.setAttribute("data-theme", saved);
  } catch (e) {}

  function currentTheme() {
    var attr = root.getAttribute("data-theme");
    if (attr) return attr;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  document.addEventListener("click", function (ev) {
    var btn = ev.target.closest("[data-theme-toggle]");
    if (!btn) return;
    var next = currentTheme() === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem(KEY, next); } catch (e) {}
    btn.setAttribute("aria-label", next === "dark" ? "Switch to light theme" : "Switch to dark theme");
  });

  /* ---- One fade-up per section, once, honoring reduced motion ---- */
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var reveals = document.querySelectorAll(".reveal");
  if (reduce || !("IntersectionObserver" in window)) {
    reveals.forEach(function (el) { el.classList.add("is-visible"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.06 });
    reveals.forEach(function (el) { io.observe(el); });
  }

  /* ---- BibTeX copy ---- */
  function flash(el, text) {
    var prev = el.getAttribute("data-label") || el.textContent;
    el.setAttribute("data-label", prev);
    el.textContent = text;
    el.classList.add("is-copied");
    window.setTimeout(function () {
      el.textContent = prev;
      el.classList.remove("is-copied");
    }, 1600);
  }

  document.addEventListener("click", function (ev) {
    var btn = ev.target.closest("[data-copy-bibtex]");
    if (!btn) return;
    var key = btn.getAttribute("data-copy-bibtex");
    var src = document.querySelector('script[type="text/x-bibtex"][data-key="' + key + '"]');
    if (!src) return;
    var text = src.textContent.trim();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { flash(btn, "Copied"); });
    } else {
      var ta = document.createElement("textarea");
      ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); flash(btn, "Copied"); } catch (e) {}
      document.body.removeChild(ta);
    }
  });

  /* ---- CV: copy a clean plain-text CV (ATS / recruiters) ---- */
  document.addEventListener("click", function (ev) {
    var btn = ev.target.closest("[data-copy-cv]");
    if (!btn) return;
    var node = document.getElementById("cv-copyable");
    if (!node) return;
    var text = (node.innerText || node.textContent).replace(/\n{3,}/g, "\n\n").trim();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { flash(btn, "Copied CV"); });
    }
  });

  /* ---- PDF viewer lazy load (paper pages) ---- */
  document.addEventListener("click", function (ev) {
    var btn = ev.target.closest("[data-load-pdf]");
    if (!btn) return;
    var holder = document.getElementById(btn.getAttribute("data-load-pdf"));
    if (!holder) return;
    var src = btn.getAttribute("data-pdf-src");
    var frame = document.createElement("iframe");
    frame.src = src;
    frame.title = btn.getAttribute("data-pdf-title") || "PDF viewer";
    frame.width = "100%";
    frame.height = holder.getAttribute("data-height") || "640";
    frame.loading = "lazy";
    frame.style.border = "1px solid var(--hairline)";
    holder.innerHTML = "";
    holder.appendChild(frame);
    btn.remove();
  });

  /* ---- Publication tag filter (aria-pressed, ?tag= deep-linkable) ---- */
  var bar = document.querySelector("[data-filter-bar]");
  if (bar) {
    var rows = Array.prototype.slice.call(document.querySelectorAll("[data-tags]"));
    function apply(tag) {
      rows.forEach(function (row) {
        var tags = (row.getAttribute("data-tags") || "").split(/\s+/);
        var show = !tag || tag === "all" || tags.indexOf(tag) !== -1;
        row.hidden = !show;
      });
      bar.querySelectorAll("button").forEach(function (b) {
        b.setAttribute("aria-pressed", String(b.getAttribute("data-tag") === (tag || "all")));
      });
    }
    bar.addEventListener("click", function (ev) {
      var b = ev.target.closest("button[data-tag]");
      if (!b) return;
      var tag = b.getAttribute("data-tag");
      apply(tag);
      try {
        var url = new URL(window.location.href);
        if (tag === "all") url.searchParams.delete("tag"); else url.searchParams.set("tag", tag);
        history.replaceState(null, "", url);
      } catch (e) {}
    });
    var initial = null;
    try { initial = new URL(window.location.href).searchParams.get("tag"); } catch (e) {}
    if (initial) apply(initial); else apply("all");
  }

  /* ---- WebMCP: expose read-only research tools in supporting browsers ---- */
  if (typeof navigator !== "undefined" && navigator.modelContext && typeof navigator.modelContext.registerTool === "function") {
    try {
      navigator.modelContext.registerTool({
        name: "get_publications",
        description: "Fetch structured JSON metadata for Mohammadreza Sharifi's publications (title, authors, venue, status, DOI, arXiv, BibTeX).",
        inputSchema: { type: "object", properties: {} },
        execute: async function () {
          var res = await fetch("/publications.json");
          return await res.json();
        }
      });
      navigator.modelContext.registerTool({
        name: "get_site_summary",
        description: "Fetch the curated llms.txt overview of mrsharifi.me (bio, pages, publications, writing, CV, and contact links).",
        inputSchema: { type: "object", properties: {} },
        execute: async function () {
          var res = await fetch("/llms.txt");
          return await res.text();
        }
      });
    } catch (e) {}
  }
})();
