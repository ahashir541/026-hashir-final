import { Router } from "express";
import { createCourse, deleteCourse, listCourses, updateCourse } from "../controllers/courses.js";

export const courses = Router();

courses.get("/", listCourses);
courses.post("/", createCourse);
courses.put("/:id", updateCourse);
courses.patch("/:id", updateCourse);
courses.delete("/:id", deleteCourse);
