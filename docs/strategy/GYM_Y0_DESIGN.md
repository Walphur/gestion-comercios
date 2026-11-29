# Gimnasios — Y0 diseño cerrado

**Fecha:** 2026-11-28  
**Estado:** Y0 **cerrado** (sin código). Juan eligió opción A.  
**Autoriza:** documentar y planificar Y1. **No autoriza** migraciones ni PRs de feature hasta que diga arrancar Y1.  
**Base:** `GYM_VERTICAL_STUDY.md`, `WALQO_VERTICALS_ROADMAP.md`.

---

## 1. Premisa (congelada)

El núcleo del rubro `gimnasio` es:

1. Quién es socio y qué plan tiene.  
2. Si **puede entrar hoy** (membresía + regla de deuda).  
3. Qué clases reserva y con qué cupo.  
4. Qué se cobró / qué se debe.  
5. Shop (bebidas/merch) = POS existente, opcional.

No es un kiosco con catálogo: el POS es secundario.

---

## 2. Modalidad

| Decisión | Valor |
|---|---|
| Modalidad del rubro | **Solo WalQo Web** (igual que `gastronomia`) |
| Desktop | Bloquea alta/uso del rubro con mensaje claro → walqo.pro/web |
| Sync PC↔Web | **No** (regla vigente: 1 licencia = 1 modalidad) |
| Motivo | Recepción multi-tablet + check-in + clases en la misma base (DO) |

Implementación prevista (Y1): sumar `gimnasio` a `WEB_ONLY_RUBROS` en `modality.ts`.

---

## 3. Reglas: deuda vs acceso (crítico)

### 3.1 Semáforo de recepción

| Color | Condición |
|---|---|
| **Verde** | Membresía `active`, vigencia no vencida, y la regla de deuda lo permite |
| **Amarillo** | Membresía `active` + vigente, pero **hay deuda** y el setting es `warn` |
| **Rojo** | Sin membresía, o estado `expired` / `cancelled` / `paused`, o deuda con setting `block`, o pack sin crédito (si aplica) |

### 3.2 Setting `gym_access_on_debt`

| Valor | Comportamiento |
|---|---|
| `block` (**default**) | Deuda → **no entra** (rojo) |
| `warn` | Deuda → entra con aviso (amarillo) |
| `allow` | Deuda no afecta el acceso (solo se muestra en ficha) |

**Vigencia vencida siempre bloquea**, aunque no haya deuda (no se confunde “debe plata” con “plan vencido”).

### 3.3 Definición de “deuda”

Hay deuda si existe al menos una cuota de membresía **vencida y no cancelada** con saldo > 0.  
No se usa el fiado genérico del cliente como señal de acceso: el ledger de membresía es **aparte**.

---

## 4. Modelo de planes y membresías

### 4.1 Tipos de plan (Y1)

| Tipo | Qué define |
|---|---|
| `mensual` | Precio + días de vigencia (típicico 30) |
| `semanal` | Precio + 7 días |
| `diario` | Precio + 1 día |
| `pack` | Precio + **N créditos de clase** (sin días, o con vencimiento opcional del pack) |

**Fuera de Y1 (Y2):** familiar, matrícula/promo, pausa/congelamiento.

### 4.2 Estados de membresía

`active` | `paused` | `expired` | `cancelled`

- `paused` = Y2 (en Y1 no se ofrece UI de pausa).  
- Al vencer la fecha → pasa a `expired` (job al consultar o al check-in).

### 4.3 Pack de clases — una sola regla

**Se descuenta 1 crédito al marcar asistencia a la clase** (no al reservar).  
La reserva **ocupa cupo** sin descontar.  
Si no asiste, el cupo se libera al no-show / cierre de clase; el crédito no se gasta.

Motivo: en gym de barrio evita castigar reservas que no se concretan; el dueño ve ocupación real.

### 4.4 Entidades Y1 (revisadas)

```
membership_plans     id, name, kind(mensual|semanal|diario|pack),
                     price, duration_days?, class_credits?, active

memberships          id, customer_id, plan_id, status,
                     starts_on, ends_on?, credits_remaining?,
                     created_at

membership_charges   id, membership_id, due_on, amount, paid_amount,
                     status(pending|partial|paid|void), sale_id?

check_ins            id, customer_id, membership_id?, at,
                     result(ok|debt|expired|no_membership|no_credit),
                     note?, device_label?

class_sessions       id, title, professional_id?, starts_at, ends_at,
                     capacity, room?

class_bookings       id, session_id, customer_id,
                     status(booked|cancelled|attended|no_show)
```

