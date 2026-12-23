"use client";

import { useEffect, useRef, useState } from "react";
import { WandSparkles } from "lucide-react";
import { api, ApiError, messageOf, type Course, type Hint, type Status, type TaskInput } from "@/lib/api";
import { kinds, priorities, repeats, statuses } from "@/lib/config";

type Props = { heading: string; start: TaskInput; courses: Course[]; onSave: (task: TaskInput) => Promise<void>; onClose: () => void };
type Errors = Partial<Record<keyof TaskInput, string>>;

function validate(task: TaskInput) {
  const errors: Errors = {};
  if (!task.title) errors.title = "Write a title";
  else if (task.title.length > 120) errors.title = "Keep the title under 120 characters";
  if (task.description.length > 1000) errors.description = "Keep the description under 1000 characters";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(task.dueDate)) errors.dueDate = "Choose a real due date";
  return errors;
}

export function TaskForm({ heading, start, courses, onSave, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const [priority, setPriority] = useState(start.priority);
  const [hint, setHint] = useState<Hint | "asking" | null>(null);
  const asked = useRef(start.title + start.dueDate);

  /** Suggests a priority once the title and the day are known. It never changes the student's choice by itself. */
  async function suggest(form: HTMLFormElement | null) {
    const read = (name: string) => String(new FormData(form!).get(name) ?? "").trim();
    const task = { title: read("title"), description: read("description"), kind: read("kind") as TaskInput["kind"], dueDate: read("dueDate") }, key = task.title + task.dueDate;
    if (!task.title || Number(task.dueDate.slice(0, 4)) < 2000 || asked.current === key) return;
    asked.current = key;
    setHint("asking");
    const answer = await api.priority(task).catch(() => null); // the form works without the suggestion
    if (asked.current === key) setHint(answer);
  }
  useEffect(() => { dialog.current?.showModal(); }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget, data = new FormData(form), read = (name: string) => String(data.get(name) ?? "").trim();
    const task: TaskInput = { title: read("title"), description: read("description"), priority: read("priority") as TaskInput["priority"], dueDate: read("dueDate"), status: read("status") as Status, kind: read("kind") as TaskInput["kind"], courseId: read("courseId") || null, repeats: read("repeats") as TaskInput["repeats"] };
    const found = validate(task);
    setErrors(found);
    setProblem("");
    const first = Object.keys(found)[0];
    if (first) return (form.elements.namedItem(first) as HTMLElement).focus();
    setBusy(true);
    try {
      await onSave(task);
    } catch (e) {
      if (e instanceof ApiError) setErrors(e.errors);
      setProblem(messageOf(e));
      setBusy(false);
    }
  }
  const mark = (name: keyof TaskInput) => ({ name, id: `task-${name}`, "aria-invalid": Boolean(errors[name]), "aria-describedby": errors[name] ? `${name}-error` : undefined });
  const note = (name: keyof TaskInput) => errors[name] && <p id={`${name}-error`} className="field-error text-sm font-semibold text-danger">{errors[name]}</p>;

  return (
    <dialog ref={dialog} onClose={onClose} className="panel m-auto w-[min(92vw,32rem)] p-6 backdrop:bg-black/50" aria-labelledby="form-title">
      <form onSubmit={submit} noValidate className="grid gap-4">
        <h2 id="form-title" className="text-2xl font-medium">{heading}</h2>
        <div className="grid gap-1"><label htmlFor="task-title" className="font-semibold">Title</label><input {...mark("title")} className="field" dir="auto" autoFocus defaultValue={start.title} onBlur={(e) => suggest(e.target.form)} />{note("title")}</div>
        <div className="grid gap-1"><label htmlFor="task-description" className="font-semibold">Description (optional)</label><textarea {...mark("description")} className="field" dir="auto" rows={3} defaultValue={start.description} />{note("description")}</div>
        <div className="grid gap-4 sm:grid-cols-[1fr_1.3fr_1fr]">
          <div className="grid min-w-0 content-start gap-1"><label htmlFor="task-kind" className="font-semibold">Type</label><select {...mark("kind")} className="field" defaultValue={start.kind}>{kinds.map((k) => <option key={k} value={k}>{k === "Paper" ? "Paper (exam)" : k}</option>)}</select></div>
          <div className="grid min-w-0 content-start gap-1"><label htmlFor="task-courseId" className="font-semibold">Course</label><select {...mark("courseId")} className="field" defaultValue={start.courseId ?? ""}><option value="">No course</option>{courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>{note("courseId")}</div>
          <div className="grid min-w-0 content-start gap-1"><label htmlFor="task-repeats" className="font-semibold">Repeats</label><select {...mark("repeats")} className="field" defaultValue={start.repeats}>{repeats.map((r) => <option key={r}>{r}</option>)}</select></div>
        </div>
        <div className="grid gap-4 sm:grid-cols-[1.3fr_1fr_1fr]">
          <div className="grid min-w-0 content-start gap-1"><label htmlFor="task-dueDate" className="font-semibold">Due date</label><input {...mark("dueDate")} type="date" className="field" defaultValue={start.dueDate} onBlur={(e) => suggest(e.target.form)} />{note("dueDate")}</div>
          <div className="grid min-w-0 content-start gap-1"><label htmlFor="task-priority" className="font-semibold">Priority</label><select {...mark("priority")} className="field" value={priority} onChange={(e) => setPriority(e.target.value as TaskInput["priority"])}>{priorities.map((p) => <option key={p}>{p}</option>)}</select></div>
          <div className="grid min-w-0 content-start gap-1"><label htmlFor="task-status" className="font-semibold">Status</label><select {...mark("status")} className="field" defaultValue={start.status ?? "Pending"}>{statuses.map((s) => <option key={s}>{s}</option>)}</select></div>
        </div>
        {/* Always shown with a fixed height, so that the Save button never moves while it is being pressed. */}
        <div role="status" className="priority-hint flex min-h-20 flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-brand-soft px-4 py-2">
          <WandSparkles size={18} className="shrink-0 text-brand" aria-hidden />
          {!hint ? <p>AI suggests a priority from the title and due date.</p> : hint === "asking" ? <p>Thinking about the priority…</p> : <>
            <p className="min-w-0 flex-1 break-words"><strong>{hint.priority} priority suggested.</strong> {hint.reason}</p>
            {hint.priority === priority ? <span className="font-semibold text-brand">Selected</span> : <button type="button" className="btn !min-h-10" onClick={() => setPriority(hint.priority)}>Use {hint.priority}</button>}
          </>}
        </div>
        {problem && <p role="alert" className="text-danger">{problem}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-quiet" onClick={() => dialog.current?.close()}>Cancel</button>
          <button className="btn" disabled={busy}>{busy ? "Saving…" : "Save task"}</button>
        </div>
      </form>
    </dialog>
  );
}
