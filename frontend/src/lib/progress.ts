import type { Task } from "./api";
import { isoDay, isoOf } from "./dates";

/** Everything the progress view shows, worked out from the finished tasks. */
export function progressOf(tasks: Task[]) {
  const finished = tasks.filter((t) => t.status === "Done" && t.completedAt).map((t) => ({ ...t, day: isoOf(new Date(t.completedAt!)) }));
  const perDay = new Map<string, number>();
  for (const t of finished) perDay.set(t.day, (perDay.get(t.day) ?? 0) + 1);

  // The streak still counts today if nothing is finished yet today.
  let streak = 0;
  for (let back = perDay.has(isoDay()) ? 0 : 1; perDay.has(isoDay(-back)); back++) streak++;

  const onTime = finished.filter((t) => t.day <= t.dueDate).length;
  return {
    perDay,
    streak,
    week: Array.from({ length: 7 }, (_, i) => perDay.get(isoDay(-i)) ?? 0).reduce((a, b) => a + b, 0),
    onTimePercent: finished.length ? Math.round((onTime / finished.length) * 100) : null,
    focusMinutes: tasks.reduce((sum, t) => sum + t.focusMinutes, 0),
  };
}
export const duration = (minutes: number) => (minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h${minutes % 60 ? ` ${minutes % 60} min` : ""}`);
