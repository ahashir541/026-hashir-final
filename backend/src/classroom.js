import { SyncError, dayIn, kindOf } from "./calendar.js";
import { config } from "./config.js";

async function askToken(values) {
  const res = await fetch(config.googleTokenUrl, { method: "POST", body: new URLSearchParams({ client_id: config.googleClientId, client_secret: config.googleClientSecret, ...values }), signal: AbortSignal.timeout(15_000) });
  if (res.ok) return res.json();
  if (res.status === 400 || res.status === 401) throw new SyncError("Google Classroom needs to be connected again.");
  throw new Error(`Google token service answered ${res.status}`);
}

/** Swaps the one-time code from Google's window for a token that lasts. */
export async function connect(code) {
  const answer = await askToken({ code, grant_type: "authorization_code", redirect_uri: "postmessage" });
  if (!answer.refresh_token) throw new SyncError("Google did not give lasting access. Connect again and allow everything it asks.");
  return answer.refresh_token;
}

/** Tells Google to end the access as well. If that fails, the token is still forgotten here. */
export const revoke = (token) => fetch(config.googleTokenUrl.replace(/token$/, "revoke"), { method: "POST", body: new URLSearchParams({ token }), signal: AbortSignal.timeout(8_000) }).catch(() => null);

/** Every page of one list. */
async function all(token, path, name) {
  const items = [];
  let page = "";
  do {
    const res = await fetch(`${config.classroomUrl}/v1/${path}&pageSize=100${page && `&pageToken=${encodeURIComponent(page)}`}`, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(20_000) });
    if (res.status === 403) throw new SyncError("Google Classroom refused. Your school may block outside apps, or a permission was not ticked.");
    if (!res.ok) throw new SyncError("Google Classroom did not answer. Try again in a minute.");
    const data = await res.json();
    items.push(...(data[name] ?? []));
    page = data.nextPageToken ?? "";
  } while (page && items.length < 500);
  return items;
}

/** The student's active courses with their published work. */
export async function readClassroom(refreshToken, zone) {
  const { access_token: token } = await askToken({ refresh_token: refreshToken, grant_type: "refresh_token" });
  const courses = await all(token, "courses?studentId=me&courseStates=ACTIVE", "courses");
  const lists = await Promise.all(courses.slice(0, 30).map(async (course) => {
    const [work, mine] = await Promise.all([all(token, `courses/${course.id}/courseWork?orderBy=dueDate%20desc`, "courseWork"), all(token, `courses/${course.id}/courseWork/-/studentSubmissions?userId=me`, "studentSubmissions")]);
    const state = new Map(mine.map((s) => [s.courseWorkId, s.state]));
    return work.map((w) => {
      const { year, month, day } = w.dueDate ?? {}, time = w.dueTime;
      // Google gives the deadline in UTC.
      const dueDate = !year ? null : dayIn(time ? zone : "UTC", new Date(Date.UTC(year, month - 1, day, time?.hours ?? 0, time?.minutes ?? 0)));
      const kind = kindOf(w.title);
      return { externalId: `classroom:${w.id}`, title: w.title, description: w.description ?? "", dueDate, kind: kind === "Assignment" && w.workType?.endsWith("QUESTION") ? "Quiz" : kind, link: w.alternateLink ?? "", course: course.name, courseKey: `classroom:${course.id}`, done: ["TURNED_IN", "RETURNED"].includes(state.get(w.id)) };
    });
  }));
  return { items: lists.flat(), courses: courses.map((c) => ({ key: `classroom:${c.id}`, name: c.name })) };
}
