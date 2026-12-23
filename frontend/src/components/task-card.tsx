import { Check, ListTree, Pencil, RotateCcw, Timer, Trash2 } from "lucide-react";
import Link from "next/link";
import type { Task } from "@/lib/api";
import { dueText, isoDay } from "@/lib/dates";
import { duration } from "@/lib/progress";
import { PriorityBars } from "./priority-bars";

type Props = { task: Task; busy: boolean; onToggle: () => void; onEdit: () => void; onDelete: () => void; onSteps: () => void };

export function TaskCard({ task, busy, onToggle, onEdit, onDelete, onSteps }: Props) {
  const done = task.status === "Done";
  const overdue = !done && task.dueDate < isoDay();
  const finished = task.steps.filter((s) => s.done).length;
  return (
    <li className="task-card panel grid gap-3 p-4" data-task={task.id} draggable={!busy} aria-busy={busy} onDragStart={(e) => { e.dataTransfer.setData("text/plain", task.id); e.dataTransfer.effectAllowed = "move"; }}>
      <div className="min-w-0">
        <h3 className="break-words text-xl font-bold"><span className={`strike ${done ? "is-done text-muted" : ""}`}>{task.title}</span></h3>
        {task.description && <p className="mt-1 whitespace-pre-line break-words text-muted">{task.description}</p>}
      </div>
      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        <span className={overdue ? "font-bold text-accent" : "text-muted"}>{overdue && "Overdue. "}{dueText(task.dueDate)}</span>
        <span className="flex items-center gap-2 font-semibold"><PriorityBars level={task.priority} /> {task.priority} priority</span>
      </p>
      <div className="flex flex-wrap items-center gap-x-5 text-sm font-semibold">
        <button className="link-btn flex min-h-11 items-center gap-2" disabled={busy} onClick={onSteps}><ListTree size={18} aria-hidden /> {task.steps.length ? `${finished} of ${task.steps.length} steps` : "Add steps"}</button>
        {!done && <Link href={`/focus?task=${task.id}`} draggable={false} className="link-btn flex min-h-11 items-center gap-2"><Timer size={18} aria-hidden /> {task.focusMinutes ? `Focus, ${duration(task.focusMinutes)} so far` : "Focus"}</Link>}
      </div>
      <div className="flex items-center gap-1">
        <button className={`btn mr-auto ${done ? "btn-quiet" : ""}`} disabled={busy} onClick={onToggle}>
          {done ? <RotateCcw size={18} aria-hidden /> : <Check size={18} aria-hidden />} {done ? "Mark pending" : "Mark done"}
        </button>
        <button className="icon-btn grid size-11 place-items-center rounded-lg" disabled={busy} aria-label={`Edit ${task.title}`} onClick={onEdit}><Pencil size={18} /></button>
        <button className="icon-btn grid size-11 place-items-center rounded-lg text-danger" disabled={busy} aria-label={`Delete ${task.title}`} onClick={onDelete}><Trash2 size={18} /></button>
      </div>
    </li>
  );
}
