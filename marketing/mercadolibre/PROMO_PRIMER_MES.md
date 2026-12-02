# Promo ML — Primer mes gratis

Objetivo: el comprador paga un **precio mínimo de publicación**; Juan no gana el mes (solo un colchón chico en «Recibís») y entrega 30 días de Completo o Pro.

## Suscripciones en Mercado Libre

**No** hay cobro recurrente nativo en publicaciones de software de Mercado Libre Argentina. Cada venta es one-shot + mensaje con la clave. Las «suscripciones» de [Mercado Pago](https://www.mercadopago.com.ar/developers/es/docs/subscriptions/overview) son otro producto (link de plan recurrente), no reemplazan la ficha de ML.

## Costos (Clásica / sin cuotas, Software MLA1728)

- Comisión ML: **15,5%** + costo fijo **$1.330** si el precio es ≤ $14.999 (API `listing_prices`).
- «Recibís» del panel resta además ~**3%** (IIBB / retención). Por eso a **$1.600** «Pagás $1.578» pero «Recibís **−$26**».
- Fórmula en código: `mlNet(price) = price × (1 − 0,155 − 0,03) − fijo` → `priceWithFee(netTarget)`.

## Precios recomendados

| Publicación | Precio ML | Te queda «Recibís» (aprox.) | Qué entrega el worker |
|---|---|---|---|
| Completo (todos los rubros Completo) | **$1.800** | ~$137 | 30 días Completo (2 PCs; peluquería = Pro 2 PCs) |
| Pro (supermercado, taller, consultorio) | **$1.800** | ~$137 | 30 días Pro (3 PCs) |
| Permanente | **$17.500** (sin cambio) | ~$11.500 | Perpetua 1 PC |

Cálculo: `ML_FIRST_MONTH_FREE.netTarget = 100` → `priceWithFee(100)` en `scripts/mercadolibre/listings.mjs` → **$1.800**.

Renovación (fuera de ML, desde WalQo): Completo $35.000 / Pro $60.000 (o 3 meses / año con descuento).

## Copy (título + descripción)

- **Título:** no hace falta cambiarlo (sigue con keywords del rubro; ML limita ~60 caracteres).
- **Descripción:** arranca con el bloque «Promo Primer mes gratis…» generado desde `listings.mjs`.
- **FAQ / respuestas automáticas:** «¿El primer mes es gratis?» → sí; el precio es el mínimo de la publicación / cargo de la plataforma.

## Cómo aplicar

1. `node scripts/build-mercadolibre.mjs --solo-textos` — regenera `publicaciones.json` / `.md`.
2. `node scripts/mercadolibre/promo-primer-mes.mjs` — dry-run.
3. `node scripts/mercadolibre/promo-primer-mes.mjs --apply` — precio + descripción (+ intenta `status: active` si está paused).
4. Alternativa a mano en ML: editar cada ficha Completo/Pro a **$1.800** y pegar la descripción de `publicaciones.md`.
5. Si el panel muestra **Inactiva** por «El precio tiene un cambio inusual»: tocar **Revisar** / reactivar a mano. La API a veces deja `status: active` con tag `moderation_penalty` aunque el filtro de moderación las muestre pausadas.

Para volver al precio normal: `ML_FIRST_MONTH_FREE.active = false` en `listings.mjs`, rebuild, y `--apply` de nuevo.
