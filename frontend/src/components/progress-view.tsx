import type { Task } from "@/lib/api";
import { isoDay } from "@/lib/dates";
import { duration, progressOf } from "@/lib/progress";

const WEEKS = 12;

export function ProgressView({ tasks }: { tasks: Task[] }) {
  const p = progressOf(tasks);
  const start = (WEEKS - 1) * 7 + ((new Date().getDay() + 6) % 7); // back to a Monday
  const days = Array.from({ length: start + 1 }, (_, i) => isoDay(i - start));
  const focused = tasks.filter((t) => t.focusMinutes).sort((a, b) => b.focusMinutes - a.focusMinutes).slice(0, 5);
  return (
    <section className="progress-view grid gap-6 lg:grid-cols-[3fr_2fr]" aria-label="Progress">
      <div className="panel p-5 sm:p-6">
        <h2 className="text-3xl font-extrabold">{p.streak ? `${p.streak}-day streak` : "Finish one task to start a streak"}</h2>
        <p className="mt-1 text-muted">Tasks finished on each day of the last {WEEKS} weeks</p>
        <div className="mt-5 flex max-w-lg gap-2">
          <div className="grid grid-rows-7 text-xs text-muted" aria-hidden>{["Mon", "", "Wed", "", "Fri", "", "Sun"].map((d, i) => <span key={i} className="flex items-center">{d}</span>)}</div>
          <div className="grid flex-1 grid-flow-col grid-rows-7 gap-1" style={{ gridTemplateColumns: `repeat(${WEEKS}, minmax(0, 1fr))` }} role="img" aria-label={`${[...p.perDay.values()].reduce((a, b) => a + b, 0)} tasks finished in total`}>
            {days.map((d) => {
              const n = p.perDay.get(d) ?? 0;
              return <span key={d} className="heat aspect-square rounded" title={`${d}: ${n} finished`} style={{ background: n ? `color-mix(in srgb, var(--brand) ${Math.min(100, 35 + n * 22)}%, var(--surface))` : "var(--line)" }} />;
            })}
          </div>
        </div>
      </div>
      <div className="panel grid content-start p-5 sm:p-6">
        <dl className="divide-y divide-line">
          {[["Finished this week", String(p.week)], ["Finished on time", p.onTimePercent === null ? "None yet" : `${p.onTimePercent}%`], ["Focused work", duration(p.focusMinutes)]].map(([label, value]) => (
            <div key={label} className="flex items-baseline justify-between gap-4 py-3"><dt className="text-muted">{label}</dt><dd className="font-display text-3xl font-extrabold tabular-nums">{value}</dd></div>
          ))}
        </dl>
        {focused.length > 0 && <>
          <h3 className="mt-4 text-lg font-bold">Where the time went</h3>
          <ul className="mt-2 grid gap-3">
            {focused.map((t) => (
              <li key={t.id}>
                <p className="flex justify-between gap-3"><span className="min-w-0 truncate">{t.title}</span><span className="shrink-0 tabular-nums text-muted">{duration(t.focusMinutes)}</span></p>
                <div className="mt-1 h-2 rounded-full bg-brand-soft"><div className="h-full rounded-full bg-brand" style={{ width: `${(t.focusMinutes / focused[0].focusMinutes) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
        </>}
      </div>
    </section>
  );
}
