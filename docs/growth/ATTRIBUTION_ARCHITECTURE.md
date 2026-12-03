# Arquitectura de atribución UTM — WalQo F1

**Fecha:** 2026-12-02

---

## Principio

Rastrear de dónde vino un comercio (first-touch y last-touch) desde el primer contacto en walqo.pro hasta la creación de la cuenta, sin PII y sin afectar planes ni precios.

## Flujo por modalidad

### Web (walqo.pro/web)

```
walqo.pro (sitio) → walqo.pro/web (app)
        ↓                   ↓
  localStorage      ← mismo origen →  AccountRegister.tsx
  walqo_attribution_first              ↓ readAttribution()
  walqo_attribution_last               ↓
                                 /v1/auth/register
                                       ↓
                              accounts.attribution_json
                                       ↓
                              trial_events.acquisition_*
```

**Funciona porque** walqo.pro/web y walqo.pro comparten origen → localStorage compartido.

### Desktop (Tauri)

```
walqo.pro (sitio) → Descarga → Instalación → Tauri app
        ↓                                      ↓
  localStorage                         Origen diferente
  walqo_attribution_first               (tauri://localhost)
  walqo_attribution_last                NO tiene acceso
                                         al localStorage
                                         de walqo.pro
```

**Limitación:** Tauri usa una WebView con origen `tauri://localhost` (o `localhost:5173` en dev). No puede leer el `localStorage` de `walqo.pro`.

**Mitigación disponible pero no implementada en F1:**
- Deep link `walqo://start?utm_source=...` activado al click de descarga
- El instalador NSIS podría incluir un archivo de metadatos con UTM
- Un "código de campaña" corto que el usuario puede ingresar manualmente

**Decisión F1:** documentar la limitación. El campo `heard_from` existente captura la fuente manualmente (Google, Instagram, recomendación…).

---

## Almacenamiento

| Campo | Dónde | Qué guarda |
|---|---|---|
| `walqo_attribution_first` | localStorage (walqo.pro) | Primer hit con UTM |
| `walqo_attribution_last` | localStorage (walqo.pro) | Último hit con UTM |
| `accounts.attribution_json` | D1 (license-api) | JSON con first+last touch, del registro |
| `trial_events.acquisition_*` | D1 (license-api) | UTM del momento del trial start |

---

## Seguridad

- Atribución **solo analítica**: ningún campo de atribución modifica planes, precios, duración del trial ni entitlements.
- Datos sanitizados: máx 200 chars por campo UTM, máx 2000 chars en JSON total.
- Validación en servidor: se rechaza si no tiene `utm_source`.
- No confiar en params manipulables para beneficios: si alguien envía `utm_source=hacker`, solo afecta sus propios analytics.

---

## Campos capturados

```json
{
  "utm_source": "google",
  "utm_medium": "cpc",
  "utm_campaign": "kiosco-verano",
  "utm_content": "banner-azul",
  "utm_term": "sistema punto de venta",
  "landing_page": "/software-para-kioscos/",
  "referrer": "https://google.com/",
  "touch_at": "2026-12-01T14:30:00.000Z"
}
```

---

## Consultas útiles (D1)

```sql
-- Top fuentes de trials
SELECT acquisition_source, COUNT(*) as c
FROM trial_events
WHERE acquisition_source IS NOT NULL
GROUP BY acquisition_source ORDER BY c DESC;

-- Atribución de registros recientes
SELECT a.email, a.created_at,
       json_extract(a.attribution_json, '$.first_touch.utm_source') as fuente,
       json_extract(a.attribution_json, '$.first_touch.utm_campaign') as campaña
FROM accounts a
WHERE a.attribution_json IS NOT NULL
ORDER BY a.created_at DESC
LIMIT 50;

-- Trials con primera venta por fuente
SELECT t.acquisition_source, COUNT(DISTINCT e.machine_id) as con_primera_venta
FROM trial_events t
JOIN app_events e ON e.machine_id = t.machine_id
                  AND e.event_name = 'first_sale_completed'
GROUP BY t.acquisition_source;
```
