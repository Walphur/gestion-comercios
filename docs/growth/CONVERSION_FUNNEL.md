# EMBUDO DE CONVERSIÓN — WalQo

**Fecha:** 2026-12-02 · **Auditoría F0**  
Embudo objetivo: Ads → Landing rubro → Problema → Desktop/Web → Download/Trial → Registro → Config → Productos → 1ª venta → Acompañamiento → WhatsApp → Contrata

---

## 1. Las 12 etapas del embudo objetivo

| # | Etapa | Estado actual | Implementado | Faltante |
|---|---|---|---|---|
| 1 | **Ads / tráfico** | Parcial | Google Ads AW-773768520 configurado | GA4; atribución orgánica; remarketing |
| 2 | **Landing por rubro** | Parcial | 15+ landings HTML en docs/ | Contenido profundo con capturas reales, SEO avanzado |
| 3 | **Problema del rubro** | Parcial | Copy en landings | Sin A/B testing; calidad variable por rubro |
| 4 | **Desktop / Web** | ✅ | TrialOffer muestra selector; landing explica diferencia | — |
| 5 | **Download / Trial** | ✅ | Botones funcionando; promo strip activa | UTM no persiste a la app |
| 6 | **Registro** | ✅ | AccountRegister 4 pasos in-app | Sin formulario web previo a la descarga |
| 7 | **Configuración** | Parcial | "Arrancá con WalQo" en Dashboard | Sin checklist guiado por rubro avanzado |
| 8 | **Productos** | ✅ Parcial | Ejemplos por rubro al arrancar | Sin asistente de carga masiva |
| 9 | **1ª venta** | ✅ | POS funcional; KPI en Inicio | Sin evento `first_sale_completed` al license-api |
| 10 | **Acompañamiento** | Parcial | Help + WhatsApp soporte | Sin email secuencia; sin notificaciones push |
| 11 | **WhatsApp comercial** | ✅ | CTA en banner vencimiento + Help | Mensaje no incluye rubro ni días restantes automáticos |
| 12 | **Contrata** | Manual | WhatsApp → admin activa licencia | Sin checkout; por diseño |

---

## 2. Eventos de analytics actuales (site.js / dataLayer)

Archivo: `docs/assets/site.js`

| Evento | Dónde se dispara | Google Ads conversion | Notas |
|---|---|---|---|
| `cta_principal` | Click botón principal hero | ❌ | Solo dataLayer |
| `probar_gratis` | Click "Descargar" barra nav | ❌ | — |
| `descargar` | Click link instalador Windows | ✅ `AW-773768520/CNy7CKHkq54d` | Conversión configurada |
| `instalacion` | Mismo click que descargar | ✅ | Alias del anterior |
| `whatsapp` | Click enlace WhatsApp | ✅ `AW-773768520/lpMlCKTkq54d` | Conversión configurada |
| `visita_precios` | Ver sección #precios o /precios | ❌ | Solo dataLayer |
| `inicio_compra` | Click "Comprar WalQo" | ❌ | Reservado; no hay checkout |
| `compra` | Pago confirmado | ❌ | Reservado; sin checkout |
| `registro` | Alta confirmada | ❌ | Reservado; sin form web |
| `abrir_web` | Click "Abrir WalQo Web" | ❌ data-track | — |
| `promo_fin_anio` | Click CTA promo strip | ❌ | — |
| `demo_restaurante` | Click demo gastro | ❌ | — |

**Observación crítica:** `descargar` y `whatsapp` son los únicos eventos con conversión en Google Ads. No hay datos de qué ocurre entre la descarga y el primer WhatsApp.

---

## 3. Eventos faltantes (propuestos, no implementar sin aprobación)

### En el sitio (docs/assets/site.js)

| Evento propuesto | Disparador | Prioridad |
|---|---|---|
| `landing_rubro_view` | Visita a /software-para-*/  | Alta |
| `page_view` (GA4 automático) | Toda navegación | Alta (tras activar GA4) |
| `trial_offer_shown` | Apertura de TrialOffer en app | Media |

### En la app (src/) → al license-api

