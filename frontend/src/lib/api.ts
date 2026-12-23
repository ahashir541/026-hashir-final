import { useSyncExternalStore } from "react";
import type { priorities, statuses } from "./config";

// The frontend talks only to the Express API. It never connects to the database.
export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000").replace(/\/$/, "");

export type Status = (typeof statuses)[number];
export type TaskInput = { title: string; description: string; priority: (typeof priorities)[number]; dueDate: string; status?: Status };
export type Step = { text: string; done: boolean };
export type Task = Required<TaskInput> & { id: string; steps: Step[]; focusMinutes: number; completedAt: string | null; createdAt: string; updatedAt: string };
export type TaskChanges = Partial<Pick<Task, "status" | "dueDate" | "steps" | "focusMinutes">>;
export type PlanItem = { id: string; minutes: number; reason: string };
export type Session = { user: { name: string; email: string }; accessToken: string; refreshToken: string };

export class ApiError extends Error {
  constructor(message: string, public status = 0, public errors: Record<string, string> = {}) {
    super(message);
  }
}

// The signed-in session is kept in this browser. No session means guest.
const KEY = "session";
let cachedText: string | null = null;
let cached: Session | null = null;
const listeners = new Set<() => void>();

export function getSession() {
  const text = localStorage.getItem(KEY);
  if (text !== cachedText) {
    cachedText = text;
    try { cached = text ? JSON.parse(text) : null; } catch { cached = null; }
  }
  return cached;
}
export function saveSession(session: Session | null) {
  if (session) localStorage.setItem(KEY, JSON.stringify(session));
  else localStorage.removeItem(KEY);
  listeners.forEach((tell) => tell());
}
function subscribe(tell: () => void) {
  listeners.add(tell);
  window.addEventListener("storage", tell);
  return () => { listeners.delete(tell); window.removeEventListener("storage", tell); };
}
/** undefined while the page is still starting, null for a guest. */
export const useSession = () => useSyncExternalStore<Session | null | undefined>(subscribe, getSession, () => undefined);

let refreshing: Promise<boolean> | null = null;
function refresh() {
  refreshing ??= (async () => {
    const res = await fetch(`${API_URL}/api/auth/refresh`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ refreshToken: getSession()?.refreshToken }) }).catch(() => null);
    if (res?.ok) saveSession(await res.json());
    else if (res?.status === 401) saveSession(null);
    return Boolean(res?.ok);
  })().finally(() => { refreshing = null; });
  return refreshing;
}

/** Sends one request to the API and turns every failure into a readable ApiError. */
export async function send(method: string, path: string, body?: unknown, retry = true): Promise<Response> {
  const token = getSession()?.accessToken;
  let res: Response;
  try {
    res = await fetch(API_URL + path, {
      method,
      headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError("Could not reach the server. Check your internet and try again.");
  }
  if (res.ok) return res;
  if (res.status === 401 && token && retry && !path.startsWith("/api/auth/") && (await refresh())) return send(method, path, body, false);
  const data = await res.json().catch(() => ({}));
  throw new ApiError(data.message || "Something went wrong. Please try again.", res.status, data.errors);
}
const json = async <T,>(method: string, path: string, body?: unknown): Promise<T> => (await send(method, path, body)).json();

export const api = {
  list: () => json<Task[]>("GET", "/api/tasks"),
  create: (task: TaskInput) => json<Task>("POST", "/api/tasks", task),
  update: (id: string, task: TaskInput) => json<Task>("PUT", `/api/tasks/${id}`, task),
  patch: (id: string, changes: TaskChanges) => json<Task>("PATCH", `/api/tasks/${id}`, changes),
  remove: (id: string) => json<{ message: string }>("DELETE", `/api/tasks/${id}`),
  draft: (text: string) => json<TaskInput>("POST", "/api/assistant/draft", { text }),
  steps: (title: string, description: string) => json<{ steps: string[] }>("POST", "/api/assistant/steps", { title, description }),
  plan: (minutes: number) => json<{ plan: PlanItem[] }>("POST", "/api/assistant/plan", { minutes }),
  login: (body: unknown) => json<Session>("POST", "/api/auth/login", body),
  signup: (body: unknown) => json<Session>("POST", "/api/auth/signup", body),
};

export const messageOf = (error: unknown) => (error instanceof Error ? error.message : "Something went wrong. Please try again.");
