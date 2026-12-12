import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { InterviewSession } from "@/components/interview/interview-session";
import { Link } from "@/i18n/navigation";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "interview" });
  return { title: t("setup.title") };
}

export default async function InterviewPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("interview");
  const tMeta = await getTranslations("metadata");

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2 font-semibold text-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-sm font-bold text-white">
              IS
            </span>
            <span className="hidden sm:block">{tMeta("appName")}</span>
          </Link>
          <Link href="/dashboard" className="text-sm font-medium text-slate-600 transition hover:text-slate-900">
            {t("back")}
          </Link>
        </div>
      </header>
      <main className="flex-1 px-4 py-8 sm:px-6">
        <InterviewSession />
      </main>
    </div>
  );
}
