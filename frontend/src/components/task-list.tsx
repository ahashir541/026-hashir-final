import { useState } from "react";
import type { Course, Status, Task } from "@/lib/api";
import { statuses } from "@/lib/config";
import { TaskCard } from "./task-card";

type Props = { tasks: Task[]; courses: Course[]; status: string; busyId: string; onMove: (task: Task, status: Status) => void; onEdit: (task: Task) => void; onDelete: (task: Task) => void; onSteps: (task: Task) => void; onGuide: (task: Task) => void };

/** Pending and Done side by side. A card can be dragged across or moved with its button. */
export function TaskList({ tasks, courses, status, busyId, onMove, onEdit, onDelete, onSteps, onGuide }: Props) {
  const [over, setOver] = useState("");
  const columns = statuses.filter((s) => !status || s === status);
  return (
    <div className={`grid items-start gap-5 ${columns.length > 1 ? "md:grid-cols-2" : ""}`}>
      {columns.map((column) => {
        const items = tasks.filter((t) => t.status === column);
        return (
          <section
            key={column}
            aria-label={`${column} tasks`}
            data-column={column}
            data-over={over === column}
            className="column rounded-2xl p-3"
            onDragOver={(e) => { e.preventDefault(); setOver(column); }}
            onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(""); }}
            onDrop={(e) => {
              e.preventDefault();
              setOver("");
              const task = tasks.find((t) => t.id === e.dataTransfer.getData("text/plain"));
              if (task && task.status !== column) onMove(task, column);
            }}
          >
            <h2 className="flex justify-between px-1 pb-3 text-2xl font-medium">{column} <span className="tabular-nums text-muted">{items.length}</span></h2>
            {items.length ? (
              <ul className={`grid gap-3 ${columns.length > 1 ? "" : "md:grid-cols-2"}`}>
                {items.map((t) => <TaskCard key={t.id} task={t} course={courses.find((c) => c.id === t.courseId)} busy={busyId === t.id} onToggle={() => onMove(t, column === "Done" ? "Pending" : "Done")} onEdit={() => onEdit(t)} onDelete={() => onDelete(t)} onSteps={() => onSteps(t)} onGuide={() => onGuide(t)} />)}
              </ul>
            ) : (
              <p className="px-1 py-6 text-muted">{column === "Done" ? "Finished tasks land here. Drag one across or press Mark done." : "Nothing pending here."}</p>
            )}
          </section>
        );
      })}
    </div>
  );
}
