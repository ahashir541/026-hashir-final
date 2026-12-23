// Courses, profile, papers and imported work. Google is replaced by a small local server with answers shaped like its documentation.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import http from "node:http";
import { after, before, test } from "node:test";
import { calendarAddress, readCalendar } from "../src/calendar.js";
import { db } from "../src/db.js";

const PORT = 5087, GOOGLE = 5088, zone = "Asia/Karachi";
const soon = (days) => new Date(Date.now() + days * 864e5), iso = (d) => d.toISOString().slice(0, 10);
const people = {};
let server, google, state = "CREATED", title = "Lab 5";

async function call(method, path, body, who) {
  const res = await fetch(`http://localhost:${PORT}${path}`, { method, headers: { "Content-Type": "application/json", "X-Timezone": zone, ...(who && { Authorization: `Bearer ${people[who].token}` }) }, body: body && JSON.stringify(body) });
  return { status: res.status, body: await res.json() };
}
before(async () => {
  const day = soon(5);
  google = http.createServer((req, res) => {
    const path = req.url.split("?")[0], dueDate = { year: day.getUTCFullYear(), month: day.getUTCMonth() + 1, day: day.getUTCDate() };
    const answers = {
      "/token": { access_token: "a", refresh_token: "secret-refresh-token" },
      "/v1/courses": { courses: [{ id: "1", name: "Operating Systems" }] },
      "/v1/courses/1/courseWork": { courseWork: [
        { id: "w1", title, workType: "ASSIGNMENT", dueDate, dueTime: { hours: 20, minutes: 30 }, alternateLink: "https://classroom.google.com/c/1" },
        { id: "w2", title: "Midterm exam", workType: "ASSIGNMENT", dueDate, dueTime: { hours: 5 } },
        { id: "w3", title: "Read chapter 2", workType: "ASSIGNMENT" }] },
      "/v1/courses/1/courseWork/-/studentSubmissions": { studentSubmissions: [{ courseWorkId: "w1", state }] },
    };
    res.writeHead(answers[path] ? 200 : 404, { "Content-Type": "application/json" }).end(JSON.stringify(answers[path] ?? {}));
  }).listen(GOOGLE);
  server = spawn(process.execPath, ["src/server.js"], { env: { ...process.env, PORT, GOOGLE_CLIENT_ID: "id", GOOGLE_CLIENT_SECRET: "test", GOOGLE_TOKEN_URL: `http://localhost:${GOOGLE}/token`, CLASSROOM_URL: `http://localhost:${GOOGLE}` }, stdio: ["ignore", "pipe", "inherit"] });
  await new Promise((ready) => server.stdout.once("data", ready));
  await Promise.all(["ali", "sara"].map(async (name) => {
    const r = await call("POST", "/api/auth/signup", { name, email: `sync-test-${name}-${Date.now()}@example.com`, password: "test-password-1" });
    assert.equal(r.status, 201);
    people[name] = { token: r.body.accessToken, email: r.body.user.email };
  }));
});
after(async () => {
  server.kill();
  google.close();
  const { data } = await db.auth.admin.listUsers({ perPage: 1000 });
  for (const u of data.users) if (Object.values(people).some((p) => p.email === u.email)) await db.auth.admin.deleteUser(u.id);
});

