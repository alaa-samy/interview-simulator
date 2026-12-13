import { Router } from "express";
import { chat } from "./interview.controller.js";

export const interviewRouter = Router();

interviewRouter.post("/chat", chat);
