(function () {
  "use strict";

  // Keep footer copyright year current
  var yearEl = document.getElementById("copyright-year");
  if (yearEl) {
    var currentYear = new Date().getFullYear();
    if (currentYear >= 2026) {
      yearEl.textContent = String(currentYear);
    }
  }

  // Copy BibTeX entries to clipboard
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
    } catch (e) {
      // Ignore if clipboard is blocked
    }
    document.body.removeChild(ta);
  }
})();
