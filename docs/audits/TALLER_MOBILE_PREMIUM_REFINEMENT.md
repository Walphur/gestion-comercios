# Taller mobile — premium refinement (peritaje phone)

Fecha: 2026-12-04 (validación + croquis v3)  
Alcance: UI aditiva del wizard de ingreso en `workers/catalogo-movil` (+ croquis PC en paridad).  
**Sin** commit / push / publish / wrangler / release. **Sin** migraciones DB ni cambios de reglas OT / draft / sync más allá del view id aditivo `"top"`.

---

## Visual comparison (before → v2 → v3)

| | Path |
| --- | --- |
| **Before** | `docs/marketing/qa-visual/taller-peritaje-premium/mobile-refine/` (96 PNG) |
| **After chrome (v2)** | `docs/marketing/qa-visual/taller-peritaje-premium/mobile-refine-v2/` (96 PNG + findings) |
| **After croquis (v3)** | `docs/marketing/qa-visual/taller-peritaje-premium/mobile-refine-v3/` (96 PNG + 2 croquis mid + findings + smoke) |

### Conclusiones before → v2 (pasos 1–6, sample 390×844)

| Paso | Before (`mobile-refine`) | After v2 | Verdict |
| --- | --- | --- | --- |
| 1 Vehículo | Progress sticky en flujo; acciones 2×2 + primary ancho | Progress fijo medido; título libre (`firstTop≈160` vs `progBottom≈138`); acciones compactas | **Pass** chrome |
| 2 Tren | % sin etiqueta semántica clara | Chips Buen desgaste / Atención / Crítico | **Pass** (UI only) |
| 3 Fluidos | Swatches OK | Misma lógica; tipografía/grupos refinados | **Pass** |
| 4 Tablero | Sin agrupación fuerte | ABS · Testigos agrupados | **Pass** |
| 5 General | Croquis 4 vistas sedan usable | Mismo chrome; croquis aún 4 vistas en v2 | **Pass** chrome |
| 6 Resumen | Bloque “Informe” ruidoso | Secciones Vehículo / Cliente / Mecánica / Marcas | **Pass** |

Métricas v2 (`findings.json`): **48 casos, `bad: []`** — sin overflow-x, overlap actions/tabbar, ni `progressCoversFirst`.

### Conclusiones v2 → v3 (croquis)

- Chrome de pasos 1–6 **sin rediseño** (mismo layout 3 zonas).
- Paso 5 croquis: **5 vistas** (Frente · Superior · Atrás · Izquierda · Derecha), planos técnicos con paneles + etiquetas de zona opcionales (C1/F1…, S1–S4, T1–T3, L/R1–4).
- Marcas 0–1 + 6 kinds intactos; seed QA incluye marca `top`.
- Evidencia croquis: `…/mobile-refine-v3/light-390x844-step5-croquis-mid.png` (y dark).

---

## Functional / nav / croquis validation

| Check | Result | Notes |
| --- | --- | --- |
| 5 vistas en DOM | **Pass** | `front,top,rear,left,right` |
| Marcas seed + add/edit/delete | **Pass** | Smoke harness 10/10 |
| Draft save/restore (`localStorage`) | **Pass** | key `walqo_taller_ingreso_draft_v1` |
| Step nav 1↔6 | **Pass** | `__qaShowStep` |
| Scroll / chrome tokens / teclado focus | **Pass** | `--taller-progress-h`, `--taller-top-chrome` |
| Overflow-x | **Pass** | no horizontal scroll |
| OT → PC sync | **Could-not-run (live)** | Solo code path: `phoneWorkshopBridge` resume marcas + label `top` aditivo. Sin bridge PC local en esta sesión. Old marks front/rear/left/right sin migración. |

Smoke: `docs/marketing/qa-visual/taller-peritaje-premium/mobile-refine-v3/smoke-results.json` → **10/10**.

---

## Automated tests

