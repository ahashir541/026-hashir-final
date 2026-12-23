"use client";

import { Minus, Plus } from "lucide-react";
import { useState } from "react";
import { messageOf, type Course, type CourseChanges, type Task, type TaskChanges } from "@/lib/api";
import { gradesOf } from "@/lib/grades";

type Props = { courses: Course[]; tasks: Task[]; onTask: (task: Task, changes: TaskChanges) => Promise<void>; onCourse: (course: Course, changes: CourseChanges) => Promise<void> };
const show = (n: number) => `${Math.round(n * 10) / 10}%`;

/** Marks, attendance and what is still needed to reach the target. Values are saved when a box is left. */
export function Grades({ courses, tasks, onTask, onCourse }: Props) {
  const [error, setError] = useState("");
  const run = (work: Promise<void>) => { setError(""); work.catch((e) => setError(messageOf(e))); };
  const box = (label: string, value: number | null, save: (n: number | null) => Promise<void>) => (
    <input key={`${label}${value}`} className="field w-20 text-right" type="number" inputMode="decimal" min={0} max={100} step="any" aria-label={label} defaultValue={value ?? ""} placeholder="–"
      onBlur={(e) => { const next = e.target.value === "" ? null : Number(e.target.value); if (next === value) return; if (!e.target.validity.valid || (next !== null && (next < 0 || next > 100))) return setError(`${label} must be from 0 to 100.`); run(save(next)); }} />
  );
  return (
    <section className="grades" aria-labelledby="grades-title">
      <h2 id="grades-title" className="text-3xl font-medium">Marks and attendance</h2>
      {error && <p role="alert" className="mt-2 text-danger">{error}</p>}
      <ul className="mt-4 grid items-start gap-4 lg:grid-cols-2">
        {courses.map((c) => {
          const { work, average, left, needed } = gradesOf(c, tasks), held = c.attended + c.missed;
          return (
            <li key={c.id} className="note grid gap-4 p-4 sm:p-5" data-color={c.color}>
              <div className="flex items-baseline justify-between gap-4"><h3 className="min-w-0 break-words text-xl font-bold">{c.name}</h3><p className="shrink-0"><span className="font-display text-3xl font-medium tabular-nums">{average === null ? "–" : show(average)}</span> <span className="text-muted">average</span></p></div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><span className="font-semibold">Target %</span>{box(`Target for ${c.name}`, c.target, (target) => onCourse(c, { target: target === null ? null : Math.round(target) }))}
                {needed !== null && <p className="basis-full">{needed <= 0 ? "You have already reached your target." : needed > 100 ? `The target is out of reach: it would need ${show(needed)} on the remaining ${show(left)}.` : `You need ${show(needed)} on the remaining ${show(left)} of the course.`}</p>}
              </div>
              {work.length > 0 && <details><summary className="link-btn min-h-11 cursor-pointer content-center font-semibold">Enter marks ({work.length})</summary>
                <div className="mt-1 grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2"><span className="text-sm text-muted">Work</span><span className="w-20 text-right text-sm text-muted">Marks %</span><span className="w-20 text-right text-sm text-muted">Weight %</span>
                  {work.map((t) => <div key={t.id} className="contents"><span className="min-w-0 break-words">{t.title}</span>{box(`Marks for ${t.title}`, t.score, (score) => onTask(t, { score }))}{box(`Weight of ${t.title}`, t.weight, (weight) => onTask(t, { weight }))}</div>)}
                </div></details>}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-3">
                <p className="mr-auto"><strong>{held ? `${Math.round((c.attended / held) * 100)}% attendance` : "Attendance"}</strong><span className="block text-sm text-muted">{c.attended} attended, {c.missed} missed</span></p>
                {(["attended", "missed"] as const).map((key) => <div key={key} className="flex items-center rounded-full border border-line" role="group" aria-label={`${key} classes of ${c.name}`}><button className="icon-btn grid size-11 place-items-center rounded-full" aria-label={`One less ${key} in ${c.name}`} disabled={!c[key]} onClick={() => run(onCourse(c, { [key]: c[key] - 1 }))}><Minus size={16} /></button><span className="text-sm font-semibold capitalize">{key}</span><button className="icon-btn grid size-11 place-items-center rounded-full" aria-label={`One more ${key} in ${c.name}`} onClick={() => run(onCourse(c, { [key]: c[key] + 1 }))}><Plus size={16} /></button></div>)}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
