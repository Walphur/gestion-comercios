# UX refine v4 — QA visual

Fecha: 2026-12-05  
Alcance: layout sticky, frenos/tren, fuel, croquis placeholder (sin dibujos), observaciones, estados tablero.  
**Sin** commit / push / publish / wrangler / release.

## Resultados

| Check | Resultado |
| --- | --- |
| Smoke funcional | **Pass** (17/17) |
| Visual 360/390/430/768 × light/dark | **Pass** (24/24) |
| Croquis viejos eliminados | Pass (placeholders `bm-placeholder`) |
| Marcas sobre placeholder | Pass |
| Fuel Sin indicar ≠ Vacío | Pass |
| Overlap actions/tabbar | Pass |
| Overflow-x | Pass |

## Pendiente usuario

- Entregar croquis reales (Frente / Trasera / Superior / Lateral izq. / Lateral der.) para cablear en `tallerBodySvgs.ts` + `bodySvgData.ts`.

## Shots

Patrón: `{light|dark}-{viewport}-step{n}-{slug}-{top|end}.png` + croquis/fuel en step 5.
