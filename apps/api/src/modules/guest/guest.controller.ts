import type { Request, Response } from "express";
import { asyncHandler } from "../../platform/http/async-handler.js";
import * as guestService from "./guest.service.js";

export const getDemoStatus = asyncHandler(async (req: Request, res: Response) => {
  const status = await guestService.getGuestDemoStatus(getClientIp(req));
  res.json({ status });
});

export const startDemoSession = asyncHandler(async (req: Request, res: Response) => {
  const status = await guestService.startGuestDemoSession(getClientIp(req));
  res.status(201).json({ status });
});

function getClientIp(req: Request): string {
  return req.ip ?? "unknown";
}
