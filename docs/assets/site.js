(function () {
  if (document.querySelector("script[data-unibox-loader]")) return;
  var s = document.createElement("script");
  s.src = "/assets/unibox.js";
  s.setAttribute("data-unibox-loader", "1");
  s.async = true;
  document.head.appendChild(s);
})();

/* Gestión de consentimiento de cookies (walqo:cookie-consent:v1).
   Bloquea la carga de scripts no esenciales (Google Ads, GA4 y atribución UTM) hasta que el usuario elija.
   Aceptar y rechazar tienen la misma jerarquía visual; la preferencia se puede cambiar desde el pie. */
(function () {
  var CONSENT_KEY = "walqo:cookie-consent:v1";
  var GA4_MEASUREMENT_ID = ""; /* ← PENDIENTE: completar con G-XXXXXXXXXX al crear la propiedad GA4 */
  var ADS_ID = "AW-773768520";

  function readConsent() {
    try {
      var raw = localStorage.getItem(CONSENT_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || parsed.version !== 1) return null;
      return {
        version: 1,
        essential: true,
        analytics: !!parsed.analytics,
        marketing: !!parsed.marketing,
        updatedAt: parsed.updatedAt || null
      };
    } catch (e) {
      return null;
    }
  }

  function saveConsent(prefs) {
    var record = {
      version: 1,
      essential: true,
      analytics: !!prefs.analytics,
      marketing: !!prefs.marketing,
      updatedAt: new Date().toISOString()
    };
    try {
      localStorage.setItem(CONSENT_KEY, JSON.stringify(record));
    } catch (e) { /* modo privado */ }
    if (!record.marketing) {
      try {
        localStorage.removeItem("walqo_attribution_first");
        localStorage.removeItem("walqo_attribution_last");
      } catch (e) { /* silencioso */ }
    }
    applyConsent(record);
    return record;
  }

  function loadGA4() {
    if (!GA4_MEASUREMENT_ID) return;
    if (document.querySelector("script[data-ga4]")) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", GA4_MEASUREMENT_ID, { send_page_view: true });
    var s = document.createElement("script");
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + GA4_MEASUREMENT_ID;
    s.setAttribute("data-ga4", "1");
    s.async = true;
    document.head.appendChild(s);
  }

  function loadGoogleAds() {
    if (document.querySelector("script[data-gtag]")) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", ADS_ID);
    var s = document.createElement("script");
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + ADS_ID;
    s.setAttribute("data-gtag", "1");
    s.async = true;
    document.head.appendChild(s);
  }

  function captureAttribution() {
    try {
      var q = new URLSearchParams(location.search);
      var utmSource = q.get("utm_source");
      if (!utmSource || utmSource.length > 100) return;
      var touch = {
        utm_source: utmSource,
        utm_medium: q.get("utm_medium") || null,
        utm_campaign: q.get("utm_campaign") || null,
        utm_content: q.get("utm_content") || null,
        utm_term: q.get("utm_term") || null,
        landing_page: location.pathname + location.search,
        referrer: document.referrer || null,
        touch_at: new Date().toISOString()
      };
      if (!localStorage.getItem("walqo_attribution_first")) {
        localStorage.setItem("walqo_attribution_first", JSON.stringify(touch));
      }
      localStorage.setItem("walqo_attribution_last", JSON.stringify(touch));
    } catch (e) { /* silencioso */ }
  }

  function applyConsent(consent) {
    if (!consent) return;
    if (consent.analytics) loadGA4();
    if (consent.marketing) {
      loadGoogleAds();
      captureAttribution();
    }
  }

  var existing = readConsent();
  if (existing) applyConsent(existing);

  var bannerEl = null;
  var modalBackdrop = null;

  function hideBanner() {
    if (bannerEl) bannerEl.hidden = true;
  }

  function closeModal() {
    if (modalBackdrop) modalBackdrop.hidden = true;
  }

  function buildModal() {
    if (modalBackdrop) return modalBackdrop;
    var current = readConsent() || { analytics: false, marketing: false };
    modalBackdrop = document.createElement("div");
    modalBackdrop.className = "cookie-modal-backdrop";
    modalBackdrop.hidden = true;
    modalBackdrop.innerHTML =
      '<div class="cookie-modal" role="dialog" aria-modal="true" aria-labelledby="cookie-modal-title">' +
        '<div class="cookie-modal__head">' +
          '<h2 class="cookie-modal__title" id="cookie-modal-title">Configurar cookies</h2>' +
          '<button type="button" class="cookie-modal__close" aria-label="Cerrar">&times;</button>' +
        '</div>' +
        '<p class="cookie-modal__desc">Elegí qué categorías permitís en walqo.pro. Podés cambiar tu decisión en cualquier momento. <a href="/legal/cookies.html" style="color:var(--shell-blue-on-dark)">Ver política de cookies</a>.</p>' +
        '<div class="cookie-pref-list">' +
          '<label class="cookie-pref">' +
            '<span><strong>Esenciales (siempre activas)</strong><p>Necesarias para mostrar el sitio, recordar tus preferencias de tema/consentimiento y descargar el instalador.</p></span>' +
            '<input type="checkbox" checked disabled aria-label="Cookies esenciales siempre activas" />' +
          '</label>' +
          '<label class="cookie-pref">' +
            '<span><strong>Analítica</strong><p>Mide qué páginas ayudan más para mejorar el sitio (actualmente inactiva hasta habilitar medición).</p></span>' +
            '<input type="checkbox" id="cookie-pref-analytics"' + (current.analytics ? " checked" : "") + ' />' +
          '</label>' +
          '<label class="cookie-pref">' +
            '<span><strong>Publicidad y atribución</strong><p>Google Ads y parámetros UTM para saber qué anuncios traen descargas o consultas por WhatsApp.</p></span>' +
            '<input type="checkbox" id="cookie-pref-marketing"' + (current.marketing ? " checked" : "") + ' />' +
          '</label>' +
        '</div>' +
        '<div class="cookie-modal__foot">' +
          '<button type="button" class="cookie-btn" data-cookie-modal-reject>Rechazar no esenciales</button>' +
          '<button type="button" class="cookie-btn cookie-btn--primary" data-cookie-modal-save>Guardar preferencias</button>' +
        '</div>' +
      '</div>';

    modalBackdrop.addEventListener("click", function (e) {
      if (e.target === modalBackdrop) closeModal();
    });
    modalBackdrop.querySelector(".cookie-modal__close").addEventListener("click", closeModal);
    modalBackdrop.querySelector("[data-cookie-modal-reject]").addEventListener("click", function () {
      saveConsent({ analytics: false, marketing: false });
      hideBanner();
      closeModal();
    });
    modalBackdrop.querySelector("[data-cookie-modal-save]").addEventListener("click", function () {
      var a = modalBackdrop.querySelector("#cookie-pref-analytics").checked;
      var m = modalBackdrop.querySelector("#cookie-pref-marketing").checked;
      saveConsent({ analytics: a, marketing: m });
      hideBanner();
      closeModal();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && modalBackdrop && !modalBackdrop.hidden) closeModal();
    });
    document.body.appendChild(modalBackdrop);
    return modalBackdrop;
  }

  function openPreferences() {
    var modal = buildModal();
    var current = readConsent() || { analytics: false, marketing: false };
    modal.querySelector("#cookie-pref-analytics").checked = !!current.analytics;
    modal.querySelector("#cookie-pref-marketing").checked = !!current.marketing;
    modal.hidden = false;
    var closeBtn = modal.querySelector(".cookie-modal__close");
    if (closeBtn) closeBtn.focus();
  }

  function mountBanner() {
    if (readConsent()) return;
    bannerEl = document.createElement("section");
    bannerEl.className = "cookie-banner";
    bannerEl.setAttribute("role", "region");
    bannerEl.setAttribute("aria-label", "Preferencias de cookies");
    bannerEl.innerHTML =
      '<div>' +
        '<p class="cookie-banner__title">Usamos cookies y almacenamiento local</p>' +
        '<p class="cookie-banner__text">Usamos cookies esenciales para que el sitio funcione y, solo si aceptás, cookies de publicidad (Google Ads y UTM) para medir campañas. <a href="/legal/cookies.html">Ver política de cookies</a>.</p>' +
      '</div>' +
      '<div class="cookie-banner__actions">' +
        '<button type="button" class="cookie-btn" data-cookie-reject>Rechazar</button>' +
        '<button type="button" class="cookie-btn cookie-btn--primary" data-cookie-accept>Aceptar</button>' +
        '<button type="button" class="cookie-btn cookie-btn--ghost" data-cookie-open>Configurar</button>' +
      '</div>';

    bannerEl.querySelector("[data-cookie-reject]").addEventListener("click", function () {
      saveConsent({ analytics: false, marketing: false });
      hideBanner();
    });
    bannerEl.querySelector("[data-cookie-accept]").addEventListener("click", function () {
      saveConsent({ analytics: true, marketing: true });
      hideBanner();
    });
    bannerEl.querySelector("[data-cookie-open]").addEventListener("click", openPreferences);
    document.body.appendChild(bannerEl);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountBanner);
  } else {
    mountBanner();
  }

  document.addEventListener("click", function (e) {
    if (!e.target || !e.target.closest) return;
    var trigger = e.target.closest("[data-cookie-settings]");
    if (!trigger) return;
    e.preventDefault();
    openPreferences();
  });

  window.walqoCookies = {
    getConsent: readConsent,
    openPreferences: openPreferences
  };
})();

