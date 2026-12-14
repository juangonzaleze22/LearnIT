# LearnIt — notas para agentes

## Fase de voz (decisión vigente)

- Se descarta Azure Speech, OpenAI y Groq: el usuario está en Venezuela y no puede pagar OpenAI; Groq bloquea IPs de países sancionados (403 de Cloudflare desde Venezuela).
- Proveedores elegidos:
  - **TTS**: Google **Gemini TTS** (`gemini-3.8-flash-tts`) por defecto. Ojo: `gemini-3.8-flash-lite-tts` está limitado a **10 requests/día** en free tier (devuelve 429 y el front muestra "la voz está saturada"); por eso el default es el modelo no-lite, que sí responde. Cartesia queda como opcional con `TTS_PROVIDER=cartesia` (`CARTESIA_API_KEY`).
  - **STT + chat/tutor**: Google **Gemini API** (`GEMINI_API_KEY`, gratis sin tarjeta; Venezuela está en la lista de regiones soportadas de AI Studio).
- Variables en `apps/api/.env` (solo backend, nunca en `apps/client` ni en código):
  - `GEMINI_API_KEY`
  - `TTS_PROVIDER` (`gemini` por defecto, o `cartesia`)
  - `GEMINI_TTS_MODEL`, `GEMINI_TTS_VOICE`, `GEMINI_TTS_STYLE`
  - `CARTESIA_API_KEY` (solo si `TTS_PROVIDER=cartesia`)
- `AZURE_SPEECH_KEY` / `AZURE_SPEECH_REGION`, `OPENAI_API_KEY` y `GROQ_API_KEY` ya no se usan ni se validan.
- Endpoints: Gemini usa REST (`https://generativelanguage.googleapis.com/v1beta/...`), no es compatible OpenAI; no hay SDK instalado.
- Modelos sugeridos en Gemini (verificados con la key actual):
  - Chat/tutor: `gemini-3.5-flash-lite` (barato) o `gemini-3.5-flash`.
  - STT + chat en una sola llamada multimodal (`converse`): el modelo transcribe el audio en el campo `transcript` y responde. Ya no hay llamada STT separada.
  - TTS: `gemini-3.8-flash-tts` (voz por defecto `Sulafat`; se puede cambiar con `GEMINI_TTS_VOICE`). El `flash-lite-tts` solo permite 10 requests/día (429).
  - No usar `gemini-2.5-flash`: ya no está disponible para cuentas nuevas (404).
- El TTS por turno manda un solo texto bilingüe (ES+EN) para que suene como una sola voz; Gemini TTS detecta el idioma automáticamente. Los timestamps de palabra son aproximados (Gemini TTS no los entrega).
- El turno de práctica responde en streaming NDJSON (`application/x-ndjson`): primero el evento `turn` (texto/feedback) y luego chunks `audio` de PCM crudo vía `:streamGenerateContent?alt=sse` (primer audio ~1.2 s vs ~5 s de golpe). El cliente reproduce los chunks de forma incremental con Web Audio; el TTS no-stream (`/interactions`) queda para el saludo y el "repetir".
- Hay logs `[usage]` en la API para medir caracteres de TTS y tokens de Gemini por request.

## Arena (minijuego en tiempo real)

- Backend: `apps/api/src/modules/arena` con NestJS + Socket.IO (namespace `/arena`, adaptador `ConfiguredIoAdapter` con CORS desde `CLIENT_ORIGINS`). Auth por access token en `handshake.auth.token`; el servidor es autoritativo (relojes, validación y puntaje).
- Estado de salas en memoria + persistencia en Postgres (`ArenaRoom`, `ArenaMatch`, `ArenaParticipant`, `ArenaStat`). Un solo proceso; si se escala, hace falta Redis/sticky sessions.
- Banco de preguntas: `GameQuestion` (~1.956), generado por `prisma/seed/arena-questions.ts` desde las actividades existentes. Re-ejecutar `pnpm db:seed` tras cambiar el generador. El plan de cada partida no repite preguntas, evita las usadas en las 3 partidas anteriores de la sala y prioriza una pregunta por lección para dar variedad.
- Puntaje: base por formato + bonus de velocidad + racha; liga por puesto + aciertos (tabla global y semanal). Desempate por tiempo acumulado de respuestas correctas.
- Cliente: `apps/client/src/features/arena` + páginas `/app/arena`, `/app/arena/room/:code`, `/app/arena/ranking`. Usa `motion@15` (Framer Motion), `canvas-confetti` (lazy), `@capacitor/haptics` y sonidos Web Audio; respeta `prefers-reduced-motion`.
- Variables nuevas: `ARENA_ROOM_TTL_MINUTES` (120) y `ARENA_MAX_PLAYERS` (8).
- E2E: `tests/e2e/arena.spec.ts` (2 jugadores en desktop + lobby móvil). Antes de clickear una opción, el test mueve el ratón a `(0,0)` para evitar el hover `translate-y` que inestabiliza Playwright.
- Playwright corre con `workers: 1`: la API aplica un throttler global por IP y en paralelo la suite dispara `429 Too Many Requests` en registros y fetch de datos.
- Cuidado con PowerShell `Get-Content | Set-Content` en archivos con acentos: reinterpreta UTF-8 como ANSI y duplica la codificación. Usar las herramientas de edición del repo.

