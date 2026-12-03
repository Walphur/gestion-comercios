# GROWTH MASTER PLAN — WalQo

**Versión:** F0 · **Fecha:** 2026-12-02 · **Estado:** Auditoría completada. Esperando aprobación de Juan para F1.

---

## 1. Situación actual (snapshot real)

### Producto

| Dimensión | Estado real |
|---|---|
| Versión en producción | 1.3.57 |
| Rubros disponibles | 15 (12 comercio + 3 servicios + 2 Web-only) |
| Modalidades | Desktop (Tauri/Windows) + Web (walqo.pro/web) |
| Plans activos | Gratis · Permanente · Estándar mensual · Pro+ mensual |
| Trial base | 7 días (promo activa 30 días hasta 31/12/2026) |
| Conversión a pago | Manual vía WhatsApp — sin checkout automático |
| Analytics | Google Ads AW-773768520; UTM en site.js; sin GA4 |
| Embudo registrado | Download/Web → Registro in-app → Trial → (WhatsApp) |

### Sitio público (walqo.pro / github.com/Walphur/gestion-comercios)

- **Landing principal:** `docs/index.html` — ✅ CTAs a Desktop y Web
- **Precios:** `docs/precios/index.html` — ✅ existe, con plans y WhatsApp
- **Landing por rubro:** 14 páginas HTML en `docs/software-para-*/` — ✅ Implementadas
- **Descargas:** link directo a GitHub Releases — ✅
- **WalQo Web:** `docs/web/index.html` → redirect a walqo.pro/web — ✅
- **Legal / ayuda:** `docs/legal/` — ✅
- **Demo restaurante:** `docs/demo-restaurante/` — ✅
- **Demo celulares:** `docs/demo-celulares/` — ✅
- **Admin panel:** `docs/tools/licencias-admin.html` — ✅ protegido por ADMIN_SECRET

---

## 2. Objetivos de crecimiento

1. **Adquisición:** aumentar descargas de Desktop e inicios de WalQo Web
2. **Activación:** lograr que el comercio cargue al menos 1 producto y haga 1 venta en trial
3. **Conversión:** convertir trials activos en clientes pagos por WhatsApp
4. **Retención:** reducir churn mensual y activar renovaciones antes del vencimiento
5. **Métricas:** medir el embudo completo ads → landing → trial → configuración → 1ª venta → contacto

---

## 3. Estrategia comercial (decisiones de Juan, no implementar sin aprobación)

| Decisión | Estado |
|---|---|
| Trial objetivo: 30 días configurable desde backend | Parcial — hoy vía promos en código; sin UI admin para cambiar días base |
| Sin cobro automático al vencer | ✅ implementado |
| Conversión vía WhatsApp | ✅ implementado |
| Sin checkout/pagos automáticos | ✅ confirmado |
| Ads presupuesto chico; sin activar campañas automáticas | ✅ |
| Permanente solo Desktop | ✅ implementado |
| license-api es fuente de verdad | ✅ implementado |
| Una licencia = una modalidad | ✅ implementado |

---

## 4. Fases de crecimiento F0–F6

### F0 — Auditoría integral (en curso)
**Objetivo:** mapa honesto del estado real antes de cualquier inversión comercial.  
**Entregables:** 6 documentos en `docs/growth/`.  
**Resultado:** plataforma con producto funcional, analytics parcial, embudo sin instrumentación completa, trials activos pero sin medición de conversión en tiempo real.

### F1 — Fundamentos de medición (pendiente aprobación)
**Objetivo:** instrumentar el embudo real sin instalar herramientas pagas.  
**Tareas propuestas:**
- Agregar GA4 al sitio (complementa Google Ads existente — AW-773768520 solo mide conversiones, no el funnel completo)
- Eventos faltantes en site.js: `registro_completado`, `trial_iniciado`, `primera_venta`
- UTM persistente: guardar `utm_*` en `localStorage` en el primer hit y leerlo al crear cuenta
- Endpoint admin: `/admin/stats` ya existe — exponer métricas en dashboard mínimo
**Archivos:** `docs/assets/site.js`, `workers/license-api/src/index.ts`  
**Dependencia:** ninguna bloqueante  
**Riesgo:** bajo

### F2 — Optimización de activación (pendiente aprobación)
**Objetivo:** aumentar la tasa de comercios que hacen su primera venta en los primeros 7 días.  
**Tareas propuestas:**
- Dashboard de activación: identificar en qué paso se frena cada rubro
- Checklist "Arrancá con WalQo" mejorado por rubro (hoy existe en Inicio, es genérico)
- Email de bienvenida/recordatorio (requiere decisión: usar Resend u otro servicio)
- Deeplink desde email a pantalla específica
**Archivos:** `src/pages/Dashboard.tsx`, `src/db/settings.ts`  
**Dependencia:** F1 (tener datos para saber en qué paso se rompe)  
**Riesgo:** medio (email requiere infraestructura nueva)

### F3 — Conversión mejorada (pendiente aprobación)
**Objetivo:** aumentar la tasa de conversión trial → pago.  
**Tareas propuestas:**
- Recordatorios en-app más agresivos (hoy existe banner 7 días antes en Inicio)
- Página de expiración con CTA claro y número de WhatsApp
- Pre-llenado del mensaje de WhatsApp con rubro, versión y días de trial
- Descuento primer mes post-promo: hoy 50% en "Promo Fin de Año" — evaluar extensión
**Archivos:** `src/pages/Dashboard.tsx`, `src/config/trialPromo.ts`  
**Dependencia:** F1  
**Riesgo:** bajo-medio

