import { config } from "../config.js";
import { db } from "../db.js";
import { check, profileBody } from "../validation.js";

// The saved links and tokens never leave the server; the browser only learns whether they exist.
const toProfile = (row) => ({
  university: row?.university ?? "",
  program: row?.program ?? "",
  semester: row?.semester ?? "",
  calendar: Boolean(row?.calendar_secret),
  classroom: Boolean(row?.google_secret),
  syncedAt: row?.synced_at ?? null,
  googleClientId: config.googleClientSecret ? config.googleClientId : "",
});

export async function saveProfile(userId, changes) {
  const { data, error } = await db.from("student_profiles").upsert({ user_id: userId, ...changes }).select().single();
  if (error) throw error;
  return toProfile(data);
}
export async function findProfile(userId) {
  const { data, error } = await db.from("student_profiles").select().eq("user_id", userId).maybeSingle();
  if (error) throw error;
  return data;
}

// GET /api/profile
export async function getProfile(req, res) {
  res.json(toProfile(await findProfile(req.userId)));
}

// PUT /api/profile
export async function putProfile(req, res) {
  const body = check(profileBody, req, res);
  if (body) res.json(await saveProfile(req.userId, body));
}
