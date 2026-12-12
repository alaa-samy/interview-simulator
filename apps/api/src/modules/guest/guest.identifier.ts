import { createHash } from "node:crypto";
import { env } from "../../config/env.js";

export function hashGuestIdentifier(ip: string): string {
  return createHash("sha256").update(`${ip}:${env.GUEST_IDENTIFIER_SALT}`).digest("hex");
}
