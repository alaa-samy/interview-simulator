import assert from "node:assert/strict";
import { test } from "node:test";
import request from "supertest";
import { createApp } from "../src/app.js";

const validBody = {
  questionKey: "urlShortener",
  questionTitle: "Design a URL shortener",
  history: [{ role: "candidate", content: "هبدأ بتحديد الـ requirements." }]
};

test("POST /api/interview/chat with an invalid body returns a 422 validation error", async () => {
  const response = await request(createApp())
    .post("/api/interview/chat")
    .send({ questionKey: "unknown", questionTitle: "", history: "nope" });
  assert.equal(response.status, 422);
  assert.equal(response.body.code, "VALIDATION_ERROR");
});

test("POST /api/interview/chat without a configured AI key returns a 503 error", async () => {
  const response = await request(createApp()).post("/api/interview/chat").send(validBody);
  assert.equal(response.status, 503);
  assert.equal(response.body.code, "AI_NOT_CONFIGURED");
  assert.equal(response.body.message, "apiErrors.AI_NOT_CONFIGURED");
});
