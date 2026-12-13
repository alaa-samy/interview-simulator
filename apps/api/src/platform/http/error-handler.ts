import { z } from "zod";
import type { NextFunction, Request, Response } from "express";
import type { FieldErrors } from "@interview-simulator/shared";
import { AppError } from "./app-error.js";

export function errorHandler(error: unknown, req: Request, res: Response, next: NextFunction): void {
  if (res.headersSent) {
    console.error(`[${req.method} ${req.originalUrl}] error after response started:`, error);
    next(error);
    return;
  }
  if (error instanceof AppError) {
    res.status(error.statusCode).json({
      code: error.code,
      message: error.messageKey,
      fieldErrors: error.fieldErrors
    });
    return;
  }
  if (error instanceof z.ZodError) {
    res.status(422).json({
      code: "VALIDATION_ERROR",
      message: "apiErrors.VALIDATION_ERROR",
      fieldErrors: toFieldErrors(error)
    });
    return;
  }
  console.error(`[${req.method} ${req.originalUrl}]`, error);
  res.status(500).json({ code: "INTERNAL_ERROR", message: "apiErrors.INTERNAL_ERROR" });
}

function toFieldErrors(error: z.ZodError): FieldErrors {
  const fieldErrors: FieldErrors = {};
  for (const issue of error.issues) {
    const field = issue.path.map(String).join(".") || "form";
    if (!(field in fieldErrors)) {
      fieldErrors[field] = issue.message;
    }
  }
  return fieldErrors;
}