- Socio = `customers` + campos gym en ficha (foto, emergencia, notas).  
- Profes = reutilizar profesionales/staff existentes.  
- Cobro de cuota puede generar `sale` en caja (mismo motor POS) y linkear `sale_id` en el charge.

---

## 5. Wire menú recepción (Y1)

Sin Mesas / Cocina / Remitos de taller.

```
Inicio          → recepción: buscar socio → semáforo + acciones (cobrar / check-in)
Socios          → listado + ficha
Planes          → alta/edición de membership_plans
Membresías      → matrículas vigentes / vencidas / deuda
Clases          → sesiones + cupo + reservas
Profesores      → profes del gym (reuso)
Cobros / Caja   → cuotas + caja general
Tienda          → productos (opcional; capability pos)
Reportes        → activos, vencen 7d, deuda, check-ins hoy, ocupación
Configuración   → gym_access_on_debt + resto WalQo
```

**Inicio (wire textual):**

1. Campo buscar (nombre / DNI / código).  
2. Tarjeta grande: nombre + plan + semáforo.  
3. Botones: Check-in | Cobrar cuota | Ver ficha.  
4. Lateral o debajo: “Vencen en 7 días”, “Check-ins hoy”.

Mobile: misma jerarquía; búsqueda full-width; semáforo dominante.

---

## 6. Precio tentativa + topes

| Ítem | Decisión Y0 |
|---|---|
| Empaquetado | Capability gym **incluida en WalQo Completo / Pro / trial** (no add-on aparte en v1) |
| Precio de lista | **Mismo** Completo/Pro que el resto de verticales (hoy Completo ~$35.000 ref. peluquería/estética; no inventar SKU “GymHero”) |
| Plan Gratis / Permanente | Tope **`FREE_MAX_ACTIVE_MEMBERS = 15`** socios con membresía `active` |
| Completo+ | Sin tope de socios activos |
| Shop / POS | Igual que hoy según plan |
| Costeo cloud | Check-ins ≈ escrituras DO (mismo orden que tickets cocina). Fotos socio = mismo store de fotos. WhatsApp vencimientos = Y2 (costo aparte) |
| Biometría / molinete | **No** en precio v1; no se vende |

Precio final comercial puede ajustarse en landing; Y0 fija la **forma** (incluido en Completo + tope gratis 15).

---

## 7. Alcance Y1 vs después (congelado)

### Entra en Y1 (MVP vendible)

- Rubro `gimnasio` + menú + Web-only.  
- Socios (ficha).  
- Planes + membresías + estados (sin pausa UI).  
- Cobro cuota + historial + deuda.  
- Check-in búsqueda + QR + semáforo.  
- Clases: alta, cupo, reserva (regla pack §4.3).  
- Profes asignados.  
- Reportes básicos.  
- Shop opcional.

### Y2 / Y3

Como en el roadmap: pausa, familiar, waitlist/asistencia profe, WhatsApp, comisiones, rutinas, app socio, biometría, multi-sede.

---

## 8. Criterios de éxito Y1 (piloto)

- ≥30 socios activos en un piloto.  
- Check-in QR &lt; ~3 s percibidos en recepción.  
- Cuota y “puede entrar” coherentes con `gym_access_on_debt`.  
- Dueño ve deuda y vencimientos sin planilla aparte.

---

## 9. Checklist Y0 (cerrado)

| Ítem | Estado |
|---|---|
| Reglas deuda vs acceso | **Cerrado** (§3) — default `block` |
| Modelo planes (mensual/pack) | **Cerrado** (§4) |
| Wire menú recepción | **Cerrado** (§5) |
| Modalidad default = Web | **Cerrado** (§2) |
| Precio tentativa + topes socios | **Cerrado** (§6) — Completo + 15 en gratis |

---

## 10. Próximo paso

Cuando Juan diga **arrancar Y1** (o “opción B” / “implementá”):

1. Primer slice sugerido (~1–2 sem): rubro + menú + socios + plan mensual + membresía + semáforo (sin QR/clases).  
2. Después: cobros → check-in QR → clases → reportes.

Hasta ese OK: **cero migraciones** de gym.
