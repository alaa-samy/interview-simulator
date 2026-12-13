import { z } from "zod";

export const INTERVIEW_QUESTION_KEYS = ["urlShortener", "rateLimiter", "newsFeed"] as const;

export type InterviewQuestionKey = (typeof INTERVIEW_QUESTION_KEYS)[number];

export const interviewerTurnSchema = z.object({
  role: z.enum(["interviewer", "candidate"]),
  content: z.string().min(1, "interviewErrors.contentRequired").max(4000, "interviewErrors.contentTooLong")
});

export const interviewChatRequestSchema = z.object({
  questionKey: z.enum(INTERVIEW_QUESTION_KEYS),
  questionTitle: z.string().min(1, "interviewErrors.titleRequired").max(200, "interviewErrors.titleTooLong"),
  history: z.array(interviewerTurnSchema).max(80, "interviewErrors.historyTooLong")
});

export type InterviewerTurn = z.infer<typeof interviewerTurnSchema>;
export type InterviewChatRequest = z.infer<typeof interviewChatRequestSchema>;
