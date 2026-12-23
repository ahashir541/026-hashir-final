import type { Goal, Plan } from "./api";
import { isoDay, isoOf } from "./dates";

const at = (day: string) => new Date(`${day}T00:00`);
export const addDays = (day: string, n: number) => { const d = at(day); d.setDate(d.getDate() + n); return isoOf(d); };
export const dayNumber = (plan: Plan, day: string) => Math.round((Date.parse(day) - Date.parse(plan.startDate)) / 864e5) + 1;

/** The days a target is counted over: that day, that week from Monday, that month, or the whole plan. */
export function rangeOf(goal: Goal, plan: Plan, day: string): [string, string] {
  if (goal.period === "Daily") return [day, day];
  if (goal.period === "Weekly") { const monday = addDays(day, -((at(day).getDay() + 6) % 7)); return [monday, addDays(monday, 6)]; }
  if (goal.period === "Monthly") return [`${day.slice(0, 8)}01`, `${day.slice(0, 8)}31`];
  return [plan.startDate, plan.endDate];
}
export const amountOn = (plan: Plan, item: string, day: string) => plan.progress.find((r) => r.item === item && r.day === day)?.amount ?? 0;
export function amountIn(plan: Plan, goal: Goal, day: string) {
  const [from, to] = rangeOf(goal, plan, day);
  return plan.progress.filter((r) => r.item === goal.id && r.day >= from && r.day <= to).reduce((sum, r) => sum + r.amount, 0);
}

/** How much of one day's timings and daily targets were done, from 0 to 1. */
export function dayShare(plan: Plan, day: string) {
  const daily = plan.goals.filter((g) => g.period === "Daily"), parts = [...plan.blocks.map((b) => Math.min(1, amountOn(plan, b.id, day))), ...daily.map((g) => Math.min(1, amountOn(plan, g.id, day) / g.amount))];
  return parts.length ? parts.reduce((a, b) => a + b, 0) / parts.length : 0;
}

/** Achievements come only from saved progress. A good day is one with at least 70% done. */
export function achievementsOf(plan: Plan) {
  const today = isoDay(), last = today < plan.endDate ? today : plan.endDate, days: number[] = [];
  for (let d = plan.startDate; d <= last; d = addDays(d, 1)) days.push(dayShare(plan, d));
  let best = 0, run = 0;
  for (const share of days) { run = share >= 0.7 ? run + 1 : 0; best = Math.max(best, run); }
  const good = days.filter((s) => s >= 0.7).length, length = dayNumber(plan, plan.endDate);
  const met = plan.goals.some((g) => plan.progress.some((r) => r.item === g.id && amountIn(plan, g, r.day) >= g.amount));
  const whole = plan.goals.filter((g) => g.period === "Whole plan");
  return [
    ["First step", "Record anything once", plan.progress.some((r) => r.amount > 0)],
    ["A full day", "Finish everything planned for one day", days.some((s) => s >= 0.999)],
    ["Target hit", "Reach any target", met],
    ["Three in a row", "Three good days one after another", best >= 3],
    ["A strong week", "Seven good days one after another", best >= 7],
    ["Half way", "Good days on half of the plan", good >= length / 2],
    ["Mission complete", "Reach every target of the whole plan", whole.length > 0 && whole.every((g) => amountIn(plan, g, plan.endDate) >= g.amount)],
  ] as const;
}
