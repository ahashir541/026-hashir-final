import type { Course, Task } from "@/lib/api";
import { dueText, isoDay } from "@/lib/dates";
import { duration } from "@/lib/progress";

const groups = [["Assignment", "Assignments"], ["Quiz", "Quizzes"], ["Paper", "Papers"], ["Project", "Projects"]] as const;

/** Every course in one place: what is waiting, by type, and how far along it is. */
export function CourseBoard({ courses, tasks }: { courses: Course[]; tasks: Task[] }) {
  const loose = tasks.filter((t) => !t.courseId);
  const rows = [...courses.map((c) => ({ id: c.id, name: c.name, color: c.color as string | undefined, tasks: tasks.filter((t) => t.courseId === c.id) })), ...(loose.length ? [{ id: "none", name: "No course", color: undefined, tasks: loose }] : [])];
  if (!rows.length) return null;
  return (
    <section aria-labelledby="board-title">
      <h2 id="board-title" className="text-3xl font-medium">Everything by course</h2>
      <ul className="mt-4 grid gap-4">
        {rows.map((row) => {
          const done = row.tasks.filter((t) => t.status === "Done").length, minutes = row.tasks.reduce((sum, t) => sum + t.focusMinutes, 0);
          return (
            <li key={row.id} className="course-row note p-4 sm:p-5" data-color={row.color}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-6">
                <h3 className="min-w-0 break-words text-xl font-bold">{row.name}</h3>
                <p className="text-muted">{done} of {row.tasks.length} done{minutes > 0 && `, ${duration(minutes)} of focus`}</p>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-line"><div className="h-full origin-left bg-brand" style={{ transform: `scaleX(${row.tasks.length ? done / row.tasks.length : 0})`, background: "var(--c, var(--brand))" }} /></div>
              <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {groups.map(([kind, label]) => {
                  const open = row.tasks.filter((t) => t.status === "Pending" && (t.kind === kind || (kind === "Assignment" && t.kind === "Other")));
                  return (
                    <div key={kind} className="min-w-0">
                      <dt className="font-semibold">{label} <span className="tabular-nums text-muted">{open.length}</span></dt>
                      <dd className="text-sm">
                        {open.slice(0, 3).map((t) => <p key={t.id} className="mt-1"><span className="block truncate" title={t.title}>{t.title}</span><span className={t.dueDate < isoDay() ? "font-bold text-accent" : "text-muted"}>{dueText(t.dueDate)}{t.kind === "Paper" && t.readiness !== null && `, ${t.readiness}% ready`}</span></p>)}
                        {open.length > 3 && <p className="mt-1 text-muted">and {open.length - 3} more</p>}
                        {!open.length && <p className="mt-1 text-muted">Nothing waiting</p>}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
