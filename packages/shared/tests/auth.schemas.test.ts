import { test } from "node:test";
import assert from "node:assert/strict";
import { loginSchema, registerSchema } from "../src/auth/auth.schemas.js";

const validRegistration = {
  name: "Alaa Samy",
  email: "alaa@example.com",
  password: "Sup3rSecret",
  confirmPassword: "Sup3rSecret"
};

test("registerSchema accepts a valid registration", () => {
  const result = registerSchema.safeParse(validRegistration);
  assert.equal(result.success, true);
});

test("registerSchema rejects a weak password with an i18n error key", () => {
  const result = registerSchema.safeParse({ ...validRegistration, password: "short", confirmPassword: "short" });
  assert.equal(result.success, false);
  if (!result.success) {
    const messages = result.error.issues.map((issue) => issue.message);
    assert.ok(messages.includes("authErrors.passwordMinLength"));
  }
});

test("registerSchema rejects mismatched password confirmation", () => {
  const result = registerSchema.safeParse({ ...validRegistration, confirmPassword: "Different1" });
  assert.equal(result.success, false);
  if (!result.success) {
    const fieldError = result.error.issues.find((issue) => issue.path.includes("confirmPassword"));
    assert.equal(fieldError?.message, "authErrors.passwordMismatch");
  }
});

test("registerSchema normalizes the email to lowercase", () => {
  const result = registerSchema.parse({ ...validRegistration, email: "  Alaa@Example.COM " });
  assert.equal(result.email, "alaa@example.com");
});

test("registerSchema requires an uppercase letter, lowercase letter, and digit", () => {
  for (const password of ["alllowercase1", "ALLUPPERCASE1", "NoDigitsHere"]) {
    const result = registerSchema.safeParse({ ...validRegistration, password, confirmPassword: password });
    assert.equal(result.success, false, `expected rejection for password: ${password}`);
  }
});

test("loginSchema accepts valid credentials shape", () => {
  const result = loginSchema.safeParse({ email: "alaa@example.com", password: "whatever" });
  assert.equal(result.success, true);
});

test("loginSchema rejects an invalid email with an i18n error key", () => {
  const result = loginSchema.safeParse({ email: "not-an-email", password: "whatever" });
  assert.equal(result.success, false);
  if (!result.success) {
    assert.equal(result.error.issues[0]?.message, "authErrors.emailInvalid");
  }
});
