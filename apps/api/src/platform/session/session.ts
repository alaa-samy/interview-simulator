import session from "express-session";
import { SESSION_COOKIE_NAME } from "@interview-simulator/shared";
import { env, isProduction } from "../../config/env.js";
import { PrismaSessionStore } from "./prisma-session-store.js";

export const sessionMiddleware = session({
  name: SESSION_COOKIE_NAME,
  secret: env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  store: new PrismaSessionStore(),
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    secure: isProduction,
    maxAge: env.SESSION_MAX_AGE_HOURS * 60 * 60 * 1000
  }
});
