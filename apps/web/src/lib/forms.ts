import { z } from "zod";
import type { FieldErrors } from "@interview-simulator/shared";
import { ApiError } from "./api-client";

export function zodFieldErrors(error: z.ZodError): FieldErrors {
  const fieldErrors: FieldErrors = {};
  for (const issue of error.issues) {
    const field = issue.path.map(String).join(".") || "form";
    if (!(field in fieldErrors)) {
      fieldErrors[field] = issue.message;
    }
  }
  return fieldErrors;
}

export type SubmitResult<T> =
  | { ok: true; data: T }
  | { ok: false; errorCode: string; fieldErrors?: FieldErrors };

export async function submitForm<T>(action: () => Promise<T>): Promise<SubmitResult<T>> {
  try {
    const data = await action();
    return { ok: true, data };
  } catch (error) {
    if (error instanceof ApiError) {
      return {
        ok: false,
        errorCode: `apiErrors.${error.code}`,
        fieldErrors: error.fieldErrors
      };
    }
    return { ok: false, errorCode: "apiErrors.INTERNAL_ERROR" };
  }
}