| Evento propuesto | Cuándo | Archivo sugerido |
|---|---|---|
| `trial_started` | Al confirmar inicio de trial | `src/lib/license.ts` |
| `registration_completed` | Al crear cuenta exitosamente | `AccountRegister` |
| `rubro_selected` | Al elegir rubro en registro | `AccountRegister` step 2 |
| `business_configured` | Al guardar datos del negocio | Config inicial |
| `products_created` | Al crear primer producto real | `src/db/products.ts` |
| `first_sale_completed` | Al cobrar primera venta | `src/db/sales.ts` |
| `whatsapp_clicked` | Click WA desde la app | `src/lib/supportContact.ts` |
| `trial_expired` | Al detectar vencimiento | `src/lib/license.ts` |

---

## 4. UTM y atribución

### Estado actual

```javascript
// docs/assets/site.js — campaign() function
function campaign() {
  var q = new URLSearchParams(location.search);
  var keys = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];
  // Lee UTM de URL en cada evento — NO persiste entre páginas
}
```

**Problema:** los UTM se leen de la URL en cada evento en el sitio, pero NO se guardan en `localStorage` ni se pasan a la app. Si un usuario llega por un ad (utm_source=google), descarga, instala y se registra, la licencia no sabe de dónde vino.

**Solución propuesta (F1):**
1. Guardar UTM en `localStorage["walqo_utm"]` en la primera visita al sitio
2. En `AccountRegister`, leer `localStorage["walqo_utm"]` y enviarlo al license-api al crear la cuenta
3. Guardar en `trial_events` y `licenses` → columna `acquisition_source`

---

## 5. UX del embudo — problemas detectados

### Etapa 5: Download

- **Fricción:** el botón lleva a GitHub Releases. Para un usuario no técnico puede ser confuso (página con assets, notas de versión).
- **Mejora sugerida:** landing intermedia "Gracias por descargar / Te enviamos al instalador" con instrucciones del primer paso.

### Etapa 6: Registro

- **Fricción media-alta:** el registro es completamente in-app. Un usuario que llega al sitio no puede crear cuenta antes de descargar.
- **Oportunidad:** pre-registro web (email + nombre de negocio) que se autocompleta al instalar.

### Etapa 7: Configuración

- El checklist "Arrancá con WalQo" en `Dashboard.tsx` es funcional pero **genérico**. Detecta pasos según lo cargado, pero no adapta profundamente por rubro.
- **Mejora:** pasos específicos por rubro con CTA directos a las pantallas relevantes.

### Etapa 9: 1ª venta

- No hay métrica registrada. No sabemos qué % de trials hace al menos 1 venta.
- El POS es funcional y la UX es buena (confirmado por la implementación). La fricción es de **configuración previa** (cargar productos), no del POS en sí.

### Etapa 11: WhatsApp comercial

- Mensaje predefinido es genérico: `"Hola! Necesito ayuda con Walqo (ventas)"`.
- **Mejora:** incluir automáticamente rubro, días de trial restantes, y versión de la app.

---

## 6. Abandonos estimados (sin datos medidos)

| Etapa | Abandono estimado | Causa principal |
|---|---|---|
| Sitio → Download | Alto | Fricción GitHub; sin prueba web directa |
| Download → Instalación | Medio | Barreras técnicas Windows (antivirus, permisos) |
| Instalación → Registro | Medio | Primera apertura confusa si no hay guía |
| Registro → 1er producto | Alto | Sin asistente de carga |
| 1er producto → 1ª venta | Medio-alto | POS es intuitivo; problema en config |
| Trial activo → WhatsApp | Alto | Sin recordatorio efectivo post-día 7 |
| WhatsApp → Contrata | Desconocido | No medido |

**⚠️ Sin GA4 ni eventos en la app, estos son estimados. F1 debe medir esto primero.**

---

## 7. Recomendaciones por etapa (F1-F3)

| Etapa | Acción concreta | Fase | Dificultad |
|---|---|---|---|
| Tráfico | Activar GA4; usar Google Ads data ya recopilada | F1 | Baja |
| Landing rubro | Agregar capturas reales + schema markup | F4 | Media |
| Download | Instrucciones post-descarga en landing | F2 | Baja |
| Registro | Pre-registro web opcional | F2 | Alta |
| Configuración | Checklist por rubro con más detalle | F2 | Media |
| 1ª venta | Medir con evento first_sale; notificar si no pasa en 3 días | F2 | Media |
| Acompañamiento | Secuencia email (día 1, día 3, día 7) | F2 | Alta |
| WhatsApp | Auto-incluir rubro + días restantes en link WA | F3 | Baja |
| Post-vencimiento | Página de expiración con CTA claro + oferta | F3 | Baja |
