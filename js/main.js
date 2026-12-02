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

  // 9. Architectural MS monogram mark & white-to-navy loader
  var MS_M_PATH = "M 28 150 L 28 50 L 67 112 L 106 50 L 106 150";
  var MS_S_PATH = "M 172 68 A 24 18 0 0 0 124 68 C 124 96 174 100 174 130 A 25 20 0 0 1 124 130";

  var wordmark = document.querySelector(".site-nav .wordmark");
  if (wordmark && !wordmark.querySelector(".nav-mark")) {
    var navSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    navSvg.setAttribute("viewBox", "0 0 200 200");
    navSvg.setAttribute("class", "nav-mark");
    navSvg.setAttribute("aria-hidden", "true");
    [MS_M_PATH, MS_S_PATH].forEach(function (d) {
      var p = document.createElementNS("http://www.w3.org/2000/svg", "path");
      p.setAttribute("d", d);
      p.setAttribute("fill", "none");
      p.setAttribute("stroke", "currentColor");
      p.setAttribute("stroke-width", "16");
      p.setAttribute("stroke-linecap", "square");
      p.setAttribute("stroke-linejoin", "bevel");
      navSvg.appendChild(p);
    });
    wordmark.insertBefore(navSvg, wordmark.firstChild);
  }

  // White-to-navy MS monogram coloring page loader
  if (!reduceMotion && document.body) {
    var loader = document.createElement("div");
    loader.className = "page-loader";
    loader.setAttribute("aria-hidden", "true");
    loader.innerHTML =
      '<svg viewBox="0 0 200 200" width="96" height="96">' +
      '<path class="loader-base" d="' + MS_M_PATH + '"/>' +
      '<path class="loader-base" d="' + MS_S_PATH + '"/>' +
      '<path class="loader-fill loader-draw-m" pathLength="100" d="' + MS_M_PATH + '"/>' +
      '<path class="loader-fill loader-draw-s" pathLength="100" d="' + MS_S_PATH + '"/>' +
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
    window.setTimeout(dismissLoader, 1050);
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
