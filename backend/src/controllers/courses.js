import { db } from "../db.js";
import { check, courseBody, partialCourse } from "../validation.js";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NOT_FOUND = { message: "Course not found" };
const FIELDS = "id, name, code, teacher, color, meetings, target, attended, missed";

export async function findCourses(userId) {
  const { data, error } = await db.from("courses").select(FIELDS).eq("user_id", userId).order("created_at");
  if (error) throw error;
  return data;
}

// GET /api/courses
export async function listCourses(req, res) {
  res.json(await findCourses(req.userId));
}

// POST /api/courses
export async function createCourse(req, res) {
  const course = check(courseBody, req, res);
  if (!course) return;
  const { data, error } = await db.from("courses").insert({ ...course, user_id: req.userId }).select(FIELDS).single();
  if (error) throw error;
  res.status(201).json(data);
}

// PUT /api/courses/:id (details) and PATCH /api/courses/:id (attendance and target)
export async function updateCourse(req, res) {
  if (!UUID.test(req.params.id)) return res.status(404).json(NOT_FOUND);
  const course = check(req.method === "PUT" ? courseBody : partialCourse, req, res);
  if (!course) return;
  const { data, error } = await db.from("courses").update(course).eq("id", req.params.id).eq("user_id", req.userId).select(FIELDS).maybeSingle();
  if (error) throw error;
  if (!data) return res.status(404).json(NOT_FOUND);
  res.json(data);
}

// DELETE /api/courses/:id. Its tasks stay, without a course.
export async function deleteCourse(req, res) {
  if (!UUID.test(req.params.id)) return res.status(404).json(NOT_FOUND);
  const { data, error } = await db.from("courses").delete().eq("id", req.params.id).eq("user_id", req.userId).select("id").maybeSingle();
  if (error) throw error;
  if (!data) return res.status(404).json(NOT_FOUND);
  res.json({ message: "Course deleted" });
}
