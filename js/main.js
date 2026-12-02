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
  var MS_M_PATH = "M116.10196090064969 133.5327360645525Q115.02064730487407 133.3885609184491 113.1463704055297 132.9920792666647Q111.27209350618531 132.5955976148803 109.32572903378922 131.44219644605298Q107.37936456139312 130.28879527722566 106.00970067341068 127.94594915304518Q104.64003678542824 125.6031030288647 104.64003678542824 121.71037408407251Q104.64003678542824 117.24094455486666 106.47826989824677 111.87042036251447Q108.3165030110653 106.49989617016227 110.98374321397847 100.66080275297398Q113.65098341689165 94.8217093357857 116.10196090064969 89.12679106470083Q118.04832537304577 84.58527396244327 118.04832537304577 82.20638405173693Q118.04832537304577 79.82749414103058 116.2461360467531 79.82749414103058Q114.2276840013053 79.82749414103058 110.22682369693555 83.03539114183155Q106.2259633925658 86.24328814263254 100.96357055979115 92.73116971728618Q99.59390667180872 94.46127147052715 97.4312794802575 97.52499332522471Q95.26865228870628 100.58871517992227 92.81767480494824 104.3012251920852Q90.3666973211902 108.01373520424812 88.0238511970097 111.79833278946276Q85.68100507282921 115.58293037467739 83.91485953306238 118.7547835889525Q82.14871399329556 121.92663680322762 81.35575068972679 123.80091370257202Q80.41861224005459 126.03562846717494 79.19312349817557 126.86463555726958Q77.96763475629655 127.69364264736421 76.88632116052094 127.69364264736421Q75.94918271084873 127.69364264736421 75.30039455338337 127.18902963600226Q74.5795188228663 126.6844166246403 74.5795188228663 125.96354089412324Q74.5795188228663 125.53101545581299 74.79578154202142 125.24266516360616Q75.22830698033167 124.37761428698568 76.95840873357264 121.27784864576226Q78.68851048681361 118.17808300453885 80.99531282446824 113.05986531786763Q83.30211516212287 107.94164763119642 85.3926547806224 101.16541576433593Q86.04144293808776 99.07487614583643 86.72627488207898 96.33554836987156Q87.41110682607021 93.59622059390668 87.98780741048387 90.67667388531254Q88.56450799489753 87.75712717671838 88.96098964668191 85.19801833338278Q89.3574712984663 82.63890949004717 89.3574712984663 81.05298288290962Q89.3574712984663 78.52991782609985 88.49242042184581 77.34047287074668Q87.62736954522532 76.15102791539351 86.18561808419116 76.15102791539351Q84.59969147705363 76.15102791539351 82.58123943160581 77.52069180337595Q80.562787386158 78.8903556913584 78.4722477676585 81.48550832121985Q74.86786911507313 86.02702542347741 72.12854133910827 89.88371058174374Q69.38921356314339 93.74039574001009 67.1184550120146 97.56103711175058Q64.84769646088583 101.38167848349106 62.64902548280875 105.70693286659349Q60.45035450473168 110.03218724969592 57.99937702097363 115.40271144204812Q55.54839953721559 120.77323563440031 52.37654632294046 127.83781779346762Q51.871933311578516 128.99121896229494 50.68248835622535 129.4958319736569Q49.493043400872175 130.00044498501885 48.483817378148274 130.00044498501885Q47.474591355424366 130.00044498501885 46.825803197959004 129.5679195467086Q46.17701504049364 129.13539410839834 46.39327775964876 128.34243080482958Q47.97920436678632 125.81936574801982 49.92556883918242 122.0347681628052Q51.871933311578516 118.25017057759055 53.89038535702632 113.63656590228129Q55.90883740247412 109.02296122697203 57.783114301818514 104.04891868640422Q59.6573912011629 99.07487614583643 61.1351864487229 94.31709632442374Q62.612981696282894 89.55931650301108 63.47803257290339 85.37823726601205Q64.34308344952387 81.19715802901302 64.34308344952387 78.24156753389303Q64.34308344952387 72.69082440891157 62.00023732534339 70.31193449820523Q59.6573912011629 67.93304458749888 55.98092497552583 67.93304458749888Q52.736984188199 67.93304458749888 48.844255243406806 69.51897119463644Q44.95152629861462 71.104897801774 41.022753567296576 73.84422557773888Q37.09398083597853 76.58355335370376 33.633777329496574 80.04375686018571Q28.659734788928773 85.01779940075352 25.812275653386337 90.8568928179418Q22.9648165178439 96.69598623513008 22.9648165178439 102.6792547984218Q22.9648165178439 106.7161588893174 24.478655551929755 109.52757423833398Q25.992494586015606 112.33898958735057 28.479515856299507 113.78074104838471Q30.966537126583408 115.22249250941886 33.994215194755114 115.22249250941886Q37.09398083597853 115.22249250941886 39.79726482541755 113.67260968880714Q42.50054881485657 112.12272686819544 44.555044646830225 109.63570559791154Q46.60954047880388 107.14868432762763 47.762941647631195 104.37331276513692Q48.91634281645852 101.59794120264618 48.91634281645852 99.14696371888813Q48.91634281645852 97.05642410038863 47.762941647631195 95.68676021240618Q46.60954047880388 94.31709632442374 44.08647542199413 94.31709632442374Q43.7981251297873 94.31709632442374 43.473731051054614 94.3531401109496Q43.14933697232193 94.38918389747545 42.7888991070634 94.38918389747545H42.572636387908275Q42.06802337654632 94.38918389747545 41.63549793823608 94.20896496484619Q41.202972499925835 94.02874603221692 41.202972499925835 93.74039574001009Q41.202972499925835 93.45204544780326 41.959892016968766 93.09160758254473Q42.71681153401169 92.73116971728618 44.7352635794595 92.73116971728618Q47.97920436678632 92.73116971728618 49.60117476044974 94.64149040315642Q51.22314515411315 96.55181108902667 51.22314515411315 99.50740158414666Q51.22314515411315 102.39090450621495 49.745349906553145 105.41858257438666Q48.26755465899315 108.44626064255837 45.74448960218339 111.04141327241983Q43.221424545373644 113.63656590228129 40.08561511762437 115.22249250941886Q36.949805689875106 116.80841911655641 33.633777329496574 116.80841911655641Q29.741048384704385 116.80841911655641 26.388976237799994 115.00622979026373Q23.036904090895607 113.20404046397105 21.018452045447802 109.77988074401495Q19.0 106.35572102405885 19.0 101.59794120264618Q19.0 97.05642410038863 20.874276899344387 92.62303835770862Q22.74855379868878 88.18965261502862 25.740188080334633 84.26087988371057Q28.731822361980484 80.33210715239254 32.11993829541072 77.30442908422083Q35.8684920940995 73.91631315079059 40.04957133109852 71.5013794535584Q44.230650568097545 69.0864457563262 48.37568601857071 67.75282565486961Q52.52072146904388 66.41920555341304 56.125100121629245 66.41920555341304Q61.45958052745558 66.41920555341304 64.95582782046338 69.59105876768815Q68.45207511347118 72.76291198196327 68.45207511347118 79.82749414103058Q68.45207511347118 82.71099706309887 67.6591118099024 86.4235070752618Q66.86614850633362 90.13601708742473 65.784834910558 93.84852709958766Q64.7035213147824 97.56103711175058 63.694295292058506 100.44454003381887H63.83847043816192Q66.43362306802338 95.75884778545789 68.48811889999703 92.40677563855351Q70.5426147319707 89.05470349164912 72.6331543504702 86.17120056958083Q74.72369396896971 83.28769764751253 77.31884659883119 80.11584443323741Q79.55356136343411 77.44860423032424 82.4370642855024 75.86267762318668Q85.32056720757069 74.27675101604913 87.98780741048387 74.27675101604913Q90.3666973211902 74.27675101604913 92.02471150137947 75.86267762318668Q93.68272568156874 77.44860423032424 93.68272568156874 81.26924560206473Q93.68272568156874 81.70177104037498 93.68272568156874 81.99012133258181Q93.68272568156874 82.27847162478864 93.61063810851701 82.8551722092023Q92.96184995105165 89.77557922216619 90.87131033255214 96.44367972944912Q88.78077071405264 103.11178023673203 86.54605594944971 109.88801210359252Q88.78077071405264 106.42780859711057 92.60141208579311 101.09332819128423Q96.4220534575336 95.75884778545789 100.96357055979115 90.06392951437302Q106.51431368477262 83.14352250140911 111.2720935061853 79.68331899492716Q116.02987332759798 76.22311548844522 119.12963896882138 76.22311548844522Q123.02236791361358 76.22311548844522 123.02236791361358 80.9808953098579Q123.02236791361358 82.78308463615059 122.33753596962237 85.30614969296033Q121.65270402563115 87.82921474977009 120.210952564597 90.64063009878667Q118.62502595745943 93.81248331306179 116.7147052715892 97.95751876353496Q114.80438458571896 102.10255421400814 113.07428283247799 106.6440713162657Q111.34418107923702 111.18558841852325 110.22682369693555 115.54688658815154Q109.10946631463409 119.90818475777982 109.10946631463409 123.58465098341689Q109.10946631463409 127.54946750126079 110.94769942745262 129.964401198493Q112.78593254027115 132.37933489572518 117.3274496425287 132.37933489572518H117.75997508083896Q118.84128867661457 132.37933489572518 118.84128867661457 132.81186033403543Q118.84128867661457 133.10021062624224 118.12041294609749 133.38856091844906Q117.39953721558041 133.6769112106559 116.10196090064969 133.5327360645525Z";
  var MS_S_PATH = "M139.3333827761132 131.87472188436323Q132.2688006170459 131.87472188436323 126.39366341333178 129.7841822658637Q120.51852620961763 127.69364264736421 116.91414755703227 123.62069476994276Q113.3097689044469 119.54774689252129 112.94933103918837 113.56447832922959Q112.80515589308494 111.11350084547153 113.74229434275713 108.15791035035153Q114.67943279242934 105.20231985523154 116.37349075914446 102.2827731466374Q118.06754872585958 99.36322643804326 120.41039485004006 97.02038031386277Q122.75324097422055 94.67753418968228 125.42048117713372 93.45204544780326Q125.63674389628883 93.30787030169984 126.10531312112494 93.23578272864813Q126.57388234596104 93.16369515559643 126.79014506511616 93.16369515559643Q127.2226705034264 93.16369515559643 127.2226705034264 93.37995787475155Q127.2226705034264 93.74039574001009 126.14135690765079 94.53335904357887Q123.11367883947909 96.9122489542852 121.167314367083 100.01201459550862Q119.14886232163519 103.11178023673203 118.13963629891128 106.6440713162657Q117.13041027618739 110.17636239579934 117.13041027618739 113.78074104838471Q117.13041027618739 118.03390785843544 118.96864338900593 121.09762971313299Q120.80687650182446 124.16135156783055 123.90664214304788 126.1437598267525Q127.00640778427129 128.12616808567446 130.9712243021152 129.06330653534667Q134.9360408199591 130.00044498501885 139.2612952030615 130.00044498501885Q144.0911625975259 130.00044498501885 148.81289863241273 128.91913138924323Q153.53463466729954 127.83781779346762 157.42736361209174 125.81936574801982Q163.41063217538345 122.6475125337447 166.90687946839125 117.96182028538374Q170.40312676139905 113.27612803702276 170.40312676139905 108.66252336171348Q170.40312676139905 106.21154587795544 169.3578569521493 103.97683111335252Q168.31258714289953 101.74211634874959 166.0057848052449 99.93992702245691Q164.27568305200393 98.57026313447447 161.78866178172 97.34477439259544Q159.30164051143612 96.11928565071642 156.52626894894541 94.9658844818891Q153.75089738645468 93.81248331306179 151.0836571835415 92.62303835770862Q148.41641698062836 91.43359340235546 146.39796493518054 90.06392951437302Q143.51446201311225 88.11756504197692 142.18084191165565 85.88285027737399Q140.84722181019907 83.64813551277106 140.84722181019907 81.41342074816814Q140.84722181019907 78.74618054525497 142.3971046308108 76.22311548844522Q143.9469874514225 73.70005043163547 146.6502714408615 71.6455545996618Q149.35355543030053 69.59105876768815 152.74167136373077 68.43765759886084Q155.69726185885077 67.42843157613694 159.19350915185856 66.85173099172329Q162.68975644486636 66.27503040730963 166.0778723782966 66.27503040730963Q168.88928772731322 66.27503040730963 171.4483965706488 66.67151205909401Q174.0075054139844 67.0679937108784 175.95386988638052 68.0772197336023Q178.40484737013855 69.23062090242962 179.70242368506928 71.14094158829985Q181.00000000000003 73.0512622741701 181.00000000000003 75.1418018926696Q181.00000000000003 78.0253048147379 178.40484737013855 80.18793200628912Q177.46770892046635 80.9088077368062 176.31430775163903 81.5215521077457Q175.16090658281172 82.13429647868521 173.57497997567418 82.56682191699545Q173.28662968346734 82.63890949004717 172.9261918182088 82.63890949004717Q172.06114094158832 82.63890949004717 172.06114094158832 82.13429647868521Q172.06114094158832 81.84594618647839 172.52971016642442 81.5215521077457Q172.99827939126052 81.19715802901302 173.9354178409327 81.12507045596132Q176.09804503248392 80.83672016375448 177.2154024147854 79.46705627577205Q178.33275979708685 78.09739238778961 178.33275979708685 76.29520306149692Q178.33275979708685 74.42092616215254 177.07122726868198 72.58269304933401Q175.8096947402771 70.74445993651547 173.21454211041564 69.48292740811058Q170.61938948055416 68.22139487970571 166.5824853896586 68.22139487970571Q164.27568305200393 68.22139487970571 161.5003114895132 68.72600789106767Q158.7249399270225 69.23062090242962 155.48099913969565 70.38402207125694Q151.51618262185175 71.75368595923936 148.88498620546443 74.42092616215254Q146.25378978907713 77.08816636506572 146.25378978907713 80.11584443323741Q146.25378978907713 81.9901213325818 147.515322317482 83.90044201845204Q148.77685484588687 85.81076270432229 151.58827019490346 87.54086445756326Q153.9671601056098 88.98261591859742 156.9948381737815 90.3883235931057Q160.0225162419532 91.79403126761399 163.12228188317664 93.19973894212228Q166.22204752440004 94.60544661663057 168.74511258120978 96.19137322376814Q172.70992909905368 98.64235070752618 174.44003085229465 101.45376605654276Q176.17013260553563 104.26518140555935 176.17013260553563 107.22077190067935Q176.17013260553563 110.6809754071613 174.11563677356196 114.1772227001691Q172.06114094158832 117.6734699931769 168.7451125812098 120.73719184787446Q165.42908422083127 123.80091370257202 161.46426770298734 126.17980361327835Q156.85066302767808 128.91913138924323 151.04761339701565 130.39692663680324Q145.24456376635322 131.87472188436323 139.3333827761132 131.87472188436323Z";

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