/* Promo Fin de Año: prueba de 30 días y primer mes a mitad de precio para quien empieza la prueba
   hasta el 31/12/2026 (hora de Argentina). Mismas fechas que src/config/trialPromo.ts.
   Fuera de esas fechas no se muestra nada. Va antes del bloque de descargas para que su botón se arme igual. */
(function () {
  var START = Date.parse("2026-11-09T03:00:00Z");
  var END = Date.parse("2027-01-01T02:59:59Z");
  var now = Date.now();
  if (now < START || now > END) return;

  var left = Math.floor((END - now) / 86400000);
  var leftText = left === 0 ? "¡Último día!" : left === 1 ? "Queda 1 día." : "Quedan " + left + " días.";
  document.querySelectorAll("[data-promo]").forEach(function (el) { el.hidden = false; });
  document.querySelectorAll("[data-promo-left]").forEach(function (el) { el.textContent = leftText; });

  var KEY = "walqo_promo_fin_anio_closed";
  try {
    if (localStorage.getItem(KEY) === "1") return;
  } catch (e) { /* sin almacenamiento: se muestra igual */ }

  var root = document.documentElement;
  var strip = document.createElement("div");
  strip.className = "promo-strip";
  strip.setAttribute("role", "region");
  strip.setAttribute("aria-label", "Promo Fin de Año");
  strip.innerHTML =
    '<p><b>Promo Fin de Año:</b> 30 días gratis con todo y el primer mes a mitad de precio. ' + leftText + '</p>' +
    '<a class="promo-strip__cta" data-download data-track="promo_fin_anio" href="/#inicio">Descargar</a>' +
    '<button type="button" class="promo-strip__close" aria-label="Cerrar aviso">&times;</button>';
  document.body.insertBefore(strip, document.body.firstChild);

  function fit() {
    root.style.setProperty("--promo-h", strip.offsetHeight + "px");
  }
  root.classList.add("has-promo");
  fit();
  window.addEventListener("resize", fit);

  strip.querySelector(".promo-strip__close").addEventListener("click", function () {
    strip.remove();
    root.classList.remove("has-promo");
    root.style.removeProperty("--promo-h");
    window.removeEventListener("resize", fit);
    try { localStorage.setItem(KEY, "1"); } catch (e) { /* nada */ }
  });
})();

