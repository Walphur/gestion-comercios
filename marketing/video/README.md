# WalQo — video institucional / comercial

Proyecto Remotion aislado del runtime de la app.  
Auditoría de producto: `../VIDEO_AUDITORIA_PRODUCTO.md`.

## Idea

**WALQO: TU NEGOCIO, BAJO CONTROL.**

Pieza ~105 s, español argentino, capturas reales, claims alineados a la auditoría.

## Requisitos

- Node 20+
- FFmpeg (vía `ffmpeg-static` o sistema)

## Setup

```bash
cd marketing/video
npm install
npm run voice
npm run music
```

## Studio

```bash
npm run start
```

Abrí `WalqoInstitutional` (16:9) o `WalqoInstitutionalVertical` (9:16).

## Render

```bash
npm run build:horizontal
npm run build:vertical
# o
npm run build
```

Salida:

- `renders/walqo-institucional-1080p.mp4`
- `renders/walqo-institucional-vertical.mp4`

## Estructura

```
src/compositions/   composiciones Remotion
src/scenes/         escenas 1–7
src/components/     LogoReveal, mockups, rubros, CTA…
public/screenshots/ capturas reales (copias)
public/images/      logo
public/audio/       voice.wav + music.wav
docs/               brand, claims, storytelling, production
```

## Cambiar capturas

Reemplazá archivos en `public/screenshots/` conservando el nombre, o editá `src/lib/assets.ts`.

## Cambiar locución

1. Editá `scripts/voice-script.txt` y corré `npm run voice`, **o**
2. Reemplazá `public/audio/voice.wav` con una toma profesional (48 kHz recomendado).
3. Si cambian los tiempos, ajustá `src/lib/theme.ts` (bloques) y `src/components/Subtitles.tsx`.

## QA checklist

- [ ] Ortografía ES-AR
- [ ] Solo funciones auditadas
- [ ] Logo sin deformar
- [ ] Desktop ≠ Web (sin sync)
- [ ] Gastro solo Web
- [ ] Horizontal y vertical reproducen completo
- [ ] Voz por encima de la música

## Nota

No publica release ni modifica el código operativo de WalQo.
