# Optimización Mercado Libre — portadas y títulos WalQo

**Fecha:** 2026-12-05 · **Fuente de textos/imágenes:** `scripts/mercadolibre/listings.mjs` + `scripts/build-mercadolibre.mjs`  
**Matriz de features:** `docs/growth/PRODUCT_RUBRO_MATRIX.md` · **Publicaciones vivas:** `marketing/mercadolibre/publicadas.json`

## 1. Auditoría (estado previo)

| Rubro (slug) | Título anterior (≤60) | Portada ML | Problemas |
|---|---|---|---|
| kiosco-almacen | Sistema punto de venta kiosco almacén stock facturación | Laptop captura stock, blanco, sin marca | Genérico; no menciona balanza/ARCA |
| supermercado | Software punto de venta supermercado stock facturación | Stock | No diferencia multi caja / Pro |
| gastronomia | Sistema para restaurante y bar mesas QR comandas stock | Mesas | Copy decía «se instala en la PC»; **gastro es Web-only** |
| celulares | Sistema venta de celulares IMEI garantía stock dólar | Equipos | Faltaba tienda / ARCA en gancho |
| taller-mecanico | Software taller mecánico órdenes presupuestos stock | Órdenes | No mencionaba **peritaje** ni turnero |
| peluqueria-barberia-estetica | Sistema peluquería barbería turnos online comisiones | Agenda | OK; reforzar cobro desde turno |
| consultorio-clinica | Software consultorio agenda turnos pacientes odontograma | Inicio | OK; aclarar límites (no HC oficial) |
| verduleria | Sistema punto de venta verdulería balanza por kilo stock | Stock | Agregar fiado / tienda |
| pet-shop | Sistema punto de venta pet shop forrajería stock y caja | Stock | Diferenciar suelto por kilo |
| ferreteria | Sistema punto de venta ferretería stock facturación caja | Stock | Sumar ARCA; unidad/kg/m |
| ropa-indumentaria | Software punto de venta para indumentaria talles y colores | Stock | Sumar **Tienda Nube** + ARCA |
| general-permanente | Sistema punto de venta licencia permanente stock y caja | Stock | Aclarar 1 PC / pago único |

### Moderación ML (historial del repo)

- Portadas con **texto, logo o fondo de color** → infracción «etiquetas o atributos» / pausa.
- Capturas de **Inicio/caja con Mercado Pago** en la foto 1 → mismo riesgo.
- Fotos secundarias con titulares → a veces «no relacionadas».

**Regla dura (foto 1 ML):** `01-portada.jpg` + extras `02–06` = laptop + captura, **sin** texto, logo WalQo, badges, ribbons ni precios en el canvas. Portadas branded (`00-portada-marca.jpg`, `00-portada-master.png`, `docs/growth/ml-portadas*`) = solo docs / Facebook / WhatsApp. **Nunca** como foto 1 de ML.

Causa de pausas 2026-12-05: se subieron portadas branded (master/marca) como foto 1 → infracción «etiquetas o atributos». Mitigación: `build-mercadolibre.mjs` regenera galería ML-safe; `render-portadas-master.mjs` ya **no** pisa `01-portada.jpg`; `publish.mjs` bloquea upload de `00-portada-*`.

## 2. Benchmark de títulos (competidores)

### Limitación de fuentes (2026-12-05)

- `GET /sites/MLA/search` con token de la cuenta vendedora → **403**.
- Listado web → muro **reCAPTCHA / web-risk**.
- No se inventaron rankings ni «top sellers» sin dato.

### Lo que sí se pudo verificar

Títulos **vivos de la cuenta WalQo** (`/users/{id}/items/search`, API autenticada): coinciden con el estilo Title Case de ML sobre los títulos anteriores de `listings.mjs` (kiosco, gastro, taller, ropa, permanente, etc.). `sold_quantity` en esas publicaciones: 0 al momento de la consulta.

### Patrones de mercado (sin atribuir posiciones)

En software POS argentino en ML suelen repetirse: `Sistema` / `Software` + rubro + 2–4 keywords de dolor (`stock`, `facturación`, `turnos`, `IMEI`, `mesas`, `talles`). Los títulos nuevos de WalQo siguen ese patrón y suman diferenciadores **reales** (ARCA, Tienda Nube, peritaje, cocina/KDS, «en la web» para gastro).

## 3. Títulos propuestos

Límite ML: **60 caracteres**. Propuesto = valor en `listings.mjs` → regenerado en `publicaciones.md`.