/*
  Mapa de eventos (dataLayer, sin cargar Google Analytics):
  - cta_principal: clic en el botón principal «Probar WalQo»
  - probar_gratis: clic en «Descargar» de la barra
  - descargar: clic que inicia la descarga del instalador de Windows
  - instalacion: el mismo clic del instalador (la acción real disponible; no es una instalación ya terminada)
  - whatsapp: clic en un enlace de WhatsApp que no es la compra
  - visita_precios: al ver la sección #precios o al abrir /precios
  - inicio_compra: clic en «Comprar WalQo»
  - compra: reservado para un pago confirmado. No hay checkout en la web, así que no se dispara
  - registro: reservado para un alta de cuenta confirmada. No hay formulario de registro, así que no se dispara
  Cada evento incluye page_path y campaign (utm_* de la URL, o null).
*/
(function () {
  if (location.hash === "#vendedores" && !document.getElementById("vendedores")) {
    location.replace("/vendedores/" + location.search);
    return;
  }
  document.documentElement.classList.add("js");
  window.dataLayer = window.dataLayer || [];

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function campaign() {
    var q = new URLSearchParams(location.search);
    var keys = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];
    var utm = {};
    var any = false;
    keys.forEach(function (key) {
      var value = q.get(key);
      if (value) {
        utm[key] = value;
        any = true;
      }
    });
    return any ? utm : null;
  }

  function track(eventName) {
    window.dataLayer.push({
      event: eventName,
      page_path: location.pathname,
      campaign: campaign()
    });
  }

  var ADS_CONVERSIONS = {
    descarga: "AW-773768520/CNy7CKHkq54dEMiK-_AC",
    whatsapp: "AW-773768520/lpMlCKTkq54dEMiK-_AC"
  };

  function convert(kind) {
    var sendTo = ADS_CONVERSIONS[kind];
    if (sendTo && typeof window.gtag === "function") {
      window.gtag("event", "conversion", { send_to: sendTo });
    }
  }

  /* F1.1: Enviar evento a GA4 si está activo. No repite conversiones de Ads. */
  function ga4Event(eventName, params) {
    try {
      if (typeof window.gtag !== "function") return;
      var p = Object.assign({ page_path: location.pathname }, params || {});
      var utm = campaign();
      if (utm) {
        if (utm.utm_source) p.source = utm.utm_source;
        if (utm.utm_campaign) p.campaign = utm.utm_campaign;
        if (utm.utm_medium) p.medium = utm.utm_medium;
      }
      window.gtag("event", eventName, p);
    } catch (e) { /* silencioso */ }
  }

  var REPO = "Walphur/gestion-comercios";
  var RELEASES_LATEST_URL = "https://github.com/" + REPO + "/releases/latest";
  var RELEASE_CACHE_KEY = "walqo_latest_release_v1";
  var RELEASE_CACHE_TTL_MS = 30 * 60 * 1000;
  var btn = document.getElementById("dl-btn");
  var label = document.getElementById("dl-label");
  var meta = document.getElementById("dl-meta");
  var errEl = document.getElementById("dl-err");
  var downloads = document.querySelectorAll("[data-download]");

  function pickInstaller(assets) {
    if (!assets || !assets.length) return null;
    return (
      assets.find(function (a) { return /setup\.exe$/i.test(a.name) && /x64/i.test(a.name); }) ||
      assets.find(function (a) { return /setup\.exe$/i.test(a.name); }) ||
      assets.find(function (a) { return /\.exe$/i.test(a.name); })
    );
  }

  function formatSize(bytes) {
    if (!bytes) return "";
    var mb = bytes / (1024 * 1024);
    return mb >= 1 ? mb.toFixed(1) + " MB" : Math.round(bytes / 1024) + " KB";
  }

  function armDownloads(href, external) {
    downloads.forEach(function (el) {
      el.href = href;
      el.classList.remove("is-loading");
      el.removeAttribute("aria-busy");
      if (external) {
        el.target = "_blank";
        el.rel = "noopener";
        el.removeAttribute("download");
      } else {
        el.removeAttribute("target");
        el.setAttribute("download", "");
      }
    });
  }

  function readReleaseCache() {
    try {
      var raw = localStorage.getItem(RELEASE_CACHE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed.url !== "string" || !parsed.url) return null;
      var age = Date.now() - (Number(parsed.ts) || 0);
      return { fresh: age >= 0 && age < RELEASE_CACHE_TTL_MS, data: parsed };
    } catch (e) {
      return null;
    }
  }

  function writeReleaseCache(info) {
    try {
      localStorage.setItem(RELEASE_CACHE_KEY, JSON.stringify({
        url: info.url,
        tag: info.tag || "",
        size: info.size || 0,
        ts: Date.now()
      }));
    } catch (e) { /* modo privado / cuota */ }
  }

  function applyRelease(info) {
    armDownloads(info.url, !!info.external);
    if (meta) {
      var parts = [];
      if (info.tag) parts.push(info.tag);
      parts.push("Windows 64 bits");
      var size = formatSize(info.size);
      if (size) parts.push(size);
      meta.textContent = parts.join(" · ");
    }
    if (errEl) {
      errEl.textContent = "";
      errEl.hidden = true;
    }
  }

  function fetchReleaseFromApi() {
    return fetch("https://api.github.com/repos/" + REPO + "/releases/latest", {
      headers: { Accept: "application/vnd.github+json" }
    }).then(function (res) {
      if (!res.ok) throw new Error("api_" + res.status);
      return res.json();
    }).then(function (data) {
      var asset = pickInstaller(data.assets);
      if (!asset || !asset.browser_download_url) throw new Error("no_asset");
      return {
        url: asset.browser_download_url,
        tag: data.tag_name || "",
        size: asset.size || 0,
        external: false
      };
    });
  }

  function fetchReleaseFromRawConfig() {
    return fetch("https://raw.githubusercontent.com/" + REPO + "/main/src-tauri/tauri.conf.json")
      .then(function (res) {
        if (!res.ok) throw new Error("raw_" + res.status);
        return res.json();
      })
      .then(function (conf) {
        var ver = conf && typeof conf.version === "string" ? conf.version.trim() : "";
        if (!/^\d+\.\d+\.\d+/.test(ver)) throw new Error("bad_version");
        var product = conf && typeof conf.productName === "string" && conf.productName.trim()
          ? conf.productName.trim()
          : "WalQo";
        var file = encodeURIComponent(product) + "_" + encodeURIComponent(ver) + "_x64-setup.exe";
        return {
          url: "https://github.com/" + REPO + "/releases/latest/download/" + file,
          tag: "v" + ver,
          size: 0,
          external: false
        };
      });
  }

  if (downloads.length) {
    var cachedRelease = readReleaseCache();
    if (cachedRelease && cachedRelease.fresh) {
      applyRelease(cachedRelease.data);
    } else {
      fetchReleaseFromApi()
        .catch(function () { return fetchReleaseFromRawConfig(); })
        .then(function (info) {
          writeReleaseCache(info);
          applyRelease(info);
        })
        .catch(function () {
          if (cachedRelease && cachedRelease.data) {
            applyRelease(cachedRelease.data);
            return;
          }
          applyRelease({
            url: RELEASES_LATEST_URL,
            tag: "",
            size: 0,
            external: true
          });
        });
    }
  }

  document.addEventListener("click", function (event) {
    if (!event.target.closest) return;
    var wa = event.target.closest('a[href^="https://wa.me/"]');
    if (wa) convert("whatsapp");
    var el = event.target.closest("[data-track], [data-download], [data-whatsapp], [data-buy], [data-web-open]");
    if (!el) return;
    if (el.hasAttribute("data-download") && !wa) convert("descarga");
    if (el.hasAttribute("data-track")) track(el.getAttribute("data-track"));
    if (el.hasAttribute("data-download")) {
      track("descargar");
      track("instalacion");
      ga4Event("desktop_download_click");
    }
    if (el.hasAttribute("data-web-open")) ga4Event("web_open_click");
    if (el.hasAttribute("data-whatsapp")) {
      track("whatsapp");
      ga4Event("whatsapp_click");
    }
    if (el.hasAttribute("data-buy")) track("inicio_compra");
  });

  var pricesSeen = false;
  function seePrices() {
    if (pricesSeen) return;
    pricesSeen = true;
    track("visita_precios");
    ga4Event("pricing_view");
  }
  if (/\/precios\/?$/.test(location.pathname.replace(/\/index\.html$/, ""))) seePrices();
  var priceBlock = document.getElementById("precios");
  if (priceBlock && "IntersectionObserver" in window && !pricesSeen) {
    var priceObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) seePrices();
      });
    }, { threshold: 0.35 });
    priceObserver.observe(priceBlock);
  }

  var nav = document.getElementById("nav");
  var toggle = document.getElementById("nav-toggle");
  if (nav && toggle) {
    var toggleLabel = toggle.querySelector(".nav-toggle-label");
    var setMenu = function (open) {
      nav.classList.toggle("is-open", open);
      document.documentElement.classList.toggle("nav-open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      if (toggleLabel) toggleLabel.textContent = open ? "Cerrar" : "Menú";
    };
    toggle.addEventListener("click", function () {
      setMenu(!nav.classList.contains("is-open"));
    });
    nav.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () { setMenu(false); });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape" || !nav.classList.contains("is-open")) return;
      setMenu(false);
      toggle.focus();
    });
    document.addEventListener("click", function (e) {
      if (nav.classList.contains("is-open") && !nav.contains(e.target)) setMenu(false);
    });
    nav.addEventListener("focusout", function (e) {
      if (nav.classList.contains("is-open") && e.relatedTarget && !nav.contains(e.relatedTarget)) setMenu(false);
    });
    var wide = window.matchMedia("(min-width: 1025px)");
    var onWide = function () { if (wide.matches) setMenu(false); };
    if (wide.addEventListener) wide.addEventListener("change", onWide);
    else if (wide.addListener) wide.addListener(onWide);
  }

  /* Sección activa en el menú: el enlace de la sección que cruza la línea bajo el encabezado.
     Las secciones con data-nav cuentan como parte de otra (p. ej. caja y reportes, de Funciones). */
  var navLinks = nav ? Array.prototype.slice.call(nav.querySelectorAll('.nav-links > a[href^="#"]')) : [];
  if (navLinks.length) {
    var byKey = {};
    navLinks.forEach(function (a) { byKey[a.getAttribute("href").slice(1)] = a; });
    var spySections = Array.prototype.slice.call(document.querySelectorAll("main > section[id]"));
    var current = null;
    var spy = function () {
      var line = nav.getBoundingClientRect().bottom + Math.min(160, window.innerHeight * 0.25);
      var key = null;
      for (var i = 0; i < spySections.length; i++) {
        var r = spySections[i].getBoundingClientRect();
        if (r.top <= line && r.bottom > line) {
          key = spySections[i].getAttribute("data-nav") || spySections[i].id;
          break;
        }
      }
      var link = key && byKey[key] ? byKey[key] : null;
      if (link === current) return;
      if (current) {
        current.classList.remove("is-active");
        current.removeAttribute("aria-current");
      }
      if (link) {
        link.classList.add("is-active");
        link.setAttribute("aria-current", "location");
      }
      current = link;
    };
    var spyTick = false;
    window.addEventListener("scroll", function () {
      if (spyTick) return;
      spyTick = true;
      requestAnimationFrame(function () { spy(); spyTick = false; });
    }, { passive: true });
    window.addEventListener("resize", spy);
    spy();
  }

  /* Al entrar con #seccion desde otra página, la franja de la promo y las fuentes
     pueden mover el destino después del salto: se corrige una vez al cargar. */
  if (location.hash.length > 1) {
    var userMoved = false;
    var markMoved = function () { userMoved = true; };
    ["wheel", "touchstart", "keydown", "mousedown"].forEach(function (type) {
      window.addEventListener(type, markMoved, { once: true, passive: true });
    });
    window.addEventListener("load", function () {
      if (userMoved) return;
      var target = null;
      try { target = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (e) { /* hash raro */ }
      if (!target || !nav) return;
      var top = target.getBoundingClientRect().top;
      var headerBottom = nav.getBoundingClientRect().bottom;
      if (top < headerBottom || top > headerBottom + 48) target.scrollIntoView({ block: "start", behavior: "auto" });
    });
  }

  var visual = document.getElementById("hero-visual");
  var title = document.getElementById("hero-title");
  var aside = document.getElementById("hero-aside");
  var shift = document.getElementById("product-shift");
  var pin = document.querySelector(".hero-pin");

  if (nav) {
    var ticking = false;
    function onScroll() {
      nav.classList.toggle("is-scrolled", window.scrollY > 12);
      if (!title || !aside || !shift || !pin || reduce || window.innerWidth < 901) {
        if (title) title.style.transform = "";
        if (title) title.style.opacity = "";
        if (aside) aside.style.opacity = "";
        if (shift) shift.style.transform = "";
        return;
      }
      var max = pin.offsetHeight - window.innerHeight;
      if (max < 80) return;
      var p = Math.max(0, Math.min(1, window.scrollY / max));
      title.style.transform = "scale(" + (1 - p * 0.06) + ")";
      title.style.opacity = String(1 - p * 0.45);
      aside.style.opacity = String(1 - p * 0.7);
      shift.style.transform = "translate3d(0," + (p * 64) + "px,0)";
    }
    window.addEventListener("scroll", function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () { onScroll(); ticking = false; });
    }, { passive: true });
    onScroll();
  }

  if (visual && !reduce && window.matchMedia("(pointer: fine)").matches) {
    visual.addEventListener("pointermove", function (e) {
      var r = visual.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5;
      var y = (e.clientY - r.top) / r.height - 0.5;
      visual.style.setProperty("--mx", (x * -10).toFixed(2) + "deg");
      visual.style.setProperty("--my", (8 + y * 6).toFixed(2) + "deg");
    });
    visual.addEventListener("pointerleave", function () {
      visual.style.removeProperty("--mx");
      visual.style.removeProperty("--my");
    });
  }

  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("in");
        io.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    document.querySelectorAll(".reveal").forEach(function (el) { io.observe(el); });

    var shots = document.querySelectorAll(".sticky-shot");
    if (shots.length) {
      var so = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var id = entry.target.getAttribute("data-shot");
          shots.forEach(function (shot) {
            shot.classList.toggle("is-on", shot.getAttribute("data-shot") === id);
          });
        });
      }, { rootMargin: "-45% 0px -45% 0px", threshold: 0 });
      document.querySelectorAll(".step").forEach(function (step) { so.observe(step); });
    }
  } else {
    document.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("in"); });
  }

  var TUTORIALS = [
    { id: "instalacion", title: "Instalá el programa", description: "El instalador de Windows en la PC del comercio.", video: "/marketing/videos/instalacion.mp4" },
    { id: "sesion", title: "Iniciá sesión", description: "El primer ingreso y los usuarios del comercio.", video: "/marketing/videos/usuarios.mp4" },
    { id: "licencia", title: "Cargá la licencia", description: "La clave del plan, en esta computadora." },
    { id: "productos", title: "Cargá un producto", description: "Cómo se da de alta un producto.", video: "/marketing/videos/crear-producto.mp4", shot: "productos" },
    { id: "stock", title: "Stock", description: "Entradas, salidas y lo que falta.", shot: "stock" },
    { id: "ventas", title: "Hacé una venta", description: "Una venta en el mostrador.", video: "/marketing/videos/venta.mp4", shot: "pos" },
    { id: "caja", title: "Caja", description: "Abrir el turno y cerrarlo.", shot: "caja" },
    { id: "clientes", title: "Clientes", description: "La ficha y la cuenta corriente.", shot: "clientes" },
    { id: "facturacion", title: "Facturación", description: "La factura del día y la compra del proveedor.", shot: "facturas" },
    { id: "arca", title: "Conectá ARCA", description: "Factura electrónica en 5 pasos, con tu CUIT y Clave Fiscal.", video: "/marketing/videos/arca.mp4" },
    { id: "mercadopago", title: "Mercado Pago", description: "Cobrar con QR desde la venta.", shot: "mercadopago" },
    { id: "tiendanube", title: "Conectá Tienda Nube", description: "Vinculá la tienda para que el stock viaje solo.", video: "/marketing/videos/tiendanube.mp4" },
    { id: "reportes", title: "Reportes", description: "Leer el día sin exportar una planilla.", shot: "reportes" }
  ];

  var SHOTS = [
    { id: "pos", title: "Punto de venta", description: "Escaneás, sumás lo suelto por kilo y cobrás.", src: "/assets/shots/kiosco/app-caja.jpg", alt: "Caja de WalQo con una venta armada en un almacén" },
    { id: "cobrar", title: "Cobrar", description: "Efectivo, débito, QR o fiado, con el vuelto ya calculado.", src: "/assets/shots/kiosco/app-cobrar.jpg", alt: "Ventana de cobro de WalQo con medios de pago y vuelto" },
    { id: "stock", title: "Stock", description: "Lo que queda y lo que hay que reponer.", src: "/assets/shots/kiosco/app-stock.jpg", alt: "Pantalla de stock de WalQo con alertas" },
    { id: "fiado", title: "Clientes y fiado", description: "La cuenta de cada cliente, sin cuaderno.", src: "/assets/shots/kiosco/app-fiado.jpg", alt: "Clientes de WalQo con la deuda del fiado" },
    { id: "mesas", title: "Restaurantes", description: "Mesas, comandas y la cuenta de cada una.", src: "/assets/shots/gastronomia/app-mesas.jpg", alt: "Salón de un restaurante en WalQo con mesas libres y ocupadas" },
    { id: "gimnasio", title: "Gimnasios", description: "Recepción, check-in QR y membresías.", src: "/assets/shots/gimnasio/app-recepcion.jpg", alt: "Recepción de un gimnasio en WalQo con semáforo de acceso" },
    { id: "celulares", title: "Celulares", description: "Cada equipo con su IMEI y el dólar del día.", src: "/assets/shots/celulares/app-celulares.jpg", alt: "Pantalla de celulares de WalQo con buscador de IMEI" },
    { id: "taller", title: "Talleres", description: "Órdenes por patente, con su estado.", src: "/assets/shots/taller/app-ordenes.jpg", alt: "Órdenes de servicio de un taller en WalQo" },
    { id: "peluqueria", title: "Peluquerías", description: "La agenda del día y el cobro de cada turno.", src: "/assets/shots/peluqueria/app-agenda.jpg", alt: "Agenda de una peluquería en WalQo" },
    { id: "consultorio", title: "Consultorios", description: "Los turnos de hoy y a quién llamar.", src: "/assets/shots/clinica/app-inicio.jpg", alt: "Inicio de un consultorio en WalQo con los turnos del día" }
  ];

  var playSvg = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="6.2" stroke="currentColor" stroke-width="1.3"/><path d="M7 5.6v4.8l4-2.4-4-2.4z" fill="currentColor"/></svg>';

  function showTutorial(index) {
    var item = TUTORIALS[index];
    if (!item) return;
    var video = document.getElementById("studio-video");
    var frame = document.getElementById("studio-frame");
    var title = document.getElementById("studio-title");
    var desc = document.getElementById("studio-desc");
    var bar = document.getElementById("studio-bar");
    if (title) title.textContent = item.title;
    if (desc) desc.textContent = item.description;
    if (bar) bar.textContent = item.title;
    document.querySelectorAll(".play-item").forEach(function (btn, i) {
      var on = i === index;
      btn.classList.toggle("is-on", on);
      btn.setAttribute("aria-selected", on ? "true" : "false");
    });
    if (!video) return;
    if (item.video) {
      if (frame) frame.hidden = false;
      video.hidden = false;
      video.removeAttribute("poster");
      var source = video.querySelector("source");
      if (source && source.getAttribute("src") !== item.video) {
        video.pause();
        source.setAttribute("src", item.video);
        video.load();
      }
      video.onloadedmetadata = function () {
        if (!isFinite(video.duration)) return;
        var mins = Math.floor(video.duration / 60);
        var secs = Math.round(video.duration % 60);
        var label = mins + ":" + (secs < 10 ? "0" : "") + secs;
        var row = playlist && playlist.children[index];
        if (row) row.querySelector("small").textContent = label;
      };
    } else {
      video.pause();
      video.hidden = true;
      if (frame) frame.hidden = true;
    }
  }

  var playlist = document.getElementById("playlist");
  if (playlist) {
    TUTORIALS.forEach(function (item, index) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "play-item" + (item.video ? "" : " is-soon");
      btn.setAttribute("role", "option");
      btn.setAttribute("aria-selected", "false");
      btn.dataset.tutorial = item.id;
      btn.dataset.shot = item.shot || "";
      btn.innerHTML = playSvg + "<span><strong></strong><small></small></span>";
      btn.querySelector("strong").textContent = item.title;
      btn.querySelector("small").textContent = item.video ? "Disponible" : "Próximamente";
      btn.addEventListener("click", function () { showTutorial(index); });
      playlist.appendChild(btn);
    });
    var firstPlayable = 0;
    TUTORIALS.forEach(function (item, index) {
      if (item.video && !TUTORIALS[firstPlayable].video) firstPlayable = index;
    });
    showTutorial(firstPlayable);
  }

  var shotIndex = 0;
  var shotImg = document.getElementById("shot-img");
  var shotDots = document.getElementById("shot-dots");
  function showShot(index) {
    if (!SHOTS.length || !shotImg) return;
    shotIndex = (index + SHOTS.length) % SHOTS.length;
    var shot = SHOTS[shotIndex];
    var apply = function () {
      shotImg.src = shot.src;
      shotImg.alt = shot.alt;
      var title = document.getElementById("shot-title");
      var desc = document.getElementById("shot-desc");
      var bar = document.getElementById("shot-bar");
      if (title) title.textContent = shot.title;
      if (desc) desc.textContent = shot.description;
      if (bar) bar.textContent = shot.title;
      shotImg.classList.remove("is-out");
    };
    if (reduce) apply();
    else {
      shotImg.classList.add("is-out");
      window.setTimeout(apply, 160);
    }
    if (shotDots) {
      shotDots.querySelectorAll("button").forEach(function (dot, i) {
        dot.classList.toggle("is-on", i === shotIndex);
        dot.setAttribute("aria-selected", i === shotIndex ? "true" : "false");
      });
    }
  }
  if (shotDots && shotImg) {
    SHOTS.forEach(function (shot, i) {
      var dot = document.createElement("button");
      dot.type = "button";
      dot.setAttribute("role", "tab");
      dot.setAttribute("aria-label", shot.title);
      dot.className = i === 0 ? "is-on" : "";
      dot.addEventListener("click", function () { showShot(i); });
      shotDots.appendChild(dot);
    });
    document.querySelectorAll("[data-shot-dir]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        showShot(shotIndex + Number(btn.getAttribute("data-shot-dir")));
      });
    });
    var stage = document.querySelector(".shot-stage");
    var shotTimer = 0;
    function armShots() {
      window.clearInterval(shotTimer);
      if (reduce) return;
      shotTimer = window.setInterval(function () { showShot(shotIndex + 1); }, 4500);
    }
    function pauseShots() { window.clearInterval(shotTimer); }
    document.querySelectorAll("[data-shot-dir]").forEach(function (btn) {
      btn.addEventListener("click", armShots);
    });
    if (shotDots) shotDots.addEventListener("click", armShots);
    if (stage) {
      var startX = 0;
      stage.addEventListener("pointerdown", function (e) { startX = e.clientX; });
      stage.addEventListener("pointerup", function (e) {
        var dx = e.clientX - startX;
        if (Math.abs(dx) < 40) return;
        showShot(shotIndex + (dx < 0 ? 1 : -1));
        armShots();
      });
      stage.addEventListener("pointerenter", pauseShots);
      stage.addEventListener("pointerleave", armShots);
    }
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) pauseShots();
      else armShots();
    });
    armShots();
  }

  var RUBRO_COPY = {
    kiosco: { kicker: "Para kiosco", line: "Vendé rápido y controlá lo que falta.", points: ["Código de barras", "Vencimientos", "Caja del turno"] },
    farmacia: { kicker: "Para farmacia", line: "Lotes y vencimientos, en el mismo stock.", points: ["Lotes", "Vencimientos", "Código de barras"] },
    verduleria: { kicker: "Para verdulería", line: "Cobrá por kilo o por un monto.", points: ["Venta por peso", "Monto fijo", "Caja del turno"] },
    ferreteria: { kicker: "Para ferretería", line: "Unidad, metro o kilo, en la misma venta.", points: ["Código", "Metro y kilo", "Caja del turno"] },
    petshop: { kicker: "Para pet shop", line: "Alimento por kilo, con vencimiento.", points: ["Kilos", "Vencimientos", "Stock"] },
    ropa: { kicker: "Para indumentaria", line: "Cada talle y color, con su stock.", points: ["Talles", "Colores", "Stock"] },
    panaderia: { kicker: "Para panadería", line: "Vendé por unidad o por peso.", points: ["Venta rápida", "Por kilo", "Elaboración"] },
    gastronomia: { kicker: "Para gastronomía", line: "La carta en el mostrador, sin mesas.", points: ["Carta", "Ticket de cocina", "Propina"] },
    libreria: { kicker: "Para librería", line: "Código, categoría y stock por unidad.", points: ["Código de barras", "Categorías", "Stock"] },
    electronica: { kicker: "Para electrónica", line: "Color, capacidad y número de serie.", points: ["Variantes", "Número de serie", "Stock"] },
    general: { kicker: "Para cualquier rubro", line: "Unidad, kilo o un monto fijo.", points: ["Ventas", "Stock", "Caja del turno"] },
    supermercado: { kicker: "Para supermercado", line: "Catálogo grande y varias cajas.", points: ["Código de barras", "Por kilo", "Plan Pro"] },
    taller: { kicker: "Para taller", line: "Repuestos, presupuestos y órdenes.", points: ["Repuestos", "Presupuestos", "Plan Pro"] },
    estetica: { kicker: "Para estética", line: "Turnos y venta de productos.", points: ["Turnos", "Productos", "Plan Pro"] },
    clinica: { kicker: "Para clínica", line: "Turnos, pacientes y el cobro.", points: ["Turnos", "Pacientes", "Plan Pro"] }
  };

  function showRubro(btn) {
    var id = btn.getAttribute("data-rubro");
    var copy = RUBRO_COPY[id];
    document.querySelectorAll(".rubro").forEach(function (other) {
      var on = other === btn;
      other.classList.toggle("is-on", on);
      other.setAttribute("aria-pressed", on ? "true" : "false");
    });
    var section = document.getElementById("rubros");
    if (section) section.setAttribute("data-selected", id || "");
    if (!copy) return;
    var kicker = document.getElementById("rubro-kicker");
    var line = document.getElementById("rubro-line");
    var points = document.getElementById("rubro-points");
    var mark = document.getElementById("rubro-stage-mark");
    if (kicker) kicker.textContent = copy.kicker;
    if (line) line.textContent = copy.line;
    if (points) {
      points.innerHTML = "";
      copy.points.forEach(function (text) {
        var li = document.createElement("li");
        li.textContent = text;
        points.appendChild(li);
      });
    }
    if (mark) {
      var icon = btn.querySelector(".rubro-icon");
      mark.innerHTML = icon ? icon.innerHTML : "";
    }
  }

  document.querySelectorAll(".rubro").forEach(function (btn) {
    btn.addEventListener("click", function () {
      showRubro(btn);
      ga4Event("landing_rubro_view", { rubro: btn.getAttribute("data-rubro") || "" });
    });
  });
  var rubroOn = document.querySelector(".rubro.is-on");
  if (rubroOn) showRubro(rubroOn);

  var demoRoot = document.getElementById("demo");
  if (demoRoot) {
    var demoItems = [
      { id: "leche", name: "Leche 1 L", cat: "Lácteos", price: 1650, stock: 7 },
      { id: "yogur", name: "Yogur bebible", cat: "Lácteos", price: 980, stock: 11 },
      { id: "arroz", name: "Arroz 1 kg", cat: "Almacén", price: 1450, stock: 5 },
      { id: "fideos", name: "Fideos", cat: "Almacén", price: 890, stock: 16 },
      { id: "lavandina", name: "Lavandina 1 L", cat: "Limpieza", price: 1150, stock: 4 },
      { id: "esponja", name: "Esponja", cat: "Limpieza", price: 450, stock: 20 }
    ];
    var demoCat = "Todos";
    var demoQuery = "";
    var demoCart = {};
    var demoPay = "Efectivo";
    var money = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });
    var catsEl = document.getElementById("demo-cats");
    var productsEl = document.getElementById("demo-products");
    var linesEl = document.getElementById("demo-lines");
    var totalEl = document.getElementById("demo-total");
    var payBtn = document.getElementById("demo-pay");
    var modal = document.getElementById("demo-modal");
    var done = document.getElementById("demo-done");

    function demoTotal() {
      return demoItems.reduce(function (sum, item) {
        return sum + item.price * (demoCart[item.id] || 0);
      }, 0);
    }

    function renderDemo() {
      var cats = ["Todos"];
      demoItems.forEach(function (item) {
        if (cats.indexOf(item.cat) < 0) cats.push(item.cat);
      });
      catsEl.innerHTML = "";
      cats.forEach(function (cat) {
        var b = document.createElement("button");
        b.type = "button";
        b.textContent = cat;
        b.className = cat === demoCat ? "is-on" : "";
        b.addEventListener("click", function () { demoCat = cat; renderDemo(); });
        catsEl.appendChild(b);
      });
      productsEl.innerHTML = "";
      demoItems.filter(function (item) {
        if (demoCat !== "Todos" && item.cat !== demoCat) return false;
        return item.name.toLowerCase().indexOf(demoQuery) >= 0;
      }).forEach(function (item) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "demo-product";
        b.disabled = item.stock < 1;
        b.setAttribute("aria-label", "Agregar " + item.name);
        b.innerHTML = "<span class='demo-mark' aria-hidden='true'></span><span><b></b><small></small></span><span class='demo-add' aria-hidden='true'>+</span>";
        b.querySelector(".demo-mark").textContent = item.name.slice(0, 1);
        b.querySelector("b").textContent = item.name;
        b.querySelector("small").textContent = money.format(item.price) + " · Quedan " + item.stock;
        b.addEventListener("click", function () {
          if (item.stock < 1) return;
          demoCart[item.id] = (demoCart[item.id] || 0) + 1;
          item.stock -= 1;
          renderDemo();
        });
        productsEl.appendChild(b);
      });
      linesEl.innerHTML = "";
      demoItems.forEach(function (item) {
        var qty = demoCart[item.id] || 0;
        if (!qty) return;
        var li = document.createElement("li");
        var name = document.createElement("span");
        name.textContent = qty + " × " + item.name;
        var price = document.createElement("span");
        price.textContent = money.format(item.price * qty);
        li.appendChild(name);
        li.appendChild(price);
        linesEl.appendChild(li);
      });
      if (!linesEl.children.length) {
        var empty = document.createElement("li");
        empty.textContent = "El ticket está vacío.";
        linesEl.appendChild(empty);
      }
      var total = demoTotal();
      totalEl.textContent = money.format(total);
      payBtn.disabled = total <= 0;
    }

    document.getElementById("demo-q").addEventListener("input", function (e) {
      demoQuery = e.target.value.trim().toLowerCase();
      renderDemo();
    });
    payBtn.addEventListener("click", function () {
      document.getElementById("demo-due").textContent = money.format(demoTotal());
      document.getElementById("demo-confirm").textContent = "Cobrar " + money.format(demoTotal());
      modal.hidden = false;
    });
    document.getElementById("demo-close").addEventListener("click", function () { modal.hidden = true; });
    document.getElementById("demo-pays").addEventListener("click", function (e) {
      var btn = e.target.closest("button");
      if (!btn) return;
      demoPay = btn.getAttribute("data-pay");
      document.querySelectorAll("#demo-pays button").forEach(function (other) {
        other.classList.toggle("is-on", other === btn);
      });
    });
    document.getElementById("demo-confirm").addEventListener("click", function () {
      var lines = demoItems.filter(function (item) { return demoCart[item.id]; });
      var result = document.getElementById("demo-result");
      result.innerHTML = "";
      var paid = document.createElement("li");
      paid.textContent = "Medio: " + demoPay + ".";
      result.appendChild(paid);
      lines.forEach(function (item) {
        var li = document.createElement("li");
        li.textContent = "Stock de ejemplo: " + item.name + ", quedan " + item.stock + ".";
        result.appendChild(li);
      });
      document.getElementById("demo-done-total").textContent = money.format(demoTotal());
      modal.hidden = true;
      done.hidden = false;
    });
    document.getElementById("demo-again").addEventListener("click", function () {
      demoCart = {};
      done.hidden = true;
      renderDemo();
    });
    renderDemo();
  }
})();

