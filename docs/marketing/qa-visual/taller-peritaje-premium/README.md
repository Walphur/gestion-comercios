# QA visual · Taller peritaje premium

Generado: 2026-12-04T15:45:00.000Z

Fuente: `workers/catalogo-movil/src/phone.ts` (wizard 6 pasos) + paneles PC (`WorkshopChecklistPanel`, `WorkshopBodyMapPanel`, `WorkshopTiresPanel`, `WorkshopInventoryPanel`) vía harness local.

## Checklist

| Criterio | Resultado |
| --- | --- |
| Sin overflow horizontal | PASS |
| Stepper compacto (clase + tamaño) | PASS |
| Acciones fijas visibles sobre bottom nav | PASS |
| Croquis visible (paso General) | PASS |
| Mark tap no salta al tope | PASS |

## Bugs corregidos en este QA

- Phone: faltaba `class="taller-wiz-progress"` en `#tallerWizardProgress` (CSS del stepper no aplicaba → pills genéricas).
- Phone: `.taller-wiz-actions` de `sticky` a `fixed` sobre el tabbar; movido fuera de `#tallerIngresoView` (la animación `rise` con `transform` rompía el fixed al viewport).
- Phone: `@keyframes rise` ahora solo anima `opacity`.
- Phone: más `padding-bottom` en ingreso + `bottom: 78px` para clearance del tabbar.

## Hallazgos

- Sin fallos automáticos detectados en overflow / stepper / tabbar / croquis / scroll-on-mark.
- Footer fijo tapa campos al fondo del viewport (esperado: scrollean debajo; hay padding extra).
- Phone “dark”: emulación `prefers-color-scheme` (app celular light-first).
- PC dark: clase `.dark` en harness (paso General).

## Capturas

### Phone · 390×844 (mobile)

- `phone-390x844-step1-vehiculo.png` — ok
- `phone-390x844-step2-tren.png` — ok
- `phone-390x844-step3-fluidos.png` — ok
- `phone-390x844-step4-tablero.png` — ok
- `phone-390x844-step5-general.png` — ok (croquis)
- `phone-390x844-step6-resumen.png` — ok
- `phone-390x844-step1-vehiculo-dark.png` … `step6-resumen-dark.png` — dark emulado

### Phone · tablet

- `phone-768x1024-step1-vehiculo.png` … `step6-resumen.png` — ok
- `phone-1024x768-step1-vehiculo.png` … `step6-resumen.png` — ok

### PC · 1366×768

- `pc-1366x768-step1-vehiculo.png` — ok
- `pc-1366x768-step2-tren.png` — ok
- `pc-1366x768-step3-fluidos.png` — ok
- `pc-1366x768-step4-tablero.png` — ok
- `pc-1366x768-step5-general.png` — ok
- `pc-1366x768-step5-general-dark.png` — dark
- `pc-1366x768-step6-resumen.png` — ok

## Notas

- Re-captura: `node scripts/marketing/qa-taller-peritaje-premium.mjs`
- Phone harness sirve CSS/JS del PHONE_PAGE con tabbar visible.
- PC harness: shell React liviano sin DB/auth.
- **Sin commit / push / publish** en este QA.
