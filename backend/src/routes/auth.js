import { Router } from "express";
import { login, refresh, signup } from "../controllers/auth.js";

export const auth = Router();

auth.post("/signup", signup);
auth.post("/login", login);
auth.post("/refresh", refresh);
