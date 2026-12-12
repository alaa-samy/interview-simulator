"use client";

import { useLocale, useTranslations } from "next-intl";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { loginSchema, type FieldErrors } from "@interview-simulator/shared";
import { Link } from "@/i18n/navigation";
import { apiClient } from "@/lib/api-client";
import { submitForm, zodFieldErrors } from "@/lib/forms";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function LoginForm() {
  const t = useTranslations("auth.login");
  const tRoot = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [pending, setPending] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  function translateError(key: string): string {
    return tRoot.has(key) ? tRoot(key) : tRoot("apiErrors.INTERNAL_ERROR");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const formData = new FormData(event.currentTarget);
    const parsed = loginSchema.safeParse({
      email: String(formData.get("email") ?? ""),
      password: String(formData.get("password") ?? "")
    });
    if (!parsed.success) {
      setFieldErrors(zodFieldErrors(parsed.error));
      return;
    }
    setFieldErrors({});
    setPending(true);
    const result = await submitForm(() => apiClient.login(parsed.data));
    setPending(false);
    if (!result.ok) {
      setFormError(result.errorCode);
      if (result.fieldErrors) {
        setFieldErrors(result.fieldErrors);
      }
      return;
    }
    const next = searchParams.get("next");
    router.push(next && next.startsWith("/") ? next : `/${locale}/dashboard`);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {formError && <Alert tone="error">{translateError(formError)}</Alert>}
      <FormField
        label={t("email")}
        htmlFor="email"
        error={fieldErrors.email ? translateError(fieldErrors.email) : undefined}
      >
        <Input id="email" name="email" type="email" autoComplete="email" invalid={Boolean(fieldErrors.email)} />
      </FormField>
      <FormField
        label={t("password")}
        htmlFor="password"
        error={fieldErrors.password ? translateError(fieldErrors.password) : undefined}
      >
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          invalid={Boolean(fieldErrors.password)}
        />
      </FormField>
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? t("submitting") : t("submit")}
      </Button>
      <div className="flex items-center justify-between text-sm">
        <p className="text-slate-600">
          {t("noAccount")}{" "}
          <Link href="/signup" className="font-medium text-indigo-600 hover:text-indigo-500">
            {t("signupLink")}
          </Link>
        </p>
        <a href="#" className="text-slate-500 hover:text-slate-700">
          {t("forgot")}
        </a>
      </div>
    </form>
  );
}
