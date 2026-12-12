import type { GuestDemoStatus } from "@interview-simulator/shared";
import { env } from "../../config/env.js";
import { prisma } from "../../platform/db/prisma.js";
import { AppError } from "../../platform/http/app-error.js";
import { hashGuestIdentifier } from "./guest.identifier.js";

export async function getGuestDemoStatus(ip: string): Promise<GuestDemoStatus | null> {
  const usage = await prisma.guestUsage.findUnique({
    where: { identifier: hashGuestIdentifier(ip) }
  });
  if (!usage) {
    return null;
  }
  return toStatus(usage.sessionsUsed);
}

export async function startGuestDemoSession(ip: string): Promise<GuestDemoStatus> {
  const identifier = hashGuestIdentifier(ip);
  const usage = await prisma.guestUsage.upsert({
    where: { identifier },
    create: { identifier, sessionsUsed: 1, lastUsedAt: new Date() },
    update: { sessionsUsed: { increment: 1 }, lastUsedAt: new Date() }
  });
  if (usage.sessionsUsed > env.GUEST_DEMO_SESSION_LIMIT) {
    throw new AppError(429, "GUEST_LIMIT_REACHED", "apiErrors.GUEST_LIMIT_REACHED");
  }
  return toStatus(usage.sessionsUsed);
}

function toStatus(sessionsUsed: number): GuestDemoStatus {
  return {
    sessionsUsed,
    sessionsRemaining: Math.max(env.GUEST_DEMO_SESSION_LIMIT - sessionsUsed, 0),
    limit: env.GUEST_DEMO_SESSION_LIMIT
  };
}
