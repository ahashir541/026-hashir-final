import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { deleteCalendar, deleteClassroom, putCalendar, putClassroom, syncNow } from "../controllers/sync.js";

export const sync = Router();

sync.use(rateLimit({ windowMs: 60_000, limit: 15, keyGenerator: (req) => req.userId, standardHeaders: true, legacyHeaders: false, message: { message: "Too many syncs. Wait a minute." } }));
sync.post("/", syncNow);
sync.put("/calendar", putCalendar);
sync.delete("/calendar", deleteCalendar);
sync.put("/classroom", putClassroom);
sync.delete("/classroom", deleteClassroom);
