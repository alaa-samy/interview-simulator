import { getTranslations, setRequestLocale } from "next-intl/server";
import { ButtonLink } from "@/components/ui/button";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

type Props = {
  params: Promise<{ locale: string }>;
};

const FEATURE_KEYS = ["realistic", "bilingual", "evaluation", "progress", "whiteboard", "voice"] as const;
const STEP_KEYS = ["choose", "interview", "evaluate"] as const;

export default async function LandingPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("landing");
  const stageItems = t.raw("stages.items") as string[];

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-16 text-center sm:px-6 sm:pt-24">
          <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200">
            {t("badge")}
          </span>
          <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            {t("title")}
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-600">{t("subtitle")}</p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <ButtonLink href="/demo" className="w-full sm:w-auto">
              {t("ctaPrimary")}
            </ButtonLink>
            <ButtonLink href="/signup" variant="secondary" className="w-full sm:w-auto">
              {t("ctaSecondary")}
            </ButtonLink>
          </div>
          <p className="mt-3 text-sm text-slate-500">{t("ctaNote")}</p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-2 text-sm text-slate-600">
            <span className="font-medium">{t("audience.label")}</span>
            {[t("audience.frontend"), t("audience.backend"), t("audience.fullstack")].map((label) => (
              <span key={label} className="rounded-full bg-white px-3 py-1 ring-1 ring-slate-200">
                {label}
              </span>
            ))}
          </div>
        </section>

        <section className="border-y border-slate-200 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <div className="grid items-center gap-10 lg:grid-cols-2">
              <div>
                <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">{t("interviewPreview.title")}</h2>
                <p className="mt-4 text-slate-600">{t("interviewPreview.description")}</p>
                <div className="mt-6">
                  <p className="text-sm font-medium text-slate-500">{t("interviewPreview.modesLabel")}</p>
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {["voice", "text", "whiteboard"].map((mode) => (
                      <li
                        key={mode}
                        className="rounded-full bg-indigo-50 px-3 py-1.5 text-sm font-medium text-indigo-700 ring-1 ring-inset ring-indigo-200"
                      >
                        {t(`interviewPreview.modes.${mode}`)}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200 sm:p-6">
                <div className="space-y-3" aria-hidden>
                  {["interviewer1", "candidate1", "interviewer2", "candidate2", "interviewer3"].map((key) => {
                    const isInterviewer = key.startsWith("interviewer");
                    return (
                      <div key={key} className={isInterviewer ? "flex" : "flex justify-end"}>
                        <p
                          className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                            isInterviewer
                              ? "bg-white text-slate-700 ring-1 ring-slate-200"
                              : "bg-indigo-600 text-white"
                          }`}
                        >
                          {t(`interviewPreview.chat.${key}`)}
                        </p>
                      </div>
                    );
                  })}
                </div>
                <p className="mt-4 text-center text-xs text-slate-500">{t("interviewPreview.note")}</p>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="mx-auto max-w-3xl">
            <h2 className="text-center text-2xl font-bold text-slate-900 sm:text-3xl">{t("howItWorks.title")}</h2>
            <ol className="mt-10 grid gap-6 md:grid-cols-3">
              {STEP_KEYS.map((key, index) => (
                <li key={key} className="rounded-2xl bg-slate-50 p-6 ring-1 ring-slate-200">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-600 text-sm font-bold text-white">
                    {index + 1}
                  </span>
                  <h3 className="mt-4 text-lg font-semibold text-slate-900">{t(`howItWorks.${key}.title`)}</h3>
                  <p className="mt-2 text-sm text-slate-600">{t(`howItWorks.${key}.description`)}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="grid gap-10 lg:grid-cols-[1fr_2fr]">
            <div>
              <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">{t("stages.title")}</h2>
              <ul className="mt-6 flex flex-wrap gap-2">
                {stageItems.map((item) => (
                  <li
                    key={item}
                    className="rounded-full bg-white px-3 py-1.5 text-sm text-slate-700 ring-1 ring-slate-200"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">{t("features.title")}</h2>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {FEATURE_KEYS.map((key) => (
                  <div key={key} className="rounded-2xl bg-white p-5 ring-1 ring-slate-200">
                    <h3 className="font-semibold text-slate-900">{t(`features.${key}.title`)}</h3>
                    <p className="mt-2 text-sm text-slate-600">{t(`features.${key}.description`)}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="border-t border-slate-200 bg-indigo-600">
          <div className="mx-auto max-w-6xl px-4 py-16 text-center sm:px-6">
            <h2 className="text-2xl font-bold text-white sm:text-3xl">{t("cta.title")}</h2>
            <p className="mt-3 text-indigo-100">{t("cta.subtitle")}</p>
            <div className="mt-8">
              <ButtonLink
                href="/demo"
                variant="secondary"
                className="bg-white text-indigo-700 ring-0 hover:bg-indigo-50"
              >
                {t("cta.button")}
              </ButtonLink>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
