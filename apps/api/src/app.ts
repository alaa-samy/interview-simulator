import cors from "cors";
import express, { type Express } from "express";
import { API_PREFIX } from "@interview-simulator/shared";
import { env } from "./config/env.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import { guestRouter } from "./modules/guest/guest.routes.js";
import { interviewRouter } from "./modules/interview/interview.routes.js";
import { errorHandler } from "./platform/http/error-handler.js";
import { notFoundHandler } from "./platform/http/not-found.js";
import { sessionMiddleware } from "./platform/session/session.js";

export function createApp(): Express {
  const app = express();

  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  app.use(cors({ origin: env.CORS_ORIGIN.split(","), credentials: true }));
  app.use(express.json({ limit: "100kb" }));
  app.use(sessionMiddleware);

  app.get(`${API_PREFIX}/health`, (_req, res) => {
    res.json({ status: "ok" });
  });
  app.use(`${API_PREFIX}/auth`, authRouter);
  app.use(`${API_PREFIX}/guest`, guestRouter);
  app.use(`${API_PREFIX}/interview`, interviewRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
