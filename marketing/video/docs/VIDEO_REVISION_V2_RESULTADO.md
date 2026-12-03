# Resultado revisión V2 — spots WalQo 15 s

**Fecha:** 2026-12-02  
**Composición:** `WalqoShortV2` / `ShortV2-*-vertical|horizontal`  
**Salida:** `marketing/video/renders/v2/`  
**Originales intactos:** `marketing/video/renders/shorts/` y `docs/marketing/videos/shorts/`

---

## Entregables

| Archivo | Formato | ~MB |
| --- | --- | --- |
| `walqo-control-v2-horizontal.mp4` | 1920×1080 · 30 fps · H.264+AAC | 6,8 |
| `walqo-control-v2-vertical.mp4` | 1080×1920 · 30 fps | 5,1 |
| `walqo-mostrador-v2-horizontal.mp4` | 1920×1080 | 6,6 |
| `walqo-mostrador-v2-vertical.mp4` | 1080×1920 | 4,0 |
| `walqo-gastro-v2-horizontal.mp4` | 1920×1080 | 6,2 |
| `walqo-gastro-v2-vertical.mp4` | 1080×1920 | 3,4 |

Previews: `renders/v2/qa/walqo-*-v2-*-t{2,7,12,14}.jpg`  
Duración: **15,0 s** (comparación 1:1 con V1).

---

## Cambios aplicados

### Zoom / movimiento
- Escala máxima `softZoom` **1 → 1.028** (antes ~1.12).
- Por toma: `hold` / `softZoom` / `drift` alternados.
- Pausas (`hold`) en tomas clave.

### Horizontal (1920×1080)
- UI ~**76 %** del ancho; copy en franja inferior integrada.

### Vertical (1080×1920)
- Layout **independiente**: panel **16:9** centrado (~90 % ancho).
- `contain` en dashboards/POS/mesas; `cover` solo en modales (granel, comanda).
- Títulos arriba; safe area inferior para redes.

### Ritmo
- Tres tomas ~4,0–4,3 s; contenido útil hasta **13,2 s**.

### Cierre
- **13,2 → 15,0 s (1,8 s):** lockup + «Tu negocio, bajo control.» + CTA.
- Control / Mostrador → `walqo.pro`
- Gastronomía → `walqo.pro/web`

### Shots
| Spot | Toma 1 | Toma 2 | Toma 3 |
| --- | --- | --- | --- |
| Control | Inicio | Stock | Caja |
| Mostrador | POS | Granel | POS (otro encuadre) |
| Gastro | Mesas | Comanda mozo | Cuenta |

Corregido: «código, precio y vuelto» ya no usa captura de fiado.

---

## QA

| Check | Resultado |
| --- | --- |
| Zoom excesivo | Corregido |
| Cierre 1,5–2 s | OK (1,8 s) |
| Horizontal protagonismo | OK |
| Vertical sin recorte de datos | OK (contain) |
| Copy vs UI | OK |
| Originales V1 | Intactos |

---

## Pendiente (no bloquea V2)

1. Vertical con capturas landscape deja **bandas** arriba/abajo (safe area + ratio 16:9); V3 podría usar capturas mobile nativas o paneles apilados.
2. Texto interno de la UI en vertical se ve chico a escala completa.
3. No se publicó a `docs/` ni walqo.pro.
4. Audio: mismos VO de V1 (sin regenerar).

---

## Re-render

```bash
cd marketing/video
npm run build:shorts:v2
```
