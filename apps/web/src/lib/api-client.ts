import type { ApiErrorBody, FieldErrors, GuestDemoStatus, UserDto } from "@interview-simulator/shared";

export class ApiError extends Error {
  constructor(
    readonly code: string,
    readonly fieldErrors?: FieldErrors
  ) {
    super(code);
    this.name = "ApiError";
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers }
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const body: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const errorBody = body as ApiErrorBody | null;
    throw new ApiError(errorBody?.code ?? "INTERNAL_ERROR", errorBody?.fieldErrors);
  }

  return body as T;
}

export const apiClient = {
  register(input: { name: string; email: string; password: string; confirmPassword: string }) {
    return request<{ user: UserDto }>("/auth/register", { method: "POST", body: JSON.stringify(input) });
  },
  login(input: { email: string; password: string }) {
    return request<{ user: UserDto }>("/auth/login", { method: "POST", body: JSON.stringify(input) });
  },
  logout() {
    return request<void>("/auth/logout", { method: "POST" });
  },
  me() {
    return request<{ user: UserDto }>("/auth/me");
  },
  guestDemoStatus() {
    return request<{ status: GuestDemoStatus | null }>("/guest/demo/status");
  },
  startGuestDemo() {
    return request<{ status: GuestDemoStatus }>("/guest/demo/start", { method: "POST" });
  }
};
