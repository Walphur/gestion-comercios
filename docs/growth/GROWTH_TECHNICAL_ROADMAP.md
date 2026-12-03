# ROADMAP TÉCNICO DE CRECIMIENTO — WalQo

**Fecha:** 2026-12-02 · **Versión app:** 1.3.57 · **Fases F0–F6**  
**Regla:** No implementar hasta aprobación de Juan. Este documento es planificación, no ejecución.

---

## Principios técnicos

1. No tocar precios, licencias ni reglas comerciales sin aprobación.
2. No agregar infraestructura de testing sin bug o feature real.
3. No publicar release sin que Juan diga "publicá".
4. Código nuevo → mismo repo, mismo stack (React 19, TypeScript, Tailwind 4, Tauri 2, Cloudflare Workers).
5. Mantener paridad Desktop/Web: lo que se agrega en un lado se analiza para el otro.
6. Gastronomía y Gimnasio son Web-only; no hay excepción.

---

## F0 — Auditoría integral ✅ COMPLETADA

**Objetivo:** mapa real del estado del producto.  
**Resultado:** 6 documentos en `docs/growth/`.  
**Criterio de aceptación:** Juan revisa y aprueba antes de F1.

---

## F1 — Fundamentos de medición

**Objetivo:** instrumentar el embudo end-to-end sin herramientas de pago obligatorias.  
**Estado:** Pendiente aprobación

### Tareas

| Tarea | Archivos | Descripción | Riesgo |
|---|---|---|---|
| F1.1 Activar GA4 | `docs/assets/site.js`, `docs/index.html` | Agregar snippet GA4 (G-XXXXXXXXXX); complementa Google Ads existente | Bajo |
| F1.2 UTM persistence | `docs/assets/site.js` | Guardar `utm_*` en `localStorage["walqo_utm"]` al primer hit | Bajo |
| F1.3 UTM → license-api | `src/components/AccountRegister`, `workers/license-api/src/index.ts` | Leer UTM al crear cuenta y enviarlo; guardar en `trial_events.acquisition_source` | Medio |
| F1.4 Evento `trial_started` | `src/lib/license.ts` o `AccountRegister` | POST a license-api con rubro, modality, app_version | Bajo |
| F1.5 Evento `first_sale_completed` | `src/db/sales.ts` (o context) | Detectar primer venta y enviar evento; solo una vez por licencia | Bajo |
| F1.6 Columna modality en trial_events | `workers/license-api/src/index.ts`, D1 migration | ALTER TABLE trial_events ADD COLUMN modality TEXT; rubro TEXT | Bajo |
| F1.7 Admin stats mejorado | `workers/license-api/src/index.ts` | Agregar breakdown por rubro y modality en /admin/stats | Bajo |

### Dependencias entre tareas
```
F1.1 → independiente
F1.2 → independiente
F1.3 → requiere F1.2
F1.4 → independiente
F1.5 → independiente
F1.6 → prerequisito de F1.3 y F1.4
F1.7 → requiere F1.6
```

### Módulos afectados
- `docs/assets/site.js`
- `src/components/AccountRegister.tsx` (o componente que maneja alta)
- `src/lib/license.ts`
- `src/db/sales.ts`
- `workers/license-api/src/index.ts`
- `workers/license-api/src/trialPromo.ts` (si se cambia TRIAL_BASE_DAYS)
- D1 schema (migration nueva)

### Tests mínimos
- Verificar que UTM llega a license-api en cuenta de prueba
- Verificar que /admin/stats muestra breakdown rubro
- Verificar que GA4 no duplica conversiones de Google Ads

### Criterio de aceptación
- GA4 activo y midiendo page_views
- UTM persiste desde primer hit de sitio hasta licencia creada
- /admin/stats retorna `rubro_breakdown` y `modality_breakdown`

---

## F2 — Optimización de activación

**Objetivo:** >50% de trials hacen ≥1 venta en los primeros 7 días.  
**Estado:** Pendiente aprobación · Dependencia: F1 (datos para saber en qué paso se rompe)

### Tareas

| Tarea | Archivos | Descripción | Riesgo |
|---|---|---|---|
| F2.1 Checklist activación por rubro | `src/pages/Dashboard.tsx` | Detectar progreso y mostrar pasos faltantes según rubro específico | Medio |
| F2.2 Instrucciones post-descarga | `docs/` nueva página o overlay | "Descarga iniciada — próximos pasos" con GIF o video | Bajo |
| F2.3 Email bienvenida día 0 | Nuevo servicio email (Resend u otro) | Requiere decisión de Juan sobre proveedor | Alto |
| F2.4 Email recordatorio día 3 sin venta | — | Requiere F2.3 y F1.5 | Alto |
| F2.5 Deeplink email → pantalla app | `src/` routing | URL scheme walqo:// para abrir pantalla desde email (solo Desktop) | Medio |
| F2.6 Mejorar mensaje WhatsApp | `src/lib/supportContact.ts` | Auto-incluir rubro, días trial restantes, versión en el link WA | Bajo |

