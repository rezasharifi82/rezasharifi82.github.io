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

  // 9. Editorial Serif & Italic MS monogram mark & white-to-navy loader
  var MS_M_PATH = "M29.78689474729423 125.23793188476563 31.10689474729423 61.536 34.62995895627861 61.8 33.26508346799736 125.23793188476563Q33.13308346799735 132.14680737304687 35.88527218870048 135.78140368652345Q38.63746090940361 139.416 44.441521212137985 139.416Q44.7939589562786 139.416 44.7939589562786 140.208Q44.7939589562786 141.0 44.441521212137985 141.0Q41.53752121213798 141.0 38.47974008420829 140.868Q35.4219589562786 140.736 31.63752121213798 140.736Q27.76201925901298 140.736 24.504268282450482 140.868Q21.24651730588798 141.0 18.42964181760673 141.0Q18.077204073466106 141.0 18.077204073466106 140.208Q18.077204073466106 139.416 18.42964181760673 139.416Q23.885204073466106 139.416 26.770049410380167 135.78140368652345Q29.65489474729423 132.14680737304687 29.78689474729423 125.23793188476563ZM123.03558932737235 139.416Q123.34315158323173 139.416 123.34315158323173 140.208Q123.34315158323173 141.0 123.03558932737235 141.0Q119.6907138390911 141.0 115.48718173459892 140.868Q111.28364963010674 140.736 106.66233639768487 140.736Q102.0397099328411 140.736 98.07708346799735 140.868Q94.1144570031536 141.0 90.9002682824505 141.0Q90.54783053830985 141.0 90.54783053830985 140.208Q90.54783053830985 139.416 90.9002682824505 139.416Q97.23495505002862 139.416 99.06051730588798 137.7Q100.88607956174735 135.984 100.53364181760674 130.308L97.71545309690362 69.56544946289063L103.48908346799735 60.87862646484375L69.52414767698173 140.076Q69.39214767698174 140.604 68.51236654905205 140.604Q67.63258542112236 140.604 67.36858542112236 140.076L31.88838888791923 69.456Q27.13376242307548 60.084 19.35364181760673 60.084Q19.001204073466106 60.084 19.001204073466106 59.292Q19.001204073466106 58.5 19.35364181760673 58.5Q21.86426828245048 58.5 24.63889474729423 58.632Q27.41352121213798 58.763999999999996 29.307709932841107 58.763999999999996Q32.216962862528604 58.763999999999996 34.46424594358329 58.632Q36.71152902463798 58.5 37.945717745341106 58.5Q39.793717745341105 58.5 40.80549887327079 59.77643774414062Q41.81728000120048 61.052875488281245 44.0177177453411 65.36399999999999L73.80352902463798 124.07116918945312L68.24902316526298 133.86018090820312L99.65977023557548 61.8Q100.40820797971611 60.082686767578124 101.35333249143486 59.29134338378906Q102.2984570031536 58.5 103.61977023557549 58.5Q104.7219589562786 58.5 106.13039670041923 58.632Q107.53883444455985 58.763999999999996 109.4317099328411 58.763999999999996Q113.39433639768487 58.763999999999996 116.08118173459893 58.632Q118.76802707151299 58.5 121.49777804807547 58.5Q121.85021579221612 58.5 121.85021579221612 59.292Q121.85021579221612 60.084 121.49777804807547 60.084Q115.29509128049736 60.084 112.3917478967083 62.30884533691406Q109.48840451291923 64.53369067382812 109.70884225705987 69.90081518554688L112.659030977763 130.308Q112.8794687219036 134.136 113.64903097776298 136.11599999999999Q114.41859323362235 138.096 116.57284225705985 138.756Q118.72709128049735 139.416 123.03558932737235 139.416Z";
  var MS_S_PATH = "M146.19014966361263 142.584Q141.56752319876887 142.584 136.94424011771417 141.594Q132.3209570366595 140.604 127.21389282767512 138.096Q126.68589282767513 137.7 126.46545508353451 137.106Q126.24501733939388 136.512 126.42189282767514 135.588L129.68752319876887 117.45518481445312Q129.68752319876887 116.79518481445312 130.41352319876887 116.79518481445312Q131.13952319876887 116.79518481445312 131.2279609429095 117.45518481445312Q132.2905271050189 124.32706420898438 134.5820290581439 129.34240759277344Q136.87353101126888 134.3577509765625 140.63421777884702 137.10468676757813Q144.39490454642512 139.85162255859376 149.6234628960345 139.85162255859376Q153.49502515189388 139.85162255859376 156.74817981497984 138.24518481445313Q160.00133447806576 136.6387470703125 162.30805139701107 133.47206030273438Q164.61476831595638 130.30537353515626 165.31701733939389 125.51506420898437Q166.32814185111263 119.70969067382812 164.41414185111262 115.46390954589845Q162.50014185111263 111.21812841796876 158.9150173393939 107.87325292968751Q155.32989282767514 104.52837744140625 151.2827683159564 101.579501953125Q147.19076831595638 98.54218872070312 143.49411169974545 95.28509436035156Q139.79745508353452 92.02799999999999 137.8834550835345 87.73734338378905Q135.9694550835345 83.44668676757811 137.0254550835345 77.508Q138.43389282767512 70.55556225585937 142.7694249321673 66.04578112792969Q147.1049570366595 61.536 153.09114575736263 59.292Q159.07733447806575 57.048 165.37239868705012 57.048Q168.805711919472 57.048 172.6132440239642 57.774Q176.4207761284564 58.5 180.38208936087827 60.215999999999994Q182.18652710501888 61.14 181.87765161673764 62.459999999999994L180.02833838431576 78.574505859375Q179.93990064017513 79.01406811523438 179.2805572563861 79.01406811523438Q178.62121387259702 79.01406811523438 178.5327761284564 78.574505859375Q177.64839868705013 73.15462646484374 175.57536462943295 68.84153210449219Q173.50233057181578 64.52843774414062 170.26701733939387 61.99996984863281Q167.031704106972 59.471501953125 162.374708013222 59.471501953125Q157.9355231987689 59.471501953125 154.99058740775325 61.493750976562495Q152.04565161673764 63.51599999999999 150.39762146537043 66.50515466308593Q148.74959131400325 69.49430932617187 148.1780290581439 72.52636962890625Q147.21046680228451 77.80505639648437 149.0802479302142 81.61061865234376Q150.95002905814388 85.41618090820313 154.44737244193294 88.40861865234375Q157.944715825722 91.40105639648436 161.85984033744074 94.43836962890626Q166.21584033744077 97.56412060546874 170.13227808158138 101.10830932617188Q174.048715825722 104.652498046875 176.22737244193294 109.20781127929688Q178.40602905814387 113.76312451171876 177.3500290581439 120.01068676757812Q176.20559131400324 126.25956225585938 172.266715825722 131.3857811279297Q168.32784033744076 136.512 161.81430823294858 139.548Q155.3007761284564 142.584 146.19014966361263 142.584Z";

  var wordmark = document.querySelector(".site-nav .wordmark");
  if (wordmark && !wordmark.querySelector(".nav-mark")) {
    var navSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    navSvg.setAttribute("viewBox", "0 0 200 200");
    navSvg.setAttribute("class", "nav-mark");
    navSvg.setAttribute("aria-hidden", "true");
    [MS_M_PATH, MS_S_PATH].forEach(function (d) {
      var p = document.createElementNS("http://www.w3.org/2000/svg", "path");
      p.setAttribute("d", d);
      p.setAttribute("fill", "currentColor");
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
      '<defs><clipPath id="page-loader-clip"><rect class="loader-sweep-rect" x="0" y="0" width="0" height="200"/></clipPath></defs>' +
      '<path class="loader-base" d="' + MS_M_PATH + '"/>' +
      '<path class="loader-base" d="' + MS_S_PATH + '"/>' +
      '<g clip-path="url(#page-loader-clip)">' +
      '<path class="loader-fill" d="' + MS_M_PATH + '"/>' +
      '<path class="loader-fill" d="' + MS_S_PATH + '"/>' +
      "</g></svg>" +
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
