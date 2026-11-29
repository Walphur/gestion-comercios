# Estudio vertical Gimnasios / centros de entrenamiento

**Fecha:** 2026-11-25 (Y0 cerrado 2026-11-28)  
**Estado:** Investigación + **Y0 cerrado** en `GYM_Y0_DESIGN.md`. Sin implementación hasta OK de Y1.  
**Competencia relevada (webs públicas AR, 2026):** GymFlow, Midu, Clubbi, GymHero, Orbyta (precios y módulos pueden cambiar).  
**Fuentes internas:** `rubros.ts`, `modules.ts` (appointments), `db/appointments.ts`, clientes/fiado, comisiones peluquería, modalidades desktop|web.

---

## 1. Premisa de producto

Un gimnasio **no es una tienda de productos** con un catálogo. El núcleo es:

1. **Quién es socio** y qué plan tiene.  
2. **Si puede entrar hoy** (membresía vigente / deuda).  
3. **Qué clases reserva** y con qué cupo.  
4. **Qué se cobró / qué se debe**.  
5. (Opcional) rutinas y progreso.

El POS de productos (bebidas, merch, suplementos) es **secundario** y ya existe en WalQo.

---

## 2. Qué se puede reutilizar de WalQo

| Área WalQo | Reuso para gym | Cómo |
|---|---|---|
| Clientes | Base de socios | Extender ficha (foto, ingreso, emergencia, estado membresía) |
| Cuenta corriente / cobros | Cuotas y deuda | Patrón fiado + pagos; **no** confundir con membresía vigente |
| Turnos (`appointments`) + profesionales | Clases y profes | Cupos, lista espera, asistencia = extensión fuerte |
| Comisiones (peluquería) | Remuneración profes | Adaptar a clase/hora |
| POS + caja + gastos + proveedores | Shop del gym | Sin cambio de motor |
| WhatsApp / avisos | Recordatorios vencimiento | Plantillas nuevas |
| Reportes | Ingresos / morosidad | Nuevos KPIs |
| Web cloud (DO) | Recepción multi-dispositivo | Preferible para check-in + clases |
| Desktop offline | Recepción sin internet | Útil para acceso; **conflicto** si el gym también quiere Web sin sync — aplicar regla 1 modalidad |

**No existe hoy** ninguna entidad `membership`, `check_in`, `class_enrollment`, `gym_plan`. Búsqueda en `src/db`: sin coincidencias.

---

## 3. Arquitectura propuesta (diseño)

### 3.1 Rubro y capabilities

- Nuevo rubro: `gimnasio` (grupo `servicios`).
- Módulos / capabilities sugeridos:
  - `members` (siempre on en el rubro)
  - `memberships`
  - `gymCheckin`
  - `gymClasses` (extiende appointments)
  - `gymRoutines` (**post-MVP**)
  - `pos` / `products` / `stock` (shop opcional)
- Presets: `gimnasio.sala` | `gimnasio.funcional` | `gimnasio.box` (ejemplos de clases, no lógica distinta al inicio).

### 3.2 Entidades nuevas (borrador)

```
members          → proyección de customers + campos gym
membership_plans → mensual, semanal, diario, pack N clases, familiar
memberships      → socio + plan + vigencia + estado (active|paused|expired|cancelled)
membership_payments / ledger → cuotas (reusar patrones de pagos)
check_ins        → entrada (± salida), device, resultado (ok|debt|expired)
class_sessions   → instancia de clase (profe, cupo, sala)
class_bookings   → reserva / waitlist / asistencia
trainer_profiles → link a staff/professional
routines*        → post-MVP
```

Relaciones clave:

- `memberships.customer_id` → `customers`
- Check-in valida membresía + `gym_access_on_debt` (default **block**; ver Y0 §3)
- Pack: **1 crédito al asistir** (no al reservar); ver Y0 §4.3

### 3.3 Modalidad Desktop vs Web

| Escenario | Decisión Y0 |
|---|---|
| Rubro `gimnasio` | **Solo WalQo Web** (como gastronomía) |
| Desktop | Bloqueado con aviso → walqo.pro/web |
| Ambos a la vez | **Prohibido** (1 licencia = 1 modalidad) |

Control de acceso biométrico/molinete: fase avanzada. MVP = **QR / búsqueda / tablet recepción**. Detalle: `GYM_Y0_DESIGN.md` §2.

### 3.4 UX por rubro (menú)

No mostrar Mesas/Cocina. Menú sugerido:

- Inicio (recepción: buscar socio → semáforo acceso)
- Socios
- Membresías / Planes
- Clases
- Profesores
- Cobros / Caja
- Tienda (productos) opcional
- Reportes gym
- Configuración

