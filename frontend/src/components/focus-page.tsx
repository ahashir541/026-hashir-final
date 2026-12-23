"use client";

import { Check, Pause, Play, Square, WandSparkles } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, messageOf, useSession, type PlanItem, type Task } from "@/lib/api";
import { burst } from "@/lib/burst";
import { dueText } from "@/lib/dates";
import { duration } from "@/lib/progress";
import { useTasks } from "@/lib/use-tasks";
import { InkCanvas } from "./ink-canvas";
import { LoadError, Loading } from "./load-state";

export function FocusPage() {
  const session = useSession();
  if (session === undefined) return <Loading />;
  return <Focus key={session?.user.email ?? "guest"} />;
}

function chime() {
  const audio = new AudioContext();
  [0, 0.25, 0.5].forEach((at, i) => {
    const tone = audio.createOscillator(), volume = audio.createGain();
    tone.frequency.value = [523, 659, 784][i];
    volume.gain.setValueAtTime(0.2, audio.currentTime + at);
    volume.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + at + 0.6);
    tone.connect(volume).connect(audio.destination);
    tone.start(audio.currentTime + at);
    tone.stop(audio.currentTime + at + 0.6);
  });
}

function Focus() {
  const { tasks, loadError, retry, change, put } = useTasks();
  const [chosen, setChosen] = useState(useSearchParams().get("task") ?? "");
  const [length, setLength] = useState(25);
  const [left, setLeft] = useState(25 * 60_000);
  const [state, setState] = useState<"ready" | "running" | "paused" | "finished">("ready");
  const [plan, setPlan] = useState<PlanItem[] | null>(null);
  const [planning, setPlanning] = useState(false);
  const [error, setError] = useState("");
  const worked = useRef(0);

  const pending = (tasks ?? []).filter((t) => t.status === "Pending");
  const task = pending.find((t) => t.id === chosen) ?? pending[0];
  const current = useRef<Task | undefined>(undefined);
  useEffect(() => { current.current = task; });

  /** Adds the worked minutes to the task. The part of a minute left over is kept for next time. */
  const bank = useCallback(async (rest = false) => {
    const minutes = rest ? Math.round(worked.current / 60_000) : Math.floor(worked.current / 60_000);
    const target = current.current;
    if (!minutes || !target) return;
    worked.current = rest ? 0 : worked.current - minutes * 60_000;
    const next = { ...target, focusMinutes: target.focusMinutes + minutes };
    current.current = next;
    try {
      put(await api.patch(target.id, { focusMinutes: next.focusMinutes }));
    } catch (e) {
      worked.current += minutes * 60_000;
      current.current = target;
      setError(`Your focus time was not saved. ${messageOf(e)}`);
    }
  }, [put]);

  useEffect(() => {
    if (state !== "running") return;
    let last = Date.now(), remaining = left;
    const timer = setInterval(() => {
      const now = Date.now(), passed = Math.min(now - last, remaining);
      last = now;
      remaining -= passed;
      worked.current += passed;
      setLeft(remaining);
      if (remaining <= 0) {
        setState("finished");
        chime();
        bank(true);
      } else if (worked.current >= 5 * 60_000) bank(); // save every five minutes
    }, 250);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `left` is only the starting point
  }, [state, bank]);
  useEffect(() => () => { bank(true); }, [bank]); // leaving the page

  if (loadError) return <LoadError message={loadError} onRetry={retry} />;
  if (!tasks) return <Loading />;

  const reset = (minutes: number) => { setLength(minutes); setLeft(minutes * 60_000); setState("ready"); };
  async function begin(id: string, minutes: number) {
    await bank(true);
    setChosen(id);
    reset(minutes);
    setState("running");
  }
  async function end() {
    setState("ready");
    await bank(true);
    setLeft(length * 60_000);
  }
  async function finishTask() {
    if (!task) return;
    burst(document.querySelector(".focus-ring"));
    setState("ready");
    setError("");
    await bank(true);
    try {
      await change(current.current ?? task, { status: "Done" });
      setLeft(length * 60_000);
    } catch (e) {
      setError(messageOf(e));
    }
  }
  async function makePlan(minutes: number) {
    setPlanning(true);
    setError("");
    try {
      setPlan((await api.plan(minutes)).plan);
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setPlanning(false);
    }
  }
  async function tick(index: number) {
    if (!task) return;
    setError("");
    try {
      await change(current.current ?? task, { steps: task.steps.map((s, i) => (i === index ? { ...s, done: !s.done } : s)) });
    } catch (e) {
      setError(messageOf(e));
    }
  }

  if (!task) return (
    <div className="hero grid justify-items-start gap-4 rounded-2xl p-8 sm:p-12"><h1 className="text-5xl font-extrabold">Nothing left to focus on</h1><p className="text-lg">Every task is done. Enjoy it.</p><Link href="/tasks" className="btn btn-hero">Back to tasks</Link></div>
  );
  const seconds = Math.ceil(left / 1000), clock = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const steps = plan?.map((p) => ({ ...p, task: pending.find((t) => t.id === p.id) })).filter((p) => p.task) ?? [];

  return (
    <div className="page-in grid items-start gap-6 lg:grid-cols-[3fr_2fr]">
      <section className="hero rounded-2xl p-6 sm:p-8" aria-label="Focus timer">
        <InkCanvas />
        <div className="relative grid justify-items-center gap-6 text-center">
          <div><h1 className="break-words text-3xl font-extrabold sm:text-4xl">{task.title}</h1><p className="mt-1">{dueText(task.dueDate)}{task.focusMinutes > 0 && `, ${duration(task.focusMinutes)} focused so far`}</p></div>
          <div className="focus-ring relative grid w-full max-w-80 place-items-center">
            <svg viewBox="0 0 100 100" className="w-full -rotate-90" aria-hidden>
              <circle cx="50" cy="50" r="45" className="fill-none stroke-hero-ink/20" strokeWidth="6" />
              <circle cx="50" cy="50" r="45" pathLength="1" className="fill-none stroke-pop transition-[stroke-dashoffset] duration-300" strokeWidth="6" strokeLinecap="round" strokeDasharray="1" strokeDashoffset={1 - left / (length * 60_000)} opacity={left ? 1 : 0} />
            </svg>
            <p className="absolute font-display text-6xl font-extrabold tabular-nums sm:text-7xl" role="timer" aria-label="Time left">{clock}</p>
          </div>
          <p className="min-h-6 font-semibold" role="status">{{ ready: "Ready when you are", running: "Focusing", paused: "Paused", finished: "Time is up. Take a short break." }[state]}</p>
          <div className="flex flex-wrap justify-center gap-2">
            {state === "running" ? <button className="btn btn-hero" onClick={() => setState("paused")}><Pause size={18} aria-hidden /> Pause</button>
              : <button className="btn btn-hero" onClick={() => { if (state === "finished") setLeft(length * 60_000); setState("running"); }}><Play size={18} aria-hidden /> {state === "paused" ? "Continue" : state === "finished" ? "Again" : "Start"}</button>}
            {(state === "running" || state === "paused") && <button className="btn btn-hero-quiet" onClick={end}><Square size={18} aria-hidden /> End and save</button>}
            <button className="btn btn-hero-quiet" onClick={finishTask}><Check size={18} aria-hidden /> Task done</button>
          </div>
          {state !== "running" && state !== "paused" && (
            <div className="flex gap-2" role="group" aria-label="Session length">
              {[15, 25, 50].map((m) => <button key={m} aria-pressed={length === m} onClick={() => reset(m)} className={`btn ${length === m ? "btn-hero" : "btn-hero-quiet"}`}>{m} min</button>)}
            </div>
          )}
          {task.steps.length > 0 && (
            <ul className="w-full max-w-md text-left">
              {task.steps.map((s, i) => <li key={i}><label className="flex min-h-11 cursor-pointer items-center gap-3"><input type="checkbox" className="size-6 shrink-0 accent-pop" checked={s.done} onChange={() => tick(i)} /><span className={s.done ? "line-through opacity-80" : ""}>{s.text}</span></label></li>)}
            </ul>
          )}
        </div>
      </section>

      <div className="grid gap-6">
        {error && <p role="alert" className="text-danger">{error}</p>}
        <section className="panel p-5" aria-label="Study plan">
          <h2 className="text-2xl font-extrabold">How long do you have?</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {[30, 60, 90, 120].map((m) => <button key={m} className="btn btn-quiet" disabled={planning} onClick={() => makePlan(m)}>{duration(m)}</button>)}
          </div>
          <div aria-live="polite">
            {planning ? <p className="mt-4 flex items-center gap-2 text-muted"><WandSparkles size={18} aria-hidden /> Planning…</p>
              : steps.length ? (
                <ol className="plan mt-4 divide-y divide-line">
                  {steps.map((p) => (
                    <li key={p.id} className="flex items-center gap-3 py-3">
                      <div className="min-w-0 flex-1"><p className="break-words font-bold">{p.task!.title}</p><p className="text-sm text-muted">{p.minutes} min. {p.reason}</p></div>
                      <button className="btn btn-quiet shrink-0" onClick={() => begin(p.id, p.minutes)}>Start<span className="sr-only"> {p.task!.title}</span></button>
                    </li>
                  ))}
                </ol>
              ) : <p className="mt-4 text-muted">{plan ? "Nothing left in this plan." : "Pick a time and the assistant puts your pending tasks in order."}</p>}
          </div>
        </section>
        <section className="panel p-3" aria-label="Pending tasks">
          <h2 className="px-2 pt-2 text-2xl font-extrabold">Or choose a task</h2>
          <ul className="mt-2">
            {pending.map((t) => <li key={t.id}><button aria-pressed={t.id === task.id} disabled={state === "running"} onClick={async () => { await bank(true); setChosen(t.id); reset(length); }} className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-2 py-2 text-left ${t.id === task.id ? "bg-brand font-bold text-brand-ink" : "row"}`}><span className="min-w-0 break-words">{t.title}</span><span className="shrink-0 text-sm">{dueText(t.dueDate).replace("Due ", "")}</span></button></li>)}
          </ul>
        </section>
      </div>
    </div>
  );
}
