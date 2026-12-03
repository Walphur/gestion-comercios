# ESTADO COMERCIAL ACTUAL — WalQo

**Fecha:** 2026-12-02 · **Versión app:** 1.3.57 · **Auditoría:** F0

---

## 1. Sitio público (walqo.pro / docs/)

| Sección | URL | Estado | Evidencia |
|---|---|---|---|
| Landing principal | `/` (`docs/index.html`) | ✅ Implementado | CTAs Desktop + Web; promo strip activa |
| Precios | `/precios/` (`docs/precios/index.html`) | ✅ Implementado | Plans con WhatsApp CTA |
| WalQo Web | `/web/` (`docs/web/index.html`) | ✅ Implementado | Redirect a walqo.pro/web |
| App celular | `/celular/` | ✅ Implementado | — |
| Guías | `/guias/` | ✅ Implementado | — |
| Legal/privacidad | `/legal/` | ✅ Implementado | privacidad, términos, soporte |
| Sitemap/SEO | — | ⚠️ Parcial | No se verificó sitemap.xml generado |
| Blog/artículos | — | ❌ No encontrado | — |
| Registro web (form) | — | ❌ No encontrado | Registro solo en la app (in-app) |

### Landings por rubro (docs/software-para-*)

| Rubro | URL | Estado |
|---|---|---|
| Kiosco/Almacén | `/software-para-kioscos/` | ✅ |
| Supermercado | `/software-para-supermercados/` | ✅ |
| Farmacia | `/software-para-farmacias/` | ✅ |
| Ropa/Indumentaria | `/software-para-tiendas-de-ropa/` | ✅ |
| Ferretería | `/software-para-ferreterias/` | ✅ |
| Petshop | `/software-para-pet-shop/` | ✅ |
| Panadería | `/software-para-panaderias/` | ✅ |
| Restaurante/Gastro | `/software-para-restaurantes/` | ✅ |
| Verdulería | `/software-para-verdulerias/` | ✅ |
| Librería | `/software-para-librerias/` | ✅ |
| Electrónica | `/software-para-electronica/` | ✅ |
| Taller | `/software-para-talleres/` | ✅ |
| Peluquería | `/software-para-peluquerias/` | ✅ |
| Consultorio | `/software-para-consultorios/` | ✅ |
| Gimnasio | `/software-para-gimnasios/` | ✅ |
| General/Comercios | `/software-para-comercios/` | ✅ |
| Punto de venta | `/sistema-punto-de-venta/` | ✅ |
| Gestión stock | `/gestion-de-stock/` | ✅ |
| Funciones | `/funciones/` | ✅ |

**Observación:** Hay más landings que rubros en la app. Algunas son temáticas (POS, stock). Calidad del contenido a revisar en F4.

---

## 2. Precios publicados

| Plan | Precio publicado | Código | Concordancia |
|---|---|---|---|
| Gratis | — (sin precio, limitaciones) | `pricing.ts`: free | ✅ |
| Permanente | `$12,000` pago único | `PRICE_BASIC_ONETIME_ARS = 12_000` | ✅ |
| WalQo Completo (Estándar) | `$35,000/mes` | `PRICE_BASIC_MONTHLY_ARS = 35_000` | ✅ |
| WalQo Pro+ | `$60,000/mes` | `PRICE_PRO_MONTHLY_ARS = 60_000` | ✅ |
| Trimestral Estándar | `~$94,500` (10% off) | `quarterPriceArs()` | ✅ |
| Trimestral Pro | `~$162,000` (10% off) | `quarterPriceArs()` | ✅ |
| Anual Estándar | `$350,000` (12 meses por 10) | `annualPriceArs()` | ✅ |
| Anual Pro | `$600,000` (12 meses por 10) | `annualPriceArs()` | ✅ |

**⚠️ Nota:** Los precios están en pesos argentinos. No se verificó si están actualizados en la página de precios pública respecto al código. Verificar manualmente si cambió el copy.

---

## 3. Registro y login

| Componente | Ubicación | Estado | Notas |
|---|---|---|---|
| TrialOffer (bienvenida) | `src/pages/TrialOffer.tsx` | ✅ Implementado | Selector Desktop/Web, botón trial, botón free, ya tengo cuenta |
| AccountRegister | `src/components/AccountRegister` | ✅ Implementado | 4 pasos: negocio, rubro, preguntas, cuenta |
| AccountLogin | `src/components/AccountLogin` | ✅ Implementado | — |
| Login PIN | `src/pages/Login.tsx` | ✅ Implementado | PIN por empleado; recuperación por clave de licencia |
| Registro vía sitio web | — | ❌ No encontrado | Solo in-app |
| Verificación de email | Via license-api | ✅ Parcial | Modality se fija al verificar (source=signup) |

**Flujo real de registro:**
1. Usuario abre TrialOffer → elige Desktop o Web
2. Click "Probar Pro N días gratis" → `AccountRegister`
3. Ingresa nombre del negocio → elige rubro → preguntas opcionales → email+contraseña
4. Licencia trial creada en license-api con `machine_id`
5. App entra en modo trial

---

## 4. Descargas

