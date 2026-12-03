# QA visual final — capturas y web comercial WalQo

Fecha: **2026-12-02**  
Alcance: validación post-auditoría (`AUDITORIA-CAPTURAS.md`) + corrección del recorte restante en home.  
**Sin commit / push / publicación** (pedido explícito).

Evidencias: `docs/marketing/qa-visual/`  
Script: `node scripts/marketing/qa-visual-capturas.mjs`

---

## 1. Páginas revisadas

| ID | Ruta | Rubro |
|----|------|--------|
| home | `/` | Home comercial (laptop, app-frame, shot-crop, rubro-shot, phone) |
| kiosco | `/software-para-kioscos/` | Kiosco / almacén |
| gastro | `/software-para-restaurantes/` | Gastronomía |
| ropa | `/software-para-tiendas-de-ropa/` | Indumentaria |
| ferreteria | `/software-para-ferreterias/` | Ferretería |
| general | `/software-para-comercios/` | General |

También auditados exports: `docs/marketing/facebook/**` (45 JPG).

---

## 2. Resoluciones probadas

| Viewport | Uso | Home | Rubros | Overflow horizontal |
|----------|-----|------|--------|---------------------|
| 1920×1080 | Desktop grande | Verificado | Verificado | No |
| 1440×900 | Notebook | Verificado | Verificado | No |
| 1366×768 | Notebook compacto | Verificado | Verificado | No |
| 1024×768 | Tablet horizontal | Verificado | Verificado | No |
| 768×1024 | Tablet vertical | Verificado | Verificado | No |
| 390×844 | Celular | Verificado | Verificado | No |

Capturas viewport: `qa-visual/viewports/<pagina>__<res>.png` (+ `__media.png` donde aplica).  
Re-chequeo post-fix: `qa-visual/before-after/home-AFTER-*.png` y `*-AFTER-1440.png`.

---

## 3. Selectores CSS auditados

| Selector | Archivo | object-fit | Criterio |
|----------|---------|------------|----------|
| `.laptop-screen img` | `walqo.css` | **contain** | OK — captura completa |
| `.app-frame > img` | `walqo.css` | **contain** | OK |
| `.sticky-shot` | `site.css` | **contain** | OK |
| `.panel img` | `site.css` | **contain** | OK |
| `.shot-frame img` / `.main-win img` | `site.css` | **contain** | OK |
| `.phone img` | `walqo.css` | **cover** | Justificado (mock vertical) |
| `.zoom-*` | `walqo.css` | crop decorativo | Justificado (detalle ampliado) |
| `.shot-crop img` | `walqo.css` | **contain** *(antes: fill + zoom 140%)* | Corregido en este QA |
| `.rubro-shot img` | `walqo.css` | **contain** *(antes: fill + translate -15.5%)* | Corregido en este QA |

Generador FB (`prepare-facebook-shots.mjs`): `scale=…decrease` + `pad=…:#0b1220` — **sin cover**.

---

## 4. Capturas que pasan

### Facebook (exports)

| Check | Resultado |
|-------|-----------|
| 45 JPG presentes | OK |
| 1080×1080 | Dimensiones correctas |
| 1200×630 | Dimensiones correctas |
| contain + pad | OK (muestra completa UI; letterbox marca) |
| Fondo pad | ~`#0b1220` (JPEG ≈ `0B1420` en esquina) |
| Sidebar / header / carrito / totales | Visibles en muestras kiosco/caja, inicio, etc. |
| Sin deformación | Proporción fuente preservada |

Muestras en `qa-visual/facebook/`.

### Web comercial (post-fix)

| Área | Resultado |
|------|-----------|
| Hero laptop | Sidebar + dashboard visibles |
| `.app-frame` (POS, cobro, reportes) | Completos con contain |
| `.shot-crop` (productos / stock) | **Tras fix:** UI completa con menú |
| `.rubro-shot` cards | **Tras fix:** contain, sin pan forzado |
| Landing rubros kiosco / gastro | Shots reales del rubro, legibles |
| Overflow X en 6 viewports | Ninguno |

---

## 5. Capturas / selectores que fallaban

| Hallazgo | Severidad | Estado |
|----------|-----------|--------|
| `.shot-crop` / `.rubro-shot` con `width:140%` + `translateX(-15.5%)` ocultaban sidebar | Alta | **Corregido** |
| Hover mobile aún con `translateX(-15.5%)` | Media | **Corregido** |
| Landing indumentaria usa shot de stock kiosco | Documentación (proxy) | Pendiente de captura propia |
| Landing ferretería usa `kiosco/app-inicio.jpg` | Documentación (proxy) | Pendiente o sustituir por `ferreteria/app-reportes.jpg` con OK comercial |
| FB pad auto-check del script (corner null / JPEG) | Falso negativo | Manual OK |

