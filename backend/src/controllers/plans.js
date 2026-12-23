import { db } from "../db.js";
import { check, planInput, progressBody } from "../validation.js";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NOT_FOUND = { message: "Plan not found" };
const FIELDS = "id, name, start_date, end_date, blocks, goals, progress:plan_progress(item, day, amount)";
const toPlan = ({ start_date, end_date, ...row }) => ({ ...row, startDate: start_date, endDate: end_date });
const toRow = ({ startDate, endDate, ...plan }) => ({ ...plan, start_date: startDate, end_date: endDate });

// GET /api/plans
export async function listPlans(req, res) {
  const { data, error } = await db.from("plans").select(FIELDS).eq("user_id", req.userId).order("start_date", { ascending: false });
  if (error) throw error;
  res.json(data.map(toPlan));
}

// POST /api/plans
export async function createPlan(req, res) {
  const plan = check(planInput, req, res);
  if (!plan) return;
  const { data, error } = await db.from("plans").insert({ ...toRow(plan), user_id: req.userId }).select(FIELDS).single();
  if (error) throw error;
  res.status(201).json(toPlan(data));
}

// PUT /api/plans/:id
export async function updatePlan(req, res) {
  if (!UUID.test(req.params.id)) return res.status(404).json(NOT_FOUND);
  const plan = check(planInput, req, res);
  if (!plan) return;
  const { data, error } = await db.from("plans").update(toRow(plan)).eq("id", req.params.id).eq("user_id", req.userId).select(FIELDS).maybeSingle();
  if (error) throw error;
  if (!data) return res.status(404).json(NOT_FOUND);
  res.json(toPlan(data));
}

// DELETE /api/plans/:id
export async function deletePlan(req, res) {
  if (!UUID.test(req.params.id)) return res.status(404).json(NOT_FOUND);
  const { data, error } = await db.from("plans").delete().eq("id", req.params.id).eq("user_id", req.userId).select("id").maybeSingle();
  if (error) throw error;
  if (!data) return res.status(404).json(NOT_FOUND);
  res.json({ message: "Plan deleted" });
}

// PUT /api/plans/:id/progress: what was done for one item on one day
export async function putProgress(req, res) {
  if (!UUID.test(req.params.id)) return res.status(404).json(NOT_FOUND);
  const body = check(progressBody, req, res);
  if (!body) return;
  const { data: plan, error } = await db.from("plans").select("blocks, goals, start_date, end_date").eq("id", req.params.id).eq("user_id", req.userId).maybeSingle();
  if (error) throw error;
  if (!plan) return res.status(404).json(NOT_FOUND);
  if (![...plan.blocks, ...plan.goals].some((x) => x.id === body.item)) return res.status(400).json({ message: "That item is not in this plan" });
  if (body.day < plan.start_date || body.day > plan.end_date) return res.status(400).json({ message: "That day is outside this plan" });
  const saved = await db.from("plan_progress").upsert({ plan_id: req.params.id, ...body });
  if (saved.error) throw saved.error;
  res.json(body);
}