(function () {
  var buttons = document.querySelectorAll("[data-billing]");
  if (!buttons.length) return;
  var WA = "https://wa.me/5492664580915?text=";
  var fmt = function (n) { return "$" + Math.round(n).toLocaleString("es-AR"); };
  var PERIODS = {
    1: { factor: 1 },
    3: { factor: 0.9, total: function (m) { return m * 3 * 0.9; }, note: "cada 3 meses", label: "con pago trimestral" },
    12: { factor: 10 / 12, total: function (m) { return m * 10; }, note: "por año", label: "con pago anual" }
  };
  function apply(period) {
    var p = PERIODS[period];
    buttons.forEach(function (btn) {
      var on = btn.getAttribute("data-billing") === String(period);
      btn.classList.toggle("is-on", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
    document.querySelectorAll(".plan [data-price]").forEach(function (el) {
      var monthly = Number(el.getAttribute("data-price"));
      var plan = el.closest(".plan");
      var note = plan.querySelector("[data-price-note]");
      var buy = plan.querySelector("a[data-buy]");
      if (buy && !buy.hasAttribute("data-href")) buy.setAttribute("data-href", buy.getAttribute("href"));
      el.innerHTML = fmt(monthly * p.factor) + " <span>/ mes</span>" + (p.total ? " <s>" + fmt(monthly) + "</s>" : "");
      if (note) {
        note.hidden = !p.total;
        note.innerHTML = p.total ? "Pagás <strong>" + fmt(p.total(monthly)) + "</strong> " + p.note : "";
      }
      if (buy) {
        buy.setAttribute("href", p.total
          ? WA + encodeURIComponent("Hola! Quiero " + el.getAttribute("data-plan") + " " + p.label + " (" + fmt(p.total(monthly)) + ")")
          : buy.getAttribute("data-href"));
      }
    });
  }
  buttons.forEach(function (btn) {
    btn.addEventListener("click", function () { apply(Number(btn.getAttribute("data-billing"))); });
  });
})();

/* Pantallas del inicio: pestañas con flechas del teclado (patrón tablist de ARIA). */
(function () {
  var root = document.querySelector("[data-showcase]");
  if (!root) return;
  var tabs = Array.prototype.slice.call(root.querySelectorAll('[role="tab"]'));
  var shots = root.querySelectorAll(".showcase-screens img");
  var panel = root.querySelector('[role="tabpanel"]');
  var title = root.querySelector("[data-screen-title]");

  function select(index, focus) {
    tabs.forEach(function (tab, i) {
      var on = i === index;
      tab.setAttribute("aria-selected", on ? "true" : "false");
      tab.tabIndex = on ? 0 : -1;
      if (on && focus) tab.focus();
    });
    shots.forEach(function (img, i) { img.classList.toggle("is-on", i === index); });
    if (panel) panel.setAttribute("aria-labelledby", tabs[index].id);
    if (title && shots[index]) title.textContent = shots[index].getAttribute("data-title") || "";
  }

  tabs.forEach(function (tab, i) {
    tab.addEventListener("click", function () { select(i, false); });
    tab.addEventListener("keydown", function (e) {
      var next = null;
      if (e.key === "ArrowDown" || e.key === "ArrowRight") next = (i + 1) % tabs.length;
      else if (e.key === "ArrowUp" || e.key === "ArrowLeft") next = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === "Home") next = 0;
      else if (e.key === "End") next = tabs.length - 1;
      if (next === null) return;
      e.preventDefault();
      select(next, true);
    });
  });
})();

/* Comparación de planes: en pantallas chicas se ve un plan por vez. */
(function () {
  var table = document.getElementById("compare-table");
  var buttons = document.querySelectorAll("[data-compare]");
  if (!table || !buttons.length) return;
  buttons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var plan = btn.getAttribute("data-compare");
      table.setAttribute("data-show", plan);
      buttons.forEach(function (other) {
        var on = other === btn;
        other.classList.toggle("is-on", on);
        other.setAttribute("aria-pressed", on ? "true" : "false");
      });
    });
  });
})();

