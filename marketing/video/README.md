# WalQo — video institucional / comercial

Proyecto Remotion aislado del runtime de la app.  
Auditoría de producto: `../VIDEO_AUDITORIA_PRODUCTO.md`.

## Idea

**WALQO: TU NEGOCIO, BAJO CONTROL.**

**Pieza principal:** spots de **15 s** (vertical + horizontal) para redes y WhatsApp.  
La versión ~105 s queda como archivo extendido (`npm run build:long`).

## Requisitos

- Node 20+
- FFmpeg (vía `ffmpeg-static` o sistema)

## Setup

```bash
cd marketing/video
npm install
npm run voice:shorts
```

## Studio

```bash
npm run start
```

Abrí `Short-control-vertical`, `Short-mostrador-vertical`, `Short-gastro-vertical`.

## Render (shorts)

```bash
npm run build
```

Salida:

- `renders/shorts/walqo-*-vertical.mp4`
- `renders/shorts/walqo-*-horizontal.mp4`
- Copias en `docs/marketing/videos/shorts/`

### Locución (OpenAI)

Poné la key en `marketing/video/.env` (gitignored):

```
OPENAI_API_KEY=sk-...
OPENAI_TTS_MODEL=gpt-4o-mini-tts
OPENAI_TTS_VOICE=coral
```

```bash
npm run voice:shorts
npm run build
```

Si el antivirus/proxy rompe TLS en Windows: `$env:NODE_TLS_REJECT_UNAUTHORIZED='0'; npm run voice:shorts`

Sin key, cae a Edge Elena. También podés reemplazar a mano `public/audio/shorts/*.wav`.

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
