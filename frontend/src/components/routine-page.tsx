"use client";

import { Award, Check, ChevronLeft, ChevronRight, Minus, Pencil, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { api, messageOf, useSession, type Goal, type Plan, type PlanInput } from "@/lib/api";
import { periods } from "@/lib/config";
import { isoDay } from "@/lib/dates";
import { achievementsOf, addDays, amountIn, amountOn, dayNumber, dayShare } from "@/lib/plans";
import { LoadError, Loading } from "./load-state";
import { PlanForm } from "./plan-form";
import { SignInFirst } from "./sign-in-first";

const starts = [["Winter vacation", 21], ["Exam weeks", 14], ["This month", 30], ["Whole semester", 120]] as const;
const parts = [["Morning", 4, 12], ["Afternoon", 12, 17], ["Evening", 17, 21], ["Night", 21, 28]] as const;
const longDate = (day: string) => new Date(`${day}T00:00`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

export function RoutinePage() {
  const session = useSession();
  if (session === undefined) return <Loading />;
  if (!session) return <SignInFirst title="Plan a whole vacation" text="Set your day and night timings, targets for the day, week and month, and record how it went. It belongs to you, so it needs an account." />;
  return <Routine key={session.user.email} />;
}

function Routine() {
  const [plans, setPlans] = useState<Plan[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [tries, setTries] = useState(0);
  const [chosen, setChosen] = useState("");
  const [day, setDay] = useState(isoDay());
  const [form, setForm] = useState<{ plan?: Plan; start: PlanInput } | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let stopped = false;
    api.plans().then((list) => { if (!stopped) setPlans(list); }, (e) => { if (!stopped) setLoadError(messageOf(e)); });
    return () => { stopped = true; };
  }, [tries]);
  if (loadError) return <LoadError message={loadError} onRetry={() => { setLoadError(""); setTries(tries + 1); }} />;
  if (!plans) return <Loading />;

  const today = isoDay(), plan = plans.find((p) => p.id === chosen) ?? plans.find((p) => p.startDate <= today && p.endDate >= today) ?? plans[0];
  const create = (name = "", days = 14) => setForm({ start: { name, startDate: today, endDate: isoDay(days - 1), blocks: [], goals: [] } });
  const put = (saved: Plan) => setPlans((list) => [saved, ...(list ?? []).filter((p) => p.id !== saved.id)]);

  /** Shows the change at once; if saving fails, the old amount comes back. */
  async function record(item: string, on: string, amount: number) {
    const before = amountOn(plan, item, on);
    const show = (value: number) => setPlans((list) => list!.map((p) => (p.id === plan.id ? { ...p, progress: [...p.progress.filter((r) => r.item !== item || r.day !== on), { item, day: on, amount: value }] } : p)));
    setError("");
    show(amount);
    try { await api.progress(plan.id, { item, day: on, amount }); } catch (e) { show(before); setError(messageOf(e)); }
  }
  return (
    <div className="page-in grid gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-5xl font-medium">Routine</h1>
        {plan && <button className="btn" onClick={() => create()}><Plus size={18} aria-hidden /> New routine</button>}
      </div>
      {error && <p role="alert" className="text-danger">{error}</p>}
      {plans.length > 1 && <div className="flex flex-wrap gap-2" role="group" aria-label="Routines">{plans.map((p) => <button key={p.id} className={`btn ${p.id === plan.id ? "" : "btn-quiet"}`} aria-pressed={p.id === plan.id} onClick={() => { setChosen(p.id); setDay(today); }}>{p.name}</button>)}</div>}
      {plan ? <PlanView key={plan.id} plan={plan} day={day < plan.startDate ? plan.startDate : day > plan.endDate ? plan.endDate : day} onDay={setDay} onRecord={record} onEdit={() => setForm({ plan, start: plan })} /> : (
        <section className="panel grid gap-4 p-6 sm:p-8">
          <h2 className="text-3xl font-medium">What are you planning?</h2>
          <p className="max-w-prose text-lg text-muted">Pick a period, say what you want to achieve, and get day and night timings with targets. You can change everything.</p>
          <div className="flex flex-wrap gap-2">{starts.map(([name, days]) => <button key={name} className="btn btn-quiet" onClick={() => create(name, days)}>{name}</button>)}</div>
        </section>
      )}
      {form && <PlanForm plan={form.plan} start={form.start} onClose={() => setForm(null)}
        onSave={async ({ name, startDate, endDate, blocks, goals }) => { const input = { name, startDate, endDate, blocks: [...blocks].sort((a, b) => sortTime(a.start) - sortTime(b.start)), goals }; const saved = form.plan ? await api.savePlan(form.plan.id, input) : await api.addPlan(input); put(saved); setChosen(saved.id); setForm(null); }}
        onDelete={async () => { await api.removePlan(form.plan!.id); setPlans(plans.filter((p) => p.id !== form.plan!.id)); setForm(null); }} />}
    </div>
  );
}

/** The day starts at four in the morning, so 00:30 belongs to the night before. */
const hourOf = (time: string) => { const h = Number(time.slice(0, 2)) + Number(time.slice(3)) / 60; return h < 4 ? h + 24 : h; };
const sortTime = hourOf;

function PlanView({ plan, day, onDay, onRecord, onEdit }: { plan: Plan; day: string; onDay: (day: string) => void; onRecord: (item: string, day: string, amount: number) => void; onEdit: () => void }) {
  const today = isoDay(), length = dayNumber(plan, plan.endDate), share = Math.round(dayShare(plan, day) * 100), future = day > today;
  const won = achievementsOf(plan), days = Array.from({ length }, (_, i) => addDays(plan.startDate, i));
  return (
    <>
      <section className="hero rounded-3xl p-6 sm:p-8" aria-label="Chosen day">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div><p className="font-semibold">{plan.name}</p><h2 className="text-4xl font-medium sm:text-5xl">{day === today ? "Today" : longDate(day)}</h2><p>Day {dayNumber(plan, day)} of {length}</p></div>
          <div className="flex gap-1"><button className="btn btn-hero-quiet !px-3" aria-label="Day before" disabled={day <= plan.startDate} onClick={() => onDay(addDays(day, -1))}><ChevronLeft size={20} /></button><button className="btn btn-hero-quiet !px-3" aria-label="Next day" disabled={day >= plan.endDate} onClick={() => onDay(addDays(day, 1))}><ChevronRight size={20} /></button><button className="btn btn-hero" onClick={onEdit}><Pencil size={18} aria-hidden /> Edit</button></div>
        </div>
        <p className="mt-5 font-semibold" aria-live="polite">{future ? "This day has not come yet" : `${share}% of the day done`}</p>
        <div className="mt-2 h-3 overflow-hidden rounded-full bg-hero-ink/20"><div className="h-full origin-left rounded-full bg-pop transition-transform duration-500" style={{ transform: `scaleX(${share / 100})` }} /></div>
        <div className="mt-5 flex flex-wrap gap-1" role="group" aria-label="Every day of the plan">
          {days.map((d) => <button key={d} className={`plan-day size-7 rounded-md border text-xs tabular-nums ${d === day ? "border-2 border-ink font-bold" : "border-hero-ink/20"}`} style={{ background: `color-mix(in srgb, var(--pop) ${Math.round(dayShare(plan, d) * 60)}%, #fff)` }} aria-label={`${longDate(d)}, ${Math.round(dayShare(plan, d) * 100)}% done`} aria-pressed={d === day} onClick={() => onDay(d)}>{Number(d.slice(8))}</button>)}
        </div>
      </section>

      <div className="grid items-start gap-8 lg:grid-cols-[2fr_3fr]">
        <section aria-labelledby="timings-title">
          <h2 id="timings-title" className="text-3xl font-medium">Day and night</h2>
          {!plan.blocks.length && <p className="mt-2 text-muted">No timings yet. Press Edit to add them.</p>}
          {parts.map(([name, from, to]) => {
            const blocks = plan.blocks.filter((b) => hourOf(b.start) >= from && hourOf(b.start) < to);
            return blocks.length > 0 && (
              <div key={name} className="mt-4"><h3 className="font-bold text-muted">{name}</h3>
                <ul>{blocks.map((b) => { const done = amountOn(plan, b.id, day) > 0; return (
                  <li key={b.id}><button className="row flex min-h-12 w-full items-center gap-3 border-b border-line px-1 py-2 text-left disabled:opacity-70" role="checkbox" aria-checked={done} disabled={future} onClick={() => onRecord(b.id, day, done ? 0 : 1)}>
                    <span className={`grid size-6 shrink-0 place-items-center rounded-md border-2 transition-colors ${done ? "border-brand bg-brand text-brand-ink" : "border-muted"}`}>{done && <Check size={16} strokeWidth={3} aria-hidden />}</span>
                    <span className="w-24 shrink-0 text-sm tabular-nums text-muted">{b.start} to {b.end}</span><span className={`min-w-0 break-words ${done ? "text-muted line-through" : "font-semibold"}`}>{b.text}</span>
                  </button></li>); })}</ul>
              </div>
            );
          })}
        </section>

        <section aria-labelledby="targets-title">
          <h2 id="targets-title" className="text-3xl font-medium">Targets</h2>
          {!plan.goals.length && <p className="mt-2 text-muted">No targets yet. Press Edit to add them.</p>}
          {periods.map((period) => {
            const goals = plan.goals.filter((g) => g.period === period);
            return goals.length > 0 && <div key={period} className="mt-4"><h3 className="font-bold text-muted">{period === "Daily" ? "Every day" : period === "Weekly" ? "This week" : period === "Monthly" ? "This month" : "By the end"}</h3><ul className="mt-2 grid gap-3">{goals.map((g) => <GoalRow key={g.id} goal={g} plan={plan} day={day} future={future} onRecord={onRecord} />)}</ul></div>;
          })}
        </section>
      </div>

      <section aria-labelledby="won-title">
        <h2 id="won-title" className="text-3xl font-medium">Achievements</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {won.map(([name, text, reached]) => <li key={name} className={`achievement flex gap-3 rounded-2xl p-4 ${reached ? "bg-page" : "border border-dashed border-line text-muted"}`}><Award size={26} className="shrink-0" aria-hidden /><span><strong className="block">{name}{reached && <span className="sr-only">, reached</span>}</strong><span className="text-sm">{text}</span></span></li>)}
        </ul>
      </section>
    </>
  );
}

function GoalRow({ goal: g, plan, day, future, onRecord }: { goal: Goal; plan: Plan; day: string; future: boolean; onRecord: (item: string, day: string, amount: number) => void }) {
  const total = amountIn(plan, g, day), now = amountOn(plan, g.id, day), step = g.amount <= 5 && !Number.isInteger(g.amount) ? 0.5 : g.amount > 40 ? 5 : 1, reached = total >= g.amount;
  return (
    <li className="goal panel grid gap-3 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0"><h4 className="break-words text-lg font-bold">{g.text}</h4><p className={reached ? "font-semibold text-brand" : "text-muted"}>{total} of {g.amount} {g.unit}{reached && ", reached"}</p></div>
        <div className="flex shrink-0 items-center rounded-full border border-line"><button className="icon-btn grid size-11 place-items-center rounded-full" aria-label={`Less: ${g.text}`} disabled={future || now <= 0} onClick={() => onRecord(g.id, day, Math.max(0, now - step))}><Minus size={18} /></button><button className="icon-btn grid size-11 place-items-center rounded-full" aria-label={`More: ${g.text}`} disabled={future} onClick={() => onRecord(g.id, day, now + step)}><Plus size={18} /></button></div>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-line"><div className="h-full origin-left rounded-full bg-brand transition-transform duration-500" style={{ transform: `scaleX(${Math.min(1, total / g.amount)})` }} /></div>
      {g.how && <p className="break-words">{g.how}</p>}
      {g.contact && <p className="break-words"><strong>Ask:</strong> {g.contact}</p>}
    </li>
  );
}
