/** A date as YYYY-MM-DD in the visitor's own time zone. */
export const isoOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Today, or a number of days from today. */
export function isoDay(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return isoOf(d);
}

/** Whole days from today: 0 is today, negative is past. */
export const daysUntil = (date: string) => Math.round((Date.parse(date) - Date.parse(isoDay())) / 864e5);

export function dueText(dueDate: string) {
  if (dueDate === isoDay()) return "Due today";
  if (dueDate === isoDay(1)) return "Due tomorrow";
  if (dueDate === isoDay(-1)) return "Due yesterday";
  const date = new Date(`${dueDate}T00:00`);
  const year = date.getFullYear() === new Date().getFullYear() ? undefined : "numeric";
  return `Due ${date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year })}`;
}
