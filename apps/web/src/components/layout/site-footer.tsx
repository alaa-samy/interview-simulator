import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export async function SiteFooter() {
  const t = await getTranslations("landing.footer");
  const tMeta = await getTranslations("metadata");
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-3 sm:px-6">
        <div>
          <div className="flex items-center gap-2 font-semibold text-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-sm font-bold text-white">
              IS
            </span>
            {tMeta("appName")}
          </div>
          <p className="mt-3 max-w-xs text-sm text-slate-600">{tMeta("description")}</p>
        </div>
        <nav aria-label={t("product")}>
          <h2 className="text-sm font-semibold text-slate-900">{t("product")}</h2>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li>
              <Link href="/demo" className="hover:text-slate-900">
                {tMeta("title")}
              </Link>
            </li>
            <li>
              <Link href="/signup" className="hover:text-slate-900">
                {t("contact")}
              </Link>
            </li>
          </ul>
        </nav>
        <nav aria-label={t("legal")}>
          <h2 className="text-sm font-semibold text-slate-900">{t("legal")}</h2>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li>
              <a href="#" className="hover:text-slate-900">
                {t("privacy")}
              </a>
            </li>
            <li>
              <a href="#" className="hover:text-slate-900">
                {t("terms")}
              </a>
            </li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-slate-200 py-6 text-center text-xs text-slate-500">
        © {year} {tMeta("appName")}. {t("rights")}
      </div>
    </footer>
  );
}
