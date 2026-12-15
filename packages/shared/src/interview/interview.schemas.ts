import { z } from "zod";

export const INTERVIEW_QUESTION_KEYS = ["urlShortener", "rateLimiter", "newsFeed"] as const;

export type InterviewQuestionKey = (typeof INTERVIEW_QUESTION_KEYS)[number];

export const interviewerTurnSchema = z.object({
  role: z.enum(["interviewer", "candidate"]),
  content: z.string().min(1, "interviewErrors.contentRequired").max(4000, "interviewErrors.contentTooLong")
});

export const WHITEBOARD_TOOLS = ["pen", "rect", "arrow"] as const;

export type WhiteboardTool = (typeof WHITEBOARD_TOOLS)[number];

export const whiteboardItemSchema = z.object({
  tool: z.enum(WHITEBOARD_TOOLS),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "interviewErrors.invalidColor"),
  from: z.tuple([z.number().min(0).max(100), z.number().min(0).max(100)]),
  to: z.tuple([z.number().min(0).max(100), z.number().min(0).max(100)])
});

export const interviewChatRequestSchema = z.object({
  questionKey: z.enum(INTERVIEW_QUESTION_KEYS),
  questionTitle: z.string().min(1, "interviewErrors.titleRequired").max(200, "interviewErrors.titleTooLong"),
  history: z.array(interviewerTurnSchema).max(80, "interviewErrors.historyTooLong"),
  whiteboard: z.array(whiteboardItemSchema).max(80, "interviewErrors.whiteboardTooLarge").optional()
});

export type InterviewerTurn = z.infer<typeof interviewerTurnSchema>;
export type WhiteboardItem = z.infer<typeof whiteboardItemSchema>;
export type InterviewChatRequest = z.infer<typeof interviewChatRequestSchema>;