test("guests cannot use courses, profile or sync: 401", async () => {
  for (const [m, p] of [["GET", "/api/courses"], ["GET", "/api/profile"], ["POST", "/api/sync"]]) assert.equal((await call(m, p)).status, 401);
});
test("any university can be saved in the profile", async () => {
  assert.equal((await call("PUT", "/api/profile", { university: "Universität Wien", program: "BS CS", semester: "5" }, "ali")).status, 200);
  assert.equal((await call("GET", "/api/profile", null, "ali")).body.university, "Universität Wien");
  assert.equal((await call("GET", "/api/profile", null, "sara")).body.university, "");
});
test("courses: create 201, bad 400, edit, private to their owner, delete keeps the task", async () => {
  const made = await call("POST", "/api/courses", { name: "Databases", code: "CS-301", color: "lime" }, "ali");
  assert.equal(made.status, 201);
  assert.equal((await call("POST", "/api/courses", { name: "" }, "ali")).status, 400);
  assert.equal((await call("POST", "/api/courses", { name: "x", color: "black" }, "ali")).status, 400);
  const path = `/api/courses/${made.body.id}`;
  assert.equal((await call("PUT", path, { name: "Stolen" }, "sara")).status, 404);
  assert.equal((await call("DELETE", path, null, "sara")).status, 404);
  const task = { title: "Normalise", priority: "High", dueDate: iso(soon(3)), courseId: made.body.id };
  assert.equal((await call("POST", "/api/tasks", task, "sara")).status, 400);
  assert.equal((await call("POST", "/api/tasks", task)).status, 400);
  const saved = await call("POST", "/api/tasks", task, "ali");
  assert.equal(saved.status, 201);
  assert.equal(saved.body.courseId, made.body.id);
  assert.equal((await call("PUT", path, { name: "Database Systems" }, "ali")).body.name, "Database Systems");
  assert.equal((await call("DELETE", path, null, "ali")).status, 200);
  assert.equal((await call("GET", `/api/tasks/${saved.body.id}`, null, "ali")).body.courseId, null);
});
test("a paper remembers how ready the student is", async () => {
  const made = await call("POST", "/api/tasks", { title: "OS final", priority: "High", dueDate: iso(soon(9)), kind: "Paper" }, "sara");
  assert.equal(made.body.readiness, null);
  const r = await call("PATCH", `/api/tasks/${made.body.id}`, { readiness: 60 }, "sara");
  assert.equal(r.body.readiness, 60);
  assert.ok(Date.now() - Date.parse(r.body.readinessAt) < 60_000);
  assert.equal((await call("PATCH", `/api/tasks/${made.body.id}`, { readiness: 101 }, "sara")).status, 400);
});
test("Classroom: import, no doubles, follow changes, turned in is Done, removed stays removed", async () => {
  const r = await call("PUT", "/api/sync/classroom", { code: "one-time" }, "ali");
  assert.equal(r.status, 200);
  assert.deepEqual([r.body.added, r.body.undated, r.body.problems], [2, 1, []]);
  assert.ok(!JSON.stringify(r.body).includes("secret-refresh-token"));
  const { data } = await db.from("student_profiles").select("google_secret").not("google_secret", "is", null);
  assert.ok(data.every((row) => !row.google_secret.includes("secret-refresh-token")));
  const list = async () => (await call("GET", "/api/tasks", null, "ali")).body.filter((t) => t.source === "classroom");
  let tasks = await list();
  const lab = tasks.find((t) => t.title === "Lab 5"), exam = tasks.find((t) => t.title === "Midterm exam");
  assert.equal(exam.kind, "Paper");
  assert.equal(lab.dueDate, iso(soon(6)), "20:30 UTC is already the next day in Karachi");
  assert.equal(exam.dueDate, iso(soon(5)));
  assert.equal((await call("GET", "/api/courses", null, "ali")).body.find((c) => c.id === lab.courseId).name, "Operating Systems");
  state = "TURNED_IN"; title = "Lab 5 (new questions)";
  await call("DELETE", `/api/tasks/${exam.id}`, null, "ali");
  assert.equal((await call("GET", `/api/tasks/${exam.id}`, null, "ali")).status, 404);
  assert.equal((await call("POST", "/api/sync", null, "ali")).body.added, 0);
  tasks = await list();
  assert.deepEqual(tasks.map((t) => [t.title, t.status]), [["Lab 5 (new questions)", "Done"]]);
  assert.equal((await call("DELETE", "/api/sync/classroom", null, "ali")).body.classroom, false);
});
test("calendar links: private addresses and wrong links are refused", async () => {
  for (const url of ["http://example.com/a.ics", "https://127.0.0.1/a.ics", "https://localhost/a.ics", "https://user:pass@example.com/a.ics", "https://example.com:8443/a.ics", "file:///etc/passwd", "hello"]) assert.throws(() => calendarAddress(url), undefined, url);
  assert.equal(calendarAddress("webcal://school.example.com/feed.ics").protocol, "https:");
  for (const url of ["https://localtest.me/a.ics", "https://example.com/"]) assert.equal((await call("PUT", "/api/sync/calendar", { url }, "sara")).status, 400, url);
});
test("a real public calendar can be imported", async () => {
  const r = await call("PUT", "/api/sync/calendar", { url: "https://calendar.google.com/calendar/ical/en.pk%23holiday%40group.v.calendar.google.com/public/basic.ics" }, "sara");
  assert.equal(r.status, 200);
  assert.ok(r.body.added > 0);
  assert.equal(r.body.profile.calendar, true);
});
test("calendar reading: Canvas and Moodle style, long lines, time zones", () => {
  const items = readCalendar(["BEGIN:VCALENDAR", "BEGIN:VEVENT", "UID:c1", "SUMMARY:Essay on\\, graphs [CS-20", " 1]", "DTSTART:20270110T200000Z", "URL:https://canvas.example.edu/1", "END:VEVENT", "BEGIN:VEVENT", "UID:m1", "SUMMARY:Quiz 2 closes", "CATEGORIES:PHY-101", "DTSTART;TZID=Europe/Vienna:20270111T235900", "END:VEVENT", "BEGIN:VEVENT", "UID:d1", "SUMMARY:Final exam", "DTSTART;VALUE=DATE:20270112", "END:VEVENT", "END:VCALENDAR"].join("\r\n"), zone);
  assert.deepEqual(items.map((i) => [i.title, i.course, i.dueDate, i.kind]), [["Essay on, graphs", "CS-201", "2027-01-11", "Assignment"], ["Quiz 2 closes", "PHY-101", "2027-01-11", "Quiz"], ["Final exam", "", "2027-01-12", "Paper"]]);
});
