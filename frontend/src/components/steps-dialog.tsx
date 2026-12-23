"use client";

import { Plus, Trash2, WandSparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { api, messageOf, type Step, type Task } from "@/lib/api";

/** A checklist for one task. AI suggestions are only added to the list here; Save keeps them. */
export function StepsDialog({ task, onSave, onClose }: { task: Task; onSave: (steps: Step[]) => Promise<void>; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const nextKey = useRef(task.steps.length);
  const [rows, setRows] = useState(() => task.steps.map((s, key) => ({ ...s, key })));
  const [busy, setBusy] = useState("");
  const [problem, setProblem] = useState("");
  useEffect(() => { dialog.current?.showModal(); }, []);

  const add = (texts: string[]) => {
    const fresh = texts.map((text) => ({ text, done: false, key: nextKey.current++ }));
    setRows((old) => [...old, ...fresh].slice(0, 20));
  };
  const set = (key: number, change: Partial<Step>) => setRows((old) => old.map((r) => (r.key === key ? { ...r, ...change } : r)));

  async function run(name: string, work: () => Promise<void>) {
    setBusy(name);
    setProblem("");
    try {
      await work();
    } catch (e) {
      setProblem(messageOf(e));
    } finally {
      setBusy("");
    }
  }
  return (
    <dialog ref={dialog} onClose={onClose} className="panel m-auto w-[min(92vw,34rem)] p-6 backdrop:bg-black/50" aria-labelledby="steps-title">
      <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); run("save", () => onSave(rows.map(({ text, done }) => ({ text: text.trim(), done })).filter((s) => s.text))); }}>
        <div><h2 id="steps-title" className="text-2xl font-extrabold">Steps</h2><p className="break-words text-muted">{task.title}</p></div>
        {rows.length ? (
          <ul className="grid gap-2">
            {rows.map((r, i) => (
              <li key={r.key} className="flex items-center gap-2">
                <input type="checkbox" className="size-6 shrink-0 accent-brand" checked={r.done} aria-label={`Step ${i + 1} done`} onChange={(e) => set(r.key, { done: e.target.checked })} />
                <input className="field" dir="auto" maxLength={200} value={r.text} aria-label={`Step ${i + 1}`} onChange={(e) => set(r.key, { text: e.target.value })} />
                <button type="button" className="icon-btn grid size-11 shrink-0 place-items-center rounded-lg text-danger" aria-label={`Remove step ${i + 1}`} onClick={() => setRows((old) => old.filter((x) => x.key !== r.key))}><Trash2 size={18} /></button>
              </li>
            ))}
          </ul>
        ) : <p className="text-muted">A big task is easier in small pieces. Write them yourself or ask for ideas.</p>}
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-quiet" disabled={rows.length >= 20} onClick={() => add([""])}><Plus size={18} aria-hidden /> Add step</button>
          <button type="button" className="btn btn-quiet" disabled={Boolean(busy) || rows.length >= 20} onClick={() => run("ai", async () => add((await api.steps(task.title, task.description)).steps))}><WandSparkles size={18} aria-hidden /> {busy === "ai" ? "Thinking…" : "Suggest steps"}</button>
        </div>
        {problem && <p role="alert" className="text-danger">{problem}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-quiet" onClick={() => dialog.current?.close()}>Cancel</button>
          <button className="btn" disabled={Boolean(busy)}>{busy === "save" ? "Saving…" : "Save steps"}</button>
        </div>
      </form>
    </dialog>
  );
}