Dashboard: activos, vencen 7 días, deuda, check-ins hoy, ocupación clases.

---

## 4. Matriz funcional — MVP vs después

| Funcionalidad | MVP | Etapa 2 | Avanzado | Notas |
|---|---|---|---|---|
| Alta socio + ficha + foto | Sí | | | Extiende customers |
| Planes (mensual/semanal/diario/pack) | Sí | Familiar | | |
| Matrícula / promo | | Sí | | |
| Pausa / congelamiento | | Sí | | |
| Cobro cuota + historial | Sí | Débito MP auto | | |
| Deuda vs vigencia (reglas claras) | Sí | | | Crítico |
| Check-in búsqueda + QR | Sí | | Biometría | |
| Alertas deuda en acceso | Sí | | | |
| Historial asistencia | Sí | Stats concurrencia | | |
| Clases + cupo + reserva | Sí | Waitlist | | |
| Asistencia en clase (profe) | | Sí | Offline profe | |
| Profes + horarios | Sí | Comisiones | | |
| Rutinas / series / marcas | | | Sí | No MVP |
| WhatsApp vencimientos | | Sí | | |
| Reportes retención / morosidad | Básico | Completo | | |
| Multi-sede | | | Sí | |
| App del socio | | | Sí / partner | |

---

## 5. Competencia (información verificada en web vs inferencia)

### Verificado (páginas públicas, precios sujetos a cambio)

| Producto | Precio publicado (orden de magnitud) | Foco |
|---|---|---|
| Clubbi | Gratis ≤60 socios; luego planes por tamaño | QR acceso, MP, clases, sin molinetes |
| GymHero | Starter ~$50.000/mes | Socios, MP, clases, QR; biometría en planes altos |
| Midu | Desde ~$47.000/mes (100 socios) | Módulos; ARCA; acceso |
| GymFlow | Desde ~$25.000–$55.000+ | Acceso biométrico + gestión |
| Orbyta | Desde ~$35.000 | Biometría, clases, rutinas IA |

### Inferencia / recomendación WalQo

- Entrar por **precio + suite comercio** (caja/stock/gastos ya hechos) es viable frente a Clubbi/GymHero en gyms chicos **sin** molinete.
- No pelear biometría en v1.
- Diferencial: dueño que también vende productos / tiene otro local WalQo; facturación/gastos/tesorería integrados.

---

## 6. Modelo comercial (Y0)

**Cerrado en Y0:** opción 1 + tope gratis.

1. Capability gym **incluida en Completo / Pro / trial** (mismo precio de lista que el resto).  
2. Add-on aparte: **no** en v1.  
3. Gratis/Permanente: **15 socios activos** (`FREE_MAX_ACTIVE_MEMBERS`).

Costos: check-ins ≈ escrituras DO (orden cocina); fotos socio = store actual; WhatsApp = Y2.  
Detalle: `GYM_Y0_DESIGN.md` §6.

---

## 7. Riesgos

| Riesgo | Severidad | Mitigación |
|---|---|---|
| Confundir “debe cuota” con “puede entrar” | Alta | Setting explícito + UI semáforo |
| Reusar fiado sin ledger de membresía | Alta | Entidad memberships aparte |
| Scope creep rutinas/IA | Media | Fuera de MVP |
| Hardware acceso | Alta | Fase 3+ |
| Modalidad dual | Alta | Respetar 1 modalidad |
| Competir con especialistas | Media | Nicho gym barrio + retail |

---

## 8. Estimación orientativa MVP

| Bloque | Complejidad | Tiempo* |
|---|---|---|
| Rubro + menú + ficha socio | Media | 1–2 sem |
| Planes + membresías + estados | Alta | 3–4 sem |
| Cobros/cuotas/deuda | Alta | 2–3 sem |
| Check-in QR + historial | Media | 2 sem |
| Clases cupo + reserva (sobre appointments) | Alta | 3–4 sem |
| Reportes básicos | Media | 1–2 sem |
| **MVP total** | | **~12–16 semanas** |

\*1–2 desarrolladores; sin biometría ni app socio nativa.

---

## 9. Respuesta directa (gimnasios)

**¿Qué arquitectura necesitamos?**  
Rubro nuevo + entidades de membresía/check-in/clases; reutilizar customers, appointments, pagos, POS; capability flags; preferencia Web para recepción multi-dispositivo; **sin** sync PC-Web.

**¿Qué desarrollos nuevos son necesarios?**  
Casi todo el dominio membresía/acceso; clases con cupo; reportes gym. El comercio “de mostrador” ya está.
