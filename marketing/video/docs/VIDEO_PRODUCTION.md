# Producción técnica — marketing/video

## Stack

- Remotion 4 + React + TypeScript
- FFmpeg (sistema o `@remotion/renderer`)
- Locución: `node-edge-tts` (`es-AR-TomasNeural` o `es-AR-ElenaNeural`)
- Música: bed instrumental generado / licencia libre en `public/audio/`

## Composiciones

| id | Size | Duración |
| --- | --- | --- |
| WalqoInstitutional | 1920×1080 | ~105 s @ 30 fps |
| WalqoInstitutionalVertical | 1080×1920 | misma narrativa, layout propio |

## Scripts

```bash
cd marketing/video
npm install
npm run voice          # genera public/audio/voice.wav + voice.json timings
npm run music          # genera bed musical si falta
npm run start          # Remotion Studio
npm run build:horizontal
npm run build:vertical
```

Renders en `renders/`.

## Reemplazar capturas

1. Sustituir archivos en `public/screenshots/` manteniendo el nombre.
2. O actualizar el mapa en `src/lib/assets.ts`.

## Reemplazar locución

1. Grabar WAV mono/stereo 48 kHz.
2. Reemplazar `public/audio/voice.wav`.
3. Ajustar `src/lib/timeline.ts` si cambian los tiempos.
