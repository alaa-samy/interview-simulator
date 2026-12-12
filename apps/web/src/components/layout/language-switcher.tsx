"use client";

import { useLocale, useTranslations } from "next-intl";
import { useTransition, type MouseEvent } from "react";
import type { Locale } from "@interview-simulator/shared";
import { usePathname, useRouter } from "@/i18n/navigation";

const NEXT_LOCALE: Record<Locale, Locale> = { en: "ar", ar: "en" };
const NEXT_LOCALE_LABEL: Record<Locale, string> = { en: "العربية", ar: "English" };

export function LanguageSwitcher() {
  const t = useTranslations("nav");
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const currentLocale: Locale = locale === "ar" ? "ar" : "en";
  const nextLocale = NEXT_LOCALE[currentLocale];

  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    startTransition(() => {
      router.replace(pathname, { locale: nextLocale });
    });
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isPending}
      aria-label={t("language")}
      className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-60"
    >
      {NEXT_LOCALE_LABEL[currentLocale]}
    </button>
  );
}