| Rubro | Actual (antes) | Competidores (dato) | Propuesto | Alt 1 | Alt 2 | Por qué |
|---|---|---|---|---|---|---|
| Kiosco | …stock facturación | Sin ranking live (403/captcha) | Sistema POS kiosco almacén balanza stock factura ARCA (53) | Sistema punto de venta kiosco almacén stock y fiado | Software kiosco almacén POS balanza por kilo y caja | Balanza + ARCA diferencian del POS genérico |
| Supermercado | …stock facturación | Idem | Software POS supermercado multi caja balanza stock ARCA (55) | Sistema supermercado varias cajas stock facturación | Software punto de venta supermercado balanza y stock | Multi caja = Pro |
| Gastronomía | …mesas QR comandas stock | Idem | Sistema restaurante mesas QR comandas cocina en la web (54) | Software bar restaurante mesas comandas QR y cocina | Sistema gastronomía mesas mozos QR comandas stock | Cocina + **web-only** |
| Celulares | …IMEI garantía stock dólar | Idem | Sistema celulares IMEI garantía dólar stock y tienda (52) | Software venta celulares IMEI garantía precios dólar | Sistema IMEI celulares stock garantía Tienda Nube | IMEI + dólar + tienda |
| Taller | …órdenes presupuestos stock | Idem | Software taller mecánico peritaje órdenes y turnos (50) | Sistema taller órdenes presupuestos peritaje stock | Software taller mecánico turnero órdenes y stock | Peritaje + turnero verificados |
| Peluquería | (igual propuesto) | Idem | Sistema peluquería barbería turnos online comisiones (52) | Software peluquería turnos online agenda y comisiones | Sistema estética barbería turnos online y caja | Ya era fuerte; alts refuerzan agenda |
| Clínica | (igual propuesto) | Idem | Software consultorio agenda turnos pacientes odontograma (56) | Sistema clínica agenda turnos pacientes y odontograma | Software consultorio turnos online pacientes odontograma | Mantener odontograma; copy aclara límites |
| Verdulería | …balanza por kilo stock | Idem | Sistema POS verdulería balanza por kilo stock y fiado (53) | Software verdulería frutería venta por kilo y caja | Sistema punto de venta verdulería balanza y stock | Fiado típico del rubro |
| Pet shop | …stock y caja | Idem | Sistema POS pet shop forrajería stock por kilo y caja (53) | Software pet shop forrajería alimento suelto y caja | Sistema punto de venta pet shop stock y caja | Suelto por kilo |
| Ferretería | …stock facturación caja | Idem | Sistema POS ferretería stock factura ARCA y caja (48) | Software ferretería stock por metro kilo y facturación | Sistema punto de venta ferretería stock y proveedores | ARCA + unidades |
| Ropa | …talles y colores | Idem | Software POS ropa talles colores stock Tienda Nube (50) | Sistema indumentaria talles colores stock y facturación | Software punto de venta ropa talles colores ARCA | Variantes + Tienda Nube |
| Permanente | …permanente stock y caja | Idem | Sistema POS licencia permanente stock caja una PC (49) | Software punto de venta pago único stock y caja | Sistema punto de venta licencia permanente sin cuota | Pago único / 1 PC |

## 4. Portadas

### Generadas

- **ML-safe (subir a ML):** `marketing/mercadolibre/<slug>/01-portada.jpg` + extras `02–06`.
- **Con marca WalQo + módulos del rubro:** `docs/growth/ml-portadas/<slug>-portada-marca.jpg` y copia `marketing/mercadolibre/<slug>/00-portada-marca.jpg`.

Regenerar:

```bash
node scripts/build-mercadolibre.mjs
# solo textos:
node scripts/build-mercadolibre.mjs --solo-textos
```

### Módulos mostrados en portada de marca (features reales)

| Rubro | Módulos en chips |
|---|---|
| Kiosco | Caja rápida · Balanza / por kilo · Stock y vencimientos · Fiado · Factura ARCA · Tienda web |
| Supermercado | Multi caja · Balanza / PLU · Stock · Reportes · Factura ARCA · Proveedores |
| Gastronomía | Mesas y sectores · Comandas · Cocina / KDS · QR de mesa · Mozos móvil · Caja y propina |
| Celulares | IMEI / serie · Garantía · Precios en USD · Toma de usados · Tienda web · Factura ARCA |
| Taller | Peritaje · Órdenes / OT · Presupuestos · Turnero · Repuestos · Consulta cliente |
| Peluquería | Turnos online · Agenda · Comisiones · Cobro desde turno · Servicios · Clientes |
| Clínica | Agenda · Turnos online · Pacientes · Obras sociales · Odontograma · Notas internas |
| Verdulería | Por kilo / importe · Balanza · Stock en kg · Fiado · Tienda web · Factura ARCA |
| Pet shop | Suelto por kilo · Bolsas / SKU · Vencimientos · Fiado · Tienda web · Factura ARCA |
| Ferretería | Unidad / kg / m · SKU y barras · Proveedores · Cuenta corriente · Factura ARCA · Reportes |
| Ropa | Talle × color · Stock por variante · Factura ARCA · Tienda Nube · Tienda web · Caja |
| Permanente | Pago único · 1 PC · Hasta 1.000 productos · Stock · Fiado · Caja del día |

