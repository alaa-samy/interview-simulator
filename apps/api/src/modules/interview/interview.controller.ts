import type { Request, Response } from "express";
import { interviewChatRequestSchema } from "@interview-simulator/shared";
import { asyncHandler } from "../../platform/http/async-handler.js";
import { AppError } from "../../platform/http/app-error.js";
import * as interviewService from "./interview.service.js";

export const chat = asyncHandler(async (req: Request, res: Response) => {
  const input = interviewChatRequestSchema.parse(req.body);
  interviewService.ensureAiConfigured();

  res.status(200).set({
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no"
  });
  res.flushHeaders();

  const send = (event: string, data: unknown): void => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  const abortController = new AbortController();
  req.on("close", () => abortController.abort());

  try {
    await interviewService.streamInterviewerTurn(input, (text) => send("delta", { text }), abortController.signal);
    send("done", {});
  } catch (error) {
    if (res.writableEnded) {
      return;
    }
    if (error instanceof AppError) {
      send("error", { code: error.code, message: error.messageKey });
    } else {
      send("error", { code: "INTERNAL_ERROR", message: "apiErrors.INTERNAL_ERROR" });
    }
  } finally {
    if (!res.writableEnded) {
      res.end();
    }
  }
});
