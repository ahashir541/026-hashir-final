import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { chat, command, draft, guide, plan, priority, routine, steps } from "../controllers/assistant.js";

export const assistant = Router();

// Protects the free AI quota.
assistant.use(rateLimit({ windowMs: 60_000, limit: 15, standardHeaders: true, legacyHeaders: false, message: { message: "Too many questions. Wait a minute." } }));
assistant.post("/", chat);
assistant.post("/draft", draft);
assistant.post("/priority", priority);
assistant.post("/command", command);
assistant.post("/steps", steps);
assistant.post("/guide", guide);
assistant.post("/plan", plan);
assistant.post("/routine", routine);
