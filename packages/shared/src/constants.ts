export const SESSION_COOKIE_NAME = "interviewer.sid";

export const API_PREFIX = "/api";

export const PASSWORD_POLICY = {
  minLength: 10,
  maxLength: 128,
  requireLowercase: true,
  requireUppercase: true,
  requireDigit: true
} as const;
