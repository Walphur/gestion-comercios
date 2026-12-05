# WalQo — AI tooling (Cursor)

Configuración de skills, MCP y reglas para agentes. No sustituye `docs/design/UI_UX_WORKFLOW.md` ni las reglas en `.cursor/rules/`.

## Skills instaladas

Las cuatro skills de diseño/frontend viven en el **proyecto** (no en el home del usuario), bajo `.agents/skills/`. Cada carpeta tiene `SKILL.md`.

| Skill | Origen | Ruta de instalación |
| --- | --- | --- |
| `frontend-design` | [anthropics/skills](https://github.com/anthropics/skills) | `.agents/skills/frontend-design/` |
| `web-design-guidelines` | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) | `.agents/skills/web-design-guidelines/` |
| `vercel-react-best-practices` | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) | `.agents/skills/vercel-react-best-practices/` |
| `building-components` | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) | `.agents/skills/building-components/` |

### Instalación / reinstalación

Si faltan (no hay `SKILL.md` en la carpeta), desde la raíz del repo:

```bash
npx skills add https://github.com/anthropics/skills --skill frontend-design
npx skills add vercel-labs/agent-skills --skill web-design-guidelines
npx skills add vercel-labs/agent-skills --skill vercel-react-best-practices
npx skills add vercel-labs/agent-skills --skill building-components
```

**No** sobrescribir `.cursor/rules/frontend-design.mdc`: esa es una **regla** WalQo; la skill `frontend-design` es otra cosa (guía Anthropic de diseño visual).

### Cómo invocar cada skill en Cursor

1. El agente las descubre vía `agent_skills` / lectura de `.agents/skills/*/SKILL.md`.
2. Pedí explícitamente, por ejemplo:
   - «Usá la skill `frontend-design` para esta pantalla»
   - «Revisá con `web-design-guidelines`»
   - «Aplicá `vercel-react-best-practices` al fetch»
   - «Seguí `building-components` para el API del componente»
3. Ante conflicto con el sistema WalQo (`design-system.mdc`, tokens en `src/index.css`, `ui.tsx`), **manda WalQo**.

### Cómo comprobar

```powershell
Get-ChildItem .agents\skills -Directory | ForEach-Object {
  Test-Path (Join-Path $_.FullName 'SKILL.md')
}
```

Los cuatro deben ser `True`. Cursor debe listarlas en skills del workspace.

### Cómo actualizar

Volvé a correr `npx skills add …` solo si querés refrescar desde upstream. Preferí diff manual si hay adapaciones locales (p. ej. notas WalQo en `building-components`).

---

## MCP — Playwright

### Configuración

