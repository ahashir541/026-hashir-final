import type { Task } from "@/lib/api";
import { isoDay } from "@/lib/dates";

/** Pending work for the next seven days. Choosing a day shows only that day. */
export function WeekStrip({ tasks, day, onDay }: { tasks: Task[]; day: string; onDay: (day: string) => void }) {
  return (
    <div className="grid grid-cols-7 gap-1.5 sm:gap-3" role="group" aria-label="Pending tasks by day">
      {Array.from({ length: 7 }, (_, i) => {
        const date = isoDay(i), when = new Date(`${date}T00:00`);
        const count = tasks.filter((t) => t.status === "Pending" && t.dueDate === date).length;
        const chosen = day === date;
        return (
          <button key={date} aria-pressed={chosen} onClick={() => onDay(chosen ? "" : date)} aria-label={`${when.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}, ${count} pending`} className={`day grid min-h-20 min-w-0 content-between justify-items-start rounded-xl border p-2 text-left sm:p-3 ${chosen ? "border-brand bg-brand text-brand-ink" : "border-line bg-surface"}`}>
            <span className={`text-xs sm:text-sm ${chosen ? "" : "text-muted"}`}>{i === 0 ? "Today" : when.toLocaleDateString("en-GB", { weekday: "short" })}</span>
            <span className={`font-display text-2xl font-extrabold tabular-nums ${count || chosen ? "" : "text-muted"}`}>{count}</span>
          </button>
        );
      })}
    </div>
  );
}
