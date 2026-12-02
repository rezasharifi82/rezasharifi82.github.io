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
    "M 24.76 138.17 L 25.53 135.21 L 26.49 132.34 L 27.64 129.54 L 28.92 126.82 L 30.30 124.17 L 31.72 121.56 L 33.13 118.99 L 34.47 116.45 L 35.69 113.92 L 36.75 111.39 L 37.62 108.86 L 38.32 106.31 L 38.98 103.80 L 39.65 101.33 L 40.31 98.89 L 40.98 96.49 L 41.64 94.13 L 42.31 91.80 L 42.97 89.52 L 43.64 87.27 L 44.30 85.06 L 44.96 82.88 L 45.63 80.75 L 46.29 78.65 L 46.95 76.59 L 47.61 74.57 L 48.27 72.59 L 48.94 70.65 L 49.60 68.74 L 50.26 66.87 L 50.91 65.05 L 51.57 63.25 L 52.23 61.50 L 52.89 59.79 L 53.54 58.11 L 54.20 56.48 L 44.41 57.82 L 45.21 59.81 L 46.00 61.80 L 46.79 63.78 L 47.57 65.77 L 48.34 67.75 L 49.11 69.72 L 49.87 71.69 L 50.62 73.66 L 51.37 75.62 L 52.11 77.57 L 52.85 79.51 L 53.58 81.45 L 54.31 83.38 L 55.03 85.29 L 55.75 87.20 L 56.46 89.10 L 57.18 90.98 L 57.88 92.85 L 58.59 94.70 L 59.29 96.54 L 59.99 98.37 L 60.69 100.18 L 61.39 101.97 L 62.08 103.75 L 62.77 105.50 L 63.47 107.24 L 64.16 108.96 L 64.85 110.66 L 65.54 112.33 L 66.24 113.99 L 66.93 115.62 L 67.63 117.23 L 68.32 118.81 L 69.02 120.37 L 69.72 121.90 L 81.00 120.57 L 81.84 118.57 L 82.67 116.58 L 83.50 114.59 L 84.33 112.60 L 85.17 110.61 L 86.00 108.64 L 86.83 106.67 L 87.66 104.70 L 88.49 102.74 L 89.32 100.80 L 90.15 98.86 L 90.98 96.93 L 91.81 95.01 L 92.64 93.11 L 93.47 91.22 L 94.30 89.34 L 95.12 87.47 L 95.95 85.62 L 96.78 83.79 L 97.60 81.97 L 98.43 80.17 L 99.26 78.39 L 100.08 76.63 L 100.90 74.89 L 101.73 73.16 L 102.55 71.46 L 103.37 69.79 L 104.19 68.13 L 105.01 66.50 L 105.83 64.90 L 106.64 63.32 L 107.46 61.76 L 108.27 60.24 L 109.08 58.74 L 109.89 57.27 L 99.19 57.45 L 99.67 59.76 L 100.13 62.08 L 100.58 64.40 L 101.03 66.71 L 101.47 69.03 L 101.90 71.34 L 102.33 73.65 L 102.75 75.96 L 103.16 78.27 L 103.57 80.58 L 103.97 82.88 L 104.36 85.19 L 104.75 87.48 L 105.14 89.78 L 105.52 92.07 L 105.89 94.36 L 106.26 96.65 L 106.63 98.93 L 106.99 101.21 L 107.35 103.48 L 107.71 105.75 L 108.06 108.01 L 108.41 110.27 L 108.78 112.51 L 109.31 114.73 L 110.01 116.92 L 110.85 119.08 L 111.79 121.21 L 112.79 123.33 L 113.80 125.44 L 114.77 127.55 L 115.66 129.66 L 116.42 131.79 L 117.02 133.93 L 117.45 136.08 Q 118.00 136.00 118.55 135.92 L 118.31 133.73 L 118.25 131.51 L 118.34 129.26 L 118.56 126.97 L 118.86 124.67 L 119.19 122.35 L 119.52 120.03 L 119.78 117.71 L 119.93 115.39 L 119.94 113.09 L 119.77 110.81 L 119.44 108.55 L 119.09 106.28 L 118.72 104.01 L 118.36 101.73 L 117.99 99.44 L 117.62 97.15 L 117.24 94.85 L 116.85 92.55 L 116.46 90.24 L 116.07 87.93 L 115.67 85.61 L 115.26 83.29 L 114.85 80.97 L 114.43 78.64 L 114.00 76.31 L 113.56 73.97 L 113.12 71.64 L 112.67 69.30 L 112.21 66.95 L 111.75 64.61 L 111.27 62.26 L 110.79 59.92 L 110.30 57.57 L 109.80 55.22 L 98.11 50.73 L 97.25 52.28 L 96.39 53.87 L 95.54 55.48 L 94.69 57.11 L 93.84 58.77 L 92.99 60.44 L 92.14 62.14 L 91.30 63.86 L 90.45 65.60 L 89.61 67.36 L 88.76 69.13 L 87.92 70.93 L 87.08 72.74 L 86.24 74.57 L 85.40 76.41 L 84.55 78.27 L 83.71 80.14 L 82.88 82.03 L 82.04 83.93 L 81.20 85.84 L 80.36 87.76 L 79.52 89.69 L 78.69 91.63 L 77.85 93.59 L 77.01 95.55 L 76.18 97.51 L 75.34 99.49 L 74.50 101.47 L 73.67 103.45 L 72.83 105.44 L 72.00 107.43 L 71.16 109.43 L 70.33 111.43 L 69.50 113.43 L 68.66 115.43 L 78.28 118.10 L 77.65 116.60 L 77.01 115.08 L 76.37 113.53 L 75.73 111.95 L 75.09 110.35 L 74.44 108.72 L 73.79 107.07 L 73.13 105.39 L 72.47 103.70 L 71.81 101.98 L 71.14 100.23 L 70.47 98.47 L 69.79 96.69 L 69.11 94.89 L 68.42 93.07 L 67.73 91.24 L 67.03 89.39 L 66.32 87.52 L 65.61 85.64 L 64.90 83.75 L 64.18 81.84 L 63.45 79.92 L 62.71 77.98 L 61.97 76.04 L 61.22 74.09 L 60.46 72.13 L 59.69 70.15 L 58.92 68.18 L 58.14 66.19 L 57.34 64.20 L 56.54 62.20 L 55.73 60.20 L 54.92 58.20 L 54.09 56.19 L 53.25 54.18 L 41.80 51.52 L 41.13 53.26 L 40.45 55.03 L 39.77 56.83 L 39.09 58.67 L 38.42 60.55 L 37.74 62.46 L 37.07 64.41 L 36.40 66.39 L 35.73 68.41 L 35.05 70.46 L 34.38 72.55 L 33.71 74.68 L 33.04 76.84 L 32.37 79.04 L 31.70 81.28 L 31.03 83.55 L 30.36 85.85 L 29.69 88.20 L 29.02 90.58 L 28.36 92.99 L 27.69 95.44 L 27.02 97.93 L 26.35 100.46 L 25.68 103.02 L 25.04 105.62 L 24.58 108.31 L 24.31 111.08 L 24.20 113.92 L 24.21 116.82 L 24.28 119.77 L 24.37 122.76 L 24.41 125.77 L 24.36 128.79 L 24.17 131.81 L 23.81 134.82 L 23.24 137.83 Q 24.00 138.00 24.76 138.17 Z M 168.53 65.77 L 167.84 64.25 L 167.18 62.73 L 166.49 61.23 L 165.72 59.76 L 164.84 58.36 L 163.83 57.06 L 162.68 55.89 L 161.42 54.86 L 160.16 53.81 L 158.88 52.74 L 157.49 51.81 L 156.03 50.99 L 154.51 50.26 L 152.94 49.62 L 151.32 49.08 L 149.65 48.65 L 147.95 48.32 L 146.21 48.11 L 144.45 48.02 L 142.66 48.05 L 140.87 48.22 L 139.06 48.53 L 137.27 48.99 L 135.50 49.60 L 133.76 50.37 L 132.06 51.31 L 130.44 52.41 L 128.90 53.68 L 127.46 55.11 L 126.15 56.70 L 124.97 58.43 L 123.95 60.29 L 123.08 62.28 L 122.38 64.37 L 121.84 66.55 L 121.47 68.81 L 121.42 71.25 L 121.81 73.69 L 122.58 75.95 L 123.63 77.97 L 124.88 79.77 L 126.24 81.38 L 127.67 82.86 L 129.17 84.24 L 130.72 85.56 L 132.33 86.85 L 133.98 88.11 L 135.68 89.36 L 137.42 90.61 L 139.20 91.85 L 141.00 93.10 L 142.82 94.36 L 144.65 95.64 L 146.47 96.93 L 148.27 98.23 L 150.03 99.57 L 151.75 100.92 L 153.40 102.31 L 154.96 103.74 L 156.43 105.20 L 157.77 106.69 L 158.97 108.21 L 160.01 109.76 L 160.87 111.32 L 161.54 112.89 L 162.01 114.43 L 162.29 115.94 L 162.39 117.40 L 162.34 118.82 L 162.16 120.19 L 161.88 121.57 L 161.49 123.00 L 161.05 124.02 L 160.59 125.14 L 160.09 126.17 L 159.55 127.14 L 158.97 128.06 L 158.34 128.96 L 157.66 129.84 L 156.91 130.70 L 156.08 131.54 L 155.18 132.35 L 154.20 133.14 L 153.13 133.89 L 151.99 134.60 L 150.77 135.26 L 149.48 135.87 L 148.12 136.42 L 146.72 136.91 L 145.26 137.34 L 143.77 137.69 L 142.24 137.98 L 140.69 138.20 L 139.12 138.36 L 137.55 138.44 L 135.97 138.45 L 134.40 138.39 L 132.83 138.31 L 131.23 138.27 L 129.62 138.25 L 127.99 138.18 L 126.37 138.03 L 124.77 137.74 L 123.25 137.28 L 121.85 136.59 L 120.53 135.79 L 119.33 134.85 L 118.28 133.76 Q 118.00 134.00 117.72 134.24 L 118.77 135.41 L 119.86 136.58 L 121.00 137.74 L 122.24 138.86 L 123.49 140.05 L 124.82 141.27 L 126.23 142.47 L 127.76 143.59 L 129.39 144.60 L 131.13 145.44 L 132.96 146.08 L 134.84 146.59 L 136.77 147.00 L 138.72 147.32 L 140.70 147.55 L 142.70 147.68 L 144.72 147.72 L 146.74 147.66 L 148.76 147.50 L 150.78 147.24 L 152.80 146.87 L 154.79 146.39 L 156.77 145.79 L 158.72 145.07 L 160.63 144.22 L 162.49 143.23 L 164.29 142.09 L 166.01 140.80 L 167.64 139.35 L 169.14 137.74 L 170.51 135.98 L 171.71 134.06 L 172.72 132.00 L 173.54 129.83 L 174.14 127.55 L 174.51 125.00 L 174.55 122.18 L 174.25 119.46 L 173.61 116.90 L 172.71 114.51 L 171.58 112.31 L 170.28 110.29 L 168.86 108.42 L 167.34 106.68 L 165.74 105.05 L 164.08 103.50 L 162.37 102.02 L 160.61 100.58 L 158.81 99.19 L 156.98 97.82 L 155.13 96.48 L 153.26 95.17 L 151.39 93.86 L 149.53 92.57 L 147.69 91.29 L 145.88 90.01 L 144.12 88.74 L 142.42 87.45 L 140.81 86.16 L 139.29 84.86 L 137.88 83.55 L 136.62 82.22 L 135.53 80.87 L 134.62 79.53 L 133.93 78.19 L 133.47 76.89 L 133.25 75.67 L 133.27 74.56 L 133.46 73.59 L 133.78 72.76 L 134.15 72.03 L 134.53 71.19 L 134.93 69.89 L 135.39 68.71 L 135.87 67.64 L 136.38 66.66 L 136.90 65.76 L 137.44 64.93 L 138.00 64.15 L 138.58 63.42 L 139.19 62.71 L 139.83 62.04 L 140.51 61.39 L 141.24 60.77 L 142.03 60.18 L 142.87 59.63 L 143.77 59.11 L 144.72 58.65 L 145.73 58.24 L 146.79 57.89 L 147.89 57.61 L 149.03 57.39 L 150.21 57.25 L 151.42 57.18 L 152.65 57.20 L 153.90 57.31 L 155.15 57.50 L 156.42 57.76 L 157.72 58.06 L 158.96 58.56 L 160.09 59.26 L 161.24 59.98 L 162.41 60.75 L 163.59 61.58 L 164.73 62.52 L 165.80 63.60 L 166.74 64.84 L 167.47 66.23 Q 168.00 66.00 168.53 65.77 Z";
  var SYMBOL_CENTER =
    "M 24.00 138.00 L 24.67 135.02 L 25.33 132.07 L 26.00 129.17 L 26.67 126.30 L 27.33 123.46 L 28.00 120.67 L 28.67 117.91 L 29.33 115.19 L 30.00 112.50 L 30.67 109.85 L 31.33 107.24 L 32.00 104.67 L 32.67 102.13 L 33.33 99.63 L 34.00 97.17 L 34.67 94.74 L 35.33 92.35 L 36.00 90.00 L 36.67 87.69 L 37.33 85.41 L 38.00 83.17 L 38.67 80.96 L 39.33 78.80 L 40.00 76.67 L 40.67 74.57 L 41.33 72.52 L 42.00 70.50 L 42.67 68.52 L 43.33 66.57 L 44.00 64.67 L 44.67 62.80 L 45.33 60.96 L 46.00 59.17 L 46.67 57.41 L 47.33 55.69 L 48.00 54.00 L 48.83 56.00 L 49.65 58.00 L 50.46 60.00 L 51.26 61.99 L 52.06 63.98 L 52.84 65.97 L 53.62 67.96 L 54.39 69.93 L 55.16 71.91 L 55.91 73.87 L 56.66 75.83 L 57.41 77.78 L 58.15 79.72 L 58.88 81.65 L 59.60 83.57 L 60.32 85.47 L 61.04 87.37 L 61.75 89.25 L 62.46 91.12 L 63.16 92.97 L 63.86 94.81 L 64.55 96.63 L 65.24 98.44 L 65.93 100.22 L 66.61 101.99 L 67.29 103.74 L 67.97 105.47 L 68.64 107.18 L 69.32 108.86 L 69.99 110.53 L 70.66 112.17 L 71.33 113.79 L 72.00 115.38 L 72.67 116.95 L 73.33 118.49 L 74.00 120.00 L 74.83 118.00 L 75.67 116.00 L 76.50 114.00 L 77.33 112.01 L 78.17 110.02 L 79.00 108.03 L 79.83 106.04 L 80.67 104.07 L 81.50 102.09 L 82.33 100.13 L 83.17 98.17 L 84.00 96.22 L 84.83 94.28 L 85.67 92.35 L 86.50 90.43 L 87.33 88.53 L 88.17 86.63 L 89.00 84.75 L 89.83 82.88 L 90.67 81.03 L 91.50 79.19 L 92.33 77.37 L 93.17 75.56 L 94.00 73.78 L 94.83 72.01 L 95.67 70.26 L 96.50 68.53 L 97.33 66.82 L 98.17 65.14 L 99.00 63.47 L 99.83 61.83 L 100.67 60.21 L 101.50 58.62 L 102.33 57.05 L 103.17 55.51 L 104.00 54.00 L 104.50 56.33 L 104.98 58.67 L 105.46 61.00 L 105.93 63.33 L 106.39 65.66 L 106.84 67.99 L 107.29 70.32 L 107.73 72.64 L 108.16 74.97 L 108.58 77.29 L 109.00 79.61 L 109.41 81.93 L 109.81 84.24 L 110.21 86.55 L 110.60 88.86 L 110.99 91.16 L 111.37 93.46 L 111.75 95.75 L 112.12 98.04 L 112.49 100.32 L 112.86 102.60 L 113.22 104.88 L 113.57 107.15 L 113.93 109.41 L 114.28 111.66 L 114.62 113.91 L 114.97 116.16 L 115.31 118.39 L 115.65 120.62 L 115.99 122.84 L 116.33 125.06 L 116.66 127.26 L 117.00 129.46 L 117.33 131.65 L 117.67 133.83 L 118.00 136.00 M 168.00 66.00 L 167.29 64.54 L 166.49 63.17 L 165.61 61.88 L 164.65 60.67 L 163.63 59.55 L 162.54 58.52 L 161.39 57.57 L 160.19 56.71 L 158.94 55.94 L 157.65 55.25 L 156.32 54.66 L 154.96 54.15 L 153.58 53.73 L 152.18 53.40 L 150.77 53.16 L 149.34 53.02 L 147.92 52.96 L 146.50 53.00 L 145.09 53.13 L 143.69 53.35 L 142.32 53.67 L 140.97 54.08 L 139.65 54.58 L 138.37 55.19 L 137.13 55.88 L 135.95 56.67 L 134.81 57.56 L 133.74 58.55 L 132.73 59.63 L 131.80 60.81 L 130.94 62.10 L 130.16 63.48 L 129.47 64.96 L 128.88 66.54 L 128.39 68.22 L 128.00 70.00 L 127.78 71.64 L 127.80 73.23 L 128.02 74.77 L 128.45 76.26 L 129.06 77.72 L 129.85 79.14 L 130.80 80.53 L 131.90 81.88 L 133.12 83.22 L 134.47 84.53 L 135.93 85.83 L 137.48 87.11 L 139.11 88.38 L 140.81 89.65 L 142.56 90.92 L 144.35 92.19 L 146.17 93.46 L 148.00 94.75 L 149.83 96.05 L 151.65 97.37 L 153.44 98.70 L 155.19 100.07 L 156.89 101.46 L 158.52 102.89 L 160.07 104.35 L 161.53 105.86 L 162.88 107.41 L 164.10 109.00 L 165.20 110.65 L 166.15 112.36 L 166.94 114.13 L 167.55 115.96 L 167.98 117.86 L 168.20 119.83 L 168.22 121.87 L 168.00 124.00 L 167.60 125.79 L 167.06 127.48 L 166.41 129.09 L 165.63 130.60 L 164.74 132.02 L 163.74 133.35 L 162.65 134.59 L 161.46 135.75 L 160.19 136.81 L 158.84 137.79 L 157.41 138.68 L 155.93 139.48 L 154.38 140.20 L 152.78 140.83 L 151.14 141.37 L 149.45 141.83 L 147.74 142.21 L 146.00 142.50 L 144.24 142.71 L 142.47 142.83 L 140.70 142.88 L 138.92 142.84 L 137.16 142.72 L 135.41 142.52 L 133.68 142.24 L 131.98 141.88 L 130.31 141.44 L 128.69 140.92 L 127.11 140.32 L 125.59 139.65 L 124.13 138.90 L 122.74 138.07 L 121.43 137.16 L 120.19 136.18 L 119.05 135.13 L 118.00 134.00";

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
