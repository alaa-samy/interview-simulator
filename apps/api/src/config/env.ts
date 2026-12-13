import "dotenv/config";
import { z } from "zod";
import { SESSION_COOKIE_NAME } from "@interview-simulator/shared";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  SESSION_SECRET: z.string().min(32, "SESSION_SECRET must be at least 32 characters"),
  SESSION_COOKIE_NAME: z.string().min(1).default(SESSION_COOKIE_NAME),
  SESSION_MAX_AGE_HOURS: z.coerce.number().int().positive().default(168),
  CORS_ORIGIN: z.string().default("http://localhost:3000"),
  GUEST_DEMO_SESSION_LIMIT: z.coerce.number().int().positive().default(1),
  GUEST_IDENTIFIER_SALT: z
    .string()
    .min(8, "GUEST_IDENTIFIER_SALT must be at least 8 characters")
    .default("local-development-guest-salt"),
  AI_API_BASE_URL: z.string().url().default("https://api.groq.com/openai/v1"),
  AI_API_KEY: z.string().optional().transform((value) => (value && value.trim().length > 0 ? value.trim() : undefined)),
  AI_MODEL: z.string().min(1).default("openai/gpt-oss-120b"),
  AI_MAX_OUTPUT_TOKENS: z.coerce.number().int().positive().default(700)
});

export const env = envSchema.parse(process.env);

export const isProduction = env.NODE_ENV === "production";
