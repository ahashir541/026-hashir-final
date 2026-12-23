// Starts the real server and tests every endpoint against the cloud database. Run: npm test
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { after, before, test } from "node:test";
import { db } from "../src/db.js";

const PORT = 5077, BROKEN_PORT = 5078, ORIGIN = "http://localhost:3000";
const stamp = Date.now(), users = [], servers = [];
const good = { title: "API test task", description: "Safe to delete", priority: "High", dueDate: "2027-01-15" };
let id;

async function startServer(port, extra = {}) {
  const child = spawn(process.execPath, ["src/server.js"], { env: { ...process.env, FRONTEND_URL: ORIGIN, ...extra, PORT: String(port) }, stdio: ["ignore", "pipe", "ignore"] });
  servers.push(child);
  await new Promise((ready, fail) => { child.stdout.once("data", ready); child.once("exit", () => fail(new Error("Server stopped"))); });
  return child;
}
async function call(method, path, body, { token, port = PORT, raw } = {}) {
  const res = await fetch(`http://localhost:${port}${path}`, {
    method,
    headers: { "Content-Type": "application/json", Origin: ORIGIN, ...(token && { Authorization: `Bearer ${token}` }) },
    body: raw ?? (body && JSON.stringify(body)),
  });
  return { status: res.status, headers: res.headers, body: await res.json() };
}
const missing = "00000000-0000-4000-8000-000000000000";

before(async () => { await startServer(PORT); });
after(async () => {
  servers.forEach((s) => s.kill());
  await db.from("tasks").delete().like("title", "API test%");
  const { data } = await db.auth.admin.listUsers();
  for (const u of data.users) if (users.includes(u.email)) await db.auth.admin.deleteUser(u.id);
});

