"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";

export type ChatMessage = {
  id: number;
  role: "interviewer" | "candidate";
  text: string;
  at: number;
};

type Props = {
  messages: ChatMessage[];
  typing: boolean;
  disabled: boolean;
  micSupported: boolean;
  listening: boolean;
  interimText: string;
  speaking: boolean;
  onToggleMic: () => void;
  voiceEnabled: boolean;
  onToggleVoice: () => void;
};

function formatTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, "0");
  const seconds = (totalSeconds % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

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
  speaking,
  onToggleMic,
  voiceEnabled,
  onToggleVoice
}: Props) {
  const t = useTranslations("interview.chat");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length, typing, interimText]);

  const micTitle = !micSupported ? t("micUnsupported") : listening ? t("micStop") : t("micStart");

  const statusLabel = speaking
    ? t("statusSpeaking")
    : typing
      ? t("typing")
      : listening
        ? t("listening")
        : !micSupported
          ? t("micUnsupported")
          : t("statusStandby");

  const statusClass = speaking
    ? "bg-indigo-100 text-indigo-700"
    : typing
      ? "bg-slate-200 text-slate-600"
      : listening
        ? "bg-rose-100 text-rose-700"
        : "bg-slate-100 text-slate-500";

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between bg-emerald-900 px-4 py-2.5">
        <h2 className="text-[11px] font-semibold uppercase tracking-widest text-emerald-100">{t("transcriptTitle")}</h2>
        <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-300">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
          {t("live")}
        </span>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto bg-emerald-50/50 p-4" aria-live="polite">
        {messages.map((message) => (
          <div key={message.id} className={message.role === "interviewer" ? "flex" : "flex justify-end"}>
            <div className={`max-w-[85%] ${message.role === "interviewer" ? "" : "text-end"}`}>
              <p className="flex items-baseline gap-2 text-[11px] font-semibold uppercase tracking-wide">
                <span className={message.role === "interviewer" ? "text-rose-500" : "text-blue-600"}>
                  {message.role === "interviewer" ? t("interviewerLabel") : t("youLabel")}
                </span>
                <span className="font-mono text-[10px] font-normal normal-case tracking-normal text-slate-400">
                  {formatTime(message.at)}
                </span>
              </p>
              <p
                className={`mt-1 rounded-xl px-3.5 py-2 text-start text-sm leading-relaxed ${
                  message.role === "interviewer"
                    ? "bg-white text-slate-700 ring-1 ring-emerald-100"
                    : "bg-blue-50 text-slate-700 ring-1 ring-blue-100"
                }`}
              >
                {message.text}
              </p>
            </div>
          </div>
        ))}
        {listening && interimText.trim().length > 0 && (
          <div className="flex justify-end">
            <div className="max-w-[85%] text-end">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-blue-600">{t("youLabel")}</p>
              <p className="mt-1 rounded-xl border border-dashed border-blue-300 px-3.5 py-2 text-start text-sm italic text-slate-500">
                {interimText}
              </p>
            </div>
          </div>
        )}
        {typing && <p className="text-xs text-slate-500">{t("typing")}</p>}
        <div ref={bottomRef} />
      </div>
      <div className="border-t border-emerald-100 bg-white p-3">
        <div className="flex items-center justify-between gap-3">
          <span className={`inline-flex min-w-0 items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${statusClass}`}>
            {listening && !speaking && !typing && (
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-rose-500" />
              </span>
            )}
            {speaking && !typing && <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-indigo-500" />}
            <span className="truncate">{statusLabel}</span>
          </span>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onToggleMic}
              disabled={!micSupported || disabled}
              title={micTitle}
              aria-label={micTitle}
              aria-pressed={listening}
              className={`flex h-10 w-10 items-center justify-center rounded-full shadow-sm transition ${
                listening
                  ? "animate-pulse bg-rose-500 text-white hover:bg-rose-600"
                  : "bg-indigo-600 text-white hover:bg-indigo-500 disabled:pointer-events-none disabled:bg-slate-200 disabled:text-slate-400"
              }`}
            >
              <MicIcon />
            </button>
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
          </div>
        </div>
      </div>
    </div>
  );
}
