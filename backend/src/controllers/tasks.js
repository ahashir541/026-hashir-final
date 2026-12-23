import { db } from "../db.js";
import { check, fullTask, partialTask } from "../validation.js";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NOT_FOUND = { message: "Task not found" };

// The database uses due_date and focus_minutes; the API uses dueDate and focusMinutes.
const toTask = (row) => ({
  id: row.id,
  title: row.title,
  description: row.description,
  priority: row.priority,
  dueDate: row.due_date,
  status: row.status,
  steps: row.steps,
  focusMinutes: row.focus_minutes,
  completedAt: row.completed_at,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});
function toRow({ dueDate, focusMinutes, ...row }) {
  if (dueDate !== undefined) row.due_date = dueDate;
  if (focusMinutes !== undefined) row.focus_minutes = focusMinutes;
  return row;
}

// Signed-in students reach only their own tasks. Guests share the list that has no owner.
const mine = (query, userId) => (userId ? query.eq("user_id", userId) : query.is("user_id", null));

export async function findTasks(userId) {
  const { data, error } = await mine(db.from("tasks").select("*"), userId).order("due_date").order("created_at");
  if (error) throw error;
  return data.map(toTask);
}

// GET /api/tasks
export async function listTasks(req, res, next) {
  try {
    res.json(await findTasks(req.userId));
  } catch (err) {
    next(err);
  }
}

// GET /api/tasks/:id
export async function getTask(req, res, next) {
  try {
    if (!UUID.test(req.params.id)) return res.status(404).json(NOT_FOUND);
    const { data, error } = await mine(db.from("tasks").select("*").eq("id", req.params.id), req.userId).maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json(NOT_FOUND);
    res.json(toTask(data));
  } catch (err) {
    next(err);
  }
}

// POST /api/tasks
export async function createTask(req, res, next) {
  try {
    const task = check(fullTask, req, res);
    if (!task) return;
    const { data, error } = await db.from("tasks").insert({ ...toRow(task), user_id: req.userId }).select().single();
    if (error) throw error;
    res.status(201).json(toTask(data));
  } catch (err) {
    next(err);
  }
}

// PUT /api/tasks/:id (whole task) and PATCH /api/tasks/:id (some fields)
export async function updateTask(req, res, next) {
  try {
    if (!UUID.test(req.params.id)) return res.status(404).json(NOT_FOUND);
    const changes = check(req.method === "PUT" ? fullTask : partialTask, req, res);
    if (!changes) return;
    const row = { ...toRow(changes), updated_at: new Date().toISOString() };
    const { data, error } = await mine(db.from("tasks").update(row).eq("id", req.params.id), req.userId).select().maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json(NOT_FOUND);
    res.json(toTask(data));
  } catch (err) {
    next(err);
  }
}

// DELETE /api/tasks/:id
export async function deleteTask(req, res, next) {
  try {
    if (!UUID.test(req.params.id)) return res.status(404).json(NOT_FOUND);
    const { data, error } = await mine(db.from("tasks").delete().eq("id", req.params.id), req.userId).select().maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json(NOT_FOUND);
    res.json({ message: "Task deleted" });
  } catch (err) {
    next(err);
  }
}
