"use client";

import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { registerSchema, type FieldErrors } from "@interview-simulator/shared";
import { Link } from "@/i18n/navigation";
import { apiClient } from "@/lib/api-client";
import { submitForm, zodFieldErrors } from "@/lib/forms";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function SignupForm() {
  const t = useTranslations("auth.signup");
  const tRoot = useTranslations();
  const locale = useLocale();
  const router = useRouter();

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
    const parsed = registerSchema.safeParse({
      name: String(formData.get("name") ?? ""),
      email: String(formData.get("email") ?? ""),
      password: String(formData.get("password") ?? ""),
      confirmPassword: String(formData.get("confirmPassword") ?? "")
    });
    if (!parsed.success) {
      setFieldErrors(zodFieldErrors(parsed.error));
      return;
    }
    setFieldErrors({});
    setPending(true);
    const result = await submitForm(() => apiClient.register(parsed.data));
    setPending(false);
    if (!result.ok) {
      setFormError(result.errorCode);
      if (result.fieldErrors) {
        setFieldErrors(result.fieldErrors);
      }
      return;
    }
    router.push(`/${locale}/dashboard`);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {formError && <Alert tone="error">{translateError(formError)}</Alert>}
      <FormField
        label={t("name")}
        htmlFor="name"
        error={fieldErrors.name ? translateError(fieldErrors.name) : undefined}
      >
        <Input id="name" name="name" type="text" autoComplete="name" invalid={Boolean(fieldErrors.name)} />
      </FormField>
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
        hint={t("passwordHint")}
        error={fieldErrors.password ? translateError(fieldErrors.password) : undefined}
      >
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          invalid={Boolean(fieldErrors.password)}
        />
      </FormField>
      <FormField
        label={t("confirmPassword")}
        htmlFor="confirmPassword"
        error={fieldErrors.confirmPassword ? translateError(fieldErrors.confirmPassword) : undefined}
      >
        <Input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          invalid={Boolean(fieldErrors.confirmPassword)}
        />
      </FormField>
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? t("submitting") : t("submit")}
      </Button>
      <p className="text-sm text-slate-600">
        {t("hasAccount")}{" "}
        <Link href="/login" className="font-medium text-indigo-600 hover:text-indigo-500">
          {t("loginLink")}
        </Link>
      </p>
    </form>
  );
}
