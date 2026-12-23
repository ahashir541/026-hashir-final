import { Router } from "express";
import { getProfile, putProfile } from "../controllers/profile.js";

export const profile = Router();

profile.get("/", getProfile);
profile.put("/", putProfile);
