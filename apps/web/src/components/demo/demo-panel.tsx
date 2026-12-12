"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import type { GuestDemoStatus } from "@interview-simulator/shared";
import { Link } from "@/i18n/navigation";
import { apiClient } from "@/lib/api-client";
import { submitForm } from "@/lib/forms";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

type Phase = "idle" | "reserved" | "limitReached";

const GUEST_LIMIT_KEY = "apiErrors.GUEST_LIMIT_REACHED";

export function DemoPanel() {
  const t = useTranslations("demo");
  const tRoot = useTranslations();
  const [status, setStatus] = useState<GuestDemoStatus | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    apiClient
      .guestDemoStatus()
      .then((result) => {
        if (cancelled) {
          return;
        }
        if (result.status && result.status.sessionsRemaining <= 0) {
          setPhase("limitReached");
          return;
        }
        setStatus(result.status);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleStart() {
    setPending(true);
    setFormError(null);
    const result = await submitForm(() => apiClient.startGuestDemo());
    setPending(false);
    if (!result.ok) {
      if (result.errorCode === GUEST_LIMIT_KEY) {
        setPhase("limitReached");
        return;
      }
      setFormError(result.errorCode);
      return;
    }
    setStatus(result.data.status);
    setPhase("reserved");
  }

  if (phase === "limitReached") {
    return (
      <div className="space-y-4">
        <Alert tone="info">
          <p className="font-semibold">{t("limitReached.title")}</p>
          <p className="mt-1">{t("limitReached.description")}</p>
        </Alert>
        <Link
          href="/signup"
          className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500"
        >
          {t("limitReached.cta")}
        </Link>
      </div>
    );
  }

  if (phase === "reserved") {
    return (
      <div className="space-y-4">
        <Alert tone="success">
          <p className="font-semibold">{t("reserved.title")}</p>
          <p className="mt-1">{t("reserved.description")}</p>
        </Alert>
        {status && (
          <p className="text-sm text-slate-600">
            {t("status", { used: status.sessionsUsed, limit: status.limit })}
          </p>
        )}
        <Link href="/signup" className="text-sm font-medium text-indigo-600 hover:text-indigo-500">
          {t("reserved.cta")}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Alert tone="info">{t("limitNotice", { limit: status?.limit ?? 1 })}</Alert>
      {formError && (
        <Alert tone="error">
          {tRoot.has(formError) ? tRoot(formError) : tRoot("apiErrors.INTERNAL_ERROR")}
        </Alert>
      )}
      <Button onClick={handleStart} disabled={pending}>
        {pending ? t("starting") : t("start")}
      </Button>
      {status && (
        <p className="text-sm text-slate-600">{t("status", { used: status.sessionsUsed, limit: status.limit })}</p>
      )}
    </div>
  );
}
