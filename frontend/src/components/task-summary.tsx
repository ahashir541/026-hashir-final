import { Flame, Plus, Timer } from "lucide-react";
import Link from "next/link";
import type { Task } from "@/lib/api";
import { dueText, isoDay } from "@/lib/dates";
import { usePrefs } from "@/lib/prefs";
import { progressOf } from "@/lib/progress";
import { InkCanvas } from "./ink-canvas";
import { DeskCover } from "./desk-cover";
import { weight } from "./priority-bars";

export function TaskSummary({ tasks, onAdd }: { tasks: Task[]; onAdd: () => void }) {
  const { hide } = usePrefs();
  const pending = tasks.filter((t) => t.status === "Pending");
  const overdue = pending.filter((t) => t.dueDate < isoDay()).length;
  const done = tasks.length - pending.length;
  const { streak } = progressOf(tasks);
  const next = [...pending].sort((a, b) => a.dueDate.localeCompare(b.dueDate) || weight[b.priority] - weight[a.priority])[0];
  return (
    <section className="hero rounded-3xl" aria-label="Summary">
      {!hide.includes("cover") && <DeskCover small />}
      <InkCanvas />
      <div className="relative grid gap-5 px-6 py-5 sm:px-8 md:grid-cols-[3fr_2fr] md:items-end">
        <div>
          <h1 className="text-4xl font-medium leading-none sm:text-5xl" aria-live="polite">
            <span className="pending-count tabular-nums text-pop">{pending.length}</span> pending {pending.length === 1 ? "task" : "tasks"}
          </h1>
          <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-hero-ink/20" role="progressbar" aria-label="Tasks done" aria-valuemin={0} aria-valuemax={tasks.length} aria-valuenow={done}>
            <div className="h-full origin-left rounded-full bg-pop transition-transform duration-500" style={{ transform: `scaleX(${tasks.length ? done / tasks.length : 0})` }} />
          </div>
          <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1"><span>{done} of {tasks.length} done</span>{overdue > 0 && <strong>{overdue} overdue</strong>}{streak > 0 && <span className="flex items-center gap-1"><Flame size={18} aria-hidden /> {streak}-day streak</span>}</p>
        </div>
        <div className="grid justify-items-start gap-3 md:justify-items-end md:text-right">
          {next && <div className="min-w-0 max-w-full rounded-xl bg-surface/85 px-4 py-2 leading-snug"><p>Do this next</p><p className="break-words font-display text-lg font-bold">{next.title}</p><p>{dueText(next.dueDate)}</p></div>}
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-hero" onClick={onAdd}><Plus size={18} aria-hidden /> Add task</button>
            {next && <Link href={`/focus?task=${next.id}`} className="btn btn-hero-quiet"><Timer size={18} aria-hidden /> Focus on it</Link>}
          </div>
        </div>
      </div>
    </section>
  );
}
