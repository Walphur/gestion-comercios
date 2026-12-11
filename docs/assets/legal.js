(function () {
  var THEME_KEY = "walqo_legal_theme_v1";
  var root = document.documentElement;
  var themeBtn = document.getElementById("legal-theme-toggle");

  function getPreferredTheme() {
    try {
      var saved = localStorage.getItem(THEME_KEY);
      if (saved === "light" || saved === "dark") return saved;
    } catch (e) { /* modo privado */ }
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    if (themeBtn) {
      themeBtn.setAttribute("aria-pressed", theme === "dark" ? "true" : "false");
      themeBtn.textContent = theme === "dark" ? "Tema claro" : "Tema oscuro";
    }
  }

  applyTheme(getPreferredTheme());

  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(next);
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch (e) { /* silencioso */ }
    });
  }

  /* Índice activo con aria-current="location" */
  var tocLinks = Array.prototype.slice.call(
    document.querySelectorAll(".legal-toc-desktop a[href^='#']")
  );
  if (tocLinks.length) {
    var sections = tocLinks
      .map(function (a) {
        return { link: a, el: document.getElementById(a.getAttribute("href").slice(1)) };
      })
      .filter(function (item) { return !!item.el; });

    var active = null;
    function updateActive() {
      var offset = 140;
      var current = sections[0];
      for (var i = 0; i < sections.length; i++) {
        if (sections[i].el.getBoundingClientRect().top <= offset) {
          current = sections[i];
        } else {
          break;
        }
      }
      if (current && current.link !== active) {
        if (active) active.removeAttribute("aria-current");
        current.link.setAttribute("aria-current", "location");
        active = current.link;
      }
    }

    var ticking = false;
    window.addEventListener("scroll", function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        updateActive();
        ticking = false;
      });
    }, { passive: true });
    updateActive();
  }

  /* Cerrar índice móvil al elegir una sección */
  var mobileToc = document.querySelector(".legal-toc-mobile");
  if (mobileToc) {
    mobileToc.querySelectorAll("a[href^='#']").forEach(function (a) {
      a.addEventListener("click", function () {
        mobileToc.removeAttribute("open");
      });
    });
  }
})();
