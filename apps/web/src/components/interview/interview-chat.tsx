"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";

export type ChatMessage = {
  id: number;
  role: "interviewer" | "candidate";
  text: string;
};

type Props = {
  messages: ChatMessage[];
  typing: boolean;
  disabled: boolean;
  onSend: (text: string) => void;
};

function MicIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5" aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 18.75a6 6 0 0 0 6-6v-1.5m-6 7.5a6 6 0 0 1-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 0 1-3-3V4.5a3 3 0 1 1 6 0v8.25a3 3 0 0 1-3 3Z"
      />
    </svg>
  );
}

function SendIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4" aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M6 12 3.269 3.125A59.769 59.769 0 0 1 21.485 12 59.768 59.768 0 0 1 3.27 20.875L5.999 12Zm0 0h7.5"
      />
    </svg>
  );
}

export function InterviewChat({ messages, typing, disabled, onSend }: Props) {
  const t = useTranslations("interview.chat");
  const [draft, setDraft] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length, typing]);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || disabled) {
      return;
    }
    onSend(text);
    setDraft("");
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-6" aria-live="polite">
        {messages.map((message) => (
          <div key={message.id} className={message.role === "interviewer" ? "flex" : "flex justify-end"}>
            <div className={`max-w-[85%] ${message.role === "interviewer" ? "" : "text-end"}`}>
              <p className="text-xs font-medium text-slate-500">
                {message.role === "interviewer" ? t("interviewerLabel") : t("youLabel")}
              </p>
              <p
                className={`mt-1 rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                  message.role === "interviewer"
                    ? "bg-white text-slate-700 ring-1 ring-slate-200"
                    : "bg-indigo-600 text-white"
                }`}
              >
                {message.text}
              </p>
            </div>
          </div>
        ))}
        {typing && <p className="text-xs text-slate-500">{t("typing")}</p>}
        <div ref={bottomRef} />
      </div>
      <form onSubmit={handleSubmit} className="border-t border-slate-200 bg-white p-3 sm:p-4">
        <div className="flex items-end gap-2">
          <label className="sr-only" htmlFor="interview-answer">
            {t("inputLabel")}
          </label>
          <textarea
            id="interview-answer"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={t("placeholder")}
            rows={2}
            disabled={disabled}
            className="min-h-0 flex-1 resize-none rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:bg-slate-50"
          />
          <button
            type="button"
            disabled
            title={t("micComingSoon")}
            aria-label={t("micLabel")}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-400 ring-1 ring-inset ring-slate-200"
          >
            <MicIcon />
          </button>
          <button
            type="submit"
            disabled={disabled || draft.trim().length === 0}
            aria-label={t("send")}
            className="flex h-10 shrink-0 items-center gap-2 rounded-lg bg-indigo-600 px-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 disabled:pointer-events-none disabled:opacity-60"
          >
            <SendIcon />
            <span className="hidden sm:inline">{t("send")}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
