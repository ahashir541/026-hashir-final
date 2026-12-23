import { Router } from "express";
import { createTask, deleteTask, getTask, listTasks, updateTask } from "../controllers/tasks.js";

export const tasks = Router();

tasks.get("/", listTasks);
tasks.get("/:id", getTask);
tasks.post("/", createTask);
tasks.put("/:id", updateTask);
tasks.patch("/:id", updateTask);
tasks.delete("/:id", deleteTask);
