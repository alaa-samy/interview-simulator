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

test("accepts a request with whiteboard shapes", () => {
  const result = interviewChatRequestSchema.safeParse({
    ...validRequest,
    whiteboard: [
      { tool: "rect", color: "#4f46e5", from: [10, 20], to: [40, 45] },
      { tool: "arrow", color: "#e11d48", from: [40, 32], to: [70, 32] },
      { tool: "pen", color: "#059669", from: [5, 80], to: [30, 90] }
    ]
  });
  assert.equal(result.success, true);
});

test("rejects a whiteboard shape with an invalid color", () => {
  const result = interviewChatRequestSchema.safeParse({
    ...validRequest,
    whiteboard: [{ tool: "rect", color: "purple", from: [0, 0], to: [10, 10] }]
  });
  assert.equal(result.success, false);
});

test("rejects more than 80 whiteboard shapes", () => {
  const shape = { tool: "rect", color: "#4f46e5", from: [0, 0], to: [10, 10] };
  const result = interviewChatRequestSchema.safeParse({
    ...validRequest,
    whiteboard: Array.from({ length: 81 }, () => shape)
  });
  assert.equal(result.success, false);
});
