# Auditoría de capturas — Facebook / web comercial

Última revisión: 2026-12-02.

## Problema

Los JPG **1080×1080** se generaban con ffmpeg **cover** (`scale=increase` + `crop`). Eso recortaba:

- Menú lateral (nombre del comercio, navegación, logo WalQo).
- Bordes del carrito / totales.
- Encabezado y pie en algunos casos.

Los **1200×630** ya usaban contain + pad.

En la web comercial (`walqo.css` / `site.css`), varios contenedores usaban `object-fit: cover` sobre capturas de app (`app-frame`, laptop, sticky-shot, paneles).

## Corrección aplicada

| Capa | Cambio |
|------|--------|
| `scripts/marketing/prepare-facebook-shots.mjs` | Siempre contain + pad `#0b1220` (cuadrado y landscape) |
| `docs/marketing/facebook/**` | Regenerados con `npm run marketing:facebook` |
| `docs/assets/walqo.css` | `.laptop-screen img`, `.app-frame > img`, `.shot-crop img`, `.rubro-shot img` → `contain` |
| `docs/assets/site.css` | `.sticky-shot` y `.panel img` → `contain` |
| QA final | Informe `docs/marketing/QA_VISUAL_CAPTURAS.md` + evidencias `docs/marketing/qa-visual/` |

Se mantienen **cover** a propósito en:

- Mock de teléfono (encuadre vertical de UI desktop).
- Recortes `.zoom-*` del hero (detalle ampliado, no captura completa).

## Fuentes originales

Las fuentes en `docs/assets/shots/<rubro>/` (p. ej. kiosco `app-*.jpg`) son **1440×900** y muestran chrome completo (sidebar + contenido). CSS/ffmpeg no inventan UI faltante.

### Gaps / proxies (no hay captura dedicada)

| Uso comercial | Fuente actual | Qué falta |
|---------------|---------------|-----------|
| Ropa / talles-colores | Proxy: `general/app-productos.jpg` + stock kiosco + POS | Pantalla real de variantes (talle/color) |
| Ferretería productos | Proxy: `general/app-productos.jpg` | Shot propio ferretería si se quiere catálogo del rubro |
| Portada planes / OG | `docs/marketing/shots/portada-redes.png`, `og/walqo-og.jpg` | No son UI de app; OK para post de oferta |

Si una fuente llegara recortada, hay que **volver a capturar** la ventana maximizada (o regenerar mock). No reconstruir la interfaz a mano.

## Criterio al regenerar

1. Fuente con sidebar + header + contenido legible.
2. Export FB solo con contain + pad.
3. En sitio: `object-fit: contain` para capturas de pantalla completas.
4. Regenerar: `npm run marketing:facebook`.
