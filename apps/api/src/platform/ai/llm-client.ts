import { env } from "../../config/env.js";

export type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

export class LlmRequestError extends Error {
  constructor(readonly status: number) {
    super(`LLM request failed with status ${status}`);
    this.name = "LlmRequestError";
  }
}

type CompletionChunk = {
  choices?: Array<{ delta?: { content?: string } }>;
};

export async function streamChatCompletion(
  messages: ChatMessage[],
  onDelta: (text: string) => void,
  signal?: AbortSignal
): Promise<void> {
  const response = await fetch(`${env.AI_API_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${env.AI_API_KEY ?? ""}`
    },
    body: JSON.stringify({
      model: env.AI_MODEL,
      messages,
      stream: true,
      temperature: 0.7,
      max_tokens: env.AI_MAX_OUTPUT_TOKENS
    }),
    signal
  });

  if (!response.ok || !response.body) {
    throw new LlmRequestError(response.status);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  for (;;) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    buffer += decoder.decode(value, { stream: true });
    let separatorIndex = buffer.indexOf("\n\n");
    while (separatorIndex !== -1) {
      const block = buffer.slice(0, separatorIndex);
      buffer = buffer.slice(separatorIndex + 2);
      handleEventBlock(block, onDelta);
      separatorIndex = buffer.indexOf("\n\n");
    }
  }
}

function handleEventBlock(block: string, onDelta: (text: string) => void): void {
  for (const line of block.split("\n")) {
    if (!line.startsWith("data:")) {
      continue;
    }
    const payload = line.slice(5).trim();
    if (!payload || payload === "[DONE]") {
      continue;
    }
    const delta = parseDeltaPayload(payload);
    if (delta) {
      onDelta(delta);
    }
  }
}

function parseDeltaPayload(payload: string): string | null {
  try {
    const parsed = JSON.parse(payload) as CompletionChunk;
    return parsed.choices?.[0]?.delta?.content ?? null;
  } catch {
    return null;
  }
}
