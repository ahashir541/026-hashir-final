import type { Course } from "@/lib/api";
import { weekdays } from "@/lib/config";

/** The week's classes from every course. */
export function Timetable({ courses }: { courses: Course[] }) {
  const classes = courses.flatMap((c) => c.meetings.map((m) => ({ ...m, course: c }))).sort((a, b) => a.start.localeCompare(b.start));
  const today = ((new Date().getDay() + 6) % 7) + 1;
  const days = weekdays.map((name, i) => ({ name, day: i + 1 })).filter(({ day }) => day <= 5 || classes.some((m) => m.day === day));
  return (
    <section className="timetable" aria-labelledby="timetable-title">
      <h2 id="timetable-title" className="text-3xl font-medium">Timetable</h2>
      {classes.length ? (
        <div className="panel mt-4 overflow-x-auto" tabIndex={0} role="group" aria-label="Classes by day, scroll sideways for more">
          <div className="grid min-w-[44rem]" style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}>
            {days.map(({ name, day }) => (
              <div key={day} className={`min-h-40 border-line p-3 not-first:border-l ${day === today ? "bg-brand-soft" : ""}`}>
                <h3 className="font-bold">{name}{day === today && <span className="font-normal text-muted">, today</span>}</h3>
                <ul className="mt-2 grid gap-2">{classes.filter((m) => m.day === day).map((m, i) => <li key={i} data-color={m.course.color} className="rounded-lg p-2 text-sm" style={{ background: "var(--tint)" }}><span className="block tabular-nums">{m.start} to {m.end}</span><span className="block break-words font-bold">{m.course.name}</span>{m.room}</li>)}</ul>
              </div>
            ))}
          </div>
        </div>
      ) : <p className="mt-2 text-muted">Edit a course to add its class times.</p>}
    </section>
  );
}