### Módulos afectados
- `src/pages/Dashboard.tsx`
- `src/lib/supportContact.ts`
- Nuevo worker/servicio email (si se aprueba)

### Tests mínimos
- Verificar que el checklist detecta correctamente el estado por rubro
- Verificar que el link WA incluye los datos correctos

### Criterio de aceptación
- Tasa de "primera venta en 7 días" medible vía F1.5
- Link WA incluye rubro y versión

---

## F3 — Optimización de conversión

**Objetivo:** aumentar % trials que convierten a pago.  
**Estado:** Pendiente aprobación · Dependencia: F1 (datos base)

### Tareas

| Tarea | Archivos | Descripción | Riesgo |
|---|---|---|---|
| F3.1 Página de expiración | `src/pages/` nueva o modal | Pantalla clara al vencer con oferta, beneficios y CTA WA | Bajo |
| F3.2 Banner vencimiento enriquecido | `src/pages/Dashboard.tsx` | Incluir días restantes, oferta activa (50% si aplica), link WA enriquecido | Bajo |
| F3.3 Trial base 30 días permanente | `src/config/trialPromo.ts`, `workers/license-api/src/trialPromo.ts`, `src-tauri/src/license.rs` | Cambiar TRIAL_BASE_DAYS=30 — requiere rebuild y release | Medio |
| F3.4 Oferta post-trial | license-api | Email con oferta de 1er mes con descuento si no convirtió | Alto |
| F3.5 Re-engagement push | — | Notificación push desktop si no abre app en X días | Alto |

### Módulos afectados
- `src/pages/Dashboard.tsx`
- `src/config/trialPromo.ts`
- `workers/license-api/src/trialPromo.ts`
- `src-tauri/src/license.rs` (Rust rebuild)
- Nuevo servicio email (si se aprueba en F2.3)

### Riesgo F3.3 (Trial base 30 días)
Cambiar `TRIAL_BASE_DAYS` requiere:
1. Cambiar en `src/config/trialPromo.ts`
2. Cambiar en `workers/license-api/src/trialPromo.ts` y redeploy del worker
3. Cambiar en `src-tauri/src/license.rs` y rebuild completo + nuevo release
4. Verificar que las promos existentes (que ya tienen 30 días) no se solapan con el nuevo base

### Criterio de aceptación
- Conversión trial→activación sube al menos 5pp sobre baseline F1
- Tasa de trials que llegan al día 7 sin venta medida

---

## F4 — Contenido y SEO por rubro

**Objetivo:** aumentar tráfico orgánico 30%+ en landings de rubro.  
**Estado:** Pendiente aprobación · Dependencia: F0 (mapa de rubros)

### Tareas

| Tarea | Archivos | Descripción | Riesgo |
|---|---|---|---|
| F4.1 Capturas reales por rubro | `docs/software-para-*/`, `docs/assets/shots/` | Screenshots actualizados de la app por rubro | Bajo |
| F4.2 Videos V2 en landings | `docs/software-para-*/` | Embeber spots V2 (ya renderizados en `marketing/video/renders/v2/`) | Bajo |
| F4.3 Schema markup JSON-LD | `docs/` todas las landings | SoftwareApplication + FAQPage + BreadcrumbList | Bajo |
| F4.4 Open Graph / og:image | `docs/` | Meta tags sociales con imagen por rubro | Bajo |
| F4.5 sitemap.xml generado | Scripts o manual | Listar todas las URLs de docs/ en sitemap.xml | Bajo |
| F4.6 robots.txt | `docs/robots.txt` | Verificar que existe y es correcto | Bajo |
| F4.7 Artículos/guías por rubro | `docs/guias/` o nuevo directorio | 1–2 artículos por rubro top (kiosco, peluquería, restó) | Medio |

### Módulos afectados
- `docs/software-para-*/index.html` (15 archivos)
- `docs/assets/site.css`
- Nuevo: `docs/sitemap.xml`, `docs/robots.txt`

### Criterio de aceptación
- Schema markup validado en Google Rich Results Test
- sitemap.xml enviado a Search Console
- Incremento de impresiones orgánicas en 60 días

---

## F5 — Gastronomía como vertical de pago

