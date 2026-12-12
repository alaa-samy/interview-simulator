import type { NextFunction, Request, Response } from "express";
import { AppError } from "../../platform/http/app-error.js";

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  if (!req.session.userId) {
    next(new AppError(401, "AUTH_UNAUTHORIZED", "apiErrors.AUTH_UNAUTHORIZED"));
    return;
  }
  next();
}
