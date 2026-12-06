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

## Rubros generados (PNG branded)

Salida: `docs/growth/ml-portadas-v2/<slug>-portada.png`  
También: `marketing/mercadolibre/<slug>/00-portada-master.png` (referencia local)

**Regla dura (moderación ML):** estas portadas tienen logo, texto, chips y CTA.  
Solo docs / Facebook / WhatsApp. **Nunca** como foto 1 de Mercado Libre.  
Foto 1 ML = `01-portada.jpg` generada por `node scripts/build-mercadolibre.mjs` (laptop + captura, sin etiquetas).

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
3. Correr `node scripts/mercadolibre/render-portadas-master.mjs <slug>` (branded → docs/FB).
4. Correr `node scripts/build-mercadolibre.mjs <slug>` para `01–06` ML-safe.
5. Revisar `01-portada.jpg` (sin etiquetas); luego `node scripts/mercadolibre/publish.mjs --update-pictures <slug>`.

## Moderación ML

ML pausa por «etiquetas o atributos» si la **foto 1** tiene texto, logo, badges, ribbons o precios superpuestos (política de infracciones en fotos).

| Archivo | Uso |
| --- | --- |
| `01-portada.jpg` + `02–06` | **Solo estos** a ML (`publish.mjs`) |
| `00-portada-master.png` / `00-portada-marca.jpg` | Docs, FB, WhatsApp — **no subir a ML** |

`render-portadas-master.mjs` **no** escribe `01-portada.jpg`. `publish.mjs` rechaza rutas `00-portada-*`.

## Regenerar

```bash
# Branded (docs/FB/WA) — no toca foto 1 ML
node scripts/mercadolibre/render-portadas-master.mjs

# Galería ML-safe + textos
node scripts/build-mercadolibre.mjs

# Subir solo 01–06 a listings vivas
node scripts/mercadolibre/publish.mjs --update-pictures
```
