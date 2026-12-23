import { Check, Pencil, RotateCcw, Trash2 } from "lucide-react";
import type { Task } from "@/lib/api";
import { dueText, isoDay } from "@/lib/dates";

type Props = { task: Task; busy: boolean; onToggle: () => void; onEdit: () => void; onDelete: () => void };

export function TaskCard({ task, busy, onToggle, onEdit, onDelete }: Props) {
  const done = task.status === "Done";
  const overdue = !done && task.dueDate < isoDay();
  return (
    <li className="task-card panel grid gap-3 p-4" draggable={!busy} aria-busy={busy} onDragStart={(e) => { e.dataTransfer.setData("text/plain", task.id); e.dataTransfer.effectAllowed = "move"; }}>
      <div className="min-w-0">
        <h3 className="break-words text-lg font-bold"><span className={`strike ${done ? "is-done text-muted" : ""}`}>{task.title}</span></h3>
        {task.description && <p className="mt-1 whitespace-pre-line break-words text-muted">{task.description}</p>}
      </div>
      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        <span className={overdue ? "font-bold text-accent" : "text-muted"}>{overdue && "Overdue. "}{dueText(task.dueDate)}</span>
        <span className="flex items-center gap-2 font-semibold"><PriorityBars level={task.priority} /> {task.priority} priority</span>
      </p>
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

function PriorityBars({ level }: { level: Task["priority"] }) {
  const filled = { Low: 1, Medium: 2, High: 3 }[level];
  return (
    <span className="flex h-4 items-end gap-0.5" aria-hidden>
      {[1, 2, 3].map((n) => <span key={n} className={`w-1.5 rounded-sm ${n <= filled ? (level === "High" ? "bg-accent" : "bg-brand") : "bg-line"}`} style={{ height: `${n * 33}%` }} />)}
    </span>
  );
}
