import type { RequestHandler } from "express";
import { AppError } from "./app-error.js";

export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(new AppError(404, "NOT_FOUND", "apiErrors.NOT_FOUND"));
};
