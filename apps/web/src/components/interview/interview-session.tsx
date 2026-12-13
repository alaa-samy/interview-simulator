"use client";

import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import type { InterviewerTurn } from "@interview-simulator/shared";
import { Link } from "@/i18n/navigation";
import { streamInterviewerTurn } from "@/lib/interview-stream";
import { InterviewChat, type ChatMessage } from "./interview-chat";
import { useSpeech } from "./use-speech";
import { WhiteboardPanel } from "./whiteboard-panel";

const QUESTION_KEYS = ["urlShortener", "rateLimiter", "newsFeed"] as const;

type QuestionKey = (typeof QUESTION_KEYS)[number];

type Phase = "setup" | "active" | "ended";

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

export function InterviewSession() {
  const t = useTranslations("interview");
  const tRoot = useTranslations();
  const locale = useLocale();
  const {
    sttSupported,
    voiceEnabled,
    toggleVoice,
    listening,
    interimText,
    startListening,
    stopListening,
    speak,
    stopSpeaking
  } = useSpeech(locale);
  const [phase, setPhase] = useState<Phase>("setup");
  const [questionKey, setQuestionKey] = useState<QuestionKey>("urlShortener");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [streaming, setStreaming] = useState(false);
  const [draft, setDraft] = useState("");
  const [mobileView, setMobileView] = useState<"chat" | "whiteboard">("chat");
  const [elapsed, setElapsed] = useState(0);

  const nextMessageId = useRef(1);

  useEffect(() => {
    if (phase !== "active") {
      return;
    }
    const interval = setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => clearInterval(interval);
  }, [phase]);

  const pushMessage = useCallback((role: ChatMessage["role"], text: string) => {
    setMessages((current) => [...current, { id: nextMessageId.current++, role, text }]);
  }, []);

  const startInterview = useCallback(
    (key: QuestionKey) => {
      setQuestionKey(key);
      setMessages([{ id: nextMessageId.current++, role: "interviewer", text: t(`openings.${key}`) }]);
      setStreaming(false);
      setElapsed(0);
      setMobileView("chat");
      setPhase("active");
    },
    [t]
  );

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
    if (streaming) {
      return;
    }
    stopListening();
    stopSpeaking();
    setDraft("");
    const history: InterviewerTurn[] = [
      ...messages
        .filter((message) => message.text.length > 0)
        .map((message) => ({ role: message.role, content: message.text })),
      { role: "candidate", content: text }
    ];
    pushMessage("candidate", text);
    pushMessage("interviewer", "");
    setStreaming(true);
    let replyText = "";
    try {
      await streamInterviewerTurn(
        {
          questionKey,
          questionTitle: t(`questions.${questionKey}.title`),
          history
        },
        {
          onDelta: (delta) => {
            replyText += delta;
            setMessages((current) => appendDelta(current, delta));
          },
          onError: showErrorBubble
        }
      );
    } catch {
      showErrorBubble("AI_STREAM_FAILED");
    } finally {
      setStreaming(false);
      if (replyText.trim().length > 0 && voiceEnabled) {
        speak(replyText);
      }
    }
  }

  function handleToggleMic() {
    if (listening) {
      stopListening();
      return;
    }
    startListening({
      onFinal: (text) => setDraft((current) => (current.trim().length > 0 ? `${current} ${text}` : text))
    });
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

  return (
    <div className="mx-auto w-full max-w-7xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-bold text-slate-900">{t(`questions.${questionKey}.title`)}</h1>
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${DIFFICULTY_STYLES[questionKey]}`}
          >
            {t(`difficulty.${DIFFICULTY_BY_QUESTION[questionKey]}`)}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="rounded-lg bg-slate-100 px-3 py-1.5 font-mono text-sm text-slate-700" aria-live="off">
            {formatElapsed(elapsed)}
          </span>
          <button
            type="button"
            onClick={() => setPhase("ended")}
            className="rounded-lg bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-sm ring-1 ring-inset ring-slate-300 transition hover:bg-slate-50"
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

      <div className="mt-4 grid items-stretch gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section
          className={`flex flex-col overflow-hidden rounded-2xl bg-slate-50 ring-1 ring-slate-200 ${chatVisibleClass}`}
        >
          <div className="h-[62vh] min-h-[420px]">
            <InterviewChat
              messages={messages}
              typing={waitingForFirstDelta}
              disabled={streaming}
              draft={draft}
              onDraftChange={setDraft}
              onSend={handleSend}
              micSupported={sttSupported}
              listening={listening}
              interimText={interimText}
              onToggleMic={handleToggleMic}
              voiceEnabled={voiceEnabled}
              onToggleVoice={toggleVoice}
            />
          </div>
        </section>
        <aside className={`overflow-hidden rounded-2xl ring-1 ring-slate-200 ${whiteboardVisibleClass}`}>
          <div className="h-[62vh] min-h-[420px]">
            <WhiteboardPanel />
          </div>
        </aside>
      </div>
    </div>
  );
}
