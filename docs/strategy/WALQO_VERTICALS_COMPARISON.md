# Comparación de verticales WalQo — Gastronomía vs Gimnasios vs núcleo comercio

**Fecha:** 2026-11-25 (actualizado con cierre de auditoría gastro)  
**Complementa:** `GASTRONOMY_VERTICAL_STUDY.md`, `GYM_VERTICAL_STUDY.md`, **`GASTRONOMY_STATUS_MATRIX.md`**

---

## 1. ¿WalQo puede ser multipropósito con verticales?

**Sí, con matices.**

Hoy ya es una plataforma **multi-rubro** (kiosco, súper, gastronomía, taller, estética, clínica, electrónica, etc.) con:

- Features por rubro (`rubros.ts`)
- Subtipos/presets gastro (`gastroSubtypes.ts` / `applyGastroPreset`) — no son rubros nuevos
- Módulos Pro (`modules.ts`; gastronomía sin módulos Pro por defecto)
- Entitlements de plan (`planEntitlements.ts`)
- Modalidad Desktop | Web (1 licencia = 1 modalidad; gastronomía = Web-only)
- Capas adicionales: `feature_overrides` + settings (`tables_enabled`, `kitchen_enabled`, …)

Eso es exactamente el andamiaje para **verticales especializados**. Lo que falta no es “inventar plugins”, sino:

1. **Profundizar gastronomía** hasta un umbral competitivo (no paridad total con Fudo).  
2. **Diseñar e implementar** el dominio gimnasio (casi greenfield).

---

## 2. Tabla comparativa estratégica

| Dimensión | Núcleo comercio | Gastronomía | Gimnasios |
|---|---|---|---|
| Madurez en WalQo | Alta | Media-alta (Web); E2E gastro en curso (Desktop seed) | Nula (diseño) |
| Reuso de código | Base | Alto | Medio (clientes/turnos/POS) |
| Entidades nuevas | — | Pocas (split, precios, merma) | Muchas (membresías, check-in) |
| Competidor referente | — | Fudo, Toteat, Bistrosoft… | Clubbi, GymHero, Midu, GymFlow |
| Modalidad natural | Desktop o Web | **Web** (ya forzado) | Web preferida |
| Offline crítico | Sí (kiosco) | No (política actual) | Parcial (acceso) |
| Tiempo a “vendible” | Ya | Corto-medio | Medio-largo |
| Riesgo técnico | Bajo | Medio (TX cuentas) | Alto (reglas membresía) |
| Riesgo comercial | — | Paridad incompleta vs Fudo | Especialistas + hardware |
| Upside diferencial | Suite | Precio + multi-rubro | Suite comercio + gym barrio |

---

## 3. Reutilización cruzada

```
                    ┌─────────────────────┐
                    │  Núcleo WalQo       │
                    │  POS Caja Stock     │
                    │  Clientes Pagos     │
                    │  Reportes Licencias │
                    └─────────┬───────────┘
              ┌───────────────┼───────────────┐
              ▼               ▼               ▼
        Gastronomía      Servicios       Gimnasio (nuevo)
        mesas KDS        turnos          memberships
        recetas QR       profes          check-in
        mozos            comisiones      clases/cupos
```

- **Gastronomía → Gimnasio:** poco (salvo caja/productos del shop).  
- **Estética/Clínica → Gimnasio:** mucho (agenda, profes, cliente enriquecido).  
- **Fiado → Cuotas gym:** patrón de deuda, **no** el mismo significado de “vigente”.

---

## 4. Competencia — síntesis

### Gastronomía (verificado en sitios públicos)

| Player | Señal de precio (AR, aprox.) | Fortaleza |
|---|---|---|
| Fudo | $23.9k / $46.5k / $93.5k + módulos | Producto maduro, KDS, delivery apps |
| Toteat | USD 49–69 + IVA | Delivery apps, cloud |
| Otros (Bistrosoft, Comandera…) | Variables | Mix local |

**WalQo Completo ($35k)** puede posicionarse bajo Fudo Avanzado+mesas si el mensaje es honesto sobre lo que aún no tiene.

### Gimnasios

Mercado crowded en **acceso QR + cuotas + clases**; biometría es el upsell de los líderes.  
WalQo gana si apunta a **gym de barrio + kiosco interno + gastos/tesorería**, no a cadenas con molinetes.

---

## 5. Capacidades: mapa de decisión

| Capability | ¿Crear? | ¿Cuándo? |
|---|---|---|
| Extender `tables` / cocina | Mejorar existente | Ya / corto plazo |
| `tableSplitPay` | Nueva | Si se prioriza bar/restó |
| `priceLists` | Nueva | Happy hour |
| `gimnasio` rubro | Nueva | Tras OK producto |
| `memberships` | Nueva | MVP gym |
| `gymCheckin` | Nueva | MVP gym |
| `gymRoutines` | Nueva | Post-MVP |
| Sync PC↔Web | **No** | Contradice decisión A |

---

## 6. Respuestas a las 8 preguntas del brief

1. **¿Preparado para competir tipo Fudo?**  
   Base sólida en Web para mostrador/cafetería. **Bar/restó tipo Fudo: no** hasta split/parcial (confirmado NI en auditoría). Ver `GASTRONOMY_STATUS_MATRIX.md`.

2. **¿Qué falta para cafeterías y bares?**  
   Cafetería: plantillas modifiers + QA E2E verde (`menu_schedule` ya filtra en G1). Bar: split/parcial, happy hour, comisión mozo (doc en `GASTRONOMY_WAITER_COMMISSIONS.md`).

3. **¿Arquitectura para gimnasios?**  
   Rubro + memberships + check-ins + clases (sobre appointments) + capabilities; Web preferida; 1 modalidad.

4. **¿Qué reutilizar?**  
   Clientes, pagos/deuda, turnos/profes, POS/caja/stock/gastos/reportes, entitlements, menú por rubro.

5. **¿Qué desarrollar nuevo?**  
   Gastro: split/parcial, price lists, mermas, KDS SLA, reportes. Gym: dominio completo membresía/acceso (+ clases cupo).

6. **¿Qué vertical terminar primero?**  
   **Gastronomía** (menor distancia a revenue, inversión ya hecha, Web-only alineado). Gimnasio en paralelo solo de **diseño**; build después del umbral gastro.

7. **¿Oportunidades comerciales?**  
   Gastro: capturar restós que pagan Fudo Inicial+módulos. Gym: pack “gestión + tienda” para salas chicas sin biometría. Cross-sell multi-local WalQo.

8. **¿Riesgos?**  
   Overpromise vs Fudo; TX de cuentas; confusión deuda/acceso en gym; hardware; modality dual; costo cloud check-ins.

---

## 7. Criterio de “listo para implementar”

Auditoría gastro (matriz + specs): hecha. Gym:

- [x] Juan eligió cerrar **Y0** antes de código (2026-11-28)  
- [x] Diseño entidades + deuda/acceso + Web-only + precio tentativa → `GYM_Y0_DESIGN.md`  
- [x] Gastro G1 en producción (mesas/KDS/parcial); delivery apps siguen fuera  
- [ ] Juan autoriza **Y1 build** (primer slice o MVP)  
- [ ] Corrida local `npm run qa` / specs gym cuando exista código  

Y0 cerrado **no** autoriza migraciones; hace falta OK explícito de Y1.
