import type { InterviewChatRequest } from "@interview-simulator/shared";

type StreamHandlers = {
  onDelta: (text: string) => void;
  onError: (code: string) => void;
};

type SseEvent = {
  event: string;
  data: string;
};

type EventPayload = {
  text?: string;
  code?: string;
};

export async function streamInterviewerTurn(input: InterviewChatRequest, handlers: StreamHandlers): Promise<void> {
  const response = await fetch("/api/interview/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input)
  });

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as EventPayload | null;
    handlers.onError(body?.code ?? "INTERNAL_ERROR");
    return;
  }
  if (!response.body) {
    handlers.onError("INTERNAL_ERROR");
    return;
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
      handleEventBlock(block, handlers);
      separatorIndex = buffer.indexOf("\n\n");
    }
  }
}

function handleEventBlock(block: string, handlers: StreamHandlers): void {
  const event = parseEventBlock(block);
  if (!event) {
    return;
  }
  const payload = parseEventPayload(event.data);
  if (event.event === "delta" && payload?.text) {
    handlers.onDelta(payload.text);
  } else if (event.event === "error" && payload?.code) {
    handlers.onError(payload.code);
  }
}

function parseEventBlock(block: string): SseEvent | null {
  let event = "message";
  let data = "";
  for (const line of block.split("\n")) {
    if (line.startsWith("event:")) {
      event = line.slice(6).trim();
    } else if (line.startsWith("data:")) {
      data = line.slice(5).trim();
    }
  }
  return data ? { event, data } : null;
}

function parseEventPayload(data: string): EventPayload | null {
  try {
    return JSON.parse(data) as EventPayload;
  } catch {
    return null;
  }
}
