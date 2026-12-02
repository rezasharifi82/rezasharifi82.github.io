(function () {
  "use strict";

  // 1. Theme (light / dark) persistence & toggle
  var rootEl = document.documentElement;
  var savedTheme = null;
  try {
    savedTheme = localStorage.getItem("site-theme");
  } catch (e) {}

  var prefersDark =
    window.matchMedia &&
    window.matchMedia("(prefers-color-scheme: dark)").matches;
  var initialTheme = savedTheme || (prefersDark ? "dark" : "light");
  rootEl.setAttribute("data-theme", initialTheme);

  var navInner = document.querySelector(".nav-inner");
  if (navInner) {
    var toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "theme-toggle";
    toggleBtn.setAttribute("aria-label", "Toggle color theme");

    function syncToggleLabel(theme) {
      var isDark = theme === "dark";
      toggleBtn.setAttribute("aria-pressed", isDark ? "true" : "false");
      toggleBtn.textContent = isDark ? "\u2600 Light" : "\u263E Dark";
    }

    syncToggleLabel(initialTheme);
    toggleBtn.addEventListener("click", function () {
      var next =
        rootEl.getAttribute("data-theme") === "dark" ? "light" : "dark";
      rootEl.setAttribute("data-theme", next);
      syncToggleLabel(next);
      try {
        localStorage.setItem("site-theme", next);
      } catch (e) {}
    });
    navInner.appendChild(toggleBtn);
  }

  // 2. Keep footer copyright year current
  var yearEl = document.getElementById("copyright-year");
  if (yearEl) {
    var currentYear = new Date().getFullYear();
    if (currentYear >= 2026) {
      yearEl.textContent = String(currentYear);
    }
  }

  // 3. Interactive spectral constellation canvas in hero
  var canvas = document.getElementById("hero-canvas");
  var reduceMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (canvas && canvas.getContext && !reduceMotion) {
    var ctx = canvas.getContext("2d");
    var nodes = [];
    var pointer = { x: -9999, y: -9999 };
    var width = 0;
    var height = 0;

    function resizeCanvas() {
      var rect = canvas.parentElement.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (nodes.length === 0) {
        var count = Math.min(28, Math.max(14, Math.floor(width / 42)));
        for (var i = 0; i < count; i++) {
          nodes.push({
            x: Math.random() * width,
            y: Math.random() * height,
            vx: (Math.random() - 0.5) * 0.35,
            vy: (Math.random() - 0.5) * 0.35,
            r: 1.5 + Math.random() * 1.8,
            accent: i % 5 === 0
          });
        }
      }
    }

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    canvas.parentElement.addEventListener("mousemove", function (e) {
      var r = canvas.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
    });

    canvas.parentElement.addEventListener("mouseleave", function () {
      pointer.x = -9999;
      pointer.y = -9999;
    });

    function tick() {
      ctx.clearRect(0, 0, width, height);
      var isDark = rootEl.getAttribute("data-theme") === "dark";
      var lineColor = isDark
        ? "rgba(125, 211, 252, 0.14)"
        : "rgba(22, 50, 79, 0.09)";
      var nodeColor = isDark
        ? "rgba(125, 211, 252, 0.38)"
        : "rgba(22, 50, 79, 0.22)";
      var accentColor = isDark
        ? "rgba(251, 146, 60, 0.55)"
        : "rgba(180, 67, 26, 0.35)";

      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < 0 || n.x > width) n.vx *= -1;
        if (n.y < 0 || n.y > height) n.vy *= -1;

        var dxp = n.x - pointer.x;
        var dyp = n.y - pointer.y;
        var distP = Math.sqrt(dxp * dxp + dyp * dyp);
        if (distP < 120 && distP > 1) {
          n.x += (dxp / distP) * 0.45;
          n.y += (dyp / distP) * 0.45;
        }
      }

      ctx.lineWidth = 1;
      for (var i = 0; i < nodes.length; i++) {
        for (var j = i + 1; j < nodes.length; j++) {
          var dx = nodes[i].x - nodes[j].x;
          var dy = nodes[i].y - nodes[j].y;
          var d = Math.sqrt(dx * dx + dy * dy);
          if (d < 135) {
            ctx.strokeStyle = lineColor;
            ctx.beginPath();
            ctx.moveTo(nodes[i].x, nodes[i].y);
            ctx.lineTo(nodes[j].x, nodes[j].y);
            ctx.stroke();
          }
        }
      }

      for (var k = 0; k < nodes.length; k++) {
        var pt = nodes[k];
        ctx.fillStyle = pt.accent ? accentColor : nodeColor;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        ctx.fill();
      }

      window.requestAnimationFrame(tick);
    }

    window.requestAnimationFrame(tick);
  }

  // 4. Scroll-reveal IntersectionObserver
  var revealEls = document.querySelectorAll(".scroll-reveal");
  if (revealEls.length) {
    if ("IntersectionObserver" in window && !reduceMotion) {
      var io = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              io.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.08, rootMargin: "0px 0px -30px 0px" }
      );
      revealEls.forEach(function (el) {
        io.observe(el);
      });
    } else {
      revealEls.forEach(function (el) {
        el.classList.add("is-visible");
      });
    }
  }

  // 5. Copy BibTeX entries to clipboard
  var copyButtons = document.querySelectorAll(".copy-bibtex[data-bibtex-key]");
  copyButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var key = btn.getAttribute("data-bibtex-key");
      var scriptEl = document.querySelector(
        'script[type="text/x-bibtex"][data-key="' + key + '"]'
      );
      if (!scriptEl) return;

      var bibtex = scriptEl.textContent.trim();
      var originalText = btn.textContent;

      function showCopied() {
        btn.textContent = "copied \u2713";
        btn.classList.add("is-copied");
        window.setTimeout(function () {
          btn.textContent = originalText;
          btn.classList.remove("is-copied");
        }, 1600);
      }

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(bibtex).then(showCopied, function () {
          fallbackCopy(bibtex, showCopied);
        });
      } else {
        fallbackCopy(bibtex, showCopied);
      }
    });
  });

  function fallbackCopy(text, onDone) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      onDone();
    } catch (e) {}
    document.body.removeChild(ta);
  }

  // 6. Reading progress hairline on blog posts
  var article = document.querySelector("article.post");
  if (article) {
    var bar = document.createElement("div");
    bar.className = "reading-progress";
    bar.setAttribute("aria-hidden", "true");
    document.body.appendChild(bar);

    var updateProgress = function () {
      var doc = document.documentElement;
      var max = doc.scrollHeight - doc.clientHeight;
      var ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      bar.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
    };
    window.addEventListener("scroll", updateProgress, { passive: true });
    updateProgress();
  }

  // 7. Publication tag filtering
  var filterBtns = document.querySelectorAll(".pub-filter-btn[data-tag]");
  if (filterBtns.length) {
    var pubEntries = document.querySelectorAll(".pub-entry[data-tags]");
    var yearSections = document.querySelectorAll(
      "section.section[data-year-section]"
    );

    filterBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var tag = btn.getAttribute("data-tag");
        filterBtns.forEach(function (b) {
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });

        pubEntries.forEach(function (entry) {
          var tags = (entry.getAttribute("data-tags") || "").split(/\s+/);
          var match = tag === "all" || tags.indexOf(tag) !== -1;
          entry.hidden = !match;
        });

        yearSections.forEach(function (sec) {
          var visible =
            sec.querySelectorAll(".pub-entry:not([hidden])").length > 0;
          sec.hidden = !visible;
        });
      });
    });
  }

  // 8. Gallery lightbox
  var lightbox = document.getElementById("gallery-lightbox");
  var triggers = Array.prototype.slice.call(
    document.querySelectorAll(".gallery-trigger")
  );
  if (lightbox && triggers.length) {
    var lbImg = lightbox.querySelector(".lightbox-img");
    var lbCap = lightbox.querySelector(".lightbox-caption");
    var prevBtn = lightbox.querySelector(".lightbox-prev");
    var nextBtn = lightbox.querySelector(".lightbox-next");
    var closeBtn = lightbox.querySelector(".lightbox-close");
    var currentIdx = 0;

    function openAt(idx) {
      currentIdx = (idx + triggers.length) % triggers.length;
      var trigger = triggers[currentIdx];
      var img = trigger.querySelector("img");
      var cap = trigger.parentElement.querySelector(".gallery-caption");
      lbImg.src = img.src;
      lbImg.alt = img.alt;
      lbCap.textContent = cap ? cap.textContent : img.alt;
      if (!lightbox.open) {
        lightbox.showModal();
      }
    }

    triggers.forEach(function (t, i) {
      t.addEventListener("click", function () {
        openAt(i);
      });
    });

    if (prevBtn)
      prevBtn.addEventListener("click", function () {
        openAt(currentIdx - 1);
      });
    if (nextBtn)
      nextBtn.addEventListener("click", function () {
        openAt(currentIdx + 1);
      });
    if (closeBtn)
      closeBtn.addEventListener("click", function () {
        lightbox.close();
      });

    lightbox.addEventListener("click", function (e) {
      if (e.target === lightbox) lightbox.close();
    });

    lightbox.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        openAt(currentIdx - 1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        openAt(currentIdx + 1);
      }
    });
  }
})();

