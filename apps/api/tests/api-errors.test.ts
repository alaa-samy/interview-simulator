import assert from "node:assert/strict";
import { test } from "node:test";
import request from "supertest";
import { createApp } from "../src/app.js";

test("unknown route returns a structured 404 error", async () => {
  const response = await request(createApp()).get("/api/does-not-exist");
  assert.equal(response.status, 404);
  assert.equal(response.body.code, "NOT_FOUND");
});

test("registration with an invalid body returns field-level i18n error keys", async () => {
  const response = await request(createApp())
    .post("/api/auth/register")
    .send({ name: "A", email: "not-an-email", password: "short", confirmPassword: "different" });
  assert.equal(response.status, 422);
  assert.equal(response.body.code, "VALIDATION_ERROR");
  assert.equal(response.body.fieldErrors.email, "authErrors.emailInvalid");
  assert.ok(Object.keys(response.body.fieldErrors).length > 0);
});

test("protected /api/auth/me without a session returns 401", async () => {
  const response = await request(createApp()).get("/api/auth/me");
  assert.equal(response.status, 401);
  assert.equal(response.body.code, "AUTH_UNAUTHORIZED");
});
