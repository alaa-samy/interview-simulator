import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { InterviewSession } from "@/components/interview/interview-session";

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

  return (
    <main className="flex h-screen flex-col overflow-y-auto bg-slate-50 p-4 sm:p-6">
      <InterviewSession />
    </main>
  );
}
