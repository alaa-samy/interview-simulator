"use client";

import { useTranslations } from "next-intl";

const TOOL_KEYS = ["select", "box", "arrow", "text", "clear"] as const;

const TOOL_ICONS: Record<(typeof TOOL_KEYS)[number], string> = {
  select: "M9 3 4 20l7-4 3 5 3-1.5-3-5 6-3.5L9 3Z",
  box: "M4 5h16v14H4z",
  arrow: "M5 19 19 5m0 0h-8m8 0v8",
  text: "M5 6h14m-7 0v13",
  clear: "M6 18 18 6m0 12L6 6"
};

export function WhiteboardPanel() {
  const t = useTranslations("interview.whiteboard");

  return (
    <div className="flex h-full min-h-0 flex-col bg-white">
      <div className="flex items-center justify-between gap-2 bg-slate-900 px-4 py-2.5">
        <h2 className="text-[11px] font-semibold uppercase tracking-widest text-slate-100">{t("title")}</h2>
        <div className="flex items-center gap-1" role="toolbar" aria-label={t("title")}>
          {TOOL_KEYS.map((tool) => (
            <button
              key={tool}
              type="button"
              disabled
              title={t(`tools.${tool}`)}
              aria-label={t(`tools.${tool}`)}
              className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-800 hover:text-slate-200 disabled:pointer-events-none"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-4 w-4" aria-hidden>
                <path strokeLinecap="round" strokeLinejoin="round" d={TOOL_ICONS[tool]} />
              </svg>
            </button>
          ))}
        </div>
      </div>
      <div
        className="flex flex-1 items-center justify-center p-6"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgb(226 232 240 / 0.6) 1px, transparent 1px), linear-gradient(to bottom, rgb(226 232 240 / 0.6) 1px, transparent 1px)",
          backgroundSize: "24px 24px"
        }}
      >
        <p className="max-w-xs text-center text-sm text-slate-500">{t("comingSoon")}</p>
      </div>
    </div>
  );
}
