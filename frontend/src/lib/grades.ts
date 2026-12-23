import type { Course, Task } from "./api";

/** Marks of one course. Work without a weight counts equally with the other work that has none, only when nothing has a weight. */
export function gradesOf(course: Course, tasks: Task[]) {
  const work = tasks.filter((t) => t.courseId === course.id), marked = work.filter((t) => t.score !== null);
  const weighted = marked.filter((t) => t.weight), total = weighted.reduce((sum, t) => sum + t.weight!, 0);
  const average = weighted.length ? weighted.reduce((sum, t) => sum + t.score! * t.weight!, 0) / total : marked.length ? marked.reduce((sum, t) => sum + t.score!, 0) / marked.length : null;
  // The average needed on the rest of the course, out of 100% in total.
  const left = 100 - total;
  const needed = course.target !== null && weighted.length && left > 0 ? (course.target - (average! * total) / 100) / (left / 100) : null;
  return { work, average, total, left, needed };
}
