import { Prisma, type UserSession } from "@prisma/client";
import { Store, type SessionData } from "express-session";
import { env } from "../../config/env.js";
import { prisma } from "../db/prisma.js";

type GetCallback = (error: unknown, session?: SessionData | null) => void;
type DoneCallback = (error?: unknown) => void;

export class PrismaSessionStore extends Store {
  get(sid: string, callback: GetCallback): void {
    prisma.userSession
      .findUnique({ where: { id: sid } })
      .then((record: UserSession | null) => {
        if (!record) {
          callback(null, null);
          return;
        }
        if (record.expiresAt.getTime() <= Date.now()) {
          void prisma.userSession.delete({ where: { id: sid } }).catch(() => undefined);
          callback(null, null);
          return;
        }
        callback(null, record.data as unknown as SessionData);
      })
      .catch((error: unknown) => callback(error));
  }

  set(sid: string, sessionData: SessionData, callback?: DoneCallback): void {
    const expiresAt = sessionData.cookie?.expires ?? this.defaultExpiry();
    prisma.userSession
      .upsert({
        where: { id: sid },
        update: { data: this.serialize(sessionData), expiresAt },
        create: {
          id: sid,
          userId: sessionData.userId ?? null,
          data: this.serialize(sessionData),
          expiresAt
        }
      })
      .then(() => callback?.())
      .catch((error: unknown) => callback?.(error));
  }

  destroy(sid: string, callback?: DoneCallback): void {
    prisma.userSession
      .delete({ where: { id: sid } })
      .then(() => callback?.())
      .catch((error: unknown) => {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
          callback?.();
          return;
        }
        callback?.(error);
      });
  }

  touch(sid: string, sessionData: SessionData, callback?: DoneCallback): void {
    prisma.userSession
      .update({
        where: { id: sid },
        data: { expiresAt: sessionData.cookie?.expires ?? this.defaultExpiry() }
      })
      .then(() => callback?.())
      .catch((error: unknown) => callback?.(error));
  }

  private serialize(sessionData: SessionData): Prisma.InputJsonValue {
    return JSON.parse(JSON.stringify(sessionData)) as Prisma.InputJsonValue;
  }

  private defaultExpiry(): Date {
    return new Date(Date.now() + env.SESSION_MAX_AGE_HOURS * 60 * 60 * 1000);
  }
}