### F4 — Contenido y SEO por rubro (pendiente aprobación)
**Objetivo:** aumentar tráfico orgánico de cada rubro.  
**Tareas propuestas:**
- Mejorar landings de rubro con capturas reales de la app (hoy son páginas estáticas simples)
- Schema markup por rubro (SoftwareApplication, FAQPage)
- Blog/guías por rubro (kiosco, peluquería, restó)
- Video spots V2 en cada landing (spots renderizados en `marketing/video/renders/v2/`)
**Archivos:** `docs/software-para-*/index.html`, `docs/assets/site.css`  
**Dependencia:** F0 (saber qué rubros tienen más potencial)  
**Riesgo:** bajo; esfuerzo alto de contenido

### F5 — Gastronomía como vertical de pago (pendiente aprobación)
**Objetivo:** comercializar gastronomía Web a bares, cafeterías y restós.  
**Prerequisito:** Playwright E2E local en verde + decisión sobre cobros parciales.  
**Tareas propuestas:**
- Cobros parciales y división de cuentas (hoy NI)
- E2E Web mozo/QR en harness real
- Landing dedicada gastronomía con demo funcional
- Pricing específico o plan Gastro
**Archivos:** `src/pages/Tables.tsx`, `workers/walqo-web/src/`  
**Dependencia:** G1 QA en verde  
**Riesgo:** alto (cobros parciales es complejo)

### F6 — Gimnasio + expansión verticals (pendiente aprobación)
**Objetivo:** comercializar gimnasio Web y evaluar nuevos verticals.  
**Tareas propuestas:**
- Gym Y2: socios ilimitados, clases avanzadas, app del socio
- Evaluación vertical electrónica (IMEI, dólar, usados): ya implementado — falta marketing
- Farmacia: lotes + ANMAT (si hay demanda)
**Archivos:** `src/pages/Gym*.tsx`, `workers/walqo-web/`  
**Dependencia:** F5  
**Riesgo:** alto

---

## 5. Prioridades inmediatas (F1)

```
1. GA4 en docs/ (complementa Google Ads — sin GA4 no hay datos de comportamiento en el sitio)
2. Evento trial_iniciado desde la app al license-api
3. UTM persistence en localStorage al llegar al sitio
4. Admin dashboard básico: trials activos, conversión %, rubro breakdown
```

---

## 6. Criterios de éxito por fase

| Fase | Métrica de éxito |
|---|---|
| F0 | Documentación completa; Juan aprueba estado real |
| F1 | Embudo instrumentado end-to-end; datos en /admin/stats |
| F2 | >50% de trials hacen ≥1 venta en 7 días |
| F3 | Conversión trial→pago ≥15% |
| F4 | +30% tráfico orgánico en landings de rubro |
| F5 | Gastronomía apta para ventas; 10 locales gastro activos |
| F6 | Gimnasio en producción estable; 5 clientes gym |

---

## 7. Resumen ejecutivo (9 puntos)

1. **Estado real del producto:** funcional en 15 rubros, 2 modalidades, con trial activo y promo vigente hasta 31/12/2026. Versión 1.3.57. Base técnica sólida.

2. **¿Listo para vender?** Sí para comercios generales (kiosco, ropa, peluquería, etc.) y para los servicios básicos. Gastronomía está implementada pero sin QA local completo ni cobros parciales; no recomendado comercializar restó/bar avanzado todavía.

3. **Mejoras de mayor impacto inmediato:** agregar GA4 (hoy solo hay Google Ads sin datos de comportamiento), persistir UTM desde el primer hit, instrumentar evento `trial_iniciado` en la app.

4. **¿Qué falta para el embudo completo?** Medición de activación (1ª venta dentro del trial), tracking de configuraciónm email de onboarding y un dashboard de métricas en tiempo real.

5. **Riesgos prioritarios:** (a) Trial base de 7 días es corto para rubros complejos — solo la promo lo extiende; sin promo activa, la conversión cae. (b) Sin GA4, no hay datos para optimizar landing/SEO. (c) Gastronomía sin cobros parciales limita su atractivo vs competencia.

6. **Oportunidades:** (a) Spots V2 renderizados y listos — subirlos a YouTube/Instagram genera contenido gratuito. (b) Promo Fin de Año activa hasta 31/12 — capitalizar con ads ahora. (c) 15 rubros con landings individuales es una ventaja SEO sub-aprovechada.

7. **Orden de ejecución sugerido:** F1 (medición) → F2 (activación) → F3 (conversión) → F4 (contenido) → F5 (gastro) → F6 (gym).

8. **Complejidad estimada:** F1 baja · F2 media · F3 baja-media · F4 media (contenido) · F5 alta · F6 alta.

9. **Decisiones que necesitan aprobación de Juan antes de implementar:**
   - ¿Usar GA4 o alternativa (Plausible, PostHog)?
   - ¿Trial base permanente en 30 días o mantener promos estacionales?
   - ¿Implementar email de onboarding? ¿Con qué servicio?
   - ¿Pricing específico para gastronomía?
   - ¿Avanzar a cobros parciales para bares/restós?

---

*F0 completado. Esperando aprobación de Juan para iniciar F1.*
