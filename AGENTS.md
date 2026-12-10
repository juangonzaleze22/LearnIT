# LearnIt — notas para agentes

## Fase de voz (decisión vigente)

- Se descarta Azure Speech, OpenAI y Groq: el usuario está en Venezuela y no puede pagar OpenAI; Groq bloquea IPs de países sancionados (403 de Cloudflare desde Venezuela).
- Proveedores elegidos:
  - **TTS**: Google **Gemini TTS** (`gemini-3.8-flash-lite-tts`) por defecto: entra en el free tier y es ~3–5× más barato que Cartesia en pago. Cartesia queda como opcional con `TTS_PROVIDER=cartesia` (`CARTESIA_API_KEY`).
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
  - STT: `gemini-3.5-transcribe`.
  - TTS: `gemini-3.8-flash-lite-tts` (voz por defecto `Sulafat`; se puede cambiar con `GEMINI_TTS_VOICE`).
  - No usar `gemini-2.5-flash`: ya no está disponible para cuentas nuevas (404).
- El TTS por turno manda un solo texto bilingüe (ES+EN) para que suene como una sola voz; Gemini TTS detecta el idioma automáticamente. Los timestamps de palabra son aproximados (Gemini TTS no los entrega).
- Hay logs `[usage]` en la API para medir caracteres de TTS y tokens de Gemini por request.
