import type { ErrorCode, FieldErrors } from "@interview-simulator/shared";

export class AppError extends Error {
  constructor(
    readonly statusCode: number,
    readonly code: ErrorCode,
    readonly messageKey: string,
    readonly fieldErrors?: FieldErrors
  ) {
    super(messageKey);
    this.name = "AppError";
  }
}
