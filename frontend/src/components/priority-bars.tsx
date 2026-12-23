import type { Task } from "@/lib/api";

export const weight = { Low: 1, Medium: 2, High: 3 } as const;

export function PriorityBars({ level }: { level: Task["priority"] }) {
  return (
    <span className="flex h-4 shrink-0 items-end gap-0.5" aria-hidden>
      {[1, 2, 3].map((n) => <span key={n} className={`w-1.5 rounded-sm ${n <= weight[level] ? (level === "High" ? "bg-accent" : "bg-brand") : "bg-line"}`} style={{ height: `${n * 33}%` }} />)}
    </span>
  );
}