**Objetivo:** gastronomía lista para comercialización activa.  
**Estado:** Bloqueado por G1 sin QA local verificado  
**Prerequisito estricto:** Playwright local en verde + decisión cobros parciales

### Tareas

| Tarea | Archivos | Descripción | Riesgo | Bloquea |
|---|---|---|---|---|
| F5.0 QA local G1 | `tests/gastronomia/` | Correr Playwright local; resolver EPERM | Medio | Todo F5 |
| F5.1 Cobros parciales | `src/pages/Tables.tsx`, `src/db/tables.ts` | Elegir ítems a cobrar; resto sigue abierto | Alto | Bar/restó |
| F5.2 División de cuenta | — | Split entre comensales | Alto | Bar |
| F5.3 E2E Web mozo/QR | `tests/gastronomia/web-qr-mozo.spec.ts` | Harness con `WALQO_WEB_E2E_URL` | Medio | — |
| F5.4 Comisiones mozos QA | `tests/gastronomia/comisiones-mozos.spec.ts` | Correr smoke E2E; calcular % | Medio | — |
| F5.5 Landing gastronomía mejorada | `docs/software-para-restaurantes/` | Copy específico bar/cafetería/restó + demo | Bajo | — |
| F5.6 Pricing o plan Gastro | `src/config/pricing.ts` | ¿Plan específico? Decisión comercial de Juan | — | Comercial |

### Criterio de aceptación
- Playwright gastro en verde localmente
- Cobros parciales implementados y testeados
- 10 locales gastro activos en producción

---

## F6 — Gimnasio + expansión verticals

**Objetivo:** gimnasio Web estable y evaluación de nuevos verticals.  
**Estado:** Dependencia F5

### Tareas

| Tarea | Archivos | Descripción | Riesgo |
|---|---|---|---|
| F6.1 Gym Y2: app del socio | `workers/walqo-web/`, `workers/catalogo-movil/` | Auto check-in, consulta membresía | Alto |
| F6.2 Marketing gimnasio | `docs/software-para-gimnasios/` | Landing mejorada + demo funcional | Bajo |
| F6.3 Electrónica: marketing | `docs/software-para-electronica/` | IMEI, dólar, usados — diferenciador fuerte | Bajo |
| F6.4 Farmacia ANMAT (evaluar) | — | Solo si hay demanda real | Muy alto |
| F6.5 Nuevos verticals | — | Según métricas F1-F4 de rubros con mayor conversión | Variable |

---

## Resumen de dependencias entre fases

```
F0 (completado)
  └── F1 (medición) — sin dependencias de código
        ├── F2 (activación) — requiere datos de F1
        │     └── F3 (conversión) — requiere métricas de F2
        └── F4 (SEO/contenido) — paralela a F2/F3
              └── F5 (gastro) — requiere G1 QA local
                    └── F6 (gym + verticals)
```

---

## Riesgos técnicos transversales

| Riesgo | Severidad | Mitigación |
|---|---|---|
| Trial de 7 días post-promo (01/01/2027) | Alto | F3.3 en pausa; promo nueva o cambio base |
| machine_id inestable (reinstalación) | Medio | Manejar caso: mismo email, nuevo machine_id |
| D1 schema migrations en producción | Medio | Siempre backward-compatible; probar en staging |
| Rust rebuild para cambiar trial base | Medio | Coordinar con release normal |
| Cobros parciales (gastro): complejidad alta | Alto | No iniciar sin diseño UX aprobado |
| Sin GA4: datos incompletos para decisiones | Alto | F1.1 es la tarea de mayor prioridad relativa |
| Email marketing: deliverability y costos | Medio | Elegir proveedor con plan gratuito generoso (Resend: 3k emails/mes gratis) |
| Atribución multi-touch no implementada | Medio | Aceptable en F1; mejorar en F3 |

---

## Archivos clave de referencia

| Propósito | Archivo |
|---|---|
| Precios y topes | `src/config/pricing.ts` |
| Entitlements por plan | `src/config/planEntitlements.ts` |
| Rubros | `src/config/rubros.ts` |
| Modalidades | `src/config/modality.ts` |
| Trial promos | `src/config/trialPromo.ts` (TS) · `workers/license-api/src/trialPromo.ts` (worker) |
| Support/WA | `src/config/support.ts` |
| License API (backend) | `workers/license-api/src/index.ts` |
| Analytics sitio | `docs/assets/site.js` |
| TrialOffer (UI) | `src/pages/TrialOffer.tsx` |
| Dashboard | `src/pages/Dashboard.tsx` |
| Gastronomy Matrix | `docs/strategy/GASTRONOMY_STATUS_MATRIX.md` |
