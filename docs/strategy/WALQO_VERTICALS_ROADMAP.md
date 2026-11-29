# Roadmap propuesto — Verticales Gastronomía y Gimnasios

**Fecha:** 2026-11-25 (G0 E2E: specs gastro añadidas; features G1+ siguen sin autorizar)  
**Naturaleza:** Planificación de producto. Features café/bar/gym **sin implementar** hasta OK explícito.  
**Detalle:** `GASTRONOMY_VERTICAL_STUDY.md`, `GYM_VERTICAL_STUDY.md`, **`GASTRONOMY_STATUS_MATRIX.md`**.

---

## Principios de priorización

1. **Impacto comercial** (cerrar venta / retener)  
2. **Reuso** (menos greenfield primero)  
3. **Riesgo técnico** (TX, hardware, integraciones)  
4. **Alineación modality** (gastro = Web; gym preferir Web)  
5. **No copiar todo Fudo / todo GymFlow**

Escala de esfuerzo: **S** &lt;1 sem · **M** 1–3 sem · **L** 3–6 sem · **XL** 2+ meses

---

## A. Roadmap Gastronomía

### Ya hecho (no rehacer)

- Mesas, rondas, precuenta, traslado, cobro → POS  
- QR mesa, mozos `/mozo`, propina  
- Recetas, insumos, modificadores, combos  
- KDS FASE 1–2 (`/cocina`, estaciones, POS→KDS)  
- Rubro Web-only  

### Fase G0 / G1 estabilización (2026-11-25)

| Ítem | Impacto | Estado |
|---|---|---|
| Filtro real `menu_schedule` (POS/carta/mesa/portal) | Alto | **Código G1** — falta Playwright verde local |
| Presets SQL E2E = `gastroSubtypes` (pickup/delivery) | Medio | **Hecho** |
| Comisiones mozos V1 (B+P0) | Alto | **Código** — QA local pendiente (`WAITER_COMMISSIONS_V1_IMPL.md`) |
| E2E Web QR/mozo | Alto | Diseño + skip; harness pendiente |
| Correr `tests/gastronomia` en Tauri QA | Alto | **Bloqueado en agente (EPERM)** — correr local |
| Copy claro “Gastronomía solo en Web” | Medio | S | Bajo |
| Reportes: ventas por mozo / franja (mínimo; ya hay `getSalesByWaiter`) | Alto | M | Bajo |
| Pulir plano de mesas (0076) si incompleto | Medio | M | Bajo |

### Fase G1 — Umbral competitivo bar/restó (recomendado primero)

| Ítem | Impacto | Esfuerzo | Riesgo |
|---|---|---|---|
| Cobro parcial de mesa | Muy alto | L | Alto |
| Dividir cuenta (2+ partes) | Muy alto | L | Alto |
| Unir / mover ítems entre cuentas | Alto | M | Medio |
| KDS: SLA demora + sonido | Alto | M | Bajo |
| Mermas con motivo | Medio | M | Bajo |

**Resultado G1:** narrativa creíble vs Fudo Avanzado+Mesas para locales sin delivery apps.

### Fase G2 — Cafetería y revenue ops

| Ítem | Impacto | Esfuerzo | Riesgo |
|---|---|---|---|
| Presets café (tamaños/leches) | Alto | M | Bajo |
| Listas de precio / happy hour | Alto | L | Medio |
| Favoritos POS + atajos mostrador | Medio | S | Bajo |
| Pedidos programados | Medio | L | Medio |

### Fase G3 — Paridad selectiva (solo si hay demanda pagada)

| Ítem | Impacto | Esfuerzo | Riesgo |
|---|---|---|---|
| Varias ventas/comensales por mesa | Medio | L | Alto |
| Integración PedidosYa/Rappi/Uber | Alto* | XL | Muy alto |
| Múltiples listas + API | Medio | L | Medio |
| Arqueo ciego | Bajo | M | Bajo |
| Mapa de calor | Bajo | M | Bajo |

\*Alto en mercados que viven de apps; costo de partner alto.

### Fuera de alcance corto plazo

