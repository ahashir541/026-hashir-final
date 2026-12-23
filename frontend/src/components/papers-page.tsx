"use client";

import { Check, Lightbulb, ListTree, Pencil, Plus, Timer } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { api, messageOf, useSession, type Task, type TaskChanges, type TaskInput } from "@/lib/api";
import { dueText, daysUntil } from "@/lib/dates";
import { duration } from "@/lib/progress";
import { useStudent } from "@/lib/use-student";
import { useTasks } from "@/lib/use-tasks";
import { GuideDialog } from "./guide-dialog";
import { LoadError, Loading } from "./load-state";
import { ReadinessButtons, whenText } from "./readiness";
import { StepsDialog } from "./steps-dialog";
import { TaskForm } from "./task-form";
import { empty } from "./task-page";

export function PapersPage() {
  const session = useSession();
  if (session === undefined) return <Loading />;
  return <Papers key={session?.user.email ?? "guest"} guest={!session} />;
}

/** How many topics a day are needed, counted from the topics that are not ticked. */
function pace(paper: Task) {
  const left = paper.steps.filter((s) => !s.done).length, days = daysUntil(paper.dueDate);
  if (!paper.steps.length) return "Add the topics to see how much to revise each day.";
  if (!left) return "Every topic is ticked. Go over the hard ones once more.";
  if (days <= 0) return `${left} ${left === 1 ? "topic" : "topics"} left.`;
  return `${left} ${left === 1 ? "topic" : "topics"} left. Revise ${Math.ceil(left / days)} a day to finish in time.`;
}

function Papers({ guest }: { guest: boolean }) {
  const { tasks, loadError, retry, reload, put, change } = useTasks();
  const { courses } = useStudent(guest, reload);
  const [form, setForm] = useState<{ task?: Task; start: TaskInput } | null>(null);
  const [topics, setTopics] = useState<Task | null>(null);
  const [guiding, setGuiding] = useState<Task | null>(null);
  const [error, setError] = useState("");
  if (loadError) return <LoadError message={loadError} onRetry={retry} />;
  if (!tasks) return <Loading />;

  const papers = tasks.filter((t) => t.kind === "Paper"), open = papers.filter((t) => t.status === "Pending"), finished = papers.filter((t) => t.status === "Done");
  async function quick(task: Task, changes: TaskChanges) {
    setError("");
    try { await change(task, changes); } catch (e) { setError(messageOf(e)); }
  }
  return (
    <div className="page-in grid gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-5xl font-medium">Papers</h1>
        <button className="btn" onClick={() => setForm({ start: { ...empty, kind: "Paper", priority: "High" } })}><Plus size={18} aria-hidden /> Add paper</button>
      </div>
      {error && <p role="alert" className="text-danger">{error}</p>}
      {!open.length && <p className="panel p-8 text-lg text-muted">No paper ahead. Add one and the tracker asks every day how ready you are.</p>}
      <ul className="grid gap-6">
        {open.map((t) => {
          const course = courses.find((c) => c.id === t.courseId), days = daysUntil(t.dueDate);
          return (
            <li key={t.id} className="paper note grid gap-6 p-5 sm:p-7 md:grid-cols-[11rem_1fr]" data-color={course?.color}>
              <div>
                <p className="font-display text-7xl font-medium leading-none tabular-nums">{Math.abs(days)}</p>
                <p className={`mt-1 font-semibold ${days < 0 ? "text-accent" : ""}`}>{days < 0 ? "days ago" : days === 1 ? "day left" : "days left"}</p>
                <p className="text-muted">{dueText(t.dueDate).replace("Due ", "").replace(/^t/, "T").replace(/^y/, "Y")}</p>
              </div>
              <div className="grid min-w-0 gap-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0"><h2 className="break-words text-3xl font-medium">{t.title}</h2>{course && <p className="flex items-center gap-2 font-semibold"><span className="notebook-dot" data-color={course.color} aria-hidden /> {course.name}</p>}{t.description && <p className="mt-1 whitespace-pre-line break-words text-muted">{t.description}</p>}</div>
                  <button className="icon-btn grid size-11 shrink-0 place-items-center rounded-full" aria-label={`Edit ${t.title}`} onClick={() => setForm({ task: t, start: t })}><Pencil size={18} /></button>
                </div>
                <div className="grid gap-2">
                  <p className="font-semibold">{t.readiness === null ? `This paper is ${whenText(t.dueDate)}. How ready are you?` : `You said ${t.readiness}% ready. How is it today?`}</p>
                  <div className="h-3 overflow-hidden rounded-full bg-line" role="progressbar" aria-label="How ready you are" aria-valuemin={0} aria-valuemax={100} aria-valuenow={t.readiness ?? 0}><div className="h-full origin-left rounded-full bg-brand transition-transform duration-500" style={{ transform: `scaleX(${(t.readiness ?? 0) / 100})` }} /></div>
                  <ReadinessButtons paper={t} onAnswer={async (readiness) => { put(await api.patch(t.id, { readiness })); }} />
                </div>
                <div>
                  <p>{pace(t)}{t.focusMinutes > 0 && ` ${duration(t.focusMinutes)} of focused study so far.`}</p>
                  <ul className="mt-1 grid gap-x-6 sm:grid-cols-2">
                    {t.steps.map((s, i) => <li key={i}><label className="flex min-h-11 cursor-pointer items-center gap-3"><input type="checkbox" className="size-5 shrink-0 accent-brand" checked={s.done} onChange={() => quick(t, { steps: t.steps.map((x, n) => (n === i ? { ...x, done: !x.done } : x)) })} /><span className={`min-w-0 break-words ${s.done ? "text-muted line-through" : ""}`}>{s.text}</span></label></li>)}
                  </ul>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button className="btn btn-quiet" onClick={() => setTopics(t)}><ListTree size={18} aria-hidden /> {t.steps.length ? "Edit topics" : "Add topics"}</button>
                  <button className="btn btn-quiet" onClick={() => setGuiding(t)}><Lightbulb size={18} aria-hidden /> How do I prepare?</button>
                  <Link className="btn btn-quiet" href={`/focus?task=${t.id}`}><Timer size={18} aria-hidden /> Study now</Link>
                  <button className="btn btn-quiet" onClick={() => quick(t, { status: "Done" })}><Check size={18} aria-hidden /> Paper is over</button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      {finished.length > 0 && <section><h2 className="text-2xl font-medium">Finished papers</h2><ul className="mt-2 divide-y divide-line">{finished.map((t) => <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 py-3"><span>{t.title}<span className="text-muted">, {new Date(`${t.dueDate}T00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long" })}</span></span><button className="link-btn min-h-11 font-semibold" onClick={() => quick(t, { status: "Pending" })}>Move back</button></li>)}</ul></section>}
      {form && <TaskForm heading={form.task ? "Edit paper" : "Add paper"} start={form.start} courses={courses} onSave={async (input) => { put(form.task ? await api.update(form.task.id, input) : await api.create(input)); setForm(null); }} onClose={() => setForm(null)} />}
      {guiding && <GuideDialog task={guiding} onSave={async (steps) => { put(await api.patch(guiding.id, { steps })); setGuiding(null); }} onClose={() => setGuiding(null)} />}
      {topics && <StepsDialog task={topics} onSave={async (steps) => { put(await api.patch(topics.id, { steps })); setTopics(null); }} onClose={() => setTopics(null)} />}
    </div>
  );
}
