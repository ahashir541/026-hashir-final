import { useSyncExternalStore } from "react";
import type { colors, kinds, periods, priorities, repeats, statuses } from "./config";

// The frontend talks only to the Express API. It never connects to the database.
export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000").replace(/\/$/, "");

export type Status = (typeof statuses)[number];
export type TaskInput = { title: string; description: string; priority: (typeof priorities)[number]; dueDate: string; status?: Status; kind: (typeof kinds)[number]; courseId: string | null; repeats: (typeof repeats)[number] };
export type Step = { text: string; done: boolean };
export type Task = Required<TaskInput> & { id: string; steps: Step[]; focusMinutes: number; score: number | null; weight: number | null; readiness: number | null; readinessAt: string | null; source: "classroom" | "calendar" | null; link: string; completedAt: string | null; createdAt: string; updatedAt: string };
export type TaskChanges = Partial<Pick<Task, "status" | "dueDate" | "steps" | "focusMinutes" | "score" | "weight"> & { readiness: number }>;
export type Meeting = { day: number; start: string; end: string; room: string };
export type CourseInput = { name: string; code: string; teacher: string; color: (typeof colors)[number]; meetings: Meeting[] };
export type CourseChanges = { target?: number | null; attended?: number; missed?: number };
export type Course = CourseInput & { id: string; target: number | null; attended: number; missed: number };
export type ProfileInput = { university: string; program: string; semester: string };
export type Profile = ProfileInput & { calendar: boolean; classroom: boolean; syncedAt: string | null; googleClientId: string };
export type SyncResult = { added: number; updated: number; undated: number; problems: string[]; profile: Profile };
export type PlanItem = { id: string; minutes: number; reason: string };
export type Guide = { goal: string; steps: { title: string; how: string }[]; mistakes: string[] };
export type Block = { id: string; start: string; end: string; text: string };
export type Goal = { id: string; text: string; period: (typeof periods)[number]; amount: number; unit: string; how: string; contact: string };
export type PlanInput = { name: string; startDate: string; endDate: string; blocks: Block[]; goals: Goal[] };
export type ProgressRow = { item: string; day: string; amount: number };
export type Plan = PlanInput & { id: string; progress: ProgressRow[] };
/** What the assistant understood. The app does it through the normal endpoints. */
export type AiAction = { do: "add"; task: TaskInput } | { do: "change"; id: string; changes: Partial<TaskInput> } | { do: "delete"; id: string } | { do: "open"; page: string };
export type Hint = { priority: (typeof priorities)[number]; reason: string };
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
      headers: { "X-Timezone": Intl.DateTimeFormat().resolvedOptions().timeZone, ...(body ? { "Content-Type": "application/json" } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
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
  patch: (id: string, changes: TaskChanges | Partial<TaskInput>) => json<Task>("PATCH", `/api/tasks/${id}`, changes),
  remove: (id: string) => json<{ message: string }>("DELETE", `/api/tasks/${id}`),
  command: (text: string) => json<{ actions: AiAction[]; reply: string }>("POST", "/api/assistant/command", { text }),
  priority: (task: Pick<TaskInput, "title" | "description" | "kind" | "dueDate">) => json<Hint>("POST", "/api/assistant/priority", task),
  draft: (text: string) => json<TaskInput>("POST", "/api/assistant/draft", { text }),
  steps: (title: string, description: string) => json<{ steps: string[] }>("POST", "/api/assistant/steps", { title, description }),
  guide: (task: Pick<Task, "title" | "description" | "kind">) => json<Guide>("POST", "/api/assistant/guide", { title: task.title, description: task.description, kind: task.kind }),
  how: (task: Pick<Task, "title" | "description" | "kind">, step: string) => json<{ how: string[] }>("POST", "/api/assistant/guide", { title: task.title, description: task.description, kind: task.kind, step }),
  plan: (minutes: number) => json<{ plan: PlanItem[] }>("POST", "/api/assistant/plan", { minutes }),
  courses: () => json<Course[]>("GET", "/api/courses"),
  addCourse: (course: CourseInput) => json<Course>("POST", "/api/courses", course),
  saveCourse: (id: string, course: CourseInput) => json<Course>("PUT", `/api/courses/${id}`, course),
  patchCourse: (id: string, changes: CourseChanges) => json<Course>("PATCH", `/api/courses/${id}`, changes),
  removeCourse: (id: string) => json<{ message: string }>("DELETE", `/api/courses/${id}`),
  plans: () => json<Plan[]>("GET", "/api/plans"),
  addPlan: (plan: PlanInput) => json<Plan>("POST", "/api/plans", plan),
  savePlan: (id: string, plan: PlanInput) => json<Plan>("PUT", `/api/plans/${id}`, plan),
  removePlan: (id: string) => json<{ message: string }>("DELETE", `/api/plans/${id}`),
  progress: (id: string, row: ProgressRow) => json<ProgressRow>("PUT", `/api/plans/${id}/progress`, row),
  routine: (body: unknown) => json<{ blocks: Omit<Block, "id">[]; goals: Omit<Goal, "id" | "contact">[] }>("POST", "/api/assistant/routine", body),
  profile: () => json<Profile>("GET", "/api/profile"),
  saveProfile: (profile: ProfileInput) => json<Profile>("PUT", "/api/profile", profile),
  sync: () => json<SyncResult>("POST", "/api/sync"),
  connect: (source: "calendar" | "classroom", body: unknown) => json<SyncResult>("PUT", `/api/sync/${source}`, body),
  disconnect: (source: "calendar" | "classroom") => json<Profile>("DELETE", `/api/sync/${source}`),
  login: (body: unknown) => json<Session>("POST", "/api/auth/login", body),
  signup: (body: unknown) => json<Session>("POST", "/api/auth/signup", body),
};

export const messageOf = (error: unknown) => (error instanceof Error ? error.message : "Something went wrong. Please try again.");
