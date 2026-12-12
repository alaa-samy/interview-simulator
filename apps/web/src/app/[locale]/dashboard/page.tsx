import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getLocale, getTranslations, setRequestLocale } from "next-intl/server";
import type { UserDto } from "@interview-simulator/shared";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { LogoutButton } from "@/components/layout/logout-button";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "dashboard" });
  return { title: t("startCard.title") };
}

export default async function DashboardPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("dashboard");
  const tMeta = await getTranslations("metadata");
  const intlLocale = await getLocale();

  const cookieHeader = (await cookies()).toString();
  const apiBaseUrl = process.env.API_PROXY_TARGET ?? "http://localhost:4000";
  const response = await fetch(`${apiBaseUrl}/api/auth/me`, {
    headers: { cookie: cookieHeader },
    cache: "no-store"
  });

  if (!response.ok) {
    redirect(`/${locale}/login`);
  }

  const { user } = (await response.json()) as { user: UserDto };
  const memberSince = new Intl.DateTimeFormat(intlLocale, { dateStyle: "medium" }).format(
    new Date(user.createdAt)
  );

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2 font-semibold text-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-sm font-bold text-white">
              IS
            </span>
            <span className="hidden sm:block">{tMeta("appName")}</span>
          </Link>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <LogoutButton />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6">
        <h1 className="text-3xl font-bold text-slate-900">{t("greeting", { name: user.name })}</h1>
        <p className="mt-2 text-slate-600">{t("subtitle")}</p>
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <Card className="flex flex-col">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-slate-900">{t("startCard.title")}</h2>
              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200">
                {t("startCard.badge")}
              </span>
            </div>
            <p className="mt-2 flex-1 text-sm text-slate-600">{t("startCard.description")}</p>
            <div className="mt-4">
              <ButtonLink href="/demo" variant="secondary">
                {t("startCard.button")}
              </ButtonLink>
            </div>
          </Card>
          <Card className="flex flex-col">
            <h2 className="text-lg font-semibold text-slate-900">{t("historyCard.title")}</h2>
            <p className="mt-2 flex-1 text-sm text-slate-600">{t("historyCard.empty")}</p>
          </Card>
          <Card className="md:col-span-2">
            <h2 className="text-lg font-semibold text-slate-900">{t("accountCard.title")}</h2>
            <dl className="mt-3 grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-slate-500">{t("accountCard.memberSince")}</dt>
                <dd className="mt-0.5 font-medium text-slate-900">{memberSince}</dd>
              </div>
              <div>
                <dt className="text-slate-500">{t("accountCard.title")}</dt>
                <dd className="mt-0.5 font-medium text-slate-900">{user.email}</dd>
              </div>
            </dl>
          </Card>
        </div>
      </main>
    </div>
  );
}
