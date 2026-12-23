"use client";

import { ListPlus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { api, messageOf, type Guide, type Step, type Task } from "@/lib/api";

/** Shows how to do a task, step by step. Any step can be explained further. The student does the work. */
export function GuideDialog({ task, onSave, onClose }: { task: Task; onSave: (steps: Step[]) => Promise<void>; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [guide, setGuide] = useState<Guide | null>(null);
  const [more, setMore] = useState<Record<number, string[]>>({});
  const [busy, setBusy] = useState(-1);
  const [tries, setTries] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => { dialog.current?.showModal(); }, []);
  useEffect(() => {
    let closed = false;
    api.guide(task).then((g) => { if (!closed) setGuide(g); }, (e) => { if (!closed) setError(messageOf(e)); });
    return () => { closed = true; };
  }, [task, tries]);

  async function explain(i: number) {
    setBusy(i);
    setError("");
    try {
      const { how } = await api.how(task, `${guide!.steps[i].title}: ${guide!.steps[i].how}`.slice(0, 300));
      setMore((old) => ({ ...old, [i]: how }));
    } catch (e) {
      setError(messageOf(e));
    }
    setBusy(-1);
  }
  async function keep() {
    setError("");
    try {
      await onSave([...task.steps, ...guide!.steps.map((s) => ({ text: s.title, done: false }))].slice(0, 20));
    } catch (e) {
      setError(messageOf(e));
    }
  }
  return (
    <dialog ref={dialog} onClose={onClose} className="panel m-auto max-h-[88dvh] w-[min(94vw,42rem)] overflow-y-auto p-6 backdrop:bg-black/50 sm:p-8" aria-labelledby="guide-title">
      <h2 id="guide-title" className="break-words text-3xl font-medium">{task.kind === "Paper" ? "How to prepare for" : "How to do"} “{task.title}”</h2>
      {!guide && !error && <p role="status" className="py-10 text-lg text-muted">Working out a good way to do it…</p>}
      {guide && <div className="guide" dir="auto">
        <p className="mt-3 text-lg">{guide.goal}</p>
        <ol className="mt-4 divide-y divide-line border-y border-line">
          {guide.steps.map((s, i) => (
            <li key={i} className="grid grid-cols-[2.5rem_1fr] py-4">
              <span className="font-display text-3xl leading-none text-brand">{i + 1}</span>
              <div className="min-w-0">
                <h3 className="text-lg font-bold">{s.title}</h3>
                <p>{s.how}</p>
                {more[i] ? <ul className="mt-3 list-disc space-y-1 rounded-xl bg-brand-soft py-3 pl-8 pr-4">{more[i].map((x, n) => <li key={n}>{x}</li>)}</ul>
                  : <button className="link-btn min-h-11 font-semibold" disabled={busy >= 0} onClick={() => explain(i)}>{busy === i ? "Explaining…" : "But how?"}</button>}
              </div>
            </li>
          ))}
        </ol>
        {guide.mistakes.length > 0 && <><h3 className="mt-5 text-lg font-bold">Easy mistakes to avoid</h3><ul className="mt-1 list-disc space-y-1 pl-6">{guide.mistakes.map((m, i) => <li key={i}>{m}</li>)}</ul></>}
        <p className="mt-5 text-sm text-muted">Suggested by AI. Your teacher’s instructions come first.</p>
      </div>}
      {error && <p role="alert" className="mt-4 text-danger">{error} {!guide && <button className="font-semibold underline underline-offset-4" onClick={() => { setError(""); setTries(tries + 1); }}>Try again</button>}</p>}
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <button className="btn btn-quiet" onClick={() => dialog.current?.close()}>Close</button>
        {guide && <button className="btn" disabled={task.steps.length >= 20} onClick={keep}><ListPlus size={18} aria-hidden /> Add these as steps</button>}
      </div>
    </dialog>
  );
}