// 9. Universal Detail Modal for clickable cards & items
(function () {
  var detailItems = document.querySelectorAll("[data-detail]");
  if (!detailItems.length) return;

  var modal = document.createElement("dialog");
  modal.id = "detail-modal";
  modal.className = "detail-modal";
  modal.setAttribute("aria-label", "Item details");
  modal.innerHTML =
    '<div class="detail-modal-head">' +
    '  <div><span class="honor-badge detail-badge"></span><h2 class="detail-modal-title"></h2></div>' +
    '  <button type="button" class="lightbox-btn detail-close" aria-label="Close details">Close (Esc)</button>' +
    "</div>" +
    '<div class="detail-modal-sub"></div>' +
    '<div class="detail-modal-body"></div>' +
    '<div class="detail-modal-footer">' +
    '  <a class="detail-link" href="#" rel="noopener" hidden>Open resource &rarr;</a>' +
    '  <button type="button" class="lightbox-btn detail-close-bottom">Done</button>' +
    "</div>";
  document.body.appendChild(modal);

  var badgeEl = modal.querySelector(".detail-badge");
  var titleEl = modal.querySelector(".detail-modal-title");
  var subEl = modal.querySelector(".detail-modal-sub");
  var bodyEl = modal.querySelector(".detail-modal-body");
  var linkEl = modal.querySelector(".detail-link");

  function openDetail(el) {
    badgeEl.textContent = el.getAttribute("data-detail-badge") || "Details";
    titleEl.textContent = el.getAttribute("data-detail-title") || "";
    subEl.textContent = el.getAttribute("data-detail-sub") || "";
    subEl.hidden = !subEl.textContent;
    bodyEl.textContent = el.getAttribute("data-detail") || "";

    var href = el.getAttribute("data-detail-link");
    var linkLabel = el.getAttribute("data-detail-link-label") || "Learn more \u2192";
    if (href) {
      linkEl.href = href;
      linkEl.textContent = linkLabel;
      linkEl.hidden = false;
    } else {
      linkEl.hidden = true;
    }
    modal.showModal();
  }

  detailItems.forEach(function (el) {
    el.setAttribute("tabindex", "0");
    el.setAttribute("role", "button");
    el.addEventListener("click", function (e) {
      if (e.target.closest("a, button, summary, details")) return;
      openDetail(el);
    });
    el.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        if (e.target.closest("a, button, summary, details")) return;
        e.preventDefault();
        openDetail(el);
      }
    });
  });

  modal.querySelectorAll(".detail-close, .detail-close-bottom").forEach(function (b) {
    b.addEventListener("click", function () {
      modal.close();
    });
  });

  modal.addEventListener("click", function (e) {
    if (e.target === modal) modal.close();
  });
})();

