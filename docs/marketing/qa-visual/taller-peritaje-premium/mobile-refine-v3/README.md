# Mobile refine v3 — peritaje taller (phone)

Capturas AFTER del wizard (croquis técnico 5 vistas: frente/superior/atrás/izq/der).

Baseline v2 (chrome refine): `docs/marketing/qa-visual/taller-peritaje-premium/mobile-refine-v2/`


## Layout (3 zonas)

- **Top chrome**: header sticky + progress fijo medido (`--taller-progress-h`)
- **Contenido**: `padding-top` = progress; `padding-bottom` = acciones + tabbar
- **Bottom chrome**: acciones compactas (Atrás/Cancelar · Guardar · Siguiente/Finalizar) + tabbar

## Viewports

- 360×780, 390×844, 430×932 (phone)
- 768×1024 (tablet portrait)

Cada paso: `-top.png` / `-end.png` · light/dark.

## Resultado automático

- Casos medidos: 48
- Problemas (overlap/overflow/cover/progress): **0**
- Ninguno detectado por métricas.

Before (referencia): `docs/marketing/qa-visual/taller-peritaje-premium/mobile-refine/`

Generado: 2026-12-04T17:13:37.026Z
