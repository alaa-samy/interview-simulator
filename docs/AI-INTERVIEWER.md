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