## 5. Correcciones de copy (features / modalidad)

- **Prueba:** de «7 días» a **30 días** (`TRIAL_BASE_DAYS` en producto).
- **Gastronomía:** modalidad **WalQo Web**; requisitos y entrega sin instalador Desktop; mención cocina/KDS; FAQ «¿Es para la PC de escritorio?».
- **Taller:** peritaje de ingreso + armar OT; ARCA en bullets Pro.
- **Ropa:** Tienda Nube + ARCA en gancho de portada/título.
- Sin precios inventados; sin WhatsApp/links en imágenes ni descripción ML.

## 6. Bullets reales por rubro (resumen para ficha)

Usar los bloques «Pensado para…» de `marketing/mercadolibre/publicaciones.md` (generados). Checklist mínimo al publicar:

- [ ] Título ≤ 60 y keywords del rubro
- [ ] Descripción sin links, teléfonos, emojis ni guiones largos
- [ ] Foto 1 = `01-portada.jpg` (sin marca)
- [ ] Fotos 2–6 = capturas del rubro
- [ ] No subir `00-portada-marca.jpg` a ML
- [ ] Gastro: dejar claro que es Web
- [ ] Permanente: límites 1.000 productos / sin ARCA / sin updates
- [ ] Clínica: no HC oficial / no receta electrónica
- [ ] Promo primer mes: precio ML = cargo; renovación desde WalQo

## 7. Aplicación en vivo (2026-12-05)

Hecho vía API con credenciales locales (`%LOCALAPPDATA%\WalQo\mercadolibre\credentials.json`):

1. **Descripciones** — `node scripts/mercadolibre/publish.mjs --update-description` (12/12 OK).
2. **Títulos** — User Products no acepta PUT `/items` con `title`/`family_name`. Se actualiza con `PUT /user-products-families/{family_id}` `{ family_name }`. `publish.mjs --update-title` ya usa ese endpoint. ML aplica Title Case (POS→Pos, ARCA→Arca, QR→Qr).
3. **Fotos** — `publish.mjs --update-pictures` (12/12 OK). Solo `01–06` ML-safe; sin `00-portada-marca` / `00-portada-master`.
4. **Fix etiquetas (mismo día)** — se regeneró la galería ML-safe y se volvieron a subir las 12 activas. Avisos históricos de moderación en pet-shop / consultorio pueden seguir visibles un rato; el `status` de ítem quedó `active`.

Verificar: `node scripts/mercadolibre/publish.mjs --status --verbose`

## 8. Checklist ML (operativo)

1. Actualizar título/descripcion en publicaciones vivas (`publish.mjs` / panel) con el texto de `publicaciones.md`.
2. Reemplazar fotos solo con la galería ML-safe regenerada.
3. Revisar moderaciones / infracciones tras el cambio.
4. Respuestas automáticas: `marketing/mercadolibre/respuestas-automaticas.json` (alineadas a 30 días / Web gastro si aplica).
5. Portadas de marca: usar en Facebook/WhatsApp (`docs/growth/ml-portadas/`), no como portada ML.

## 9. Archivos tocados

- `scripts/mercadolibre/listings.mjs` — títulos, alts, módulos, copy
- `scripts/mercadolibre/publish.mjs` — `--update-title` vía user-products-families
- `scripts/build-mercadolibre.mjs` — render portadas de marca
- `marketing/mercadolibre/publicaciones.md` / `.json` — regenerados
- `marketing/mercadolibre/*/01-portada.jpg` (+ extras) — regenerados ML-safe
- `docs/growth/ml-portadas/*-portada-marca.jpg` — nuevas
- este documento

**Nota celulares:** ML pausó brevemente al poner «tienda» en el título; se revirtió al patrón IMEI/dólar y quedó `active` de nuevo.