- Recepcionista IA tipo Fudo  
- Sync PC↔Web para mesas  
- Reabrir gastronomía en Desktop offline  

---

## B. Roadmap Gimnasios

### Fase Y0 — Diseño cerrado (sin código)

| Ítem | Dueño | Estado |
|---|---|---|
| Reglas: deuda vs acceso | Producto | **Cerrado** 2026-11-28 → `GYM_Y0_DESIGN.md` |
| Modelo planes (mensual/pack) | Producto + tech | **Cerrado** |
| Wire menú recepción | Diseño | **Cerrado** |
| Modalidad default = Web | Producto | **Cerrado** (Web-only) |
| Precio tentativa + topes socios | Comercial + costos | **Cerrado** (Completo + 15 gratis) |

### Fase Y1 — MVP vendible

| Ítem | Impacto | Esfuerzo | Riesgo |
|---|---|---|---|
| Rubro `gimnasio` + menú | Alto | M | Bajo |
| Socios (ficha extendida) | Alto | M | Bajo |
| Planes + membresías + estados | Muy alto | L | Alto |
| Cobro cuota + historial + deuda | Muy alto | L | Alto |
| Check-in búsqueda + QR + semáforo | Muy alto | M | Medio |
| Clases: alta, cupo, reserva | Alto | L | Medio |
| Profes asignados | Medio | M | Bajo |
| Reportes: activos, deuda, check-ins | Alto | M | Bajo |
| Shop POS opcional | Medio | S | Bajo |

### Fase Y2

| Ítem | Esfuerzo |
|---|---|
| Pausa membresía, familiar, matrícula | M–L |
| Waitlist clases + asistencia profe | L |
| WhatsApp vencimientos | M |
| Comisiones profes | M |
| Stats concurrencia / retención | L |

### Fase Y3

| Ítem | Esfuerzo |
|---|---|
| Rutinas / ejercicios / progreso | XL |
| App socio | XL |
| Biometría / molinete | XL + partner |
| Multi-sede | L–XL |

---

## C. Secuencia recomendada (portfolio)

```
AHORA (planificación)     G0 QA gastro
        │
        ▼
AUTORIZACIÓN Juan ──────► G1 split/parcial/KDS SLA     ← prioridad build
        │
        ├────────────────► Y0 diseño gym en paralelo (docs/wire)
        │
        ▼
G1 estable en producción  ► G2 café/happy hour
        │
        ▼
AUTORIZACIÓN gym MVP ────► Y1 build
        │
        ▼
Y2 / G3 según métricas de adopción
```

**Recomendación explícita:** terminar **Gastronomía G1** antes de escribir la primera migración de gimnasio.

---

## D. Dependencias técnicas compartidas

| Dependencia | Afecta |
|---|---|
| Durable Object + backups/RBAC Web | Gastro y Gym |
| Entitlements / admin licencias | Ambos |
| WhatsApp / notificaciones | Gym Y2, gastro ops |
| Mercado Pago cobros | Gym cuotas; gastro ya |
| Impresión térmica | Gastro comandas |
| No sync PC–Web | Ambos |

---

## E. Criterios de éxito

### Gastronomía G1

- Local piloto cierra mesas con split o parcial sin Excel.  
- Cocina usa `/cocina` en servicio real ≥1 semana.  
- No hay tickets críticos de stock/receta en esa semana.

### Gimnasio Y1

- Piloto ≥30 socios activos.  
- Check-in QR &lt;3 s percibidos en recepción.  
- Cuota y “puede entrar” coherentes según regla configurada.  
- Dueño ve deuda y vencimientos sin planilla aparte.

---

## F. Próximo paso operativo

1. ~~Revisar docs / congelar Y0~~ → **Y0 gym cerrado** (`GYM_Y0_DESIGN.md`, 2026-11-28).  
2. Gastronomía G1 ya en producción (mesas/KDS/parcial/landing).  
3. **Esperar OK de Juan para Y1** (primer slice: rubro + socios + plan mensual + semáforo).  
4. **No** crear migraciones ni PRs de gym hasta ese OK.
