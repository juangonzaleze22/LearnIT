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
- En el APK, "escuchar" palabras/frases usa el TTS nativo de Android vía `@capacitor-community/text-to-speech` (`useSpeech`), sin gastar cuota de Gemini. `useSpeechPlayback` intenta primero el TTS local en nativo y solo cae a Gemini (/voice/synthesize) si falla; en web se mantiene `speechSynthesis` para ejercicios y Gemini para biblioteca/repaso. Las llamadas de escenas siguen usando Gemini (streaming/timestamps).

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

## Arena Speaking (escucha y repite)

- Modo nuevo dentro de Arena: `mode = SPEAK_REPEAT` en `ArenaRoom`. `/app/arena` unifica ambos modos: el selector "Tipo de partida" crea sala normal o Speaking, y `GET /arena/rooms` lista salas de ambos tipos. El link compartido sigue siendo `/app/arena/room/:code` y resuelve el modo con `GET /arena/rooms/:code`. `/app/arena/speaking` y `/app/arena/speaking/ranking` redirigen a la página unificada; `/app/arena/ranking` tiene selector de tipo de juego (`?mode=speaking`).
- Backend: `apps/api/src/modules/speaking-arena` con namespace Socket.IO `/arena-speaking` (eventos de sala iguales al quiz + `speaking:submit`, `speaking:assessment`, `speaking:summary`). Motor de evaluación en `speaking-arena.engine.ts`; el cliente nunca calcula la nota.
- Gemini se usa solo para transcribir (`voice.transcribe`, sin mostrarle la frase objetivo en modo real); la alineación y el puntaje son deterministas en el servidor. En `VOICE_PROVIDER_MODE=mock` la transcripción devuelve la frase objetivo.
- Audio y contenido: 431 frases activas (A1=94, A2=126, B1=93, B2=63, C1=55): 75 curadas + 356 generadas desde actividades `PRONUNCIATION` existentes (`buildActivitySpeakingPrompts` en `prisma/seed/speaking-prompts.ts`, re-ejecutar `pnpm db:seed`). WAV pregrabados 16 kHz mono en `apps/api/assets/speaking-audio` (regenerar los faltantes con `pnpm --filter @learnit/api exec ts-node --transpile-only scripts/generate-speaking-audio.ts`, que lee las frases activas de la BD). Si falta un WAV, se cae a TTS de Gemini en vivo. Con 10 rondas y la exclusión de las 3 partidas anteriores, ningún nivel repite frases entre partidas consecutivas mientras el pool supere 40 frases.
- Puntaje: calidad 0-100 (60% palabras + 40% similitud), puntos = base × calidad + bonus de velocidad escalado + racha; acierto si `score >= 80` y `wordScore >= 70`. Un fallo del proveedor no rompe la racha; no enviar audio sí la reinicia.
- Salas: máximo 4 jugadores (`SPEAKING_ARENA_MAX_PLAYERS`), 3-15 rondas, ronda de 25-35 s según la frase, evaluación asíncrona con 8 s de gracia. Ranking y estadísticas propios (`SpeakingArenaStat`) para no mezclar con el quiz.
- Cliente: `pages/arena-speaking-page.tsx`, `pages/arena-speaking-room-page.tsx`, `features/arena/speaking-ui.tsx`, `use-speaking-arena-socket.ts`. Reutiliza `motion`, HUD, podio, sonidos, hápticas, grabador PCM y reproductor de audio.
- E2E: `tests/e2e/arena-speaking.spec.ts` (2 jugadores, 10 rondas, feedback por palabra) y `arena.spec.ts` para regresión del quiz.

## Seguridad y rate limiting

