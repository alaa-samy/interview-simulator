"use client";

import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import type { InterviewerTurn, WhiteboardItem } from "@interview-simulator/shared";
import { Link } from "@/i18n/navigation";
import { streamInterviewerTurn } from "@/lib/interview-stream";
import { InterviewChat, type ChatMessage } from "./interview-chat";
import { useSpeech } from "./use-speech";
import { WhiteboardPanel } from "./whiteboard-panel";

const QUESTION_KEYS = ["urlShortener", "rateLimiter", "newsFeed"] as const;

type QuestionKey = (typeof QUESTION_KEYS)[number];

type Phase = "setup" | "ready" | "active" | "ended";

const SILENCE_SEND_MS = 1500;
const INTERIM_WAIT_MS = 800;
const SPEAK_FLUSH_LENGTH = 80;
const SENTENCE_END = new Set([".", "!", "?", "؟", "…", "؛"]);

const DIFFICULTY_STYLES: Record<QuestionKey, string> = {
  urlShortener: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  rateLimiter: "bg-amber-50 text-amber-700 ring-amber-200",
  newsFeed: "bg-rose-50 text-rose-700 ring-rose-200"
};

const DIFFICULTY_BY_QUESTION: Record<QuestionKey, string> = {
  urlShortener: "easy",
  rateLimiter: "medium",
  newsFeed: "hard"
};

