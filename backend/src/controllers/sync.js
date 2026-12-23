import { SyncError, calendarAddress, dayIn, download, readCalendar } from "../calendar.js";
import { connect, readClassroom, revoke } from "../classroom.js";
import { config } from "../config.js";
import { db } from "../db.js";
import { lock, unlock } from "../secret.js";
import { calendarBody, check, classroomBody } from "../validation.js";
import { findProfile, saveProfile } from "./profile.js";

const COLORS = ["sky", "coral", "lime", "violet", "amber", "pink"];
const must = ({ data, error }) => { if (error) throw error; return data; };

/** Finds each imported course, or creates it. A course the student already typed in is used again. */
async function matchCourses(userId, found) {
  const saved = must(await db.from("courses").select("id, name, code, external_id").eq("user_id", userId));
  const same = (a, b) => a && b && a.trim().toLowerCase() === b.trim().toLowerCase();
  const ids = new Map(), missing = [];
  for (const { key, name } of new Map(found.map((c) => [c.key, c])).values()) {
    const course = saved.find((c) => c.external_id === key) ?? saved.find((c) => same(c.name, name) || same(c.code, name));
    if (course) ids.set(key, course.id);
    else missing.push({ user_id: userId, external_id: key, name: name.slice(0, 120), color: COLORS[(saved.length + missing.length) % COLORS.length] });
  }
  if (missing.length) for (const c of must(await db.from("courses").upsert(missing, { onConflict: "user_id,external_id" }).select("id, external_id"))) ids.set(c.external_id, c.id);
  return ids;
}

/** Adds new work and follows changes made by the teacher. The student's own status and priority stay. */
async function saveItems(userId, source, items, courses, zone) {
  const from = dayIn(zone, Date.now() - 14 * 864e5), until = dayIn(zone, Date.now() + 366 * 864e5);
  const undated = items.filter((i) => !i.dueDate && !i.done).length;
  const wanted = [...new Map(items.filter((i) => i.dueDate >= from && i.dueDate <= until).map((i) => [i.externalId, i])).values()].slice(0, 300);
  const ids = await matchCourses(userId, courses ?? wanted.filter((i) => i.courseKey).map((i) => ({ key: i.courseKey, name: i.course })));
  const saved = new Map(must(await db.from("tasks").select("id, external_id, title, due_date, status").eq("user_id", userId).eq("source", source)).map((t) => [t.external_id, t]));

  const fresh = [], changes = [];
  for (const item of wanted) {
    const row = { title: item.title.slice(0, 120), due_date: item.dueDate, link: /^https:\/\//.test(item.link) ? item.link : "" };
    const old = saved.get(item.externalId);
    if (!old) fresh.push({ ...row, user_id: userId, source, external_id: item.externalId, description: item.description.trim().slice(0, 1000), kind: item.kind, priority: item.kind === "Paper" ? "High" : "Medium", status: item.done ? "Done" : "Pending", course_id: ids.get(item.courseKey) ?? null });
    else if (old.title !== row.title || old.due_date !== row.due_date || (item.done && old.status === "Pending")) changes.push(db.from("tasks").update({ ...row, ...(item.done && { status: "Done" }), updated_at: new Date().toISOString() }).eq("id", old.id));
  }
  if (fresh.length) must(await db.from("tasks").upsert(fresh, { onConflict: "user_id,external_id", ignoreDuplicates: true }));
  (await Promise.all(changes)).forEach(must);
  return { added: fresh.length, updated: changes.length, undated };
}

async function syncAll(req) {
  const profile = await findProfile(req.userId), result = { added: 0, updated: 0, undated: 0, problems: [] };
  const run = async (name, work) => {
    try {
      const part = await work();
      for (const key of ["added", "updated", "undated"]) result[key] += part[key];
    } catch (error) {
      if (!(error instanceof SyncError)) console.error(name, error);
      result.problems.push(error instanceof SyncError ? error.message : `${name} could not be read just now.`);
    }
  };
  if (profile?.calendar_secret) await run("The calendar", async () => saveItems(req.userId, "calendar", readCalendar(await download(unlock(profile.calendar_secret)), req.zone), null, req.zone));
  if (profile?.google_secret && config.googleClientSecret) await run("Google Classroom", async () => {
    const { items, courses } = await readClassroom(unlock(profile.google_secret), req.zone);
    return saveItems(req.userId, "classroom", items, courses, req.zone);
  });
  return { ...result, profile: await saveProfile(req.userId, { synced_at: new Date().toISOString() }) };
}

// POST /api/sync: reads every connected source now
export async function syncNow(req, res) {
  res.json(await syncAll(req));
}

// PUT /api/sync/calendar: checks the link, keeps it and imports it
export async function putCalendar(req, res) {
  const body = check(calendarBody, req, res);
  if (!body) return;
  try {
    const url = calendarAddress(body.url).href;
    readCalendar(await download(url), req.zone);
    await saveProfile(req.userId, { calendar_secret: lock(url) });
  } catch (error) {
    if (error instanceof SyncError) return res.status(400).json({ message: error.message, errors: { url: error.message } });
    throw error;
  }
  res.json(await syncAll(req));
}

// PUT /api/sync/classroom: finishes the Google sign-in and imports
export async function putClassroom(req, res) {
  if (!config.googleClientSecret) return res.status(503).json({ message: "Google Classroom is not set up on this server yet." });
  const body = check(classroomBody, req, res);
  if (!body) return;
  try {
    await saveProfile(req.userId, { google_secret: lock(await connect(body.code)) });
  } catch (error) {
    if (error instanceof SyncError) return res.status(400).json({ message: error.message });
    throw error;
  }
  res.json(await syncAll(req));
}

// DELETE /api/sync/calendar: forgets the link. Imported tasks stay.
export async function deleteCalendar(req, res) {
  res.json(await saveProfile(req.userId, { calendar_secret: null }));
}

// DELETE /api/sync/classroom: ends the access. Imported tasks stay.
export async function deleteClassroom(req, res) {
  const profile = await findProfile(req.userId);
  if (profile?.google_secret) await revoke(unlock(profile.google_secret));
  res.json(await saveProfile(req.userId, { google_secret: null }));
}