Servidor oficial Microsoft: [@playwright/mcp](https://github.com/microsoft/playwright-mcp).

En esta máquina está en el MCP **de usuario** (no se borraron otros servidores):

**Archivo:** `C:\Users\User\.cursor\mcp.json`

```json
"playwright": {
  "command": "npx",
  "args": [
    "@playwright/mcp@latest"
  ]
}
```

Otros servidores presentes (no tocar al mergear): `context7`, `engram`, `mercadopago-mcp-server`.

No hay `mcp.json` de proyecto en el repo; la fuente de verdad actual es el archivo de usuario.

### Cómo comprobar

1. Cursor → Settings → MCP: el servidor `playwright` en verde / conectado.
2. En un chat de agente, deben aparecer herramientas del namespace Playwright (navigate, snapshot, screenshot, etc.).
3. Smoke CLI: `npx --yes @playwright/mcp@latest --help` debe mostrar `Usage: Playwright MCP`.

Si el namespace figura en error tras un cambio de config: **reiniciar Cursor** (o Reload Window) y reintentar.

### Cómo actualizar

- El args usa `@playwright/mcp@latest`: al reiniciar el MCP, `npx` puede bajar una versión nueva.
- Para fijar versión: cambiá el package a p. ej. `@playwright/mcp@0.x.y` en `mcp.json`.
- Browsers: si Playwright pide instalar Chromium, seguí el mensaje del propio MCP / `npx playwright install`.

### Uso típico en WalQo

- QA visual de taller/peritaje: viewports 360 / 390 / 430 / 768, claro y oscuro (`visual-qa-required.mdc`).
- No reemplaza la suite e2e de `tests/` (`e2e-policy.mdc`): es para inspección y capturas, no para inflar CI.

---

## Reglas Cursor (`.cursor/rules/`)

### Nuevas (tooling 2026-03) — complementan, no reemplazan

| Archivo | `alwaysApply` | Rol |
| --- | --- | --- |
| `walqo-design-system.mdc` | true | Tokens / temas / sin hardcode; refuerzo de `design-system.mdc` |
| `mobile-first-ux.mdc` | true (+ globs taller/phone) | Celular primero en taller/peritaje; convive con densidad Desktop |
| `forms-and-wizards.mdc` | true (+ globs forms/wizard) | Sticky bars, teclado, pasos sin perder datos |
| `visual-assets.mdc` | true (estricto) | No inventar/reemplazar croquis ni assets del usuario |
| `preserve-business-logic.mdc` | true (estricto) | UI ≠ cálculos / DB / sync / licencias |
| `visual-qa-required.mdc` | true (estricto) | QA 360–768 claro/oscuro; compilar ≠ listo |

### Reglas previas relacionadas (no borrar)

- `design-system.mdc` — fuente de tokens y kit
- `premium-ui.mdc` — barra de calidad visual
- `responsive-design.mdc` — Desktop vs Web y breakpoints
- `ui-quality-control.mdc` — flujo de cierre de UI
- `frontend-design.mdc` — principios frontend WalQo (**regla**, distinta de la skill)
- `no-horizontal-overflow.mdc`, `iconography.mdc`, `frontend-architecture.mdc`

### Coexistencia / posibles tensiones

| Tema | Resolución |
| --- | --- |
| Desktop-first (`frontend-design.mdc`) vs mobile-first (`mobile-first-ux.mdc`) | Mobile-first en taller/celular/Web angosta; densidad Desktop en POS/caja de mostrador (`responsive-design.mdc`) |
| Viewports QA | `visual-qa-required` suma 360/390/430/768; `ui-quality-control` sigue pidiendo desktop 1366+ cuando aplica |
| Skills Vercel/Anthropic vs tokens WalQo | Siempre ganan `design-system.mdc` + `src/index.css` + `ui.tsx` |

---

## Limitaciones conocidas

1. **Skills upstream** pueden sugerir shadcn/registry o tipografías genéricas: rechazarlas en favor del sistema WalQo.
2. **`vercel-react-best-practices`** incluye patrones Next.js/RSC: en Vite/Tauri aplicar solo lo portable (waterfalls, bundle, re-renders).
3. **Playwright MCP** necesita Cursor con MCP habilitado; un `mcp.json` mal mergeado puede tumbar otros servidores — siempre merge, nunca wipe.
4. **Reglas `alwaysApply: true`** aumentan contexto: las estrictas (`visual-assets`, `preserve-business-logic`, `visual-qa-required`) son intencionales para no “inventar” en UI de taller.
5. Este documento **no** autoriza commit, push, publish, Wrangler ni release; eso sigue las reglas de publicación del repo.
6. No hay sync Desktop↔Web de datos operativos: el tooling de UI no cambia esa arquitectura.

---

## Checklist rápido post-setup

- [ ] Cuatro carpetas en `.agents/skills/` con `SKILL.md`
- [ ] `playwright` en `~/.cursor/mcp.json` junto a los otros MCP
- [ ] Seis `.mdc` nuevos presentes en `.cursor/rules/`
- [ ] Reglas previas de diseño intactas
- [ ] Si MCP no conecta → reiniciar Cursor