function formatElapsed(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, "0");
  const seconds = (totalSeconds % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function appendDelta(messages: ChatMessage[], delta: string): ChatMessage[] {
  if (messages.length === 0) {
    return messages;
  }
  const next = [...messages];
  const last = next[next.length - 1];
  next[next.length - 1] = { ...last, text: last.text + delta };
  return next;
}

function lastSentenceEnd(buffer: string): number {
  for (let i = buffer.length - 1; i >= 0; i -= 1) {
    if (SENTENCE_END.has(buffer[i]) && (i === buffer.length - 1 || buffer[i + 1] === " " || buffer[i + 1] === "\n")) {
      return i;
    }
  }
  return -1;
}

export function InterviewSession() {
  const t = useTranslations("interview");
  const tRoot = useTranslations();
  const locale = useLocale();
  const {
    sttSupported,
    voiceEnabled,
    enableVoice,
    toggleVoice,
    listening,
    interimText,
    interimRef,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
    speaking,
    requestMicPermission
  } = useSpeech(locale);

  const [phase, setPhase] = useState<Phase>("setup");
  const [questionKey, setQuestionKey] = useState<QuestionKey>("urlShortener");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [streaming, setStreaming] = useState(false);
  const [liveAnswer, setLiveAnswer] = useState("");
  const [micDenied, setMicDenied] = useState(false);
  const [mobileView, setMobileView] = useState<"chat" | "whiteboard">("chat");
  const [elapsed, setElapsed] = useState(0);

  const nextMessageId = useRef(1);
  const startedAtRef = useRef(0);
  const answerRef = useRef("");
  const whiteboardItemsRef = useRef<WhiteboardItem[]>([]);
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const liveRef = useRef(false);
  const micDesiredRef = useRef(false);
  const streamingRef = useRef(false);
  const voiceRef = useRef(false);
  const speakingRef = useRef(false);
  const sendRef = useRef<(text: string) => Promise<void>>(async () => {});

  useEffect(() => {
    voiceRef.current = voiceEnabled;
  }, [voiceEnabled]);

  useEffect(() => {
    speakingRef.current = speaking;
  }, [speaking]);

  useEffect(() => {
    if (phase !== "active") {
      return;
    }
    const interval = setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => clearInterval(interval);
  }, [phase]);

  useEffect(() => {
    if (phase === "ended") {
      liveRef.current = false;
      micDesiredRef.current = false;
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = null;
      }
      stopListening();
      stopSpeaking();
    }
  }, [phase, stopListening, stopSpeaking]);

  useEffect(
    () => () => {
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
      }
    },
    []
  );

  const pushMessage = useCallback((role: ChatMessage["role"], text: string) => {
    const at = Math.max(0, Math.floor((Date.now() - startedAtRef.current) / 1000));
    setMessages((current) => [...current, { id: nextMessageId.current++, role, text, at }]);
  }, []);

  const submitDraft = useCallback(() => {
    if (interimRef.current.trim().length > 0) {
      silenceTimerRef.current = setTimeout(submitDraft, INTERIM_WAIT_MS);
      return;
    }
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    const text = answerRef.current.trim();
    if (text.length === 0 || streamingRef.current) {
      return;
    }
    answerRef.current = "";
    setLiveAnswer("");
    void sendRef.current(text);
  }, [interimRef]);

  const handleMicFinal = useCallback(
    (text: string) => {
      if (streamingRef.current) {
        if (speakingRef.current && text.trim().split(/\s+/).length >= 2) {
          stopSpeaking();
        }
        return;
      }
      const current = answerRef.current.trim();
      answerRef.current = current.length > 0 ? `${current} ${text}` : text;
      setLiveAnswer(answerRef.current);
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
      }
      silenceTimerRef.current = setTimeout(submitDraft, SILENCE_SEND_MS);
    },
    [stopSpeaking, submitDraft]
  );

  const handleMicError = useCallback(() => {
    setMicDenied(true);
  }, []);

  const startInterview = useCallback(
    (key: QuestionKey) => {
      setQuestionKey(key);
      startedAtRef.current = Date.now();
      setMessages([{ id: nextMessageId.current++, role: "interviewer", text: t(`openings.${key}`), at: 0 }]);
      streamingRef.current = false;
      setStreaming(false);
      setMicDenied(false);
      setElapsed(0);
      setMobileView("chat");
      setPhase("ready");
    },
    [t]
  );

  const beginLive = useCallback(async () => {
    const granted = sttSupported ? await requestMicPermission() : false;
    if (sttSupported && !granted) {
      setMicDenied(true);
      return;
    }
    liveRef.current = true;
    micDesiredRef.current = sttSupported;
    enableVoice();
    if (sttSupported) {
      startListening({ onFinal: handleMicFinal, onError: handleMicError });
    }
    setPhase("active");
  }, [enableVoice, handleMicError, handleMicFinal, requestMicPermission, startListening, sttSupported]);

  const showErrorBubble = useCallback(
    (code: string) => {
      setMessages((current) => {
        if (current.length === 0) {
          return current;
        }
        const next = [...current];
        const last = next[next.length - 1];
        const errorKey = `apiErrors.${code}`;
        next[next.length - 1] = {
          ...last,
          text: tRoot.has(errorKey) ? tRoot(errorKey) : tRoot("apiErrors.INTERNAL_ERROR")
        };
        return next;
      });
    },
    [tRoot]
  );

  async function handleSend(text: string) {
    if (streamingRef.current) {
      return;
    }
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    stopSpeaking();
    answerRef.current = "";
    setLiveAnswer("");
    const history: InterviewerTurn[] = [
      ...messages
        .filter((message) => message.text.length > 0)
        .map((message) => ({ role: message.role, content: message.text })),
      { role: "candidate", content: text }
    ];
    pushMessage("candidate", text);
    pushMessage("interviewer", "");
    streamingRef.current = true;
    setStreaming(true);
    let pending = "";
    try {
      await streamInterviewerTurn(
        {
          questionKey,
          questionTitle: t(`questions.${questionKey}.title`),
          history,
          whiteboard:
            whiteboardItemsRef.current.length > 0 ? whiteboardItemsRef.current : undefined
        },
        {
          onDelta: (delta) => {
            setMessages((current) => appendDelta(current, delta));
            pending += delta;
            const end = lastSentenceEnd(pending);
            if (end >= 0) {
              const chunk = pending.slice(0, end + 1);
              pending = pending.slice(end + 1);
              if (voiceRef.current) {
                speak(chunk);
              }
            } else if (pending.length >= SPEAK_FLUSH_LENGTH && voiceRef.current) {
              speak(pending);
              pending = "";
            }
          },
          onError: showErrorBubble
        }
      );
    } catch {
      showErrorBubble("AI_STREAM_FAILED");
    } finally {
      streamingRef.current = false;
      setStreaming(false);
      if (pending.trim().length > 0 && voiceRef.current) {
        speak(pending);
      }
      pending = "";
    }
  }

  useEffect(() => {
    sendRef.current = handleSend;
  });

  const handleWhiteboardChange = useCallback((items: WhiteboardItem[]) => {
    whiteboardItemsRef.current = items;
  }, []);

  function handleFullscreen() {
    if (document.fullscreenElement) {
      void document.exitFullscreen();
      return;
    }
    void document.documentElement.requestFullscreen?.().catch(() => {});
  }

  function handleToggleMic() {
    if (listening) {
      micDesiredRef.current = false;
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = null;
      }
      stopListening();
      return;
    }
    micDesiredRef.current = true;
    stopSpeaking();
    startListening({ onFinal: handleMicFinal, onError: handleMicError });
  }

  if (phase === "setup") {
    return (
      <div className="mx-auto w-full max-w-4xl">
        <h1 className="text-3xl font-bold text-slate-900">{t("setup.title")}</h1>
        <p className="mt-2 text-slate-600">{t("setup.subtitle")}</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {QUESTION_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => startInterview(key)}
              className="flex flex-col rounded-2xl bg-white p-5 text-start shadow-sm ring-1 ring-slate-200 transition hover:ring-indigo-400"
            >
              <span
                className={`inline-flex w-fit items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${DIFFICULTY_STYLES[key]}`}
              >
                {t(`difficulty.${DIFFICULTY_BY_QUESTION[key]}`)}
              </span>
              <span className="mt-3 font-semibold text-slate-900">{t(`questions.${key}.title`)}</span>
              <span className="mt-2 text-sm text-slate-600">{t(`questions.${key}.description`)}</span>
            </button>
          ))}
        </div>
        <p className="mt-6 rounded-xl bg-slate-50 p-4 text-sm text-slate-500 ring-1 ring-slate-200">{t("previewNote")}</p>
      </div>
    );
  }

  if (phase === "ready") {
    return (
      <div className="mx-auto w-full max-w-xl rounded-2xl bg-white p-8 shadow-sm ring-1 ring-slate-200">
        <h1 className="text-2xl font-bold text-slate-900">{t(`questions.${questionKey}.title`)}</h1>
        <h2 className="mt-6 text-lg font-semibold text-slate-900">{t("ready.title")}</h2>
        <p className="mt-2 text-slate-600">{t("ready.description")}</p>
        <p className="mt-4 rounded-xl bg-indigo-50 p-3 text-sm text-indigo-700 ring-1 ring-indigo-100">
          {t("ready.autoSend")}
        </p>
        {!sttSupported && (
          <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-700 ring-1 ring-amber-100">
            {t("ready.micUnsupported")}
          </p>
        )}
        {micDenied && (
          <p className="mt-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-700 ring-1 ring-rose-100">
            {t("ready.micDenied")}
          </p>
        )}
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => void beginLive()}
            className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500"
          >
            {t("ready.start")}
          </button>
          <button
            type="button"
            onClick={() => setPhase("setup")}
            className="rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 transition hover:bg-slate-50"
          >
            {t("ready.back")}
          </button>
        </div>
      </div>
    );
  }

  if (phase === "ended") {
    return (
      <div className="mx-auto w-full max-w-xl rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-slate-200">
        <h1 className="text-2xl font-bold text-slate-900">{t("ended.title")}</h1>
        <p className="mt-3 text-slate-600">{t("ended.description")}</p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => setPhase("setup")}
            className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500"
          >
            {t("ended.retry")}
          </button>
          <Link
            href="/dashboard"
            className="rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 transition hover:bg-slate-50"
          >
            {t("ended.back")}
          </Link>
        </div>
      </div>
    );
  }

  const lastMessageText = messages[messages.length - 1]?.text ?? "";
  const waitingForFirstDelta = streaming && lastMessageText === "";
  const chatVisibleClass = mobileView === "chat" ? "block" : "hidden lg:block";
  const whiteboardVisibleClass = mobileView === "whiteboard" ? "block" : "hidden lg:block";
  const liveText = listening ? `${liveAnswer} ${interimText}`.replace(/\s+/g, " ").trim() : "";

  const micTitle = !sttSupported ? t("chat.micUnsupported") : listening ? t("chat.micStop") : t("chat.micStart");
  const statusLabel = speaking
    ? t("chat.statusSpeaking")
    : waitingForFirstDelta
      ? t("chat.typing")
      : listening
        ? t("chat.listening")
        : !sttSupported
          ? t("chat.micUnsupported")
          : t("chat.statusStandby");
  const statusClass = speaking
    ? "bg-indigo-100 text-indigo-700"
    : waitingForFirstDelta
      ? "bg-slate-200 text-slate-600"
      : listening
        ? "bg-rose-100 text-rose-700"
        : "bg-slate-100 text-slate-500";

  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-7xl flex-1 flex-col">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-900 px-4 py-3 shadow-sm">
        <div className="flex min-w-0 items-center gap-3">
          <span className="shrink-0 text-sm font-bold text-white">{t("session.brand")}</span>
          <span className="hidden h-4 w-px bg-slate-600 sm:block" aria-hidden />
          <span className="truncate text-xs font-medium text-slate-300">{t(`questions.${questionKey}.title`)}</span>
          <span
            className={`hidden shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ring-inset sm:inline-flex ${DIFFICULTY_STYLES[questionKey]}`}
          >
            {t(`difficulty.${DIFFICULTY_BY_QUESTION[questionKey]}`)}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className="rounded-lg bg-slate-800 px-3 py-1.5 font-mono text-sm text-emerald-300" aria-live="off">
            {formatElapsed(elapsed)}
          </span>
          <button
            type="button"
            onClick={handleFullscreen}
            title={t("session.fullscreen")}
            aria-label={t("session.fullscreen")}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-300 transition hover:bg-slate-800 hover:text-white"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4" aria-hidden>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15"
              />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => setPhase("ended")}
            className="rounded-lg bg-rose-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-500"
          >
            {t("session.end")}
          </button>
        </div>
      </div>

      <div className="mt-4 flex gap-1 rounded-lg bg-slate-100 p-1 lg:hidden" role="tablist">
        {(["chat", "whiteboard"] as const).map((view) => (
          <button
            key={view}
            type="button"
            role="tab"
            aria-selected={mobileView === view}
            onClick={() => setMobileView(view)}
            className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition ${
              mobileView === view ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"
            }`}
          >
            {t(view === "chat" ? "session.mobileChat" : "session.mobileWhiteboard")}
          </button>
        ))}
      </div>

      <div className="mt-4 grid min-h-0 flex-1 items-stretch gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <div className={`flex min-h-0 flex-col gap-4 ${chatVisibleClass}`}>
          <section className="shrink-0 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
            <div className="bg-slate-900 px-4 py-2.5">
              <h2 className="text-[11px] font-semibold uppercase tracking-widest text-slate-100">
                {t("problem.title")}
              </h2>
            </div>
            <div className="px-4 py-3">
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${DIFFICULTY_STYLES[questionKey]}`}
              >
                {t(`difficulty.${DIFFICULTY_BY_QUESTION[questionKey]}`)}
              </span>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">{t(`questions.${questionKey}.description`)}</p>
            </div>
          </section>
          <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl shadow-sm ring-1 ring-slate-200">
            {micDenied && (
              <p className="border-b border-rose-100 bg-rose-50 p-3 text-sm text-rose-700">{t("ready.micDenied")}</p>
            )}
            <div className="min-h-0 flex-1">
              <InterviewChat messages={messages} typing={waitingForFirstDelta} liveText={liveText} />
            </div>
          </section>
        </div>
        <aside className={`overflow-hidden rounded-2xl shadow-sm ring-1 ring-slate-200 ${whiteboardVisibleClass}`}>
          <div className="h-full min-h-[420px]">
            <WhiteboardPanel onItemsChange={handleWhiteboardChange} />
          </div>
        </aside>
      </div>

      <div className="mt-4 flex shrink-0 items-center justify-between gap-3 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200">
        <span
          className={`inline-flex min-w-0 items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${statusClass}`}
        >
          {listening && !speaking && !waitingForFirstDelta && (
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-rose-500" />
            </span>
          )}
          {speaking && !waitingForFirstDelta && (
            <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-indigo-500" />
          )}
          <span className="truncate">{statusLabel}</span>
        </span>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={handleToggleMic}
            disabled={!sttSupported || streaming}
            title={micTitle}
            aria-label={micTitle}
            aria-pressed={listening}
            className={`flex h-10 w-10 items-center justify-center rounded-full shadow-sm transition ${
              listening
                ? "animate-pulse bg-rose-500 text-white hover:bg-rose-600"
                : "bg-indigo-600 text-white hover:bg-indigo-500 disabled:pointer-events-none disabled:bg-slate-200 disabled:text-slate-400"
            }`}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5" aria-hidden>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 18.75a6 6 0 0 0 6-6v-1.5m-6 7.5a6 6 0 0 1-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 0 1-3-3V4.5a3 3 0 1 1 6 0v8.25a3 3 0 0 1-3 3Z"
              />
            </svg>
          </button>
          <button
            type="button"
            onClick={toggleVoice}
            title={voiceEnabled ? t("chat.voiceOn") : t("chat.voiceOff")}
            aria-label={voiceEnabled ? t("chat.voiceOn") : t("chat.voiceOff")}
            aria-pressed={voiceEnabled}
            className={`flex h-10 w-10 items-center justify-center rounded-full ring-1 ring-inset transition ${
              voiceEnabled
                ? "bg-indigo-50 text-indigo-600 ring-indigo-300 hover:bg-indigo-100"
                : "text-slate-500 ring-slate-200 hover:bg-slate-50 hover:text-slate-700"
            }`}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5" aria-hidden>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d={
                  voiceEnabled
                    ? "M19.114 5.636a9 9 0 0 1 0 12.728M16.463 8.288a5.25 5.25 0 0 1 0 7.424M6.75 8.25l4.72-4.72a.75.75 0 0 1 1.28.53v15.88a.75.75 0 0 1-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.009 9.009 0 0 1 2.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75Z"
                    : "M17.25 9.75 19.5 12m0 0 2.25 2.25M19.5 12l2.25-2.25M19.5 12l-2.25 2.25m-10.5-6 4.72-4.72a.75.75 0 0 1 1.28.53v15.88a.75.75 0 0 1-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.009 9.009 0 0 1 2.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75Z"
                }
              />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
