import { Check, ExternalLink, Lightbulb, ListTree, Pencil, RotateCcw, Timer, Trash2 } from "lucide-react";
import Link from "next/link";
import type { Course, Task } from "@/lib/api";
import { dueText, isoDay } from "@/lib/dates";
import { duration } from "@/lib/progress";
import { PriorityBars } from "./priority-bars";

type Props = { task: Task; course?: Course; busy: boolean; onToggle: () => void; onEdit: () => void; onDelete: () => void; onSteps: () => void; onGuide: () => void };

export function TaskCard({ task, course, busy, onToggle, onEdit, onDelete, onSteps, onGuide }: Props) {
  const done = task.status === "Done";
  const overdue = !done && task.dueDate < isoDay();
  const finished = task.steps.filter((s) => s.done).length;
  return (
    <li className="task-card note grid gap-3 p-4" data-color={course?.color} data-task={task.id} draggable={!busy} aria-busy={busy} onDragStart={(e) => { e.dataTransfer.setData("text/plain", task.id); e.dataTransfer.effectAllowed = "move"; }}>
      {(course || task.kind !== "Assignment") && <p className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-sm font-semibold">{course && <span className="flex min-w-0 items-center gap-2"><span className="notebook-dot" data-color={course.color} aria-hidden /><span className="truncate">{course.name}</span></span>}{task.kind !== "Assignment" && <span className="text-muted">{task.kind}</span>}</p>}
      <div className="min-w-0">
        <h3 className="break-words text-xl font-bold"><span className={`strike ${done ? "is-done text-muted" : ""}`}>{task.title}</span></h3>
        {task.description && <p className="mt-1 whitespace-pre-line break-words text-muted">{task.description}</p>}
      </div>
      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        <span className="font-semibold">{task.status}</span>
        <span className={overdue ? "font-bold text-accent" : "text-muted"}>{overdue && "Overdue. "}{dueText(task.dueDate)}</span>
        <span className="flex items-center gap-2 font-semibold"><PriorityBars level={task.priority} /> {task.priority} priority</span>
        {task.repeats !== "Never" && <span className="text-muted">Repeats {task.repeats.toLowerCase()}</span>}
      </p>
      <div className="flex flex-wrap items-center gap-x-5 text-sm font-semibold">
        <button className="link-btn flex min-h-11 items-center gap-2" disabled={busy} onClick={onSteps}><ListTree size={18} aria-hidden /> {task.steps.length ? `${finished} of ${task.steps.length} steps` : "Add steps"}</button>
        {!done && <Link href={`/focus?task=${task.id}`} draggable={false} className="link-btn flex min-h-11 items-center gap-2"><Timer size={18} aria-hidden /> {task.focusMinutes ? `Focus, ${duration(task.focusMinutes)} so far` : "Focus"}</Link>}
        {!done && <button className="link-btn flex min-h-11 items-center gap-2" disabled={busy} onClick={onGuide}><Lightbulb size={18} aria-hidden /> How do I do this?</button>}
        {task.link && <a href={task.link} target="_blank" rel="noreferrer" draggable={false} className="link-btn flex min-h-11 items-center gap-2"><ExternalLink size={18} aria-hidden /> Open original</a>}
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
