# Promo ML — Primer mes gratis

Objetivo: el comprador paga **solo el cargo de Mercado Libre**; Juan no gana en esa venta (neto ~$0) y entrega 30 días de Completo o Pro.

## Suscripciones en Mercado Libre

**No** hay cobro recurrente nativo en publicaciones de software de Mercado Libre Argentina. Cada venta es one-shot + mensaje con la clave. Las «suscripciones» de [Mercado Pago](https://www.mercadopago.com.ar/developers/es/docs/subscriptions/overview) son otro producto (link de plan recurrente), no reemplazan la ficha de ML.

## Precios recomendados (Clásica / sin cuotas, Software MLA1728)

Comisión ~15,5% + costo fijo $1.330 si el precio es ≤ $14.999. Precio mínimo de publicación: $1.000.

| Publicación | Precio ML | Te queda (aprox.) | Qué entrega el worker |
|---|---|---|---|
| Completo (todos los rubros Completo) | **$1.600** | ~$22 | 30 días Completo (2 PCs; peluquería = Pro 2 PCs) |
| Pro (supermercado, taller, consultorio) | **$1.600** | ~$22 | 30 días Pro (3 PCs) |
| Permanente | **$17.500** (sin cambio) | ~$12.048 | Perpetua 1 PC |

Cálculo: `priceWithFee(0)` en `scripts/mercadolibre/listings.mjs` → $1.600.

Renovación (fuera de ML, desde WalQo): Completo $35.000 / Pro $60.000 (o 3 meses / año con descuento).

## Copy (título + descripción)

- **Título:** no hace falta cambiarlo (sigue con keywords del rubro; ML limita ~60 caracteres).
- **Descripción:** arranca con el bloque «Promo Primer mes gratis…» generado desde `listings.mjs`.
- **FAQ / respuestas automáticas:** «¿El primer mes es gratis?» → sí, el precio es solo el cargo de ML.

## Cómo aplicar

1. `node scripts/build-mercadolibre.mjs --solo-textos` — regenera `publicaciones.json` / `.md`.
2. `node scripts/mercadolibre/promo-primer-mes.mjs` — dry-run.
3. `node scripts/mercadolibre/promo-primer-mes.mjs --apply` — precio + descripción en ML (pide token local).
4. Alternativa a mano en ML: editar cada ficha Completo/Pro a **$1.600** y pegar la descripción de `publicaciones.md`.
5. Respuestas automáticas: ya en `respuestas-automaticas.json`. Desplegar worker: `cd workers/license-api && npx wrangler deploy` (no hace falta release de la app PC).

Para volver al precio normal: `ML_FIRST_MONTH_FREE.active = false` en `listings.mjs`, rebuild, y `--apply` de nuevo.
