"use client";

import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiClient } from "@/lib/api-client";
import { buttonClasses } from "@/components/ui/button";

export function LogoutButton() {
  const t = useTranslations("nav");
  const locale = useLocale();
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function handleClick() {
    setPending(true);
    try {
      await apiClient.logout();
    } finally {
      router.push(`/${locale}/login`);
      router.refresh();
    }
  }

  return (
    <button type="button" onClick={handleClick} disabled={pending} className={buttonClasses("secondary")}>
      {t("logout")}
    </button>
  );
}
