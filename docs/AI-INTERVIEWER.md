# AI interviewer — technology options and recommendation

The question: what is the best way to "talk to an AI like a real interviewer"? There are two viable architectures, and the right answer is phased.

## Option A — STT → LLM → TTS pipeline

Speech-to-text (e.g. Whisper / Deepgram) → LLM with an interviewer prompt → text-to-speech (e.g. OpenAI TTS / ElevenLabs) per reply.

- **Pros:** each stage is independently swappable and testable; full control over the interview state machine; cheaper per minute; easiest to make the *text* transcript the primary artifact (accessibility, evaluation input); multilingual control is explicit (detect Arabic vs English vs code-switched input per turn).
- **Cons:** more moving parts; turn-taking and latency need engineering (typically 1–3s round trip, acceptable for interview pacing since real interviewers pause too).

## Option B — Speech-to-speech realtime (e.g. OpenAI Realtime API over WebRTC)

A single bidirectional audio session with the model; the model speaks and listens directly.

- **Pros:** most natural conversation feel, sub-second responses, built-in turn detection.
- **Cons:** less control over interview structure; harder to produce clean transcripts; audio-native models are weaker at the long, structured reasoning system-design interviews need; cost per minute is high — risky for guest sessions.

## Recommendation

1. **Phase 1 (now): text-first chat with streaming (SSE).** The interviewer prompt, stage machine, and context management all live behind one interface on the API:

```ts
interface InterviewerService {
  openSession(input: InterviewSetup): Promise<InterviewSession>;
  sendAnswer(sessionId: string, answer: string): AsyncIterable<InterviewerEvent>;
}
```

   Any provider (OpenAI, Mistral, Anthropic) becomes an adapter behind this interface — the browser never sees provider keys or models.
2. **Phase 2: voice as an input mode.** Add STT on top of the same text pipeline (mic → transcript → existing `sendAnswer`). This reuses 100% of the interview logic and gives you voice + transcript together.
3. **Phase 3: upgrade the channel.** Either add TTS to the pipeline (interviewer "speaks" its questions) or trial a realtime speech-to-speech adapter behind the same `InterviewerService` interface and compare realism vs cost with real users.

## Why this fits the bilingual (Arabic/English) goal

The pipeline approach keeps language as data, not as audio side-effects:

- The session stores the chosen interview language plus an explicit "code-switching allowed" flag.
- The interviewer prompt instructs the model to mirror the candidate's language per message: a candidate answering in Arabic with English technical terms ("وإضافة Redis كـ caching layer") is answered in exactly the same style.
- STT models handle Arabic-English code-switching far better when the transcript, not the audio, is the canonical record — and the transcript is also the input to the final evaluation.
- RTL transcript rendering is already solved by the app's `dir`-aware layout.

## Implementation status (Phase 2, text streaming)

The pipeline is now live behind `POST /api/interview/chat`:

- **`packages/shared/src/interview/interview.schemas.ts`** — the chat request contract (question key, title, turn history) shared by client and server, validated with zod on both sides.
- **`apps/api/src/platform/ai/llm-client.ts`** — an OpenAI-compatible streaming client (SSE chunk parsing). It talks to whatever `AI_API_BASE_URL` points at.
- **`apps/api/src/modules/interview/interview.service.ts`** — builds the interviewer system prompt (one short reply per turn, mirror the candidate's Arabic/English mix, challenge vague answers) and streams the next interviewer turn.
- **`apps/api/src/modules/interview/interview.controller.ts`** — SSE endpoint: emits `delta` events while tokens arrive, then `done`; mid-stream failures emit an `error` event carrying an i18n key.
- **`apps/web/src/lib/interview-stream.ts` + `interview-session.tsx`** — the interview page consumes the stream and renders the interviewer's reply token by token.

Provider configuration (environment variables on the API):

| Variable | Default | Purpose |
| --- | --- | --- |
| `AI_API_BASE_URL` | `https://api.groq.com/openai/v1` | Any OpenAI-compatible endpoint |
| `AI_API_KEY` | — (required for live interviews; without it the endpoint returns `503 AI_NOT_CONFIGURED`) | Provider API key |
| `AI_MODEL` | `openai/gpt-oss-120b` | Model id at the provider |
| `AI_MAX_OUTPUT_TOKENS` | `700` | Cap per interviewer reply |

Groq is the default because of its generous free tier (1,000 requests/day, ~300 tokens/s) and OpenAI-compatible API; switching to Gemini Flash or any other provider is a pure environment change. Conversation state lives on the client for now (the full history is sent with each turn); persisting sessions and transcripts in PostgreSQL is the next milestone.