/* Reseñas de clientes: marquee + tarjetas (home y /resenas/) */
(function () {
  var API = "https://gestion-comercios-license.walphur.workers.dev";
  var grid = document.querySelector("[data-reviews-grid]");
  var marqueeBar = document.getElementById("client-marquee-bar");
  var marqueeTrack = document.querySelector("[data-marquee-track]");
  var emptyEl = document.querySelector("[data-reviews-empty]");
  var loadingEl = document.querySelector("[data-reviews-loading]");
  var actionsEl = document.querySelector("[data-reviews-actions]");
  var summaryEl = document.querySelector("[data-reviews-summary]");
  var countEl = document.querySelector("[data-reviews-count]");
  var jumpEl = document.querySelector("[data-reviews-jump]");
  if (!grid && !marqueeTrack) return;

  var STAR =
    '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l3.1 6.9 7.5.7-5.7 4.9 1.7 7.3L12 18.8 5.4 21.8l1.7-7.3L1.4 9.6l7.5-.7z"/></svg>';
  var PLAY =
    '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>';

  function esc(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function initials(name) {
    var parts = String(name || "W").trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return parts[0].slice(0, 2).toUpperCase();
  }

  function stars(n) {
    var html = '<span class="review-stars" role="img" aria-label="' + n + ' de 5 estrellas">';
    var i;
    for (i = 1; i <= 5; i += 1) {
      html += '<span style="opacity:' + (i <= n ? "1" : "0.22") + '">' + STAR + "</span>";
    }
    return html + "</span>";
  }

  function openLightbox(url, type) {
    var box = document.getElementById("review-lightbox");
    if (!box) {
      box = document.createElement("div");
      box.id = "review-lightbox";
      box.className = "review-lightbox";
      box.hidden = true;
      box.innerHTML =
        '<button type="button" class="review-lightbox__close" aria-label="Cerrar">&times;</button><div class="review-lightbox__inner"></div>';
      document.body.appendChild(box);
      function close() {
        box.hidden = true;
        box.querySelector(".review-lightbox__inner").innerHTML = "";
      }
      box.querySelector(".review-lightbox__close").addEventListener("click", close);
      box.addEventListener("click", function (e) {
        if (e.target === box) close();
      });
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && !box.hidden) close();
      });
    }
    var inner = box.querySelector(".review-lightbox__inner");
    inner.innerHTML =
      type === "video"
        ? '<video src="' + esc(url) + '" controls autoplay playsinline></video>'
        : '<img src="' + esc(url) + '" alt="" />';
    box.hidden = false;
  }

  var preparedLogos = {};

  function colorDist2(data, i, r, g, b) {
    var dr = data[i] - r;
    var dg = data[i + 1] - g;
    var db = data[i + 2] - b;
    return dr * dr + dg * dg + db * db;
  }

  function loadLogoBitmap(url) {
    return fetch(url, { mode: "cors", credentials: "omit" })
      .then(function (res) {
        if (!res.ok) throw new Error("logo");
        return res.blob();
      })
      .then(function (blob) {
        var obj = URL.createObjectURL(blob);
        return new Promise(function (resolve, reject) {
          var im = new Image();
          im.onload = function () {
            URL.revokeObjectURL(obj);
            resolve(im);
          };
          im.onerror = function () {
            URL.revokeObjectURL(obj);
            reject(new Error("logo"));
          };
          im.src = obj;
        });
      });
  }

  function knockOutLogoBackground(data, w, h) {
    var n = w * h;
    var seen = new Uint8Array(n);
    var stack = [];
    var tol2 = 38 * 38;
    var edgeMax = 18;
    var x;
    var y;
    var p;
    var i;

    function lumAt(px, py) {
      var li = (py * w + px) * 4;
      return 0.2126 * data[li] + 0.7152 * data[li + 1] + 0.0722 * data[li + 2];
    }

    function edgeAt(px, py) {
      var l = lumAt(px, py);
      var e = 0;
      if (px + 1 < w) e = Math.max(e, Math.abs(l - lumAt(px + 1, py)));
      if (py + 1 < h) e = Math.max(e, Math.abs(l - lumAt(px, py + 1)));
      return e;
    }

    function pushIf(nx, ny, from) {
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) return;
      var id = ny * w + nx;
      if (seen[id]) return;
      var ni = id * 4;
      if (data[ni + 3] < 18) {
        seen[id] = 1;
        stack.push(id);
        return;
      }
      if (edgeAt(nx, ny) > edgeMax) return;
      if (colorDist2(data, ni, data[from], data[from + 1], data[from + 2]) > tol2) return;
      seen[id] = 1;
      stack.push(id);
    }

    for (x = 0; x < w; x += 1) {
      stack.push(x, (h - 1) * w + x);
      seen[x] = 1;
      seen[(h - 1) * w + x] = 1;
    }
    for (y = 1; y < h - 1; y += 1) {
      stack.push(y * w, y * w + (w - 1));
      seen[y * w] = 1;
      seen[y * w + (w - 1)] = 1;
    }

    while (stack.length) {
      p = stack.pop();
      i = p * 4;
      data[i + 3] = 0;
      x = p % w;
      y = (p / w) | 0;
      pushIf(x + 1, y, i);
      pushIf(x - 1, y, i);
      pushIf(x, y + 1, i);
      pushIf(x, y - 1, i);
    }

    var opaque = 0;
    var buckets = {};
    var bestKey = "";
    var bestCount = 0;
    for (p = 0; p < n; p += 1) {
      i = p * 4;
      if (data[i + 3] < 18) continue;
      opaque += 1;
      var key = (data[i] >> 4) + "," + (data[i + 1] >> 4) + "," + (data[i + 2] >> 4);
      var count = (buckets[key] || 0) + 1;
      buckets[key] = count;
      if (count > bestCount) {
        bestCount = count;
        bestKey = key;
      }
    }
    if (!opaque) return 0;

    if (opaque / n > 0.42 && bestCount / opaque > 0.4) {
      var parts = bestKey.split(",");
      var br = (Number(parts[0]) << 4) + 8;
      var bg = (Number(parts[1]) << 4) + 8;
      var bb = (Number(parts[2]) << 4) + 8;
      var fillTol2 = 52 * 52;
      var lum = 0.2126 * br + 0.7152 * bg + 0.0722 * bb;
      var maxc = Math.max(br, bg, bb);
      var minc = Math.min(br, bg, bb);
      var flatFill = lum < 48 || lum > 210 || maxc - minc < 28;
      if (flatFill || bestCount / opaque > 0.5) {
        opaque = 0;
        for (p = 0; p < n; p += 1) {
          i = p * 4;
          if (data[i + 3] < 18) continue;
          if (colorDist2(data, i, br, bg, bb) <= fillTol2) {
            data[i + 3] = 0;
          } else {
            opaque += 1;
          }
        }
      }
    }
    return opaque;
  }

  function dropSparseFrames(data, w, h) {
    var n = w * h;
    var label = new Int32Array(n);
    var drop = {};
    var id = 0;
    var p;
    var q;
    var x;
    var y;
    var i;
    var kept = 0;
    for (p = 0; p < n; p += 1) {
      if (label[p] || data[p * 4 + 3] < 18) continue;
      id += 1;
      var stack = [p];
      label[p] = id;
      var count = 0;
      var minX = w;
      var minY = h;
      var maxX = 0;
      var maxY = 0;
      while (stack.length) {
        q = stack.pop();
        count += 1;
        x = q % w;
        y = (q / w) | 0;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
        if (x + 1 < w && !label[q + 1] && data[(q + 1) * 4 + 3] >= 18) {
          label[q + 1] = id;
          stack.push(q + 1);
        }
        if (x > 0 && !label[q - 1] && data[(q - 1) * 4 + 3] >= 18) {
          label[q - 1] = id;
          stack.push(q - 1);
        }
        if (y + 1 < h && !label[q + w] && data[(q + w) * 4 + 3] >= 18) {
          label[q + w] = id;
          stack.push(q + w);
        }
        if (y > 0 && !label[q - w] && data[(q - w) * 4 + 3] >= 18) {
          label[q - w] = id;
          stack.push(q - w);
        }
      }
      var bw = maxX - minX + 1;
      var bh = maxY - minY + 1;
      var touches =
        minX <= w * 0.08 &&
        minY <= h * 0.08 &&
        maxX >= w * 0.92 &&
        maxY >= h * 0.92;
      if (touches && count / (bw * bh) < 0.14) drop[id] = 1;
    }
    for (p = 0; p < n; p += 1) {
      i = p * 4;
      if (data[i + 3] < 18) continue;
      if (drop[label[p]]) data[i + 3] = 0;
      else kept += 1;
    }
    return kept;
  }

  function exportTrimmedLogo(srcCanvas, white) {
    var ctx = srcCanvas.getContext("2d");
    var w = srcCanvas.width;
    var h = srcCanvas.height;
    var image = ctx.getImageData(0, 0, w, h);
    var data = image.data;
    var minX = w;
    var minY = h;
    var maxX = -1;
    var maxY = -1;
    var x;
    var y;
    var i;
    for (y = 0; y < h; y += 1) {
      for (x = 0; x < w; x += 1) {
        i = (y * w + x) * 4;
        if (data[i + 3] < 18) continue;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
    if (maxX < minX) return "";
    var pad = 4;
    minX = Math.max(0, minX - pad);
    minY = Math.max(0, minY - pad);
    maxX = Math.min(w - 1, maxX + pad);
    maxY = Math.min(h - 1, maxY + pad);
    var tw = maxX - minX + 1;
    var th = maxY - minY + 1;
    var out = document.createElement("canvas");
    out.width = tw;
    out.height = th;
    var octx = out.getContext("2d");
    var cropped = ctx.getImageData(minX, minY, tw, th);
    if (white) {
      var d = cropped.data;
      for (i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 18) {
          d[i + 3] = 0;
          continue;
        }
        d[i] = 255;
        d[i + 1] = 255;
        d[i + 2] = 255;
      }
    }
    octx.putImageData(cropped, 0, 0);
    return out.toDataURL("image/png");
  }

  function cutoutLogoPair(img) {
    var maxSide = 480;
    var scale = Math.min(1, maxSide / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height));
    var w = Math.max(1, Math.round((img.naturalWidth || img.width) * scale));
    var h = Math.max(1, Math.round((img.naturalHeight || img.height) * scale));
    var canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    var ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, w, h);
    var image = ctx.getImageData(0, 0, w, h);
    var kept = knockOutLogoBackground(image.data, w, h);
    if (kept) kept = dropSparseFrames(image.data, w, h);
    if (kept < w * h * 0.015) return null;
    ctx.putImageData(image, 0, 0);
    var color = exportTrimmedLogo(canvas, false);
    var white = exportTrimmedLogo(canvas, true);
    if (!color || !white) return null;
    return { color: color, white: white };
  }

  function prepareLogoPair(url) {
    if (!url) return Promise.resolve(null);
    if (preparedLogos[url]) return Promise.resolve(preparedLogos[url]);
    return loadLogoBitmap(url)
      .then(function (img) {
        var pair = cutoutLogoPair(img);
        if (pair) preparedLogos[url] = pair;
        return pair;
      })
      .catch(function () {
        return null;
      });
  }

  function paintMarqueeLogos(root) {
    if (!root) return Promise.resolve();
    var imgs = root.querySelectorAll(".client-marquee__logo[data-logo-original]");
    var jobs = [];
    imgs.forEach(function (img) {
      var uploadedWhite = img.getAttribute("data-logo-white") || "";
      var orig = img.getAttribute("data-logo-original") || "";
      if (uploadedWhite || !orig) {
        img.classList.remove("is-preparing");
        return;
      }
      jobs.push(
        prepareLogoPair(orig).then(function (pair) {
          if (!pair) {
            img.classList.remove("is-preparing");
            img.classList.add("client-marquee__logo--bar");
            img.src = orig;
            return;
          }
          img.setAttribute("data-logo-color", pair.color);
          img.setAttribute("data-logo-white", pair.white);
          img.src = pair.white;
          img.classList.remove("is-preparing");
          img.classList.add("client-marquee__logo--bar");
        })
      );
    });
    return Promise.all(jobs);
  }

  function bindMarqueeLogoHover(root) {
    if (!root) return;
    root.querySelectorAll(".client-marquee__logo[data-logo-original]").forEach(function (img) {
      var item = img.closest(".client-marquee__item");
      if (!item || item.getAttribute("data-logo-hover") === "1") return;
      item.setAttribute("data-logo-hover", "1");
      function colorSrc() {
        return img.getAttribute("data-logo-color") || img.getAttribute("data-logo-original") || "";
      }
      function barSrc() {
        return img.getAttribute("data-logo-white") || colorSrc();
      }
      function toColor() {
        var src = colorSrc();
        if (src) img.setAttribute("src", src);
      }
      function toBar() {
        var src = barSrc();
        if (src) img.setAttribute("src", src);
      }
      item.addEventListener("mouseenter", toColor);
      item.addEventListener("mouseleave", toBar);
      item.addEventListener("focusin", toColor);
      item.addEventListener("focusout", toBar);
    });
  }

  function buildMarqueeItem(r) {
    var href = r.website_url || r.instagram_url || "";
    var orig = r.logo_original_url || r.logo_url || "";
    var white = r.logo_white_url || "";
    var inner;
    if (orig || white) {
      var src = white || orig;
      inner =
        '<img class="client-marquee__logo' +
        (white ? " client-marquee__logo--bar" : " is-preparing") +
        '" src="' +
        esc(src) +
        '" data-logo-original="' +
        esc(orig) +
        '" data-logo-white="' +
        esc(white) +
        '" alt="' +
        esc(r.business_name) +
        '" width="160" height="72" loading="lazy" decoding="async" />';
    } else {
      inner = '<span class="client-marquee__item--text">' + esc(r.business_name) + "</span>";
    }
    if (href) {
      return (
        '<a class="client-marquee__item" href="' +
        esc(href) +
        '" target="_blank" rel="noopener noreferrer" title="Visitar ' +
        esc(r.business_name) +
        '">' +
        inner +
        "</a>"
      );
    }
    return '<div class="client-marquee__item" title="' + esc(r.business_name) + '">' + inner + "</div>";
  }

  function externalLink(url, label) {
    return (
      '<a href="' +
      esc(url) +
      '" target="_blank" rel="noopener noreferrer">' +
      esc(label) +
      " ↗</a>"
    );
  }

  function buildCard(r) {
    var sub = [r.rubro_label, r.city].filter(Boolean).join(" · ");
    var links = "";
    if (r.instagram_url) links += externalLink(r.instagram_url, "Instagram");
    if (r.website_url) {
      if (links) links += " ";
      links += externalLink(r.website_url, "Sitio web");
    }
    var gallery = "";
    if (r.media && r.media.length) {
      gallery = '<div class="review-gallery">';
      r.media.forEach(function (m) {
        var safeUrl = esc(m.url);
        var type = m.type === "video" ? "video" : "image";
        var label = type === "video" ? "Ver video" : "Ver foto";
        if (type === "video") {
          gallery +=
            '<button type="button" data-review-media data-type="video" data-url="' +
            safeUrl +
            '" aria-label="' +
            label +
            '"><video src="' +
            safeUrl +
            '" muted playsinline preload="metadata"></video><span class="review-gallery__play" aria-hidden="true">' +
            PLAY +
            "</span></button>";
        } else {
          gallery +=
            '<button type="button" data-review-media data-type="image" data-url="' +
            safeUrl +
            '" aria-label="' +
            label +
            '"><img src="' +
            safeUrl +
            '" alt="" loading="lazy" decoding="async" /></button>';
        }
      });
      gallery += "</div>";
    }
    var cardLogo = r.logo_original_url || r.logo_url;
    var mediaHead = cardLogo
      ? '<img class="review-card__logo" src="' +
        esc(cardLogo) +
        '" alt="' +
        esc(r.business_name) +
        '" width="52" height="52" loading="lazy" />'
      : '<div class="review-card__avatar" aria-hidden="true">' + esc(initials(r.business_name)) + "</div>";

    return (
      '<article class="review-card">' +
      '<div class="review-card__head">' +
      mediaHead +
      '<div class="review-card__meta">' +
      '<h3 class="review-card__name">' +
      esc(r.business_name) +
      "</h3>" +
      (sub ? '<p class="review-card__sub">' + esc(sub) + "</p>" : "") +
      stars(r.rating) +
      "</div></div>" +
      '<p class="review-card__body">' +
      esc(r.body) +
      "</p>" +
      gallery +
      (links ? '<div class="review-card__links">' + links + "</div>" : "") +
      "</article>"
    );
  }

  function renderMarquee(reviews) {
    if (!marqueeTrack || !marqueeBar || !reviews.length) return;
    // Un solo logo por comercio (sin repetir). Si no entran todos en pantalla, se anima en bucle.
    var seen = {};
    var unique = reviews.filter(function (r) {
      var key = (r.business_name || "").trim().toLowerCase();
      if (seen[key]) return false;
      seen[key] = true;
      return true;
    });
    var one = unique.map(buildMarqueeItem).join("");
    var marquee = document.querySelector("[data-client-marquee]");
    marqueeTrack.innerHTML = one;
    marqueeBar.hidden = false;
    if (marquee) marquee.setAttribute("aria-hidden", "false");

    function layout() {
      var avail = marquee ? marquee.clientWidth : window.innerWidth;
      marqueeTrack.classList.remove("is-static");
      marqueeTrack.style.width = "";
      if (marquee) marquee.classList.remove("is-static");
      marqueeTrack.innerHTML = one;
      return paintMarqueeLogos(marqueeTrack).then(function () {
        var setWidth = marqueeTrack.scrollWidth;
        if (setWidth <= avail) {
          marqueeTrack.classList.add("is-static");
          if (marquee) marquee.classList.add("is-static");
          bindMarqueeLogoHover(marqueeTrack);
          return;
        }
        marqueeTrack.innerHTML = one + one;
        return paintMarqueeLogos(marqueeTrack).then(function () {
          bindMarqueeLogoHover(marqueeTrack);
        });
      });
    }

    var imgs = marqueeTrack.querySelectorAll("img");
    var pending = imgs.length;
    var done = false;
    function finish() {
      if (done) return;
      done = true;
      layout();
    }
    if (!pending) finish();
    imgs.forEach(function (img) {
      if (img.complete) {
        pending -= 1;
      } else {
        img.addEventListener("load", function () {
          pending -= 1;
          if (pending <= 0) finish();
        });
        img.addEventListener("error", function () {
          pending -= 1;
          if (pending <= 0) finish();
        });
      }
    });
    if (pending <= 0) finish();
    setTimeout(finish, 2500);
    var resizeT;
    window.addEventListener("resize", function () {
      clearTimeout(resizeT);
      resizeT = setTimeout(layout, 200);
    });

    if (marquee) {
      marquee.addEventListener("mouseenter", function () {
        marqueeTrack.classList.add("is-paused");
      });
      marquee.addEventListener("mouseleave", function () {
        marqueeTrack.classList.remove("is-paused");
      });
    }
  }

  function showEmpty() {
    if (loadingEl) loadingEl.hidden = true;
    if (grid) grid.hidden = true;
    if (emptyEl) emptyEl.hidden = false;
    if (actionsEl) actionsEl.hidden = true;
    if (countEl) countEl.textContent = "";
  }

  if (grid) {
    grid.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-review-media]");
      if (!btn) return;
      openLightbox(btn.getAttribute("data-url") || "", btn.getAttribute("data-type") || "image");
    });
  }

  fetch(API + "/v1/client-reviews/public")
    .then(function (res) {
      return res.json();
    })
    .then(function (data) {
      if (loadingEl) loadingEl.hidden = true;
      var list = data && data.ok && Array.isArray(data.reviews) ? data.reviews : [];
      if (!list.length) {
        showEmpty();
        return;
      }
      renderMarquee(list);
      if (summaryEl) {
        var total = list.reduce(function (acc, r) {
          return acc + (Number(r.rating) || 0);
        }, 0);
        var avg = (total / list.length).toFixed(1).replace(".", ",");
        summaryEl.innerHTML =
          '<span class="star-dot" aria-hidden="true">★</span> ' +
          esc(avg) +
          " · " +
          list.length +
          (list.length === 1 ? " comercio verificado" : " comercios verificados");
        summaryEl.hidden = false;
      }
      if (jumpEl) jumpEl.hidden = false;
      if (countEl) {
        countEl.textContent = list.length + (list.length === 1 ? " reseña publicada" : " reseñas publicadas");
      }
      if (grid) {
        var limit = Number(grid.getAttribute("data-reviews-limit") || 0);
        var visible = limit > 0 ? list.slice(0, limit) : list;
        grid.innerHTML = visible.map(buildCard).join("");
        grid.hidden = false;
      }
      if (emptyEl) emptyEl.hidden = true;
      if (actionsEl) actionsEl.hidden = false;
    })
    .catch(function () {
      showEmpty();
    });
})();

