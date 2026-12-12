import { Router } from "express";
import { getDemoStatus, startDemoSession } from "./guest.controller.js";

export const guestRouter = Router();

guestRouter.get("/demo/status", getDemoStatus);
guestRouter.post("/demo/start", startDemoSession);
