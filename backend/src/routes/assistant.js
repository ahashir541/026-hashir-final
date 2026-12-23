import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { chat, draft, plan, steps } from "../controllers/assistant.js";

export const assistant = Router();

// Protects the free AI quota.
assistant.use(rateLimit({ windowMs: 60_000, limit: 15, standardHeaders: true, legacyHeaders: false, message: { message: "Too many questions. Wait a minute." } }));
assistant.post("/", chat);
assistant.post("/draft", draft);
assistant.post("/steps", steps);
assistant.post("/plan", plan);
