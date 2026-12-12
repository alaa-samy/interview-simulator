import { z } from "zod";
import { PASSWORD_POLICY } from "../constants.js";

const passwordSchema = z
  .string()
  .min(PASSWORD_POLICY.minLength, "authErrors.passwordMinLength")
  .max(PASSWORD_POLICY.maxLength, "authErrors.passwordMaxLength")
  .regex(/[a-z]/, "authErrors.passwordLowercase")
  .regex(/[A-Z]/, "authErrors.passwordUppercase")
  .regex(/\d/, "authErrors.passwordDigit");

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, "authErrors.nameMinLength").max(60, "authErrors.nameMaxLength"),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .max(254, "authErrors.emailInvalid")
      .pipe(z.email("authErrors.emailInvalid")),
    password: passwordSchema,
    confirmPassword: z.string()
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "authErrors.passwordMismatch",
    path: ["confirmPassword"]
  });

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254, "authErrors.emailInvalid")
    .pipe(z.email("authErrors.emailInvalid")),
  password: z.string().min(1, "authErrors.passwordRequired")
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