| Suite | Result | Detail |
| --- | --- | --- |
| `node scripts/marketing/qa-taller-mobile-refine.mjs` → **v3** | **Passed** | 48 shot pairs, `bad: []` (light/dark × 4 viewports × 6 steps) |
| Baseline v2 findings (pre-croquis) | **Passed** (evidencia previa) | `mobile-refine-v2/findings.json` → `bad: []` |
| Harness smoke (`_tmp_taller_smoke.mjs`) | **Passed** | 10/10 functional |
| Playwright E2E app (`tests/`) | **Could-not-run** (peritaje phone) | No existe spec de wizard phone/peritaje. Único hit “taller”: `tests/ordenes/cuotas-credito.spec.ts` (crédito en OT Desktop, project `tauri-e2e`) — requiere app Tauri en `:1420` + globalSetup; fuera de alcance y no cubre croquis/phone. |

### Env limits

- Harness = extracto estático de `PHONE_PAGE` (sin API real, sin Durable Object, sin PC bridge).
- Sync OT→PC no verificable end-to-end sin WalQo Desktop abierto + worker catalogo-movil.
- E2E Tauri no ejecutado (sin servidor e2e / pedido de no ship).

---

## Croquis 5-view replacement notes

**Additive only:** `BodyMarkView` / `TALLER_BODY_VIEWS` += `"top"` (`Superior`).  
No DB migration. `normalizeBodyMarks` acepta `top`; marcas viejas front/rear/left/right sin cambio.

| Archivo | Cambio |
| --- | --- |
| `src/lib/workshopChecklist.ts` | `BODY_MARK_VIEWS` + label Superior |
| `src/lib/phoneWorkshopBridge.ts` | label `top` en resumen exterior (aditivo) |
| `src/components/WorkshopBodyMapPanel.tsx` | SVG planos técnicos 5 vistas; grid `sm:grid-cols-3` |
| `workers/catalogo-movil/src/phone.ts` | `tallerBodySvg` + `TALLER_BODY_VIEWS` con Superior |
| `scripts/marketing/qa-taller-mobile-refine.mjs` | output → `mobile-refine-v3`; seed marca `top` |

Estilo: stroke `currentColor` (theme-adaptable), fills suaves, paneles separados, labels de zona opcionales baja opacidad, viewBox **120×100**, coords marca **0–1**.  
Kinds/colores: rayon / golpe / abolladura / faltante / rotura / otro — sin cambio.

---

## Evidence paths

```
docs/marketing/qa-visual/taller-peritaje-premium/
  mobile-refine/          # before
  mobile-refine-v2/       # chrome refine baseline (0 issues)
  mobile-refine-v3/       # post croquis 5-view (0 issues + smoke + croquis mid)
```

Patrón shots: `{light|dark}-{360x780|390x844|430x932|768x1024}-step{1–6}-{slug}-{top|end}.png`

---

## Pending issues

1. **Worker / web / release no desplegados** (pedido explícito: no ship).
2. Sync OT→PC: falta prueba con PC bridge real.
3. E2E Playwright de peritaje phone: no existe; no inventar suite (e2e-policy).
4. Tablet 768: 5 croquis en grid 2 cols → fila impar; aceptable, densificar después si hace falta.
5. Labels de zona son tipográficas (no hit-targets por panel); el tap sigue siendo coords relativas en el SVG completo.

---

## Confirmation

- **No commit / no push / no publish / no wrangler / no release.**
- Solo UI + view id aditivo `"top"`; sin migraciones; damage kinds / % / inventory / draft semantics intactos.

---

## Croquis blueprint + fuel gauges (v1) — 2026-12-04

Reemplazo total de los SVG del croquis (planos técnicos sedan según referencia) + medidor de combustible analog/digital.

| Cambio | Detalle |
| --- | --- |
| SVGs | Nuevos módulos `tallerBodySvgs.ts` / `bodySvgData.ts` + `CarBodySilhouette`; viejos path sets eliminados. Glass `#D9E4F2`, stroke navy/`currentColor`, viewBox **120×100**, coords **0–1**. |
| Fuel | `fuel_pct` (null=sin indicar, 0=vacío) + `fuel_gauge` (`analog`\|`digital`) en `WorkshopIntakeExtras` / draft; `fuel_level` legible para prints/PC. |
| UI | Phone step 5 + `FuelLevelPicker` PC (reloj / barra, drag, reserva). |
| QA | `docs/marketing/qa-visual/taller-peritaje-premium/croquis-fuel-v1/` + `scripts/marketing/qa-croquis-fuel-v1.mjs` |

**Sin ship.** Sin migraciones DB. Kinds / OT / draft semantics intactos salvo campos aditivos de fuel.
