"use client";

import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { InterviewChat, type ChatMessage } from "./interview-chat";
import { WhiteboardPanel } from "./whiteboard-panel";

const QUESTION_KEYS = ["urlShortener", "rateLimiter", "newsFeed"] as const;

type QuestionKey = (typeof QUESTION_KEYS)[number];

type Phase = "setup" | "active" | "ended";

const DIFFICULTY_STYLES: Record<QuestionKey, string> = {
  urlShortener: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  rateLimiter: "bg-amber-50 text-amber-700 ring-amber-200",
  newsFeed: "bg-rose-50 text-rose-700 ring-rose-200"
};

const FOLLOW_UP_COUNT = 5;
const TYPING_DELAY_MS = 1100;

function formatElapsed(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, "0");
  const seconds = (totalSeconds % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

export function InterviewSession() {
  const t = useTranslations("interview");
  const [phase, setPhase] = useState<Phase>("setup");
  const [questionKey, setQuestionKey] = useState<QuestionKey>("urlShortener");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [typing, setTyping] = useState(false);
  const [inputDisabled, setInputDisabled] = useState(false);
  const [mobileView, setMobileView] = useState<"chat" | "whiteboard">("chat");
  const [elapsed, setElapsed] = useState(0);

  const nextMessageId = useRef(1);
  const followUpIndex = useRef(0);
  const replyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (phase !== "active") {
      return;
    }
    const interval = setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => clearInterval(interval);
  }, [phase]);

  useEffect(
    () => () => {
      if (replyTimer.current) {
        clearTimeout(replyTimer.current);
      }
    },
    []
  );

  const appendMessage = useCallback((role: ChatMessage["role"], text: string) => {
    setMessages((current) => [...current, { id: nextMessageId.current++, role, text }]);
  }, []);

  const startInterview = useCallback(
    (key: QuestionKey) => {
      setQuestionKey(key);
      nextMessageId.current = 1;
      followUpIndex.current = 0;
      setMessages([{ id: nextMessageId.current++, role: "interviewer", text: t(`openings.${key}`) }]);
      setTyping(false);
      setInputDisabled(false);
      setElapsed(0);
      setMobileView("chat");
      setPhase("active");
    },
    [t]
  );

  const handleSend = useCallback(
    (text: string) => {
      appendMessage("candidate", text);
      setTyping(true);
      replyTimer.current = setTimeout(() => {
        setTyping(false);
        if (followUpIndex.current < FOLLOW_UP_COUNT) {
          appendMessage("interviewer", t(`followUps.${followUpIndex.current}`));
          followUpIndex.current += 1;
        } else {
          appendMessage("interviewer", t("wrapUp"));
          setInputDisabled(true);
        }
      }, TYPING_DELAY_MS);
    },
    [appendMessage, t]
  );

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
                {t(`difficulty.${key === "urlShortener" ? "easy" : key === "rateLimiter" ? "medium" : "hard"}`)}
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
            {t(`difficulty.${questionKey === "urlShortener" ? "easy" : questionKey === "rateLimiter" ? "medium" : "hard"}`)}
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
        <section className={`flex flex-col overflow-hidden rounded-2xl bg-slate-50 ring-1 ring-slate-200 ${chatVisibleClass}`}>
          <div className="h-[62vh] min-h-[420px]">
            <InterviewChat messages={messages} typing={typing} disabled={inputDisabled} onSend={handleSend} />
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
