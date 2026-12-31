# WalQo — Experiencia de temporada 2026

Capa visual opcional sobre la app de gestión (Desktop + Web). **No modifica** paleta de los cinco colores, lógica de ventas ni licencias.

Del 1 al 25 de diciembre se ve Navidad. Del 26 de diciembre al 6 de enero se ve Año Nuevo: saludo dorado en Inicio, fuegos artificiales suaves y el logo Q oficial sin gorro, en un medallón dorado.

## Activar / desactivar

**Configuración → Apariencia → Preferencias → temática de temporada** (el texto cambia según la fecha)

- Persistencia: setting `appearance_christmas_theme` (`1` / `0`), mismo patrón que `sidebar_show_clock`.
- Si nunca se guardó: en **diciembre** y del **1 al 6 de enero** se muestra activa por defecto; el usuario puede apagarla cuando quiera.
- `prefers-reduced-motion`: sin animación de nieve ni de papelitos.

## Archivos (todo bajo `src/christmas/` salvo integraciones mínimas)

| Archivo | Rol |
| --- | --- |
| `src/christmas/constants.ts` | Clave de setting, URLs de assets, clase `christmas-theme` |
| `src/christmas/christmas.css` | Estilos scoped a `html.christmas-theme` |
| `src/christmas/ChristmasShell.tsx` | Sincroniza clase en `<html>`, guirnalda, nieve |
| `src/christmas/ChristmasDashboardBanner.tsx` | Tarjeta seasonal en Inicio |
| `src/christmas/ChristmasSidebarLogo.tsx` | Logo Q+gorro en sidebar |
| `src/christmas/assets/*.png` | PNG transparentes (logo, árbol, guirnalda, luces, cinta) |
| `scripts/process-christmas-assets.mjs` | Regenerar assets desde JPG/sheet (no runtime) |

### Integraciones (quitar al desinstalar temporada)

- `src/context/AppearanceContext.tsx` — estado `christmasTheme` / `setChristmasTheme`
- `src/components/Layout.tsx` — envuelve shell con `<ChristmasShell>`
- `src/components/Sidebar.tsx` — `ChristmasSidebarLogo`
- `src/pages/Dashboard.tsx` — `ChristmasDashboardBanner`
- `src/components/admin/AdminAppearancePanel.tsx` — toggle UI

## Cómo eliminar por completo

1. Borrar la carpeta `src/christmas/`.
2. Revertir los cinco archivos de «Integraciones» (imports y JSX anteriores).
3. Borrar `docs/design/shots/christmas-2026/` y este doc si ya no aplica.
4. Opcional: `DELETE FROM settings WHERE key = 'appearance_christmas_theme';` en DBs existentes (no obligatorio).

No hace falta migración Rust/DO: el setting desconocido se ignora si el código no lo lee.

## Regenerar assets

```bash
node scripts/process-christmas-assets.mjs
```

Fuentes (fuera del repo de producto):

- Logo: `Logotipo_circular_azul_con_gorro_de_Pap__Noel-….jpg` (solo ese; no logos del sheet).
- Sheet decorativo: `image-b5845ecc-….png` (elementos recortados, sin logo del sheet).

## Capturas QA

Carpeta: `docs/design/shots/christmas-2026/`

| Archivo | Contenido |
| --- | --- |
| `before-desktop-light-inicio.png` | Inicio, tema off, claro |
| `after-desktop-light-inicio.png` | Inicio, tema on, claro |
| `before-desktop-dark-inicio.png` | Inicio, tema off, oscuro |
| `after-desktop-dark-inicio.png` | Inicio, tema on, oscuro |
| `after-mobile-light-inicio-390.png` | Inicio móvil 390px, tema on |
| `after-desktop-light-apariencia-toggle.png` | Preferencias → toggle «Temática navideña» (recorte del bloque) |

Regenerar (con Tauri E2E en `:1420` y CDP `:9222`):

```bash
node scripts/christmas-visual-shots.mjs
```