import assert from "node:assert/strict";
import { test } from "node:test";
import { interviewChatRequestSchema } from "../src/interview/interview.schemas.js";

const validRequest = {
  questionKey: "urlShortener",
  questionTitle: "Design a URL shortener",
  history: [
    { role: "interviewer", content: "Let's design a URL shortener. How would you start?" },
    { role: "candidate", content: "هبدأ بتحديد الـ requirements." }
  ]
};

test("accepts a valid chat request", () => {
  const result = interviewChatRequestSchema.safeParse(validRequest);
  assert.equal(result.success, true);
});

test("rejects an unknown question key", () => {
  const result = interviewChatRequestSchema.safeParse({ ...validRequest, questionKey: "unknown" });
  assert.equal(result.success, false);
});

test("rejects an empty turn content", () => {
  const result = interviewChatRequestSchema.safeParse({
    ...validRequest,
    history: [{ role: "candidate", content: "" }]
  });
  assert.equal(result.success, false);
  if (!result.success) {
    assert.equal(result.error.issues[0].message, "interviewErrors.contentRequired");
  }
});

test("rejects oversized history", () => {
  const turn = { role: "candidate", content: "answer" };
  const result = interviewChatRequestSchema.safeParse({
    ...validRequest,
    history: Array.from({ length: 81 }, () => turn)
  });
  assert.equal(result.success, false);
});