/* Formulario público de reseñas (/resenas/) */
(function () {
  var form = document.getElementById("review-submit-form");
  if (!form) return;
  var API = "https://gestion-comercios-license.walphur.workers.dev";
  var LABELS = ["", "Malo", "Regular", "Bueno", "Muy bueno", "Excelente"];
  var rating = 0;
  var starBtns = form.querySelectorAll("[data-star]");
  var ratingInput = form.querySelector("#review-rating");
  var ratingText = document.getElementById("rating-text");
  var errEl = form.querySelector("#review-form-err");
  var okEl = document.getElementById("review-form-success");
  var logoInput = document.getElementById("logo");
  var logoPreview = document.getElementById("logo-preview");
  var mediaInput = document.getElementById("media");
  var mediaPreview = document.getElementById("media-preview");

  function paintStars(hoverVal) {
    var active = hoverVal || rating;
    starBtns.forEach(function (b) {
      var n = Number(b.getAttribute("data-star"));
      b.classList.toggle("is-on", !hoverVal && n <= rating);
      b.classList.toggle("is-hover", !!hoverVal && n <= hoverVal);
    });
    if (ratingText) {
      ratingText.textContent = active ? active + " de 5 · " + LABELS[active] : "Elegí de 1 a 5 estrellas";
    }
  }

  starBtns.forEach(function (btn) {
    btn.addEventListener("mouseenter", function () {
      paintStars(Number(btn.getAttribute("data-star")));
    });
    btn.addEventListener("mouseleave", function () {
      paintStars(0);
    });
    btn.addEventListener("click", function () {
      rating = Number(btn.getAttribute("data-star"));
      if (ratingInput) ratingInput.value = String(rating);
      paintStars(0);
    });
  });

  var rubroSelect = form.querySelector("#rubro_id");
  if (rubroSelect) {
    rubroSelect.addEventListener("change", function () {
      var opt = rubroSelect.options[rubroSelect.selectedIndex];
      var labelEl = form.querySelector("#rubro_label");
      if (labelEl) labelEl.value = opt && opt.dataset.label ? opt.dataset.label : "";
    });
  }

  if (logoInput && logoPreview) {
    logoInput.addEventListener("change", function () {
      var file = logoInput.files && logoInput.files[0];
      logoPreview.innerHTML = "";
      if (!file) {
        logoPreview.hidden = true;
        return;
      }
      var url = URL.createObjectURL(file);
      var thumb = document.createElement("div");
      thumb.className = "file-preview__thumb";
      var img = document.createElement("img");
      img.src = url;
      img.alt = "Vista previa del logo";
      thumb.appendChild(img);
      var meta = document.createElement("span");
      meta.className = "file-preview__meta";
      meta.textContent = file.name;
      var clear = document.createElement("button");
      clear.type = "button";
      clear.className = "file-preview__clear";
      clear.textContent = "Quitar";
      clear.addEventListener("click", function () {
        logoInput.value = "";
        URL.revokeObjectURL(url);
        logoPreview.innerHTML = "";
        logoPreview.hidden = true;
      });
      logoPreview.appendChild(thumb);
      logoPreview.appendChild(meta);
      logoPreview.appendChild(clear);
      logoPreview.hidden = false;
    });
  }

  if (mediaInput && mediaPreview) {
    mediaInput.addEventListener("change", function () {
      var files = Array.prototype.slice.call(mediaInput.files || []);
      mediaPreview.innerHTML = "";
      if (!files.length) {
        mediaPreview.hidden = true;
        return;
      }
      files.slice(0, 6).forEach(function (file) {
        var url = URL.createObjectURL(file);
        var thumb = document.createElement("div");
        thumb.className = "file-preview__thumb";
        if ((file.type || "").indexOf("video/") === 0) {
          var v = document.createElement("video");
          v.src = url;
          v.muted = true;
          v.playsInline = true;
          thumb.appendChild(v);
          var badge = document.createElement("span");
          badge.className = "file-preview__badge";
          badge.textContent = "Video";
          thumb.appendChild(badge);
        } else {
          var img = document.createElement("img");
          img.src = url;
          img.alt = file.name;
          thumb.appendChild(img);
        }
        mediaPreview.appendChild(thumb);
      });
      var clear = document.createElement("button");
      clear.type = "button";
      clear.className = "file-preview__clear";
      clear.textContent = "Quitar todos (" + Math.min(files.length, 6) + "/6)";
      clear.addEventListener("click", function () {
        mediaInput.value = "";
        mediaPreview.innerHTML = "";
        mediaPreview.hidden = true;
      });
      mediaPreview.appendChild(clear);
      mediaPreview.hidden = false;
    });
  }

  function showErr(msg) {
    if (!errEl) return;
    errEl.textContent = msg;
    errEl.hidden = false;
    errEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (errEl) errEl.hidden = true;
    var nameVal = (form.querySelector("#business_name").value || "").trim();
    var bodyVal = (form.querySelector("#body").value || "").trim();
    if (!nameVal) return showErr("Indicá el nombre de tu comercio.");
    if (!rating || rating < 1) return showErr("Elegí una calificación de 1 a 5 estrellas.");
    if (bodyVal.length < 20) return showErr("Contanos un poquito más (mínimo 20 caracteres).");

    var submitBtn = form.querySelector('[type="submit"]');
    var origText = submitBtn ? submitBtn.textContent : "";
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.setAttribute("aria-busy", "true");
      submitBtn.textContent = "Enviando reseña…";
    }
    if (rubroSelect && rubroSelect.selectedIndex > 0) {
      var opt = rubroSelect.options[rubroSelect.selectedIndex];
      var labelEl = form.querySelector("#rubro_label");
      if (labelEl && opt.dataset.label) labelEl.value = opt.dataset.label;
    }
    var fd = new FormData(form);
    fd.set("rating", String(rating));
    fetch(API + "/v1/client-reviews/submit", { method: "POST", body: fd })
      .then(function (res) {
        return res.json().then(function (body) {
          return { ok: res.ok, body: body };
        });
      })
      .then(function (result) {
        if (!result.ok || !result.body || !result.body.ok) {
          throw new Error((result.body && result.body.message) || "No se pudo enviar. Probá de nuevo.");
        }
        form.hidden = true;
        if (okEl) {
          okEl.innerHTML =
            "<h3>¡Gracias por compartir tu experiencia!</h3><p>Recibimos tu reseña correctamente. La revisamos y enseguida la publicamos en <strong>walqo.pro</strong>.</p>";
          okEl.hidden = false;
          okEl.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      })
      .catch(function (err) {
        showErr(err.message || "Error al enviar. Probá de nuevo.");
      })
      .finally(function () {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.removeAttribute("aria-busy");
          submitBtn.textContent = origText;
        }
      });
  });
})();