test("POST creates a task: 201", async () => {
  const r = await call("POST", "/api/tasks", good);
  assert.equal(r.status, 201);
  assert.equal(r.body.status, "Pending");
  assert.equal(r.body.dueDate, good.dueDate);
  id = r.body.id;
});
test("GET lists tasks: 200, with CORS for the frontend only", async () => {
  const r = await call("GET", "/api/tasks");
  assert.equal(r.status, 200);
  assert.ok(r.body.some((t) => t.id === id));
  assert.equal(r.headers.get("access-control-allow-origin"), ORIGIN);
  const other = await fetch(`http://localhost:${PORT}/api/tasks`, { headers: { Origin: "https://evil.example" } });
  assert.notEqual(other.headers.get("access-control-allow-origin"), "https://evil.example");
});
test("GET one: 200, unknown id 404, malformed id 404", async () => {
  assert.equal((await call("GET", `/api/tasks/${id}`)).body.title, good.title);
  const r = await call("GET", `/api/tasks/${missing}`);
  assert.equal(r.status, 404);
  assert.deepEqual(r.body, { message: "Task not found" });
  assert.equal((await call("GET", "/api/tasks/abc")).status, 404);
});
test("POST refuses bad data: 400 with a clear message", async () => {
  for (const [body, field] of [[{}, "title"], [{ ...good, title: "   " }, "title"], [{ ...good, dueDate: "2027-02-30" }, "dueDate"], [{ ...good, dueDate: "" }, "dueDate"], [{ ...good, priority: "Urgent" }, "priority"], [{ ...good, status: "Maybe" }, "status"], [{ ...good, title: "x".repeat(121) }, "title"]]) {
    const r = await call("POST", "/api/tasks", body);
    assert.equal(r.status, 400, JSON.stringify(body));
    assert.ok(r.body.errors[field] && r.body.message);
  }
  assert.equal((await call("POST", "/api/tasks", null, { raw: "{bad" })).status, 400);
});
test("PATCH and PUT update: 200, 400, 404", async () => {
  assert.equal((await call("PATCH", `/api/tasks/${id}`, { status: "Done" })).body.status, "Done");
  const put = await call("PUT", `/api/tasks/${id}`, { ...good, title: "API test changed", priority: "Low" });
  assert.equal(put.status, 200);
  assert.equal(put.body.title, "API test changed");
  assert.equal((await call("GET", `/api/tasks/${id}`)).body.priority, "Low");
  assert.equal((await call("PATCH", `/api/tasks/${id}`, { status: "Maybe" })).status, 400);
  assert.equal((await call("PATCH", `/api/tasks/${id}`, {})).status, 400);
  assert.equal((await call("PUT", `/api/tasks/${id}`, { title: "API test only title" })).status, 400);
  assert.equal((await call("PATCH", `/api/tasks/${missing}`, { status: "Done" })).status, 404);
});
test("Extra fields: steps, focus minutes and finishing time", async () => {
  const steps = [{ text: "Read the brief", done: true }, { text: "Write a draft", done: false }];
  const r = await call("PATCH", `/api/tasks/${id}`, { steps, focusMinutes: 25, status: "Done" });
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.steps, steps);
  assert.equal(r.body.focusMinutes, 25);
  assert.ok(r.body.completedAt);
  const kept = await call("PUT", `/api/tasks/${id}`, { ...good, title: "API test changed" });
  assert.equal(kept.body.completedAt, r.body.completedAt, "an edit keeps the finishing time");
  assert.deepEqual(kept.body.steps, steps);
  assert.equal((await call("PATCH", `/api/tasks/${id}`, { status: "Pending" })).body.completedAt, null);
  assert.equal((await call("PATCH", `/api/tasks/${id}`, { steps: [{ text: " ", done: false }] })).status, 400);
  assert.equal((await call("PATCH", `/api/tasks/${id}`, { focusMinutes: 1.5 })).status, 400);
  assert.equal((await call("POST", "/api/assistant/plan", { minutes: 5 })).status, 400);
  assert.equal((await call("POST", "/api/assistant/steps", {})).status, 400);
});
test("Data is still there after the server restarts", async () => {
  const old = servers.shift();
  await new Promise((done) => { old.once("exit", done); old.kill(); });
  await startServer(PORT);
  assert.equal((await call("GET", `/api/tasks/${id}`)).body.title, "API test changed");
});
test("DELETE: 200, then 404", async () => {
  assert.equal((await call("DELETE", `/api/tasks/${id}`)).status, 200);
  assert.equal((await call("DELETE", `/api/tasks/${id}`)).status, 404);
});
test("Accounts: sign up, sign in, private tasks", async () => {
  const people = ["a", "b"].map((n) => ({ name: `Test ${n}`, email: `api-test-${n}-${stamp}@example.com`, password: `pw-${stamp}-${n}` }));
  users.push(...people.map((p) => p.email));
  const [a, b] = await Promise.all(people.map((p) => call("POST", "/api/auth/signup", p)));
  assert.equal(a.status, 201);
  assert.equal(a.body.user.name, "Test a");
  assert.equal((await call("POST", "/api/auth/signup", people[0])).status, 409);
  assert.equal((await call("POST", "/api/auth/signup", { ...people[0], email: "nope" })).status, 400);
  assert.equal((await call("POST", "/api/auth/login", people[0])).status, 200);
  assert.equal((await call("POST", "/api/auth/login", { ...people[0], password: "wrong-one" })).status, 401);
  assert.equal((await call("POST", "/api/auth/refresh", { refreshToken: a.body.refreshToken })).status, 200);
  const token = a.body.accessToken, other = b.body.accessToken;
  const mine = (await call("POST", "/api/tasks", good, { token })).body.id;
  assert.equal((await call("GET", "/api/tasks", null, { token })).body.length, 1);
  assert.equal((await call("GET", "/api/tasks", null, { token: other })).body.length, 0);
  for (const who of [{ token: other }, {}]) {
    assert.equal((await call("GET", `/api/tasks/${mine}`, null, who)).status, 404);
    assert.equal((await call("PATCH", `/api/tasks/${mine}`, { status: "Done" }, who)).status, 404);
    assert.equal((await call("DELETE", `/api/tasks/${mine}`, null, who)).status, 404);
  }
  assert.equal((await call("GET", "/api/tasks", null, { token: "wrong" })).status, 401);
});
test("Database unreachable: 500 in JSON", async () => {
  await startServer(BROKEN_PORT, { SUPABASE_URL: "http://127.0.0.1:9" });
  const r = await call("GET", "/api/tasks", null, { port: BROKEN_PORT });
  assert.equal(r.status, 500);
  assert.ok(r.body.message);
});
test("Unknown address: 404 in JSON. Assistant refuses an empty question: 400", async () => {
  assert.equal((await call("GET", "/api/nothing")).status, 404);
  assert.equal((await call("POST", "/api/assistant", {})).status, 400);
});
