"use client";

import { Bell, CalendarPlus } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { api, type Task } from "@/lib/api";
import { daysUntil, dueText } from "@/lib/dates";

/** Overdue, due today or tomorrow, and papers and projects from three days before. */
const needsReminder = (t: Task) => t.status === "Pending" && daysUntil(t.dueDate) <= (t.kind === "Paper" || t.kind === "Project" ? 3 : 1);

/** One browser notification for each task and day, only if the student switched them on. */
async function notify(tasks: Task[]) {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  const worker = await navigator.serviceWorker?.getRegistration().catch(() => undefined);
  let told: Record<string, string> = {};
  try { told = JSON.parse(localStorage.getItem("reminded") ?? "{}"); } catch {}
  const next: Record<string, string> = {};
  for (const t of tasks) {
    const stage = daysUntil(t.dueDate) < 0 ? "late" : t.dueDate + daysUntil(t.dueDate);
    if (told[t.id] !== stage && Object.keys(next).filter((id) => told[id] !== next[id]).length < 3) {
      const options = { body: `${dueText(t.dueDate)}.`, tag: t.id, icon: "/icon-192.png" };
      // Phones only show notifications that come through the service worker.
      try {
        if (worker) worker.showNotification(t.title, options); else new Notification(t.title, options);
      } catch { return; }
      next[t.id] = stage;
    } else if (told[t.id]) next[t.id] = told[t.id];
  }
  localStorage.setItem("reminded", JSON.stringify(next));
}

/** A calendar file with an alarm the evening before, so the phone reminds even when this site is closed. */
function calendarFile(tasks: Task[]) {
  const text = (s: string) => s.replace(/[\\,;]/g, "\\$&").replace(/\r?\n/g, "\\n"), stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, "");
  const events = tasks.map((t) => {
    const day = t.dueDate.replaceAll("-", "");
    return ["BEGIN:VEVENT", `UID:${t.id}@student-task-tracker`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${day}`, `SUMMARY:${text(`${t.title} is due`)}`, "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${text(t.title)}`, "TRIGGER:-PT6H", "END:VALARM", "END:VEVENT"].join("\r\n");
  });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Student Task Tracker//EN", ...events, "END:VCALENDAR", ""].join("\r\n")], { type: "text/calendar" }));
  link.download = "deadlines.ics";
  link.click();
  URL.revokeObjectURL(link.href);
}

export function Reminders() {
  const menu = useRef<HTMLDetailsElement>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [permission, setPermission] = useState("");

  useEffect(() => {
    let stopped = false;
    const load = () => { if (document.visibilityState === "visible" || ("Notification" in window && Notification.permission === "granted")) api.list().then((list) => { if (!stopped) setTasks(list); }, () => {}); };
    const changed = (e: Event) => setTasks((e as CustomEvent<Task[]>).detail);
    load();
    const timer = setInterval(load, 5 * 60_000);
    window.addEventListener("tasks", changed);
    return () => { stopped = true; clearInterval(timer); window.removeEventListener("tasks", changed); };
  }, []);

  const due = tasks.filter(needsReminder), pending = tasks.filter((t) => t.status === "Pending" && daysUntil(t.dueDate) >= 0);
  useEffect(() => { notify(tasks.filter(needsReminder)); }, [tasks, permission]);

  return (
    <details ref={menu} className="relative" onToggle={() => setPermission("Notification" in window ? Notification.permission : "none")} onBlur={(e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) menu.current!.open = false; }} onKeyDown={(e) => { if (e.key === "Escape") { menu.current!.open = false; menu.current!.querySelector("summary")!.focus(); } }}>
      <summary className="icon-btn relative grid size-11 cursor-pointer list-none place-items-center rounded-full [&::-webkit-details-marker]:hidden" aria-label={`Reminders, ${due.length}`} title="Reminders">
        <Bell size={20} aria-hidden />
        {due.length > 0 && <span className="absolute right-0.5 top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-danger px-1 text-xs font-bold tabular-nums text-white" aria-hidden>{due.length}</span>}
      </summary>
      <div className="reminders panel fixed inset-x-3 top-20 z-30 grid max-h-[70dvh] gap-3 overflow-y-auto p-4 shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-3 sm:w-96">
        <p className="font-display text-2xl font-medium">Reminders</p>
        {due.length ? (
          <ul className="divide-y divide-line">
            {due.slice(0, 8).map((t) => <li key={t.id}><Link href={t.kind === "Paper" ? "/papers" : `/focus?task=${t.id}`} className="row block rounded-lg px-2 py-2" onClick={() => { menu.current!.open = false; }}><span className="block break-words font-semibold">{t.title}</span><span className={daysUntil(t.dueDate) < 0 ? "font-bold text-accent" : "text-muted"}>{daysUntil(t.dueDate) < 0 && "Overdue. "}{dueText(t.dueDate)}</span></Link></li>)}
          </ul>
        ) : <p className="text-muted">Nothing is due soon.</p>}
        {due.length > 8 && <p className="text-muted">and {due.length - 8} more</p>}
        {permission === "default" && <button className="btn" onClick={async () => setPermission(await Notification.requestPermission())}><Bell size={18} aria-hidden /> Notify me in this browser</button>}
        {permission === "granted" && <p className="text-sm text-muted">Notifications are on. They arrive while this app is open.</p>}
        {permission === "denied" && <p className="text-sm text-muted">Notifications are blocked in your browser’s settings for this site.</p>}
        {pending.length > 0 && <button className="btn btn-quiet" onClick={() => calendarFile(pending)}><CalendarPlus size={18} aria-hidden /> Add deadlines to my calendar</button>}
        {pending.length > 0 && <p className="text-sm text-muted">Opens in your phone or computer calendar, with an alarm at 6 pm the day before.</p>}
      </div>
    </details>
  );
}
