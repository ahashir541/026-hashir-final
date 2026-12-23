import type { Course, Task } from "@/lib/api";
import { daysUntil, dueText } from "@/lib/dates";

const soon = (t: Task) => daysUntil(t.dueDate) <= 2, matters = (t: Task) => t.priority === "High" || t.kind === "Paper";
const boxes = [
  ["Do now", "Important, due within two days", (t: Task) => matters(t) && soon(t)],
  ["Schedule", "Important, not urgent yet", (t: Task) => matters(t) && !soon(t)],
  ["Finish quickly", "Urgent, less important", (t: Task) => !matters(t) && soon(t)],
  ["Later", "Neither urgent nor important", (t: Task) => !matters(t) && !soon(t)],
] as const;

/** The Eisenhower matrix: pending work sorted by importance and urgency. */
export function Matrix({ tasks, courses, onOpen }: { tasks: Task[]; courses: Course[]; onOpen: (task: Task) => void }) {
  const pending = tasks.filter((t) => t.status === "Pending");
  return (
    <section className="matrix grid gap-4 md:grid-cols-2" aria-label="Priority matrix">
      {boxes.map(([title, hint, test], i) => {
        const items = pending.filter(test);
        return (
          <div key={title} className={`min-h-52 rounded-2xl p-5 ${i ? "border border-line bg-surface" : "bg-hero"}`}>
            <h2 className="flex justify-between text-2xl font-medium">{title} <span className="tabular-nums">{items.length}</span></h2>
            <p className={i ? "text-muted" : ""}>{hint}</p>
            <ul className="mt-3 grid gap-2">
              {items.map((t) => { const course = courses.find((c) => c.id === t.courseId); return <li key={t.id}><button className="flex min-h-11 w-full items-center gap-3 rounded-xl border border-line bg-surface px-3 py-2 text-left hover:border-brand" onClick={() => onOpen(t)}>{course && <span className="notebook-dot" data-color={course.color} title={course.name} />}<span className="min-w-0 flex-1 break-words font-semibold">{t.title}</span><span className="shrink-0 text-sm text-muted">{dueText(t.dueDate)}</span></button></li>; })}
            </ul>
          </div>
        );
      })}
    </section>
  );
}
