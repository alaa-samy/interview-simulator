"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";

export type ChatMessage = {
  id: number;
  role: "interviewer" | "candidate";
  text: string;
};

type Props = {
  messages: ChatMessage[];
  typing: boolean;
  disabled: boolean;
  micSupported: boolean;
  listening: boolean;
  interimText: string;
  onToggleMic: () => void;
  voiceEnabled: boolean;
  onToggleVoice: () => void;
};

function MicIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-6 w-6" aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 18.75a6 6 0 0 0 6-6v-1.5m-6 7.5a6 6 0 0 1-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 0 1-3-3V4.5a3 3 0 1 1 6 0v8.25a3 3 0 0 1-3 3Z"
      />
    </svg>
  );
}

function SpeakerIcon({ enabled }: { enabled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5" aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d={
          enabled
            ? "M19.114 5.636a9 9 0 0 1 0 12.728M16.463 8.288a5.25 5.25 0 0 1 0 7.424M6.75 8.25l4.72-4.72a.75.75 0 0 1 1.28.53v15.88a.75.75 0 0 1-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.009 9.009 0 0 1 2.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75Z"
            : "M17.25 9.75 19.5 12m0 0 2.25 2.25M19.5 12l2.25-2.25M19.5 12l-2.25 2.25m-10.5-6 4.72-4.72a.75.75 0 0 1 1.28.53v15.88a.75.75 0 0 1-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.009 9.009 0 0 1 2.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75Z"
        }
      />
    </svg>
  );
}

export function InterviewChat({
  messages,
  typing,
  disabled,
  micSupported,
  listening,
  interimText,
  onToggleMic,
  voiceEnabled,
  onToggleVoice
}: Props) {
  const t = useTranslations("interview.chat");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length, typing]);

  const micTitle = !micSupported ? t("micUnsupported") : listening ? t("micStop") : t("micStart");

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
      <div className="border-t border-slate-200 bg-white p-3 sm:p-4">
        {listening && (
          <div className="mb-3 flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-rose-500" />
            </span>
            <span className="text-sm font-medium text-rose-600">{t("listening")}</span>
          </div>
        )}
        {listening && interimText.trim().length > 0 && (
          <p className="mb-3 truncate text-xs italic text-slate-500">{interimText}</p>
        )}
        <div className="flex items-center justify-center gap-6">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleMic}
              disabled={!micSupported || disabled}
              title={micTitle}
              aria-label={micTitle}
              aria-pressed={listening}
              className={`flex h-12 w-12 items-center justify-center rounded-full shadow-sm transition ${
                listening
                  ? "animate-pulse bg-rose-500 text-white hover:bg-rose-600"
                  : "bg-indigo-600 text-white hover:bg-indigo-500 disabled:pointer-events-none disabled:bg-slate-200 disabled:text-slate-400"
              }`}
            >
              <MicIcon />
            </button>
            <span className="text-xs font-medium text-slate-600">
              {!micSupported ? t("micUnsupported") : listening ? t("micStop") : t("micStart")}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleVoice}
              title={voiceEnabled ? t("voiceOn") : t("voiceOff")}
              aria-label={voiceEnabled ? t("voiceOn") : t("voiceOff")}
              aria-pressed={voiceEnabled}
              className={`flex h-10 w-10 items-center justify-center rounded-full ring-1 ring-inset transition ${
                voiceEnabled
                  ? "bg-indigo-50 text-indigo-600 ring-indigo-300 hover:bg-indigo-100"
                  : "text-slate-500 ring-slate-200 hover:bg-slate-50 hover:text-slate-700"
              }`}
            >
              <SpeakerIcon enabled={voiceEnabled} />
            </button>
            <span className="text-xs font-medium text-slate-600">{voiceEnabled ? t("voiceOn") : t("voiceOff")}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