Ninguna fuente 1440×900 de `docs/assets/shots/` auditada resultó incompleta en origen para kiosco POS/inicio/cobrar/stock (chrome completo).

---

## 6. Correcciones realizadas (solo problemas comprobados)

1. **`docs/assets/walqo.css`**
   - `.shot-crop img` / `.rubro-shot img` → `object-fit: contain`, sin zoom 140%.
   - Fondos de marco `#0b1220`; aspect-ratio `16 / 10`.
   - Hover: scale leve / none (sin pan lateral).
2. **Evidencias QA** en `docs/marketing/qa-visual/` (no se reemplazaron assets comerciales ni JPG de Facebook).
3. Script reutilizable `scripts/marketing/qa-visual-capturas.mjs`.

No se regeneró Facebook (ya correcto). No se cambió copy comercial ni HTML de landings (proxies solo documentados).

---

## 7. Evidencias antes / después

| Evidencia | Ruta |
|-----------|------|
| shot-crop ANTES (sin sidebar) | `qa-visual/before-after/shot-crop-BEFORE.png` |
| shot-crop DESPUÉS (con sidebar) | `qa-visual/before-after/shot-crop-AFTER.png` |
| rubro-shot ANTES / DESPUÉS | `qa-visual/before-after/rubro-shot-*.png` |
| Home post-fix 1920 / 1366 / 390 | `qa-visual/before-after/home-AFTER-*.png` |
| Raw JSON Playwright | `qa-visual/raw-results.json` |
| Viewports completos (pre-fix home media + todas las páginas) | `qa-visual/viewports/` |

---

## 8. Proxies identificados

| Uso | Se presenta como | Fuente real | Tipo |
|-----|------------------|-------------|------|
| FB `ropa/productos-*` | Indumentaria | `general/app-productos.jpg` | Proxy |
| FB `ropa/stock-1080` | Indumentaria | `kiosco/app-stock.jpg` | Proxy |
| FB `ropa/pos-1080` | Indumentaria | `marketing/shots/pos.png` | Proxy / mock marketing |
| FB `ropa/listado-1080` | Indumentaria | `marketing/shots/productos.png` | Proxy / mock |
| FB `ferreteria/productos-1080` | Ferretería | `general/app-productos.jpg` | Proxy |
| FB `ferreteria/stock-1080` | Ferretería | `kiosco/app-stock.jpg` | Proxy |
| Landing `/software-para-tiendas-de-ropa/` | Indumentaria | `kiosco/app-stock.jpg` | Proxy |
| Landing `/software-para-ferreterias/` | Ferretería | `kiosco/app-inicio.jpg` | Proxy |
| FB ferretería reportes | Ferretería | `ferreteria/app-reportes.jpg` | **Captura real** |
| Kiosco / gastro landings (shots propios) | Su rubro | `kiosco/*`, `gastronomia/*` | **Captura real** |

No presentar los proxies como “pantalla exclusiva del rubro”.

---

## 9. Capturas específicas pendientes

| Pendiente | Motivo | Acción |
|-----------|--------|--------|
| Indumentaria: talles / colores / variantes | No hay shot de UI de variantes | Nueva captura cuando se use comercialmente |
| Ferretería: catálogo / inicio del rubro | Landing y FB productos usan proxy | Capturar o autorizar usar `app-reportes` / productos ferretería |
| Ropa FB pack completo | Solo proxies | Misma captura de variantes + POS ropa |

No se desarrollaron pantallas nuevas para fabricar estas imágenes.

---

## 10. Resultado general

| Criterio | Estado |
|----------|--------|
| Exports FB contain + pad, sin cover | **Aprobado** |
| Proporciones sin deformar | **Aprobado** |
| Selectores full-app con contain (incl. shot-crop / rubro-shot) | **Aprobado** (tras fix de este QA) |
| Phone + zoom con cover | **Aprobado** (justificado) |
| 6 viewports sin overflow; capturas legibles | **Aprobado** |
| Proxies etiquetados; pendientes claros | **Documentado** |
| Commit / push / publish | **No realizados** (restricción) |

**Veredicto:** apto para uso comercial de capturas completas, con la salvedad de **proxies de indumentaria/ferretería** hasta tener shots propios.

Para repetir QA: `node scripts/marketing/qa-visual-capturas.mjs` (sirve `docs/` en local + Playwright).