- `AppThrottlerGuard` (`common/security`) usa un bucket por usuario (Bearer verificado) y cae a IP en rutas públicas. Detrás del proxy de Hostinger configurar `TRUST_PROXY=1` (en producción es el default; en desarrollo 0). No usar `true`.
- `ThrottlerModule` tiene `default` (60 s) y `hourly` (1 h, se usa en `/practice/scene-sessions/:id/turns` para 40/hora). El límite global se controla con `THROTTLE_DEFAULT_LIMIT`.
- Cuotas diarias por usuario en `common/usage` (en memoria, un solo proceso): `AI_DAILY_CALL_LIMIT`, `TTS_DAILY_CHAR_LIMIT`, `TRANSCRIBE_DAILY_SECONDS`; el TTS solo cobra en cache miss y en modo mock no se cobra. Al exceder responde 429 con `Retry-After`.
- Login: `PasswordService.verify` ejecuta scrypt sobre un hash dummy cuando el correo no existe (evita enumeración por timing). `LoginAttemptService` bloquea por correo+IP (`LOGIN_MAX_FAILURES` / `LOGIN_LOCK_MINUTES`) y por cuenta con 4× el umbral.
- Audio: `common/audio/wav.ts` valida WAV PCM 16-bit mono, duración y tamaño (máx. 30 s / 2 MB en ejercicios, 20 s / 1.5 MB en Arena Speaking). Los endpoints de voz usan límites de Multer (`files: 1`, `fields: 5`, `fieldSize: 2048`).
- WebSockets: `WsRateLimitService` limita eventos por usuario (30/10 s; envíos de speaking 10/min) y conexiones concurrentes (3 por usuario). `maxHttpBufferSize` es 2.1 MB.
- Límites por endpoint en los `@Throttle` de cada controller; si se agrega un endpoint caro de IA/voz/creación de sesiones, añadir su `@Throttle` y pasar `userId` a las llamadas de `VoiceService`/`UsageQuotaService`.
- Pendiente (segunda entrega): verificación de email y mitigación de pre-hijacking al vincular Google con cuentas de contraseña no verificadas.

## Organización del código

- Un archivo, una responsabilidad. El tamaño es una señal, no una regla fija: revisar archivos de 400+ líneas y funciones de 80+ líneas (cliente: 100+). No crear archivos de 30 líneas con un solo export ni carpetas `utils/` genéricas; nombrar por dominio (`room-store`, `round-controller`, `persistence`).
- Backend (`apps/api/src/modules/<modulo>`):
  - `*.module.ts`, `*.controller.ts` y `*.gateway.ts` solo conectan transporte (HTTP/Socket.IO) con el service; sin reglas de negocio ni Prisma directo.
  - `*.service.ts` es una fachada delgada que orquesta el flujo público.
  - `*.engine.ts` contiene lógica pura y determinista (puntaje, alineación, reglas), sin I/O ni timers; cubrirla con tests unitarios `*.engine.spec.ts`.
  - `*.store.ts` guarda el estado en memoria (salas, jugadores, rondas).
  - `*.persistence.ts` (o `*.repository.ts`) concentra Prisma y el mapeo a DTOs.
  - `*.types.ts` define tipos y payloads compartidos.
- Cliente (`apps/client/src`):
  - `pages/*-page.tsx` solo compone: conecta hooks y renderiza subcomponentes de `features/`.
  - La lógica con estado, efectos, sockets, grabación o streaming vive en hooks `use-*.ts` dentro de la feature correspondiente.
  - Subcomponentes por bloque visual dentro de la misma feature; no pasar props sueltas cuando ya hay un objeto de estado del tablero.
  - Mantener `prefers-reduced-motion`, `motion`, hápticas y Web Audio tal como existen.
- Al agregar una feature: motor puro separado, service fachada, persistencia aislada, tests del motor y E2E del flujo.
- Diagnóstico: `pnpm report:large` lista archivos de 400+ líneas ordenados por commits recientes (churn) y `pnpm report:large -- --min=300` baja el umbral. Refactorizar primero los que combinan tamaño y cambios frecuentes.
- ESLint (API y cliente) avisa con `max-lines` (500), `max-lines-per-function` (80 API / 100 cliente) y `complexity` (12). Los avisos nuevos no deben ignorarse; si un archivo grande se va a refactorizar, permitir el aviso temporal solo hasta la entrega del refactor.

