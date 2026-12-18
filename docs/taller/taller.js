(() => {
  const params = new URLSearchParams(window.location.search);
  const apiOverride = params.get("api");
  const API = (
    apiOverride ||
    window.WALQO_LICENSE_API_URL ||
    "https://gestion-comercios-license.walphur.workers.dev"
  ).replace(/\/$/, "");

  const slug = (params.get("t") || params.get("slug") || "").trim().toLowerCase();
  const paramPlate = (params.get("p") || params.get("patente") || "").trim();
  const paramCode = (params.get("k") || params.get("codigo") || "").trim();

  const viewLoading = document.getElementById("view-loading");
  const viewSearch = document.getElementById("view-search");
  const viewResults = document.getElementById("view-results");
  const bizName = document.getElementById("biz-name");
  const bizLogo = document.getElementById("biz-logo");
  const syncMeta = document.getElementById("sync-meta");
  const searchForm = document.getElementById("search-form");
  const plateInput = document.getElementById("plate");
  const codeInput = document.getElementById("code");
  const searchError = document.getElementById("search-error");
  const btnSearch = document.getElementById("btn-search");
  const btnBack = document.getElementById("btn-back");
  const btnTheme = document.getElementById("btn-theme");
  const themeLabel = document.getElementById("theme-label");
  const notFound = document.getElementById("not-found");
  const notFoundMsg = document.getElementById("not-found-msg");
  const resultsBody = document.getElementById("results-body");
  const resultsBiz = document.getElementById("results-biz");
  const resultsLogo = document.getElementById("results-logo");
  const resultsTitle = document.getElementById("results-title");
  const resultsMeta = document.getElementById("results-meta");

  const PCT_LABELS = {
    amortiguadores_del: "Amortiguadores delanteros",
    amortiguadores_tras: "Amortiguadores traseros",
    discos_freno: "Discos de freno delanteros",
    pastillas_freno: "Pastillas de freno delanteras",
    discos_freno_tras: "Discos de freno traseros",
    pastillas_freno_tras: "Pastillas de freno traseras",
  };

  const OIL_KEYS = new Set(["aceite_motor", "aceite_transmision", "aceite_direccion"]);

  const OIL_LEVELS = {
    nuevo: { label: "Nuevo", color: "#f5c518" },
    claro: { label: "Claro", color: "#c9a227" },
    medio: { label: "Medio", color: "#6b5428" },
    oscuro: { label: "Oscuro", color: "#3a342c" },
    negro: { label: "Negro", color: "#111111" },
  };

  const TEXT_LABELS = {
    resortes: "Resortes",
    ruleman_del: "Rulemán delantero",
    ruleman_tras: "Rulemán trasero",
    fuelle_direccion: "Fuelle de dirección",
    aceite_motor: "Aceite de motor",
    aceite_transmision: "Aceite de transmisión",
    aceite_direccion: "Aceite dirección hidráulica",
    abs: "ABS",
    llantas: "Llantas",
    neumaticos: "Neumáticos",
  };

  const TOGGLE_LABELS = {
    presion_aceite: "Presión de aceite",
    luces_ext: "Luces exteriores",
    check_engine: "Check engine",
  };

  const OBS_LABELS = {
    tren: "Tren delantero / trasero",
    fluidos: "Fluidos y motor",
    tablero: "Tablero y luces",
    general: "Observaciones generales",
  };

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    if (themeLabel) themeLabel.textContent = theme === "dark" ? "Claro" : "Oscuro";
    try {
      localStorage.setItem("walqo-taller-theme", theme);
    } catch {
      /* sin storage */
    }
  }

  function initTheme() {
    const paramTheme = params.get("theme");
    if (paramTheme === "light" || paramTheme === "dark") {
      applyTheme(paramTheme);
      return;
    }
    let saved = null;
    try {
      saved = localStorage.getItem("walqo-taller-theme");
    } catch {
      saved = null;
    }
    if (saved === "light" || saved === "dark") {
      applyTheme(saved);
      return;
    }
    const prefersDark =
      window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    applyTheme(prefersDark ? "dark" : "light");
  }

  if (btnTheme) {
    btnTheme.addEventListener("click", () => {
      const cur = document.documentElement.getAttribute("data-theme") || "light";
      applyTheme(cur === "dark" ? "light" : "dark");
    });
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatWhen(iso) {
    if (!iso) return "—";
    try {
      const str = String(iso);
      if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
        const [y, m, d] = str.split("-");
        return `${d}/${m}/${y}`;
      }
      const d = new Date(str);
      if (Number.isNaN(d.getTime())) return str;
      return d.toLocaleString("es-AR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return String(iso);
    }
  }

  function showLogo(el, url) {
    if (!el) return;
    if (url) {
      el.src = url;
      el.hidden = false;
    } else {
      el.hidden = true;
      el.removeAttribute("src");
    }
  }

  function showError(msg) {
    searchError.textContent = msg;
    searchError.hidden = !msg;
  }

  function pctTone(pct) {
    if (pct >= 75) return "ok";
    if (pct >= 40) return "warn";
    return "danger";
  }

  function pctStateLabel(pct, isBad) {
    if (isBad || pct < 40) return { tone: "danger", label: "Cambiar" };
    if (pct < 75) return { tone: "warn", label: "Revisar" };
    return { tone: "ok", label: "Bien" };
  }

  function classifyOilState(rawVal, isBad) {
    const v = String(rawVal || "").trim().toLowerCase();
    if (isBad || v === "negro") return { tone: "danger", label: "Cambiar" };
    if (v === "oscuro" || v === "medio") return { tone: "warn", label: "Revisar" };
    if (v === "nuevo" || v === "claro") return { tone: "ok", label: "Bien" };
    return { tone: "neutral", label: "" };
  }

  function classifyTextState(rawVal, isBad) {
    const v = String(rawVal || "").trim().toLowerCase();
    if (isBad) return { tone: "danger", label: "Mal estado" };
    if (!v) return { tone: "neutral", label: "" };
    if (
      /^(bien|ok|bueno|buena|buen estado|en buen estado|sano|sana|normal|[oó]ptimo|[oó]ptima|nuevo|nueva|claro|excelente|perfecto|sin novedad(es)?|sin p[eé]rdidas?|sin fugas?|sin juego|sin ruidos?|sin fallas?|sin da[nñ]os?|sin desgaste|funciona( bien)?|correcto|correcta)$/.test(
        v,
      )
    ) {
      return { tone: "ok", label: "Bien" };
    }
    if (
      /cambiar|mal\b|malo|mala|roto|rota|rotura|p[eé]rdida|quemad|fuga|defecto|da[nñ]ad|fisura|juego|flojo|ruido|falta/.test(
        v,
      )
    ) {
      return { tone: "danger", label: "Mal estado" };
    }
    if (/revisar|regular|medio|desgaste|desgastad|leve|atenci[oó]n|oscuro|negro/.test(v)) {
      return { tone: "warn", label: "Revisar" };
    }
    return { tone: "neutral", label: "" };
  }

  function classifyToggleState(key, val) {
    if (key === "check_engine") {
      return val
        ? { text: "Encendido", tone: "danger", label: "Revisar" }
        : { text: "Apagado", tone: "ok", label: "Bien" };
    }
    return val
      ? { text: "Bien", tone: "ok", label: "OK" }
      : { text: "No / falla", tone: "danger", label: "Revisar" };
  }

  function badgeHtml(tone, label) {
    if (!label || tone === "neutral") return "";
    return `<span class="state-badge state-badge--${tone}">${escapeHtml(label)}</span>`;
  }

  const CHECKLIST_LINE_PREFIXES = [
    "motivo:",
    ...Object.values(PCT_LABELS).map((l) => `${l.toLowerCase()}:`),
    ...Object.values(TEXT_LABELS).map((l) => `${l.toLowerCase()}:`),
    ...Object.values(TOGGLE_LABELS).map((l) => `${l.toLowerCase()}:`),
    "componentes en mal estado:",
    "neumáticos:",
    "neumaticos:",
    "detalle de carrocería:",
    "carrocería:",
    "mapa de carrocería:",
    "inventario:",
    "pertenencias:",
    "faltantes:",
  ];

  /** Quita de `ins.notes` líneas que ya están representadas en el checklist visual (evita paredes de texto en registros viejos). */
  function cleanInspectionNotes(rawNotes, cl) {
    const text = rawNotes && String(rawNotes).trim ? String(rawNotes).trim() : "";
    if (!text) return "";
    if (!cl || typeof cl !== "object") return text;

    const exactKnown = new Set();
    if (cl.motivo) exactKnown.add(String(cl.motivo).replace(/\s+/g, " ").trim().toLowerCase());
    if (Array.isArray(cl.findings)) {
      for (const f of cl.findings) {
        exactKnown.add(String(f).replace(/\s+/g, " ").trim().toLowerCase());
      }
    }
    if (cl.obs_public && typeof cl.obs_public === "object") {
      for (const v of Object.values(cl.obs_public)) {
        for (const part of String(v || "").split(/\r?\n/)) {
          const k = part.replace(/\s+/g, " ").trim().toLowerCase();
          if (k) exactKnown.add(k);
        }
      }
    }

    const kept = [];
    const seen = new Set();
    for (const raw of text.split(/\r?\n/)) {
      const clean = raw.replace(/^[•\-–—]\s*/, "").replace(/\s+/g, " ").trim();
      if (!clean) continue;
      const lower = clean.toLowerCase();
      if (exactKnown.has(lower) || seen.has(lower)) continue;
      if (CHECKLIST_LINE_PREFIXES.some((p) => lower.startsWith(p))) continue;
      seen.add(lower);
      kept.push(clean);
    }
    return kept.join(" · ");
  }

  function fieldLine(label, value) {
    const v = value && String(value).trim ? String(value).trim() : "";
    if (!v) return "";
    return `<p><strong>${escapeHtml(label)}:</strong> ${escapeHtml(v)}</p>`;
  }

  function croquisImgUrl(view, absolute) {
    const rel = `./croquis/view-${view}.png`;
    if (!absolute) return rel;
    try {
      return new URL(rel, document.baseURI || window.location.href).href;
    } catch {
      return rel;
    }
  }

  function renderChecklistHtml(cl, opts) {
    if (!cl || typeof cl !== "object") return "";
    const absoluteCroquis = Boolean(opts && opts.absoluteCroquis);
    const blocks = [];
    const counts = { ok: 0, warn: 0, danger: 0 };
    const bump = (tone) => {
      if (tone === "ok") counts.ok += 1;
      else if (tone === "warn") counts.warn += 1;
      else if (tone === "danger") counts.danger += 1;
    };

    if (cl.pct && Object.keys(cl.pct).length > 0) {
      const rows = Object.entries(cl.pct)
        .map(([key, val]) => {
          const pct = Math.max(0, Math.min(100, Math.round(Number(val) || 0)));
          const label = PCT_LABELS[key] || key;
          const isBad = cl.bad && cl.bad[key] === true;
          const st = pctStateLabel(pct, isBad);
          bump(st.tone);
          return `<div class="pct-row">
            <div class="pct-head">
              <span class="pct-name">${escapeHtml(label)}</span>
              <span class="pct-meta">${badgeHtml(st.tone, st.label)}<span class="pct-val">${pct}%</span></span>
            </div>
            <div class="pct-bar"><div class="pct-fill ${st.tone}" style="width:${pct}%"></div></div>
          </div>`;
        })
        .join("");
      blocks.push(`<div class="tech-group">
        <div class="tech-group-title">Frenos y amortiguadores</div>
        <div class="pct-grid">${rows}</div>
      </div>`);
    }

    const oilEntries = [];
    const otherTextEntries = [];
    if (cl.text && typeof cl.text === "object") {
      for (const [key, val] of Object.entries(cl.text)) {
        if (!val) continue;
        if (key === "neumaticos" && Array.isArray(cl.tires) && cl.tires.length > 0) continue;
        if (OIL_KEYS.has(key)) oilEntries.push([key, String(val)]);
        else otherTextEntries.push([key, String(val)]);
      }
    }

    if (oilEntries.length > 0) {
      const rows = oilEntries
        .map(([key, rawVal]) => {
          const label = TEXT_LABELS[key] || key;
          const level = OIL_LEVELS[rawVal.toLowerCase()];
          const display = level ? level.label : rawVal;
          const dot = level
            ? `<span class="oil-dot" style="background:${level.color}" aria-hidden="true"></span>`
            : "";
          const isBad = cl.bad && cl.bad[key] === true;
          const st = classifyOilState(rawVal, isBad);
          bump(st.tone);
          return `<div class="kv-item kv-item--${st.tone}">
            <span class="kv-label">${escapeHtml(label)}</span>
            <span class="kv-value">${dot}${escapeHtml(display)}${badgeHtml(st.tone, st.label)}</span>
          </div>`;
        })
        .join("");
      blocks.push(`<div class="tech-group">
        <div class="tech-group-title">Aceites y fluidos</div>
        <div class="kv-grid">${rows}</div>
      </div>`);
    }

    const toggleEntries =
      cl.toggles && typeof cl.toggles === "object" ? Object.entries(cl.toggles) : [];

    if (otherTextEntries.length > 0 || toggleEntries.length > 0) {
      const textRows = otherTextEntries.map(([key, val]) => {
        const label = TEXT_LABELS[key] || key;
        const isBad = cl.bad && cl.bad[key] === true;
        const st = classifyTextState(val, isBad);
        bump(st.tone);
        const showBadge = st.tone !== "neutral" && st.label.toLowerCase() !== String(val).trim().toLowerCase();
        return `<div class="kv-item kv-item--${st.tone}">
          <span class="kv-label">${escapeHtml(label)}</span>
          <span class="kv-value">${
            showBadge
              ? `${escapeHtml(val)}${badgeHtml(st.tone, st.label)}`
              : badgeHtml(st.tone, st.label || val) || escapeHtml(val)
          }</span>
        </div>`;
      });
      const toggleRows = toggleEntries.map(([key, val]) => {
        const label = TOGGLE_LABELS[key] || key;
        const st = classifyToggleState(key, val);
        bump(st.tone);
        return `<div class="kv-item kv-item--${st.tone}">
          <span class="kv-label">${escapeHtml(label)}</span>
          <span class="kv-value">${badgeHtml(st.tone, st.text)}</span>
        </div>`;
      });
      blocks.push(`<div class="tech-group">
        <div class="tech-group-title">Estado mecánico y tablero</div>
        <div class="kv-grid">${textRows.join("")}${toggleRows.join("")}</div>
      </div>`);
    }

    if (Array.isArray(cl.tires) && cl.tires.length > 0) {
      const rows = cl.tires
        .map((t) => {
          const pct = Math.max(0, Math.min(100, Math.round(Number(t.pct) || 0)));
          const hasFaults = Array.isArray(t.faults) && t.faults.length > 0;
          const st = pctStateLabel(pct, hasFaults && pct < 50);
          if (hasFaults && st.tone === "ok") {
            st.tone = "warn";
            st.label = "Revisar";
          }
          bump(st.tone);
          const faultChips = hasFaults
            ? `<div class="tire-faults">${t.faults
                .map((f) => `<span class="chip chip-danger">${escapeHtml(f)}</span>`)
                .join("")}</div>`
            : "";
          const note = t.note ? `<div class="tire-note">${escapeHtml(t.note)}</div>` : "";
          return `<div class="pct-row">
            <div class="pct-head">
              <span class="pct-name">Rueda ${escapeHtml(t.label)}</span>
              <span class="pct-meta">${badgeHtml(st.tone, st.label)}<span class="pct-val">${pct}%</span></span>
            </div>
            <div class="pct-bar"><div class="pct-fill ${st.tone}" style="width:${pct}%"></div></div>
            ${faultChips}${note}
          </div>`;
        })
        .join("");
      blocks.push(`<div class="tech-group">
        <div class="tech-group-title">Neumáticos</div>
        <div class="pct-grid">${rows}</div>
      </div>`);
    }

    if (Array.isArray(cl.components) && cl.components.length > 0) {
      counts.danger += cl.components.length;
      const chips = cl.components
        .map((c) => `<span class="chip chip-danger">${escapeHtml(c)}</span>`)
        .join("");
      blocks.push(`<div class="tech-group">
        <div class="tech-group-title">Piezas con desgaste o rotura</div>
        <div class="chip-list">${chips}</div>
      </div>`);
    }

    if (Array.isArray(cl.findings) && cl.findings.length > 0) {
      if (!cl.components?.length) counts.warn += cl.findings.length;
      const list = cl.findings.map((f) => {
        const idx = String(f).indexOf(":");
        if (idx > 0 && idx < 48) {
          return `<li><strong>${escapeHtml(String(f).slice(0, idx + 1))}</strong>${escapeHtml(String(f).slice(idx + 1))}</li>`;
        }
        return `<li>${escapeHtml(f)}</li>`;
      }).join("");
      blocks.push(`<div class="tech-group">
        <div class="tech-group-title">Detalle de hallazgos</div>
        <ul class="findings-list">${list}</ul>
      </div>`);
    }

    if (Array.isArray(cl.body_marks) && cl.body_marks.length > 0) {
      const VIEW_ORDER = ["front", "rear", "left", "right", "top"];
      const VIEW_LABELS = {
        front: "Frente",
        rear: "Trasera",
        left: "Lateral izquierdo",
        right: "Lateral derecho",
        top: "Superior",
      };
      const KIND_LABELS = {
        rayon: "Rayón",
        golpe: "Golpe",
        abolladura: "Abolladura",
        faltante: "Faltante",
        rotura: "Rotura",
        otro: "Otro",
      };
      const KIND_GLYPHS = {
        rayon: "×",
        golpe: "○",
        abolladura: "◇",
        faltante: "△",
        rotura: "＋",
        otro: "□",
      };
      const byView = {};
      for (const m of cl.body_marks) {
        if (!m || !VIEW_LABELS[m.view]) continue;
        if (!byView[m.view]) byView[m.view] = [];
        byView[m.view].push(m);
      }
      const viewsHtml = VIEW_ORDER.filter((v) => byView[v]?.length)
        .map((v) => {
          const dots = byView[v]
            .map((m) => {
              const left = Math.max(0, Math.min(100, Math.round(Number(m.x) * 1000) / 10));
              const top = Math.max(0, Math.min(100, Math.round(Number(m.y) * 1000) / 10));
              const glyph = KIND_GLYPHS[m.kind] || "•";
              const title = `${KIND_LABELS[m.kind] || m.kind}${m.note ? `: ${m.note}` : ""}`;
              return `<span class="croquis-pin croquis-pin-${escapeHtml(m.kind)}" style="left:${left}%;top:${top}%" title="${escapeHtml(title)}">${glyph}</span>`;
            })
            .join("");
          return `<div class="croquis-card">
            <div class="croquis-label">${escapeHtml(VIEW_LABELS[v])}</div>
            <div class="croquis-stage">
              <img src="${escapeHtml(croquisImgUrl(v, absoluteCroquis))}" alt="Croquis ${escapeHtml(VIEW_LABELS[v])}" loading="lazy" />
              ${dots}
            </div>
          </div>`;
        })
        .join("");

      const notedMarks = cl.body_marks
        .filter((m) => m && VIEW_LABELS[m.view])
        .map((m) => {
          const vLab = VIEW_LABELS[m.view];
          const kLab = KIND_LABELS[m.kind] || m.kind;
          return `<li><strong>${escapeHtml(vLab)} · ${escapeHtml(kLab)}</strong>${
            m.note ? `: ${escapeHtml(m.note)}` : ""
          }</li>`;
        })
        .join("");

      if (viewsHtml) {
        blocks.push(`<div class="tech-group">
          <div class="tech-group-title">Croquis de carrocería</div>
          <div class="croquis-grid">${viewsHtml}</div>
          ${notedMarks ? `<ul class="findings-list croquis-notes">${notedMarks}</ul>` : ""}
        </div>`);
      }
    }

    if (cl.inventory && typeof cl.inventory === "object") {
      const present = Array.isArray(cl.inventory.items) ? cl.inventory.items : [];
      const missing = Array.isArray(cl.inventory.missing) ? cl.inventory.missing : [];
      const invNotes = cl.inventory.notes || "";
      if (present.length > 0 || missing.length > 0 || invNotes) {
        const presentChips = present
          .map((c) => `<span class="chip neutral">${escapeHtml(c)}</span>`)
          .join("");
        const missingChips = missing
          .map((c) => `<span class="chip chip-missing">Falta: ${escapeHtml(c)}</span>`)
          .join("");
        blocks.push(`<div class="tech-group">
          <div class="tech-group-title">Inventario y pertenencias</div>
          ${presentChips || missingChips ? `<div class="chip-list">${presentChips}${missingChips}</div>` : ""}
          ${invNotes ? `<p class="inv-notes">${escapeHtml(invNotes)}</p>` : ""}
        </div>`);
      }
    }

    const obsParts = [];
    if (cl.motivo) obsParts.push(fieldLine("Motivo de consulta", cl.motivo));
    if (cl.obs_public && typeof cl.obs_public === "object") {
      for (const [k, v] of Object.entries(cl.obs_public)) {
        if (v) obsParts.push(fieldLine(OBS_LABELS[k] || k, v));
      }
    }
    if (obsParts.length > 0) {
      blocks.push(`<div class="tech-group">
        <div class="tech-group-title">Observaciones técnicas</div>
        <div class="obs-list">${obsParts.join("")}</div>
      </div>`);
    }

    const totalCounted = counts.ok + counts.warn + counts.danger;
    const summaryHtml =
      totalCounted > 0
        ? `<div class="status-summary" aria-label="Resumen visual del peritaje">
            ${counts.ok > 0 ? `<span class="sum-pill sum-pill--ok">✓ ${counts.ok} ${counts.ok === 1 ? "bien" : "bien"}</span>` : ""}
            ${counts.warn > 0 ? `<span class="sum-pill sum-pill--warn">! ${counts.warn} a revisar</span>` : ""}
            ${counts.danger > 0 ? `<span class="sum-pill sum-pill--danger">✕ ${counts.danger} en mal estado</span>` : ""}
          </div>`
        : "";

    return summaryHtml + blocks.join("");
  }

  function renderPrintOrderHtml(o) {
    const showPrices =
      typeof o.total === "number" ||
      (o.items || []).some(
        (it) => typeof it.line_total === "number" || typeof it.unit_price === "number",
      );
    const km =
      o.odometer_km != null && o.odometer_km > 0
        ? ` · ${Math.round(o.odometer_km).toLocaleString("es-AR")} km`
        : "";
    const rows = (o.items || [])
      .map((it) => {
        const qty = Number(it.qty) || 1;
        const unit =
          showPrices && typeof it.unit_price === "number"
            ? `<td class="num">${escapeHtml(formatMoneyAr(it.unit_price))}</td>`
            : showPrices
              ? `<td class="num">—</td>`
              : "";
        const line =
          showPrices && typeof it.line_total === "number"
            ? `<td class="num">${escapeHtml(formatMoneyAr(it.line_total))}</td>`
            : showPrices
              ? `<td class="num">—</td>`
              : "";
        return `<tr>
          <td>${escapeHtml(it.name)}</td>
          <td class="num">${qty}</td>
          ${unit}${line}
        </tr>`;
      })
      .join("");
    const totalHtml =
      showPrices && typeof o.total === "number"
        ? `<div class="p-total">Total: <strong>${escapeHtml(formatMoneyAr(o.total))}</strong></div>`
        : "";
    return `<div class="p-order">
      <div class="p-card-head">
        <div>
          <h3>${escapeHtml(o.title || "Orden de servicio")}</h3>
          <p class="muted">${escapeHtml(o.order_number || "")} · ${formatWhen(o.date)}${km}${
            o.performed_by ? ` · Realizado por: ${escapeHtml(o.performed_by)}` : ""
          }</p>
        </div>
        ${o.status_label || o.status ? `<span class="p-status">${escapeHtml(o.status_label || o.status)}</span>` : ""}
      </div>
      <table class="p-table">
        <thead>
          <tr>
            <th>Ítem / Trabajo</th>
            <th class="num">Cant.</th>
            ${showPrices ? `<th class="num">Precio</th><th class="num">Subtotal</th>` : ""}
          </tr>
        </thead>
        <tbody>${rows || `<tr><td colspan="${showPrices ? 4 : 2}" class="muted">Sin detalle de ítems</td></tr>`}</tbody>
      </table>
      ${totalHtml}
    </div>`;
  }

  function printVehicleReport(vehicle, biz, logoUrl, targetInspection) {
    const subtitle = [vehicle.brand, vehicle.model, vehicle.year].filter(Boolean).join(" ");
    const allOrders = Array.isArray(vehicle.orders) ? vehicle.orders : [];
    const allInspections = Array.isArray(vehicle.inspections) ? vehicle.inspections : [];

    let ordersToPrint = allOrders;
    let inspectionsToPrint = allInspections;
    if (targetInspection) {
      inspectionsToPrint = [targetInspection];
      if (targetInspection.order_number) {
        const linked = allOrders.filter((o) => o.order_number === targetInspection.order_number);
        ordersToPrint = linked.length > 0 ? linked : allOrders.slice(0, 1);
      } else {
        ordersToPrint = allOrders.slice(0, 1);
      }
    }

    const ordersHtml = ordersToPrint.length
      ? `<section class="p-section">
          <div class="p-section-title">Orden de servicio y trabajos</div>
          ${ordersToPrint.map(renderPrintOrderHtml).join("")}
        </section>`
      : "";

    const inspectionsHtml = inspectionsToPrint.length
      ? `<section class="p-section">
          <div class="p-section-title">Peritaje / revisión técnica</div>
          ${inspectionsToPrint
            .map((ins) => {
              const km =
                ins.odometer_km != null && ins.odometer_km > 0
                  ? ` · ${Math.round(ins.odometer_km).toLocaleString("es-AR")} km`
                  : "";
              const fuel = ins.fuel_level
                ? ` · Combustible: ${escapeHtml(ins.fuel_level)}`
                : ins.checklist?.fuel_pct != null
                  ? ` · Combustible: ${ins.checklist.fuel_pct}%`
                  : "";
              const extraObs = [
                fieldLine("Recibido por", ins.received_by),
                fieldLine("Exterior", ins.exterior_condition),
                fieldLine("Interior", ins.interior_condition),
                fieldLine("Observaciones", cleanInspectionNotes(ins.notes, ins.checklist)),
              ]
                .filter(Boolean)
                .join("");
              return `<div class="p-ins">
                <div class="p-card-head">
                  <div>
                    <h3>${escapeHtml(ins.inspection_number)}</h3>
                    <p class="muted">${formatWhen(ins.date)}${
                      ins.order_number ? ` · ${escapeHtml(ins.order_number)}` : ""
                    }${km}${fuel}</p>
                  </div>
                </div>
                ${renderChecklistHtml(ins.checklist, { absoluteCroquis: true })}
                ${extraObs ? `<div class="tech-group"><div class="tech-group-title">Ingreso</div><div class="obs-list">${extraObs}</div></div>` : ""}
              </div>`;
            })
            .join("")}
        </section>`
      : "";

    const titleDoc = targetInspection
      ? `${targetInspection.inspection_number} · ${vehicle.plate}`
      : `Informe · ${vehicle.plate}`;

    const html = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"/>
<title>${escapeHtml(titleDoc)}</title>
<style>
@page{margin:11mm}
*{box-sizing:border-box}
html,body{-webkit-print-color-adjust:exact;print-color-adjust:exact;font-family:"Segoe UI",system-ui,-apple-system,sans-serif;font-size:11.5px;color:#0f172a;line-height:1.4;margin:0;background:#fff}
.p-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding-bottom:10px;border-bottom:2px solid #0f172a;margin-bottom:12px}
.p-head-left{display:flex;align-items:center;gap:10px}
.p-logo{height:38px;width:auto;max-width:120px;object-fit:contain}
.p-head h1{font-size:16px;margin:0;line-height:1.2}
.p-plate{font-family:ui-monospace,Consolas,monospace;font-size:15px;font-weight:800;letter-spacing:.1em;border:2px solid #0f172a;border-radius:6px;padding:3px 10px;background:#f8fafc;white-space:nowrap}
.muted{color:#64748b;font-size:10.5px;margin:2px 0 0}
.p-section{margin:12px 0 14px}
.p-section-title{font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.08em;color:#475569;margin-bottom:6px;border-bottom:1px solid #cbd5e1;padding-bottom:3px}
.p-card-head{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;margin-bottom:6px}
.p-card-head h3{font-size:13px;margin:0}
.p-status{font-size:10px;font-weight:700;padding:2px 8px;border-radius:999px;background:#eff6ff;color:#1d4ed8;border:1px solid #bfdbfe;white-space:nowrap}
.p-order{margin-bottom:10px}
.p-table{width:100%;border-collapse:collapse;margin-top:4px;font-size:11px}
.p-table thead{display:table-header-group}
.p-table th{background:#0f172a;color:#fff;text-align:left;padding:6px 8px;font-size:10px;text-transform:uppercase;letter-spacing:.04em}
.p-table td{padding:6px 8px;border-bottom:1px solid #e2e8f0;vertical-align:top}
.p-table tr{break-inside:avoid}
.p-table .num{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
.p-total{text-align:right;font-size:14px;margin-top:6px;break-inside:avoid}
.status-summary{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 10px;break-inside:avoid}
.sum-pill{font-size:10.5px;font-weight:700;padding:3px 9px;border-radius:999px}
.sum-pill--ok{background:#dcfce7;color:#166534;border:1px solid #bbf7d0}
.sum-pill--warn{background:#fef3c7;color:#92400e;border:1px solid #fde68a}
.sum-pill--danger{background:#fee2e2;color:#991b1b;border:1px solid #fecaca}
.tech-group{margin:8px 0 10px;padding:7px 9px;border:1px solid #e2e8f0;border-radius:8px;background:#f8fafc;break-inside:avoid}
.tech-group-title{font-size:9.5px;font-weight:800;text-transform:uppercase;letter-spacing:.06em;color:#475569;margin-bottom:6px}
.pct-grid,.kv-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px 10px}
.pct-row{background:#fff;border:1px solid #e2e8f0;border-radius:6px;padding:5px 7px;break-inside:avoid}
.pct-head{display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:10.5px;margin-bottom:3px}
.pct-name{font-weight:600;color:#0f172a}
.pct-meta{display:inline-flex;align-items:center;gap:4px;white-space:nowrap}
.pct-val{font-weight:800;font-variant-numeric:tabular-nums}
.pct-bar{height:7px;background:#e2e8f0;border-radius:999px;overflow:hidden}
.pct-fill{height:100%;border-radius:999px}
.pct-fill.ok{background:#16a34a}
.pct-fill.warn{background:#d97706}
.pct-fill.danger{background:#dc2626}
.kv-item{display:flex;justify-content:space-between;align-items:center;gap:6px;background:#fff;border:1px solid #e2e8f0;border-radius:6px;padding:5px 7px;font-size:10.5px}
.kv-item--ok{border-left:3px solid #16a34a}
.kv-item--warn{border-left:3px solid #d97706}
.kv-item--danger{border-left:3px solid #dc2626}
.kv-label{color:#475569;font-weight:600}
.kv-value{font-weight:700;display:inline-flex;align-items:center;gap:4px;text-align:right;flex-wrap:wrap;justify-content:flex-end}
.oil-dot{width:9px;height:9px;border-radius:999px;border:1px solid rgba(15,23,42,.3);display:inline-block}
.state-badge{font-size:9px;font-weight:700;padding:1px 5px;border-radius:4px;white-space:nowrap}
.state-badge--ok{background:#dcfce7;color:#166534}
.state-badge--warn{background:#fef3c7;color:#92400e}
.state-badge--danger{background:#fee2e2;color:#991b1b}
.tire-faults{display:flex;flex-wrap:wrap;gap:3px;margin-top:4px}
.tire-note{font-size:9.5px;color:#475569;margin-top:2px}
.chip-list{display:flex;flex-wrap:wrap;gap:4px}
.chip{font-size:10px;font-weight:600;padding:2px 7px;border-radius:6px;background:#fef3c7;color:#92400e;border:1px solid #fde68a}
.chip.chip-danger,.chip.chip-missing{background:#fee2e2;color:#991b1b;border-color:#fecaca}
.chip.neutral{background:#fff;color:#0f172a;border-color:#cbd5e1}
.findings-list{margin:0;padding-left:15px;font-size:10.5px;columns:2;column-gap:16px}
.findings-list li{margin:2px 0;break-inside:avoid}
.croquis-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.croquis-card{border:1px solid #cbd5e1;border-radius:6px;padding:4px;background:#fff;break-inside:avoid}
.croquis-label{font-size:9.5px;font-weight:700;text-align:center;color:#334155;margin-bottom:2px}
.croquis-stage{position:relative;width:100%;aspect-ratio:120/100;background:#fff}
.croquis-stage img{width:100%;height:100%;object-fit:contain;display:block}
.croquis-pin{position:absolute;transform:translate(-50%,-50%);width:15px;height:15px;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;font-size:10px;font-weight:800;color:#fff;background:#dc2626;border:1px solid #fff}
.croquis-pin-rayon,.croquis-pin-abolladura{background:#d97706}
.croquis-pin-faltante{background:#475569}
.croquis-pin-otro{background:#0284c7}
.croquis-notes{margin-top:5px}
.obs-list p{margin:2px 0;font-size:10.5px}
.obs-list strong{color:#475569}
.p-foot{margin-top:16px;padding-top:6px;border-top:1px solid #e2e8f0;font-size:9.5px;color:#64748b;display:flex;justify-content:space-between}
</style></head><body>
<header class="p-head">
  <div class="p-head-left">
    ${logoUrl ? `<img class="p-logo" src="${escapeHtml(logoUrl)}" alt="" />` : ""}
    <div>
      <h1>${escapeHtml(biz)}</h1>
      <p class="muted">${subtitle ? `${escapeHtml(subtitle)} · ` : ""}Historia clínica y orden de servicio</p>
    </div>
  </div>
  <div class="p-plate">${escapeHtml(vehicle.plate)}</div>
</header>
${ordersHtml}
${inspectionsHtml}
<footer class="p-foot">
  <span>Documento generado desde el portal QR · WalQo</span>
  <span>Referencia visual: verde = bien · amarillo = a revisar · rojo = mal estado / cambiar</span>
</footer>
<script>window.onload=function(){setTimeout(function(){window.print();},150);};</script>
</body></html>`;
    const w = window.open("", "_blank");
    if (!w) {
      alert("No se pudo abrir la impresión. Permití ventanas emergentes.");
      return;
    }
    w.document.write(html);
    w.document.close();
  }

  async function loadInfo() {
    if (!slug) {
      bizName.textContent = "Taller";
      syncMeta.textContent = "Falta el código del taller en el enlace del QR.";
      btnSearch.disabled = true;
      return;
    }
    try {
      const res = await fetch(`${API}/v1/workshop-portal/info?slug=${encodeURIComponent(slug)}`);
      const data = await res.json();
      if (!res.ok || !data.ok) {
        bizName.textContent = "Taller";
        syncMeta.textContent = data.message || "Taller no encontrado o sin datos publicados aún.";
        return;
      }
      bizName.textContent = data.business_name || "Taller";
      showLogo(bizLogo, data.logo_data_url);
      syncMeta.textContent = data.updated_at
        ? `Datos actualizados: ${formatWhen(data.updated_at)}`
        : "Datos publicados por el taller";
    } catch {
      syncMeta.textContent = "Sin conexión. Revisá internet e intentá de nuevo.";
    }
  }

  function formatMoneyAr(value) {
    const n = Number(value);
    if (!Number.isFinite(n)) return "";
    return `$ ${Math.round(n).toLocaleString("es-AR")}`;
  }

  function renderOrders(orders) {
    if (!orders?.length) return "";
    return `<div class="section-block">
      <h3 class="section-title">Trabajos realizados</h3>
      ${orders
        .map((o) => {
          const showPrices =
            typeof o.total === "number" ||
            (o.items || []).some(
              (it) => typeof it.line_total === "number" || typeof it.unit_price === "number",
            );
          const items = (o.items || [])
            .map((it) => {
              // Sin chip "Mano de obra": el taller ya lo escribe en el nombre del ítem cuando hace falta.
              const assignee = it.assignee
                ? `<span class="item-tag">${escapeHtml(it.assignee)}</span>`
                : "";
              const price =
                showPrices && typeof it.line_total === "number"
                  ? `<span class="item-price">${escapeHtml(formatMoneyAr(it.line_total))}</span>`
                  : "";
              return `<li>
                <span class="item-main">${escapeHtml(it.name)}${assignee}</span>
                <span class="item-side">
                  <span class="item-qty">×${Number(it.qty) || 1}</span>
                  ${price}
                </span>
              </li>`;
            })
            .join("");
          const km =
            o.odometer_km != null && o.odometer_km > 0
              ? ` · ${Math.round(o.odometer_km).toLocaleString("es-AR")} km`
              : "";
          const performer = o.performed_by
            ? `<div class="performed-by">Realizado por: ${escapeHtml(o.performed_by)}</div>`
            : "";
          const totalLine =
            showPrices && typeof o.total === "number"
              ? `<div class="order-total">Total: <strong>${escapeHtml(formatMoneyAr(o.total))}</strong></div>`
              : "";
          return `<article class="order-card">
            <div class="order-head">
              <h4>${escapeHtml(o.title || "Trabajo")}</h4>
              <span class="status-pill ${escapeHtml(o.status || "")}">${escapeHtml(
                o.status_label || o.status || "",
              )}</span>
            </div>
            <p class="order-meta">${escapeHtml(o.order_number || "")} · ${formatWhen(o.date)}${km}</p>
            ${performer}
            <ul class="items-list">${items || "<li><span class='item-main'>Sin detalle de ítems</span></li>"}</ul>
            ${totalLine}
          </article>`;
        })
        .join("")}
    </div>`;
  }

  function renderInspections(inspections, vehicleIdx) {
    if (!inspections?.length) return "";
    return `<div class="section-block">
      <h3 class="section-title">Revisiones técnicas y peritajes</h3>
      ${inspections
        .map((ins, idx) => {
          const km =
            ins.odometer_km != null && ins.odometer_km > 0
              ? ` · ${Math.round(ins.odometer_km).toLocaleString("es-AR")} km`
              : "";
          const fuel = ins.fuel_level
            ? ` · Combustible: ${escapeHtml(ins.fuel_level)}`
            : ins.checklist?.fuel_pct != null
              ? ` · Combustible: ${ins.checklist.fuel_pct}%`
              : "";
          const cleanedNotes = cleanInspectionNotes(ins.notes, ins.checklist);
          const obsHtml = [
            fieldLine("Recibido por", ins.received_by),
            fieldLine("Exterior", ins.exterior_condition),
            fieldLine("Interior", ins.interior_condition),
            fieldLine("Reportado", ins.customer_reported),
            fieldLine("Observaciones", cleanedNotes),
          ]
            .filter(Boolean)
            .join("");

          return `<article class="order-card inspection-card">
            <div class="order-head">
              <h4>${escapeHtml(ins.inspection_number)}</h4>
              <button type="button" class="btn-small" data-vehicle-idx="${vehicleIdx}" data-ins-idx="${idx}">Imprimir / PDF</button>
            </div>
            <p class="order-meta">${formatWhen(ins.date)}${
              ins.order_number ? ` · ${escapeHtml(ins.order_number)}` : ""
            }${km}${fuel}</p>
            ${renderChecklistHtml(ins.checklist)}
            ${obsHtml ? `<div class="tech-group"><div class="tech-group-title">Ingreso y observaciones</div><div class="obs-list">${obsHtml}</div></div>` : ""}
          </article>`;
        })
        .join("")}
    </div>`;
  }

  let lastLookup = null;

  function bindInspectionPrint() {
    document.querySelectorAll("[data-ins-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!lastLookup) return;
        const vIdx = Number(btn.getAttribute("data-vehicle-idx"));
        const iIdx = Number(btn.getAttribute("data-ins-idx"));
        const vehicle = lastLookup.vehicles?.[vIdx];
        const ins = vehicle?.inspections?.[iIdx];
        if (!vehicle || !ins) return;
        printVehicleReport(
          vehicle,
          lastLookup.business_name || "Taller",
          lastLookup.logo_data_url || "",
          ins,
        );
      });
    });
    document.querySelectorAll("[data-print-vehicle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!lastLookup) return;
        const vIdx = Number(btn.getAttribute("data-print-vehicle"));
        const vehicle = lastLookup.vehicles?.[vIdx];
        if (!vehicle) return;
        printVehicleReport(
          vehicle,
          lastLookup.business_name || "Taller",
          lastLookup.logo_data_url || "",
          null,
        );
      });
    });
  }

  function renderResults(data) {
    viewLoading.hidden = true;
    viewSearch.hidden = true;
    viewResults.hidden = false;
    resultsBiz.textContent = data.business_name || "Taller";
    showLogo(resultsLogo, data.logo_data_url);
    resultsMeta.textContent = data.updated_at
      ? `Actualizado: ${formatWhen(data.updated_at)}`
      : "";

    if (!data.found || !data.vehicles?.length) {
      resultsTitle.textContent = "Sin resultados";
      if (notFoundMsg) {
        notFoundMsg.textContent =
          data.message ||
          "No encontramos un historial con esa patente y código. Revisá los datos e intentá de nuevo.";
      }
      notFound.hidden = false;
      resultsBody.hidden = true;
      return;
    }

    notFound.hidden = true;
    resultsBody.hidden = false;
    resultsTitle.textContent = `Historia clínica · ${data.vehicles[0].plate}`;

    resultsBody.innerHTML = data.vehicles
      .map((v, vehicleIdx) => {
        const subtitle = [v.brand, v.model, v.year].filter(Boolean).join(" ");
        const orderCount = (v.orders || []).length;
        const insCount = (v.inspections || []).length;
        const latestKm =
          v.orders?.find((o) => o.odometer_km)?.odometer_km ??
          v.inspections?.find((i) => i.odometer_km)?.odometer_km ??
          null;
        return `<section class="card vehicle-card">
          <div class="vehicle-hero">
            <div class="min-w-0">
              <div class="plate-badge">${escapeHtml(v.plate)}</div>
              ${subtitle ? `<p class="vehicle-sub">${escapeHtml(subtitle)}</p>` : ""}
            </div>
            <div class="vehicle-stats">
              <span class="stat-chip">${orderCount} ${orderCount === 1 ? "trabajo" : "trabajos"}</span>
              <span class="stat-chip">${insCount} ${insCount === 1 ? "revisión" : "revisiones"}</span>
              ${latestKm ? `<span class="stat-chip">${Math.round(latestKm).toLocaleString("es-AR")} km</span>` : ""}
              <button type="button" class="btn-small btn-small--primary" data-print-vehicle="${vehicleIdx}">Imprimir todo / PDF</button>
            </div>
          </div>
          ${renderInspections(v.inspections, vehicleIdx)}
          ${renderOrders(v.orders)}
        </section>`;
      })
      .join("");

    lastLookup = data;
    bindInspectionPrint();
  }

  const DEMO = window.WALQO_TALLER_DEMO || null;

  async function runLookup(plateRaw, codeRaw, fromDeepLink) {
    const p = plateRaw.trim().toUpperCase();
    const k = codeRaw.trim().toUpperCase();
    if (DEMO) {
      const pNorm = p.replace(/[^A-Z0-9]/g, "");
      const kNorm = k.replace(/[^A-Z0-9]/g, "");
      const defP = String(DEMO.defaultPlate || "").replace(/[^A-Z0-9]/g, "");
      const defK = String(DEMO.defaultCode || "").replace(/[^A-Z0-9]/g, "");
      if (!pNorm || !kNorm) {
        viewLoading.hidden = true;
        viewSearch.hidden = false;
        showError("Ingresá la patente y el código de acceso.");
        return;
      }
      showError("");
      if (pNorm === defP && kNorm === defK) {
        renderResults(DEMO.lookup);
      } else {
        renderResults({
          ok: true,
          found: false,
          business_name: DEMO.lookup.business_name,
          updated_at: DEMO.lookup.updated_at,
          message: `En esta demo probá con patente ${DEMO.defaultPlate} y código ${DEMO.defaultCode}.`,
          vehicles: [],
        });
      }
      return;
    }
    if (!slug) {
      viewLoading.hidden = true;
      viewSearch.hidden = false;
      showError("Enlace inválido. Escaneá el QR de tu orden de servicio.");
      return;
    }
    if (!p || !k) {
      viewLoading.hidden = true;
      viewSearch.hidden = false;
      showError("Ingresá la patente y el código de acceso.");
      return;
    }
    showError("");
    if (fromDeepLink) {
      viewSearch.hidden = true;
      viewLoading.hidden = false;
    }
    btnSearch.disabled = true;
    btnSearch.textContent = "Consultando…";
    try {
      const url = `${API}/v1/workshop-portal/lookup?t=${encodeURIComponent(
        slug,
      )}&p=${encodeURIComponent(p)}&k=${encodeURIComponent(k)}`;
      const res = await fetch(url);
      const data = await res.json();
      if (!res.ok || !data.ok) {
        viewLoading.hidden = true;
        viewSearch.hidden = false;
        showError(data.message || "No se pudo consultar el historial. Intentá de nuevo.");
        return;
      }
      renderResults(data);
    } catch {
      viewLoading.hidden = true;
      viewSearch.hidden = false;
      showError("Sin conexión. Revisá internet e intentá de nuevo.");
    } finally {
      btnSearch.disabled = false;
      btnSearch.textContent = "Consultar historial";
    }
  }

  searchForm.addEventListener("submit", (e) => {
    e.preventDefault();
    void runLookup(plateInput.value, codeInput.value, false);
  });

  btnBack.addEventListener("click", () => {
    viewResults.hidden = true;
    viewLoading.hidden = true;
    viewSearch.hidden = false;
    notFound.hidden = true;
    resultsBody.hidden = true;
    showError("");
  });

  initTheme();
  if (DEMO) {
    bizName.textContent = DEMO.lookup.business_name || "Taller Demo";
    syncMeta.textContent = `Demo interactiva · Patente ${DEMO.defaultPlate} · Código ${DEMO.defaultCode}`;
    plateInput.value = DEMO.defaultPlate || "";
    codeInput.value = DEMO.defaultCode || "";
    renderResults(DEMO.lookup);
    return;
  }
  if (paramPlate) plateInput.value = paramPlate.toUpperCase();
  if (paramCode) codeInput.value = paramCode.toUpperCase();

  if (slug && paramPlate && paramCode) {
    void loadInfo();
    void runLookup(paramPlate, paramCode, true);
  } else {
    void loadInfo();
  }
})();
