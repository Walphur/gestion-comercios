# Revisión V2 — spots WalQo 15 s

**Fecha:** 2026-12-02  
**Fuente:** `WalqoShort.tsx` + frames audit `renders/v2/audit/`  
**Originales (no sobrescribir):** `renders/shorts/` y `docs/marketing/videos/shorts/`

---

## 1. Hallazgos

| Problema | Evidencia en código / frame |
| --- | --- |
| Zoom agresivo y repetido | `ShotBeat` escala `1.04 → 1.12` en **todas** las tomas |
| Vertical con vacío | UI ~720 px alto en 1920; bandejas oscuras arriba/abajo |
| Horizontal subaprovechado | `maxWidth: 1280` (~67%); márgenes laterales grandes |
| Cierre largo + vacío | Logo desde **12.2 s** (~2.8 s) al pie; frame t14 casi vacío |
| Misma mecánica H/V | Un solo layout con `padding` distinto |
| Ritmo plano | 3 tomas × 3 s idénticas, mismo crossfade |
| Mostrador: copy ≠ UI | Beat “código, precio y vuelto” cae sobre captura de **Clientes/fiado** |
| Control | Poco stock; se queda en cobro/inicio |
| Gastro | Mozos OK; conviene priorizar mesas + comanda |

### Timeline actual (15 s)

| Bloque | Frames | Segundos |
| --- | --- | --- |
| Toma 0–2 | 0–290 c/ overlap | ~0–9.7 |
| Textos | beats 0.2 / 5 / 10 | |
| Cierre logo | 366–450 | **12.2–15 (~2.8 s)** |

---

## 2. Correcciones propuestas (V2)

1. **Zoom:** por toma, movimiento distinto: `hold` / `softZoom` (máx. 1.00→1.03) / `drift` leve. Nunca 1.12.
2. **Horizontal:** UI ~74–78 % del ancho; alto ~78 %; texto en franja inferior integrada.
3. **Vertical:** layout propio; UI ~80–85 % ancho y ~58–62 % alto; texto compacto arriba; safe area redes.
4. **Ritmo:** tomas ~4.0–4.3 s; cruce más corto; contenido útil hasta ~13.2 s.
5. **Cierre:** **1.8 s** (13.2→15.0): logo + lema + URL; sin vacío prolongado.
6. **Shots:**
   - control → inicio, stock, caja
   - mostrador → pos (cobro), granel, pos (reencuadre distinto) — sin fiado en beat de vuelto
   - gastro → mesas, mozo-comanda, cuenta

---

## 3. Entrega

`marketing/video/renders/v2/walqo-*-v2-*.mp4`  
Composiciones Remotion: `ShortV2-*-vertical|horizontal`  
Originales intactos.
