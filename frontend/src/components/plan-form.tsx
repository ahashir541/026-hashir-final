"use client";

import { Plus, WandSparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { api, messageOf, type Block, type Goal, type Plan, type PlanInput } from "@/lib/api";
import { periods } from "@/lib/config";

type Props = { plan?: Plan; start: PlanInput; onSave: (plan: PlanInput) => Promise<void>; onDelete: () => Promise<void>; onClose: () => void };

/** The whole routine in one form. Suggestions only fill the form; nothing is stored until Save. */
export function PlanForm({ plan, start, onSave, onDelete, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [form, setForm] = useState(start);
  const [wake, setWake] = useState("07:00");
  const [sleep, setSleep] = useState("23:00");
  const [wishes, setWishes] = useState("");
  const [busy, setBusy] = useState("");
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { dialog.current?.showModal(); }, []);

  const block = (id: string, change: Partial<Block>) => setForm((f) => ({ ...f, blocks: f.blocks.map((b) => (b.id === id ? { ...b, ...change } : b)) }));
  const goal = (id: string, change: Partial<Goal>) => setForm((f) => ({ ...f, goals: f.goals.map((g) => (g.id === id ? { ...g, ...change } : g)) }));
  async function run(name: string, work: () => Promise<void>) {
    setBusy(name);
    setError("");
    try { await work(); } catch (e) { setError(messageOf(e)); }
    setBusy("");
  }
  const suggest = () => run("ai", async () => {
    const answer = await api.routine({ name: form.name, startDate: form.startDate, endDate: form.endDate, wake, sleep, wishes });
    setForm((f) => ({ ...f, blocks: answer.blocks.map((b) => ({ ...b, id: crypto.randomUUID() })), goals: [...f.goals, ...answer.goals.map((g) => ({ ...g, id: crypto.randomUUID(), contact: "" }))].slice(0, 30) }));
  });

  return (
    <dialog ref={dialog} onClose={onClose} className="plan-form panel m-auto max-h-[92dvh] w-[min(96vw,50rem)] overflow-y-auto p-5 backdrop:bg-black/50 sm:p-8" aria-labelledby="plan-title">
      <form className="grid gap-7" noValidate onSubmit={(e) => { e.preventDefault(); run("save", () => onSave(form)); }}>
        <h2 id="plan-title" className="text-3xl font-medium">{plan ? "Edit routine" : "New routine"}</h2>
        <div className="grid gap-4 sm:grid-cols-[2fr_1fr_1fr]">
          <label className="grid gap-1 font-semibold">Name<input className="field" dir="auto" maxLength={80} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
          <label className="grid min-w-0 gap-1 font-semibold">From<input type="date" className="field" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} /></label>
          <label className="grid min-w-0 gap-1 font-semibold">Until<input type="date" className="field" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} /></label>
        </div>

        <fieldset className="grid gap-3 rounded-2xl bg-brand-soft p-4">
          <legend className="sr-only">Suggest a routine</legend>
          <label className="grid gap-1 font-semibold">What do you want to achieve in this time?<textarea className="field" rows={2} dir="auto" maxLength={800} placeholder="Finish my database project, read two books, get fit, sleep on time" value={wishes} onChange={(e) => setWishes(e.target.value)} /></label>
          <div className="flex flex-wrap items-end gap-3">
            <label className="grid gap-1 font-semibold">Wake up<input type="time" className="field w-auto" value={wake} onChange={(e) => setWake(e.target.value)} /></label>
            <label className="grid gap-1 font-semibold">Sleep<input type="time" className="field w-auto" value={sleep} onChange={(e) => setSleep(e.target.value)} /></label>
            <button type="button" className="btn" disabled={Boolean(busy) || wishes.trim().length < 3} onClick={suggest}><WandSparkles size={18} aria-hidden /> {busy === "ai" ? "Planning…" : "Suggest a routine"}</button>
          </div>
          {form.blocks.length > 0 && <p className="text-sm text-muted">A new suggestion replaces the timings below and adds to the targets.</p>}
        </fieldset>

        <fieldset className="grid gap-2">
          <legend className="mb-1 font-display text-2xl font-medium">Day and night timings</legend>
          {form.blocks.map((b, i) => (
            <div key={b.id} className="plan-block flex flex-wrap items-center gap-2 border-b border-line pb-2">
              <input type="time" className="field w-auto" aria-label={`Slot ${i + 1} starts`} value={b.start} onChange={(e) => block(b.id, { start: e.target.value })} />
              <input type="time" className="field w-auto" aria-label={`Slot ${i + 1} ends`} value={b.end} onChange={(e) => block(b.id, { end: e.target.value })} />
              <input className="field min-w-40 flex-1" dir="auto" aria-label={`Slot ${i + 1}`} maxLength={120} value={b.text} onChange={(e) => block(b.id, { text: e.target.value })} />
              <button type="button" className="link-btn min-h-11 px-2 font-semibold" onClick={() => setForm((f) => ({ ...f, blocks: f.blocks.filter((x) => x.id !== b.id) }))}>Remove</button>
            </div>
          ))}
          <button type="button" className="btn btn-quiet justify-self-start" disabled={form.blocks.length >= 30} onClick={() => setForm((f) => ({ ...f, blocks: [...f.blocks, { id: crypto.randomUUID(), start: f.blocks.at(-1)?.end ?? "07:00", end: f.blocks.at(-1)?.end ?? "08:00", text: "" }] }))}><Plus size={18} aria-hidden /> Add time slot</button>
        </fieldset>

        <fieldset className="grid gap-3">
          <legend className="mb-1 font-display text-2xl font-medium">Targets</legend>
          {form.goals.map((g, i) => (
            <div key={g.id} className="plan-goal grid gap-2 rounded-2xl border border-line p-3">
              <input className="field" dir="auto" aria-label={`Target ${i + 1}`} placeholder="What to reach" maxLength={160} value={g.text} onChange={(e) => goal(g.id, { text: e.target.value })} />
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-[1.2fr_0.8fr_1fr_auto]">
                <select className="field" aria-label={`Target ${i + 1} period`} value={g.period} onChange={(e) => goal(g.id, { period: e.target.value as Goal["period"] })}>{periods.map((p) => <option key={p}>{p}</option>)}</select>
                <input type="number" min={0} step="any" className="field" aria-label={`Target ${i + 1} amount`} value={g.amount || ""} onChange={(e) => goal(g.id, { amount: Number(e.target.value) })} />
                <input className="field" dir="auto" aria-label={`Target ${i + 1} unit`} placeholder="hours, pages…" maxLength={20} value={g.unit} onChange={(e) => goal(g.id, { unit: e.target.value })} />
                <button type="button" className="link-btn min-h-11 px-2 font-semibold" onClick={() => setForm((f) => ({ ...f, goals: f.goals.filter((x) => x.id !== g.id) }))}>Remove</button>
              </div>
              <textarea className="field" rows={2} dir="auto" aria-label={`How to reach target ${i + 1}`} placeholder="How will you do it?" maxLength={600} value={g.how} onChange={(e) => goal(g.id, { how: e.target.value })} />
              <input className="field" dir="auto" aria-label={`Contact for target ${i + 1}`} placeholder="Who can help? Name and how to reach them" maxLength={120} value={g.contact} onChange={(e) => goal(g.id, { contact: e.target.value })} />
            </div>
          ))}
          <button type="button" className="btn btn-quiet justify-self-start" disabled={form.goals.length >= 30} onClick={() => setForm((f) => ({ ...f, goals: [...f.goals, { id: crypto.randomUUID(), text: "", period: "Weekly", amount: 1, unit: "", how: "", contact: "" }] }))}><Plus size={18} aria-hidden /> Add target</button>
        </fieldset>

        {error && <p role="alert" className="font-semibold text-danger">{error}</p>}
        {asking ? (
          <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-canvas p-4"><p className="mr-auto">Delete this routine and all its progress?</p><button type="button" className="btn btn-quiet" onClick={() => setAsking(false)}>Keep it</button><button type="button" className="btn btn-danger" disabled={Boolean(busy)} onClick={() => run("delete", onDelete)}>Delete routine</button></div>
        ) : (
          <div className="flex flex-wrap justify-end gap-2">{plan && <button type="button" className="btn btn-quiet mr-auto text-danger" onClick={() => setAsking(true)}>Delete</button>}<button type="button" className="btn btn-quiet" onClick={() => dialog.current?.close()}>Cancel</button><button className="btn" disabled={Boolean(busy)}>{busy === "save" ? "Saving…" : "Save routine"}</button></div>
        )}
      </form>
    </dialog>
  );
}
