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
  liveText: string;
};

function formatTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, "0");
  const seconds = (totalSeconds % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

export function InterviewChat({ messages, typing, liveText }: Props) {
  const t = useTranslations("interview.chat");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length, typing, liveText]);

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
        {liveText.trim().length > 0 && (
          <div className="flex justify-end">
            <div className="max-w-[85%] text-end">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-blue-600">{t("youLabel")}</p>
              <p className="mt-1 rounded-xl border border-dashed border-blue-300 bg-blue-50/40 px-3.5 py-2 text-start text-sm leading-relaxed text-slate-600">
                {liveText}
                <span className="ms-0.5 inline-block h-3.5 w-0.5 animate-pulse bg-blue-500 align-middle" />
              </p>
            </div>
          </div>
        )}
        {typing && <p className="text-xs text-slate-500">{t("typing")}</p>}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
