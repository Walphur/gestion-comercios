# Especificación de eventos de analytics — WalQo F1

**Fecha:** 2026-12-02 · **Versión:** F1

---

## Eventos del sitio (site.js → dataLayer / GA4)

| Evento | Disparador | GA4 | Ads | Contexto enviado |
|---|---|---|---|---|
| `page_view` | Carga de página | ✅ Auto | — | page_path |
| `landing_rubro_view` | Clic en rubro en landing | ✅ | — | rubro, page_path, utm_* |
| `pricing_view` | Scroll hasta sección precios o visita /precios | ✅ | — | page_path, utm_* |
| `desktop_download_click` | Clic en botón de descarga instalador | ✅ | Conversión `descarga` | page_path |
| `web_open_click` | Clic en abrir WalQo Web | ✅ | — | page_path |
| `demo_open` | — (disponible para agregar al demo interactivo) | — | — | — |
| `whatsapp_click` | Clic en enlace WhatsApp comercial | ✅ | Conversión `whatsapp` | page_path, utm_* |
| `trial_offer_view` | — (disponible para página /web o overlay trial) | — | — | rubro, modalidad, fuente |

### Atribución UTM en localStorage

```
walqo_attribution_first = {
  utm_source, utm_medium, utm_campaign, utm_content, utm_term,
  landing_page, referrer, touch_at
}
walqo_attribution_last = { ...idem }
```

- First-touch: escrito solo una vez (primer hit con UTM)
- Last-touch: actualizado en cada hit con UTM
- Dominio: walqo.pro (accesible desde walqo.pro/web)
- Desktop: NO accesible (Tauri = origen diferente) — limitación conocida

---

## Eventos de la app → license-api `/v1/events/track`

### Contrato del endpoint

```
POST /v1/events/track
Content-Type: application/json

{
  "event_name": string,       // whitelist de eventos válidos
  "machine_id": string,       // ≥8 chars; requerido si no hay account_id
  "account_id": string?,      // alternativa a machine_id
  "dedup_key": string?,       // para idempotencia
  "modality": "desktop"|"web",
  "rubro": string?,
  "app_version": string?,
  "properties": {}?           // JSON plano, máx 2000 chars
}
```

**Respuesta:**
```json
{ "ok": true, "recorded": true }   // primera vez
{ "ok": true, "recorded": false }  // duplicado (idempotente)
```

**Idempotencia:** `(machine_id, event_name, dedup_key)` → solo un registro. Si `dedup_key` es null, permite múltiples registros del mismo evento.

### Tabla de eventos permitidos

| Evento | dedup_key | Disparador | Notas |
|---|---|---|---|
| `registration_completed` | `"once"` | Verificación de email exitosa | Solo la primera vez por máquina |
| `trial_started` | — | `/v1/trial/start` (ya existía) | Enriquecido con rubro/modality/atribución |
| `rubro_selected` | rubro | Cambio de rubro post-registro | Futuro |
| `business_configured` | `"once"` | Nombre del negocio cargado | Futuro |
| `products_created` | `"once"` | Primer producto cargado | Futuro |
| `first_sale_completed` | `"once"` | Primera venta registrada (saleId disponible) | Solo venta real, no pedido web |
| `whatsapp_clicked` | contexto | Clic en enlace WA desde la app | ≠ venta |
| `trial_expired` | `"once"` | Trial vencido (detectado en LicenseContext) | Futuro |
| `subscription_activated` | license_key | Activación de licencia paga | ≠ payment_confirmed |
| `payment_confirmed` | payment_id | Pago registrado por admin | Solo flujo comercial real |

### Lo que NO se envía (privacidad)
- ❌ Email del usuario
- ❌ Nombre del negocio
- ❌ DNI / datos de clientes
- ❌ Importes de ventas individuales
- ❌ Datos de tarjetas / Mercado Pago
- ❌ Contenido de comandas o pedidos

---

## Convenciones

1. **Non-blocking:** todos los eventos de app son fire-and-forget (`void`). Un fallo de red no bloquea el POS.
2. **Un sistema:** no duplicar con GA4 ni con otro backend. license-api es la fuente de verdad de eventos de app.
3. **Backend authoritative:** fechas de trial siempre calculadas server-side.
4. **Eventos del sitio:** GA4 es el destino final; `dataLayer` es el intermediario existente.
5. **No PII:** los eventos no deben contener información personal identificable innecesaria.