| Canal | URL | Estado |
|---|---|---|
| Instalador Windows | GitHub Releases latest | ✅ |
| WalQo Web (sin instalación) | walqo.pro/web/ | ✅ |
| App celular (mozo/catálogo) | walqo.pro/mozo / walqo.pro/celular | ✅ |
| Mac / Linux | — | ❌ No disponible |
| Play Store / App Store nativa | — | ❌ No disponible (PWA en celular) |

**Observación:** El botón de descarga en el sitio usa `data-download` y `data-track="descargar"` → conversión en Google Ads configurada. Link correcto a GitHub Releases.

---

## 5. Trial

| Aspecto | Estado | Evidencia |
|---|---|---|
| Trial base | 7 días | `TRIAL_BASE_DAYS = 7` en `src/config/trialPromo.ts` |
| Promo activa "Fin de Año" | 30 días + 50% primer mes (hasta 31/12/2026) | `TRIAL_PROMOS` en `trialPromo.ts` |
| Inicio del trial | In-app al crear cuenta | `TrialOffer.tsx` → `startTrial()` |
| Fecha inicio en backend | ✅ Registrado | `trial_events` table en D1 (license-api) |
| Fecha vencimiento calculada en backend | ✅ | `trialExpiresAtSec()` en `trialPromo.ts` |
| Bloqueo al vencer | ✅ License check | `resolvePlanEntitlements()` en `planEntitlements.ts` |
| Anti-abuso | ✅ | 20 trials por IP por día |
| Aviso en-app al vencer | ✅ Parcial | Banner en Inicio 7 días antes; al vencer |
| Conversión a pago | Via WhatsApp | Manual; sin checkout automático |
| Admin puede ver trials | ✅ | `/admin/trials` endpoint + licencias-admin.html |

---

## 6. WhatsApp comercial

| Aspecto | Estado | Evidencia |
|---|---|---|
| Número oficial | +54 9 266 458-0915 | `src/config/support.ts`: `SUPPORT_WHATSAPP = "5492664580915"` |
| CTA en sitio | ✅ | `docs/precios/index.html`, `docs/index.html` data-whatsapp |
| CTA en-app (Help) | ✅ | `src/pages/Help.tsx`, banner vencimiento |
| Tracking de clic en WA | ✅ | `data-whatsapp` → gtag event "whatsapp" (AW conversion) |
| Pre-fill mensaje | ✅ Parcial | `supportWhatsAppMessage()` con topic; sin rubro/versión automático |
| Número de vendedores | `docs/vendedores/` + `docs/assets/vendedores.js` | ⚠️ Existe infraestructura de vendedores; estado a confirmar |

---

## 7. Admin panel (interno)

| Herramienta | URL | Estado |
|---|---|---|
| Licencias admin (web) | `docs/tools/licencias-admin.html` | ✅ Implementado |
| API admin | license-api `/admin/*` | ✅ Implementado |
| Endpoints disponibles | create, extend, pay, update, revoke, list, trials, stats, sellers | ✅ |
| Protección | ADMIN_SECRET Bearer token | ✅ |
| Stats de trials | `/admin/stats` retorna trials_total, last_7d, converted, conversion_pct | ✅ |
| Vendedores | `/admin/sellers` | ✅ |
| Modalidad en licencia | `/admin/update` puede setear modality | ✅ |

---

## 8. SEO y analytics

| Aspecto | Estado | Evidencia |
|---|---|---|
| Google Ads conversion tracking | ✅ Implementado | AW-773768520 en `docs/assets/site.js` |
| Conversiones configuradas | descarga, whatsapp | `ADS_CONVERSIONS` en site.js |
| UTM params capturados | ✅ | `campaign()` function en site.js |
| dataLayer events | ✅ Parcial | 8 eventos definidos (ver `CONVERSION_FUNNEL.md`) |
| Google Analytics 4 | ❌ No encontrado | Solo Google Ads; sin datos de comportamiento |
| Plausible / PostHog / Mixpanel | ❌ No encontrado | — |
| sitemap.xml | ⚠️ No verificado | No se encontró en docs/ |
| robots.txt | ⚠️ No verificado | — |
| Schema markup | ⚠️ No verificado | Landings sin JSON-LD visible |
| Open Graph / og:image | ⚠️ No verificado | — |

---

## 9. Promo activa al momento de la auditoría

**"Promo Fin de Año"** — activa desde 09/11/2026 hasta 31/12/2026 (hora Argentina)
- 30 días de prueba Pro gratis
- 50% off el primer mes al contratar
- Strip visible en el sitio con contador de días restantes
- Implementada en: `docs/assets/site.js` + `src/config/trialPromo.ts` + `workers/license-api/src/trialPromo.ts`
- Coherencia código/sitio: ✅ mismas fechas en los 3 archivos

---

## 10. Gaps / acciones recomendadas

| Gap | Impacto | Dificultad |
|---|---|---|
| Sin GA4: no hay datos de comportamiento en sitio | Alto | Bajo |
| Registro solo in-app: fricción para descubrir el producto antes | Medio | Medio |
| UTM no persiste al entrar a la app | Alto (atribución rota) | Bajo |
| Mensaje WA no incluye rubro ni versión automáticamente | Medio | Bajo |
| sitemap.xml y robots.txt sin verificar | Medio SEO | Bajo |
| Schema markup ausente en landings | Medio SEO | Bajo |
