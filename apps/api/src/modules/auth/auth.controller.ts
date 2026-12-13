import type { Request, Response } from "express";
import { SESSION_COOKIE_NAME, loginSchema, registerSchema } from "@interview-simulator/shared";
import { asyncHandler } from "../../platform/http/async-handler.js";
import { destroySession, regenerateSession } from "../../platform/session/session-promises.js";
import * as authService from "./auth.service.js";

export const register = asyncHandler(async (req: Request, res: Response) => {
  const input = registerSchema.parse(req.body);
  const user = await authService.registerUser(input);
  await regenerateSession(req);
  req.session.userId = user.id;
  res.status(201).json({ user });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const input = loginSchema.parse(req.body);
  const user = await authService.verifyCredentials(input);
  await regenerateSession(req);
  req.session.userId = user.id;
  res.json({ user });
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  await destroySession(req);
  res.clearCookie(SESSION_COOKIE_NAME);
  res.status(204).send();
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.session.userId;
  if (!userId) {
    res.status(401).json({ code: "AUTH_UNAUTHORIZED", message: "apiErrors.AUTH_UNAUTHORIZED" });
    return;
  }
  const user = await authService.getUserById(userId);
  if (!user) {
    res.status(401).json({ code: "AUTH_UNAUTHORIZED", message: "apiErrors.AUTH_UNAUTHORIZED" });
    return;
  }
  res.json({ user });
});