// 10. Scroll-spy for vertical / horizontal section tabs
(function () {
  var tabLinks = Array.prototype.slice.call(
    document.querySelectorAll('.section-tabs a[href^="#"]')
  );
  if (!tabLinks.length) return;

  var sections = tabLinks
    .map(function (a) {
      var id = a.getAttribute("href").slice(1);
      var el = document.getElementById(id);
      return el ? { link: a, el: el } : null;
    })
    .filter(Boolean);

  function setActive(link) {
    tabLinks.forEach(function (a) {
      a.classList.toggle("is-active", a === link);
    });
  }

  if ("IntersectionObserver" in window) {
    var spy = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            var match = sections.find(function (s) {
              return s.el === entry.target;
            });
            if (match) setActive(match.link);
          }
        });
      },
      { rootMargin: "-25% 0px -65% 0px", threshold: 0 }
    );
    sections.forEach(function (s) {
      spy.observe(s.el);
    });
  }

  // 9. Calligraphic symbol mark (Concept 01 — The Quiet Gesture)
  var SYMBOL_PATH =
    "M 35.10 140.23 L 36.00 136.68 L 37.19 133.24 L 38.65 129.92 L 40.35 126.73 L 42.24 123.68 L 44.28 120.76 L 46.42 117.95 L 48.59 115.25 L 50.75 112.62 L 52.83 110.06 L 54.81 107.52 L 56.65 104.99 L 58.33 102.44 L 59.87 99.86 L 61.44 97.35 L 63.04 94.91 L 64.68 92.55 L 66.35 90.26 L 68.05 88.05 L 69.77 85.92 L 71.53 83.87 L 73.30 81.90 L 75.10 80.01 L 76.91 78.20 L 78.75 76.48 L 80.59 74.84 L 82.45 73.28 L 84.31 71.81 L 86.19 70.41 L 88.07 69.10 L 89.96 67.87 L 91.86 66.72 L 93.76 65.65 L 95.67 64.66 L 97.58 63.75 L 99.51 62.91 L 101.45 62.16 L 103.40 61.48 L 105.38 60.88 L 107.37 60.37 L 109.40 59.94 L 111.45 59.61 L 113.54 59.38 L 115.66 59.25 L 117.83 59.24 L 120.03 59.35 L 122.26 59.60 L 124.53 59.99 L 126.17 59.80 L 127.75 60.03 L 128.42 61.37 L 128.71 62.79 L 128.74 64.15 L 128.61 65.42 L 128.43 66.65 L 128.23 67.85 L 128.05 69.10 L 127.88 70.41 L 127.71 71.82 L 127.54 73.33 L 127.35 74.95 L 127.15 76.66 L 126.91 78.48 L 126.66 80.38 L 126.39 82.36 L 126.10 84.41 L 125.81 86.52 L 125.52 88.68 L 125.24 90.89 L 125.00 93.13 L 124.79 95.41 L 124.64 97.72 L 124.56 100.04 L 124.57 102.39 L 124.69 104.74 L 124.95 107.09 L 125.38 109.43 L 126.00 111.74 L 126.85 113.99 L 128.02 116.13 L 129.53 118.07 L 131.30 119.77 L 133.28 121.19 L 135.35 122.32 L 137.45 123.23 L 139.49 124.02 L 141.26 125.25 L 143.29 126.26 L 145.58 127.02 L 148.10 127.51 L 150.84 127.77 L 153.79 127.84 L 156.97 127.74 L 160.39 127.50 L 164.09 127.16 L 168.09 126.73 Q 168.00 126.00 167.91 125.27 L 163.97 125.65 L 160.33 125.74 L 157.00 125.59 L 153.98 125.23 L 151.27 124.70 L 148.85 124.05 L 146.72 123.33 L 144.82 122.59 L 143.11 121.83 L 141.57 121.03 L 140.71 119.54 L 140.27 117.93 L 140.18 116.33 L 140.32 114.81 L 140.59 113.38 L 140.86 112.02 L 141.08 110.69 L 141.23 109.32 L 141.38 107.88 L 141.53 106.34 L 141.71 104.71 L 141.90 102.99 L 142.12 101.18 L 142.36 99.28 L 142.63 97.31 L 142.91 95.28 L 143.20 93.19 L 143.50 91.05 L 143.78 88.87 L 144.04 86.65 L 144.27 84.41 L 144.45 82.14 L 144.57 79.85 L 144.60 77.55 L 144.53 75.23 L 144.33 72.92 L 143.98 70.62 L 143.44 68.34 L 142.67 66.11 L 141.66 63.96 L 140.37 61.95 L 138.81 60.14 L 137.01 58.58 L 135.03 57.31 L 132.96 56.33 L 130.90 55.51 L 129.36 53.83 L 127.47 52.01 L 124.98 50.79 L 122.44 49.70 L 119.85 48.76 L 117.21 47.96 L 114.53 47.31 L 111.81 46.81 L 109.05 46.48 L 106.27 46.30 L 103.48 46.29 L 100.67 46.43 L 97.86 46.74 L 95.05 47.21 L 92.26 47.84 L 89.48 48.61 L 86.72 49.54 L 83.99 50.61 L 81.30 51.82 L 78.64 53.16 L 76.02 54.64 L 73.44 56.24 L 70.90 57.96 L 68.42 59.79 L 65.98 61.74 L 63.59 63.80 L 61.25 65.96 L 58.96 68.22 L 56.73 70.59 L 54.56 73.04 L 52.44 75.59 L 50.38 78.23 L 48.38 80.95 L 46.44 83.76 L 44.56 86.64 L 42.75 89.61 L 41.02 92.66 L 39.54 95.88 L 38.32 99.27 L 37.36 102.78 L 36.63 106.40 L 36.09 110.09 L 35.70 113.82 L 35.40 117.57 L 35.14 121.32 L 34.86 125.06 L 34.54 128.77 L 34.12 132.45 L 33.58 136.12 L 32.90 139.77 Q 34.00 140.00 35.10 140.23 Z";
  var SYMBOL_CENTER =
    "M 34.00 140.00 L 34.79 136.40 L 35.65 132.85 L 36.59 129.34 L 37.61 125.90 L 38.69 122.50 L 39.84 119.16 L 41.06 115.89 L 42.34 112.67 L 43.69 109.51 L 45.10 106.42 L 46.57 103.39 L 48.09 100.44 L 49.68 97.55 L 51.31 94.74 L 53.00 92.00 L 54.74 89.33 L 56.53 86.75 L 58.36 84.24 L 60.24 81.82 L 62.17 79.48 L 64.13 77.23 L 66.13 75.06 L 68.17 72.98 L 70.25 71.00 L 72.36 69.11 L 74.50 67.32 L 76.68 65.62 L 78.88 64.02 L 81.10 62.53 L 83.36 61.13 L 85.63 59.85 L 87.93 58.67 L 90.24 57.60 L 92.57 56.64 L 94.92 55.79 L 97.28 55.06 L 99.65 54.45 L 102.04 53.96 L 104.43 53.58 L 106.82 53.33 L 109.23 53.21 L 111.63 53.21 L 114.03 53.34 L 116.44 53.60 L 118.84 54.00 L 121.23 54.53 L 123.62 55.19 L 126.00 56.00 L 127.77 56.82 L 129.33 57.77 L 130.69 58.85 L 131.87 60.05 L 132.87 61.36 L 133.71 62.78 L 134.40 64.30 L 134.94 65.91 L 135.36 67.60 L 135.66 69.37 L 135.85 71.22 L 135.94 73.12 L 135.94 75.09 L 135.87 77.11 L 135.74 79.16 L 135.56 81.26 L 135.33 83.38 L 135.07 85.53 L 134.79 87.69 L 134.51 89.87 L 134.22 92.04 L 133.95 94.21 L 133.71 96.36 L 133.50 98.50 L 133.34 100.61 L 133.23 102.69 L 133.20 104.73 L 133.24 106.72 L 133.38 108.65 L 133.62 110.53 L 133.97 112.34 L 134.44 114.07 L 135.06 115.73 L 135.81 117.29 L 136.73 118.76 L 137.81 120.12 L 139.08 121.38 L 140.53 122.52 L 142.19 123.54 L 144.06 124.43 L 146.15 125.18 L 148.48 125.78 L 151.05 126.24 L 153.88 126.53 L 156.98 126.66 L 160.36 126.62 L 164.03 126.40 L 168.00 126.00";

  // Inject calligraphic mark into navbar wordmark
  var wordmark = document.querySelector(".site-nav .wordmark");
  if (wordmark && !wordmark.querySelector(".nav-mark")) {
    var navSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    navSvg.setAttribute("viewBox", "0 0 200 200");
    navSvg.setAttribute("class", "nav-mark");
    navSvg.setAttribute("aria-hidden", "true");
    var navPath = document.createElementNS("http://www.w3.org/2000/svg", "path");
    navPath.setAttribute("d", SYMBOL_PATH);
    navPath.setAttribute("fill", "currentColor");
    navSvg.appendChild(navPath);
    wordmark.insertBefore(navSvg, wordmark.firstChild);
  }

  // White-to-navy calligraphic logo coloring page loader
  if (!reduceMotion && document.body) {
    var loader = document.createElement("div");
    loader.className = "page-loader";
    loader.setAttribute("aria-hidden", "true");
    loader.innerHTML =
      '<svg viewBox="0 0 200 200" width="96" height="96">' +
      '<defs><mask id="page-loader-mask">' +
      '<rect width="200" height="200" fill="#000"/>' +
      '<path class="loader-stroke-mask" d="' + SYMBOL_CENTER + '" fill="none" stroke="#fff" stroke-width="34" stroke-linecap="round" stroke-linejoin="round" pathLength="100"/>' +
      "</mask></defs>" +
      '<path class="loader-base" d="' + SYMBOL_PATH + '"/>' +
      '<path class="loader-fill" d="' + SYMBOL_PATH + '" mask="url(#page-loader-mask)"/>' +
      "</svg>" +
      '<span class="page-loader-label">Mohammadreza Sharifi</span>';
    document.body.appendChild(loader);

    var dismissLoader = function () {
      if (!loader.classList.contains("is-done")) {
        loader.classList.add("is-done");
        window.setTimeout(function () {
          if (loader.parentNode) loader.parentNode.removeChild(loader);
        }, 420);
      }
    };
    window.setTimeout(dismissLoader, 1150);
  }

  // Main-page interactive white-to-navy identity stage replay
  var identityStage = document.querySelector(".identity-stage");
  var replayBtn = document.querySelector(".identity-replay-btn");
  if (identityStage && replayBtn) {
    replayBtn.addEventListener("click", function () {
      identityStage.classList.remove("is-playing");
      void identityStage.offsetWidth;
      identityStage.classList.add("is-playing");
    });
  }
})();
