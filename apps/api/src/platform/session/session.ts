import session from "express-session";
import { env, isProduction } from "../../config/env.js";
import { PrismaSessionStore } from "./prisma-session-store.js";

export const sessionMiddleware = session({
  name: env.SESSION_COOKIE_NAME,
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
