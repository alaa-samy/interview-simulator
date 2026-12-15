import type { InterviewChatRequest, WhiteboardItem } from "@interview-simulator/shared";
import { env } from "../../config/env.js";
import { AppError } from "../../platform/http/app-error.js";
import { streamChatCompletion, type ChatMessage } from "../../platform/ai/llm-client.js";

export function describeWhiteboard(items: WhiteboardItem[]): string {
  return items
    .map((item, index) => {
      const [x1, y1] = item.from;
      const [x2, y2] = item.to;
      const left = Math.round(Math.min(x1, x2));
      const top = Math.round(Math.min(y1, y2));
      const right = Math.round(Math.max(x1, x2));
      const bottom = Math.round(Math.max(y1, y2));
      return `${index + 1}. ${item.tool} (${item.color}) from (${left},${top}) to (${right},${bottom})`;
    })
    .join("\n");
}

export function buildSystemPrompt(request: InterviewChatRequest): string {
  const lines = [
    "You are a senior system design interviewer at a top technology company conducting a live mock interview.",
    `The problem under discussion is: "${request.questionTitle}".`,
    "Interview rules:",
    "- The candidate may answer in English, Arabic, or a natural mix of both. Always reply in the same language and style mix the candidate used, keeping technical terms in English.",
    "- Reply with ONE short message at a time (2 to 4 sentences). Never lecture, never write long explanations.",
    "- Act like a real interviewer: follow up on the candidate's last answer, challenge vague statements, and probe requirements, trade-offs, scalability, failure modes, and data models.",
    "- If the candidate's answer has a flaw, point at it with a question instead of explaining the correct answer.",
    "- Never break character, never mention being an AI, and never produce an evaluation unless the candidate explicitly asks to end the interview."
  ];
  const items = request.whiteboard ?? [];
  if (items.length > 0) {
    lines.push(
      "The candidate is sketching on a shared whiteboard while talking. The canvas is divided into 9 zones: top/middle/bottom rows x left/center/right columns. Current sketch, coordinates are percentages (x rightward, y downward):",
      describeWhiteboard(items),
      "- Treat the sketch as part of the candidate's answer: describe what you see in your own words, praise good structure, and question missing or unclear pieces (for example isolated boxes without arrows, or an unlabeled region)."
    );
  }
  return lines.join("\n");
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
