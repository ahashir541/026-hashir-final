import { Router } from "express";
import { createPlan, deletePlan, listPlans, putProgress, updatePlan } from "../controllers/plans.js";

export const plans = Router();

plans.get("/", listPlans);
plans.post("/", createPlan);
plans.put("/:id", updatePlan);
plans.delete("/:id", deletePlan);
plans.put("/:id/progress", putProgress);
