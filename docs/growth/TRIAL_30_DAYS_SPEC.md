# Trial 30 días permanente — Especificación F1.4

**Fecha:** 2026-12-02 · **F1.4**

---

## Cambio

`TRIAL_BASE_DAYS: 7 → 30` en los 3 archivos coordinados.

| Archivo | Constante | Antes | Después |
|---|---|---|---|
| `src/config/trialPromo.ts` | `TRIAL_BASE_DAYS` | `7` | `30` |
| `workers/license-api/src/trialPromo.ts` | `TRIAL_BASE_DAYS` | `7` | `30` |
| `src-tauri/src/license.rs` | `TRIAL_DAYS` | `7` | `30` |

---

## Comportamiento

### Función `trialLengthDays(startedAtMs)`

```typescript
export function trialLengthDays(startedAtMs: number): number {
  const promo = trialPromoAt(startedAtMs);
  return promo ? Math.max(promo.days, TRIAL_BASE_DAYS) : TRIAL_BASE_DAYS;
}
```

| Escenario | Resultado |
|---|---|
| Sin promo activa (antes o después de cualquier promo) | 30 días (nuevo base) |
| Durante Promo Fin de Año (hasta 31/12/2026, `days=30`) | `Math.max(30, 30) = 30` días (sin cambio) |
| Durante una promo futura con `days=45` | `Math.max(45, 30) = 45` días |

### Trials existentes

La función usa `startedAtMs` → la fecha en que se **inició** la prueba. Los trials activos iniciados durante la promo "Fin de Año" (`days=30`) siguen con sus 30 días originales. No hay reinicio ni extensión.

**Garantía:** los trials empezados antes del 09/11/2026 con 7 días ya habrán expirado. Sin impacto.

---

## Interacción con Promo Fin de Año

La promo "Fin de Año" dura hasta 31/12/2026 y ofrece:
- 30 días de prueba (`days=30`)
- 50% del primer mes al contratar (`firstMonthOffPct=50`)

Desde 01/01/2027:
- Base: 30 días (ya no depende de la promo)
- 50% del primer mes: NO — ese descuento era de la promo, no del base
- El campo `firstMonthOffer()` devuelve `null` si no hay promo activa

**Sin doble conteo de días:** `Math.max(30, 30) = 30`. La promo no "suma" días al base.

---

## Requisitos de deploy

| Plataforma | Acción | Cuándo |
|---|---|---|
| Workers (license-api) | `wrangler deploy` | Con autorización de Juan |
| Web app (walqo.pro/web) | `npm run publish:web` | Mismo momento que el worker |
| Desktop app | Rebuild Tauri + `scripts/release.ps1` | Con autorización de Juan |

**Para la promo actual (hasta 31/12/2026):** no urge el release de Desktop. El worker ya responde 30 días. La app Desktop usa el `trial_days` de la respuesta del servidor para mostrarlo al usuario.

**Para post-promo (desde 01/01/2027):** si no se publica el release de Desktop antes, la app Desktop mostrará 7 días en algunas pantallas (calculado en Rust localmente), pero el servidor sigue siendo authoritative y el token de trial tendrá 30 días de expiración.

---

## Anti-patrones evitados

- ❌ No reiniciar trials activos
- ❌ No extender trials sin autorización explícita
- ❌ No cambiar entitlements ni planes
- ❌ No tocar licencias pagas
- ❌ No depender de la promo "Fin de Año" para los 30 días post-01/01/2027
