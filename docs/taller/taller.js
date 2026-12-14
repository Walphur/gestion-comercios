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

  function fieldLine(label, value) {
    const v = value && String(value).trim ? String(value).trim() : "";
    if (!v) return "";
    return `<p><strong>${escapeHtml(label)}:</strong> ${escapeHtml(v)}</p>`;
  }

  function renderChecklistHtml(cl) {
    if (!cl || typeof cl !== "object") return "";
    const blocks = [];

    if (cl.pct && Object.keys(cl.pct).length > 0) {
      const rows = Object.entries(cl.pct)
        .map(([key, val]) => {
          const pct = Math.max(0, Math.min(100, Math.round(Number(val) || 0)));
          const label = PCT_LABELS[key] || key;
          const isBad = cl.bad && cl.bad[key] === true;
          return `<div class="pct-row">
            <div class="pct-head">
              <span>${escapeHtml(label)}${isBad ? '<span class="bad-badge">Mal estado</span>' : ""}</span>
              <span class="pct-val">${pct}%</span>
            </div>
            <div class="pct-bar"><div class="pct-fill ${pctTone(pct)}" style="width:${pct}%"></div></div>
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
          return `<div class="kv-item">
            <span class="kv-label">${escapeHtml(label)}</span>
            <span class="kv-value">${dot}${escapeHtml(display)}${
              isBad ? '<span class="bad-badge">Revisar</span>' : ""
            }</span>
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
        return `<div class="kv-item">
          <span class="kv-label">${escapeHtml(label)}</span>
          <span class="kv-value">${escapeHtml(val)}${
            isBad ? '<span class="bad-badge">Mal estado</span>' : ""
          }</span>
        </div>`;
      });
      const toggleRows = toggleEntries.map(([key, val]) => {
        const label = TOGGLE_LABELS[key] || key;
        return `<div class="kv-item">
          <span class="kv-label">${escapeHtml(label)}</span>
          <span class="kv-value">${val ? "Sí" : "No"}</span>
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
          const faults =
            Array.isArray(t.faults) && t.faults.length ? ` · ${t.faults.join(", ")}` : "";
          const note = t.note ? ` — ${t.note}` : "";
          return `<div class="kv-item">
            <span class="kv-label">Rueda ${escapeHtml(t.label)}</span>
            <span class="kv-value">${Math.round(Number(t.pct) || 0)}%${escapeHtml(faults + note)}</span>
          </div>`;
        })
        .join("");
      blocks.push(`<div class="tech-group">
        <div class="tech-group-title">Neumáticos</div>
        <div class="kv-grid">${rows}</div>
      </div>`);
    }

    if (Array.isArray(cl.components) && cl.components.length > 0) {
      const chips = cl.components
        .map((c) => `<span class="chip">${escapeHtml(c)}</span>`)
        .join("");
      blocks.push(`<div class="tech-group">
        <div class="tech-group-title">Componentes observados</div>
        <div class="chip-list">${chips}</div>
      </div>`);
    }

    if (Array.isArray(cl.findings) && cl.findings.length > 0) {
      const list = cl.findings.map((f) => `<li>${escapeHtml(f)}</li>`).join("");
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
              <img src="./croquis/view-${v}.png" alt="Croquis ${escapeHtml(VIEW_LABELS[v])}" loading="lazy" />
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
          .map((c) => `<span class="chip">${escapeHtml(c)}</span>`)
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

    return blocks.join("");
  }

  function printInspection(ins, plate, biz) {
    const cl = ins.checklist || null;
    const pctRows =
      cl?.pct
        ? Object.entries(cl.pct)
            .map(([k, v]) => `<li><strong>${escapeHtml(PCT_LABELS[k] || k)}:</strong> ${Math.round(Number(v) || 0)}%</li>`)
            .join("")
        : "";
    const textRows =
      cl?.text
        ? Object.entries(cl.text)
            .map(([k, v]) => {
              const lvl = OIL_KEYS.has(k) ? OIL_LEVELS[String(v).toLowerCase()]?.label : null;
              return `<li><strong>${escapeHtml(TEXT_LABELS[k] || k)}:</strong> ${escapeHtml(lvl || v)}</li>`;
            })
            .join("")
        : "";
    const comps =
      cl?.components?.length
        ? `<p><strong>Componentes observados:</strong> ${escapeHtml(cl.components.join(", "))}</p>`
        : "";

    const html = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"/>
<title>${escapeHtml(ins.inspection_number)}</title>
<style>
@page{margin:14mm}body{font-family:system-ui,sans-serif;font-size:12px;color:#0f172a;line-height:1.45}
h1{font-size:18px;margin:0 0 6px}h2{font-size:14px;margin:14px 0 6px}
ul{margin:4px 0 10px;padding-left:18px}.muted{color:#64748b;font-size:11px}
</style></head><body>
<h1>Revisión técnica ${escapeHtml(ins.inspection_number)}</h1>
<p class="muted">${escapeHtml(biz)} · Patente ${escapeHtml(plate)} · ${formatWhen(ins.date)}</p>
${ins.order_number ? fieldLine("Orden vinculada", ins.order_number) : ""}
${ins.odometer_km != null ? fieldLine("Kilometraje", `${Math.round(ins.odometer_km).toLocaleString("es-AR")} km`) : ""}
${fieldLine("Combustible", ins.fuel_level)}
${fieldLine("Recibido por", ins.received_by)}
${pctRows ? `<h2>Frenos y amortiguadores</h2><ul>${pctRows}</ul>` : ""}
${textRows ? `<h2>Fluidos y estado mecánico</h2><ul>${textRows}</ul>` : ""}
${comps}
${fieldLine("Exterior", ins.exterior_condition)}
${fieldLine("Interior", ins.interior_condition)}
${fieldLine("Reportado", ins.customer_reported)}
${fieldLine("Observaciones", ins.notes)}
<p class="muted" style="margin-top:20px">Historial técnico del vehículo · WalQo</p>
<script>window.onload=function(){window.print();}</script>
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
          const obsHtml = [
            fieldLine("Recibido por", ins.received_by),
            fieldLine("Exterior", ins.exterior_condition),
            fieldLine("Interior", ins.interior_condition),
            fieldLine("Reportado", ins.customer_reported),
            fieldLine("Observaciones", ins.notes),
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
        printInspection(ins, vehicle.plate, lastLookup.business_name || "Taller");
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
