export interface UserDto {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export type ErrorCode =
  | "VALIDATION_ERROR"
  | "AUTH_INVALID_CREDENTIALS"
  | "AUTH_EMAIL_TAKEN"
  | "AUTH_UNAUTHORIZED"
  | "GUEST_LIMIT_REACHED"
  | "AI_NOT_CONFIGURED"
  | "AI_STREAM_FAILED"
  | "RATE_LIMITED"
  | "NOT_FOUND"
  | "INTERNAL_ERROR";

export type FieldErrors = Record<string, string>;

export interface ApiErrorBody {
  code: ErrorCode;
  message: string;
  fieldErrors?: FieldErrors;
}

export interface GuestDemoStatus {
  sessionsUsed: number;
  sessionsRemaining: number;
  limit: number;
}
