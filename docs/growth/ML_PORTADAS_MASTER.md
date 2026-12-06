# Portadas ML — plantilla maestra WalQo

**Referencia obligatoria:** `docs/growth/ml-portadas-v2/_referencia-maestra.jpg`  
**Generador:** `node scripts/mercadolibre/render-portadas-master.mjs`  
**Datos por rubro:** `scripts/mercadolibre/portada-master-data.mjs`  
**HTML:** `scripts/mercadolibre/portada-master-html.mjs` + plantilla editable `scripts/mercadolibre/templates/portada-maestra.html`

## Qué se mantiene (identidad)

- Logo / wordmark WalQo (`docs/branding/`)
- Fondo azul noche + acentos luminosos
- Jerarquía: marca · rubro · titular · dispositivos · beneficios · CTA 30 días
- Capturas **reales** del producto (nunca mockups inventados)

## Qué cambia por rubro

| Campo | Dónde |
| --- | --- |
| Pill `{RUBRO}` | `rubroLabel` |
| Titular / highlight / sub | `headline`, `highlight`, `sub` |
| Monitor / tablet / phone | `desktop`, `tablet`, `phone` |
| 6 beneficios (QR MP, ARCA, tickets, Tienda Nube, mesas, carta…) | `benefits[]` |
| Desktop / Web | `modalities` |

Layout v2.1: chips densos a la izquierda + dispositivos más grandes; íconos duotone premium.

## Rubros generados (PNG)

Salida: `docs/growth/ml-portadas-v2/<slug>-portada.png`  
También: `marketing/mercadolibre/<slug>/01-portada.jpg` (foto 1 ML) y `00-portada-master.png`

| Slug | Pill | Pantallas |
| --- | --- | --- |
| kiosco-almacen | Kiosco / Almacén | Inicio + caja + tienda móvil |
| supermercado | Supermercado | Inicio + caja |
| gastronomia | Gastronomía | Mesas + cuenta + mozo (Web) |
| celulares | Celulares | Equipos + caja IMEI + móvil |
| taller-mecanico | Taller mecánico | Órdenes + detalle + consulta |
| peluqueria-barberia-estetica | Peluquería / Estética | Agenda + cobro + turnos móvil |
| consultorio-clinica | Consultorio / Clínica | Inicio + turnos + móvil |
| verduleria | Verdulería | Inicio + caja |
| pet-shop | Pet shop | Inicio + caja |
| ferreteria | Ferretería | Inicio + caja |
| ropa-indumentaria | Ropa / Indumentaria | Inicio + caja |
| general-permanente | Comercio general | Inicio + caja (solo Desktop) |

## Agregar un rubro nuevo

1. Agregar listing en `scripts/mercadolibre/listings.mjs` (si aplica publicación).
2. Agregar entrada en `PORTADA_MASTER` con capturas reales existentes.
3. Correr `node scripts/mercadolibre/render-portadas-master.mjs <slug>`.
4. Revisar PNG; luego `node scripts/mercadolibre/publish.mjs --update-pictures <slug>`.

## Moderación ML

Históricamente ML pausó portadas con **texto/logo**. Esta plantilla es comercial a pedido. Si vuelve a pausar, mantener extras 02–06 sin marca y evaluar republicar o foto 1 más limpia.

## Regenerar todo

```bash
node scripts/mercadolibre/render-portadas-master.mjs
node scripts/mercadolibre/publish.mjs --update-pictures
```
