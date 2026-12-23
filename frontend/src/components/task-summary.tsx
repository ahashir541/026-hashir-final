import { Plus } from "lucide-react";
import type { Task } from "@/lib/api";
import { isoDay } from "@/lib/dates";

export function TaskSummary({ tasks, onAdd }: { tasks: Task[]; onAdd: () => void }) {
  const pending = tasks.filter((t) => t.status === "Pending");
  const overdue = pending.filter((t) => t.dueDate < isoDay()).length;
  const done = tasks.length - pending.length;
  return (
    <section className="rounded-2xl bg-hero px-6 py-7 text-hero-ink sm:px-8" aria-label="Summary">
      <div className="flex flex-wrap items-center justify-between gap-5">
        <h1 className="text-4xl font-extrabold sm:text-5xl" aria-live="polite">
          <span className="pending-count tabular-nums text-pop">{pending.length}</span> pending {pending.length === 1 ? "task" : "tasks"}
        </h1>
        <button className="btn btn-hero" onClick={onAdd}><Plus size={18} aria-hidden /> Add task</button>
      </div>
      <div className="mt-6 h-2.5 overflow-hidden rounded-full bg-hero-ink/20" role="progressbar" aria-label="Tasks done" aria-valuemin={0} aria-valuemax={tasks.length} aria-valuenow={done}>
        <div className="h-full origin-left rounded-full bg-pop transition-transform duration-500" style={{ transform: `scaleX(${tasks.length ? done / tasks.length : 0})` }} />
      </div>
      <p className="mt-3">{done} of {tasks.length} done{overdue > 0 && <strong>, {overdue} overdue</strong>}</p>
    </section>
  );
}
