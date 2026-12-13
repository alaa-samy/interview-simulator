import type { InterviewChatRequest } from "@interview-simulator/shared";
import { env } from "../../config/env.js";
import { AppError } from "../../platform/http/app-error.js";
import { streamChatCompletion, type ChatMessage } from "../../platform/ai/llm-client.js";

export function buildSystemPrompt(request: InterviewChatRequest): string {
  return [
    "You are a senior system design interviewer at a top technology company conducting a live mock interview.",
    `The problem under discussion is: "${request.questionTitle}".`,
    "Interview rules:",
    "- The candidate may answer in English, Arabic, or a natural mix of both. Always reply in the same language and style mix the candidate used, keeping technical terms in English.",
    "- Reply with ONE short message at a time (2 to 4 sentences). Never lecture, never write long explanations.",
    "- Act like a real interviewer: follow up on the candidate's last answer, challenge vague statements, and probe requirements, trade-offs, scalability, failure modes, and data models.",
    "- If the candidate's answer has a flaw, point at it with a question instead of explaining the correct answer.",
    "- Never break character, never mention being an AI, and never produce an evaluation unless the candidate explicitly asks to end the interview."
  ].join("\n");
}

export function toChatMessages(request: InterviewChatRequest): ChatMessage[] {
  return [
    { role: "system", content: buildSystemPrompt(request) },
    ...request.history.map(
      (turn): ChatMessage => ({
        role: turn.role === "interviewer" ? "assistant" : "user",
        content: turn.content
      })
    )
  ];
}

export function ensureAiConfigured(): void {
  if (!env.AI_API_KEY) {
    throw new AppError(503, "AI_NOT_CONFIGURED", "apiErrors.AI_NOT_CONFIGURED");
  }
}

export async function streamInterviewerTurn(
  request: InterviewChatRequest,
  onDelta: (text: string) => void,
  signal?: AbortSignal
): Promise<void> {
  ensureAiConfigured();
  try {
    await streamChatCompletion(toChatMessages(request), onDelta, signal);
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError(502, "AI_STREAM_FAILED", "apiErrors.AI_STREAM_FAILED");
  }
}
