"use client";

import { useState } from "react";
import type { Task } from "@/lib/api";
import { isoDay } from "@/lib/dates";
import { PriorityBars, weight } from "./priority-bars";

export type HorizonItem = Pick<Task, "id" | "title" | "priority" | "dueDate">;
type Props = { items: HorizonItem[]; onMove: (id: string, dueDate: string) => void; onOpen?: (id: string) => void };

const DAYS = 10;
const nameOf = (date: string, weekday: "short" | "long") => new Date(`${date}T00:00`).toLocaleDateString("en-GB", { weekday });

/** Ten days as a landscape: the higher the hill, the heavier the day. Dragging a task to another day reshapes it. */
export function Horizon({ items, onMove, onOpen }: Props) {
  const [over, setOver] = useState("");
  const days = Array.from({ length: DAYS }, (_, i) => isoDay(i));
  const loads = days.map((d) => items.filter((t) => t.dueDate === d).reduce((sum, t) => sum + weight[t.priority], 0));
  const top = Math.max(...loads), scale = Math.max(top, 4);
  const y = (load: number) => 9.4 - (load / scale) * 7.4;
  // One smooth curve through the middle of every day.
  const path = `M0,10 L0,${y(loads[0])} L0.5,${y(loads[0])} ${loads.slice(1).map((load, i) => `C${i + 1},${y(loads[i])} ${i + 1},${y(load)} ${i + 1.5},${y(load)}`).join(" ")} L${DAYS},${y(loads[DAYS - 1])} L${DAYS},10 Z`;
  const heavy = days[loads.indexOf(top)];
  const overdue = items.filter((t) => t.dueDate < days[0]), later = items.filter((t) => t.dueDate > days[DAYS - 1]);

  const chip = (t: HorizonItem) => (
    <button key={t.id} className="chip panel grid w-full gap-1.5 p-2 text-left text-sm font-semibold" draggable data-chip={t.id} onDragStart={(e) => { e.dataTransfer.setData("text/plain", t.id); e.dataTransfer.effectAllowed = "move"; }} onClick={() => onOpen?.(t.id)}>
      <PriorityBars level={t.priority} />
      <span className="line-clamp-3 hyphens-auto break-words">{t.title}</span>
    </button>
  );
  const shelf = (label: string, list: HorizonItem[], hint: string) => list.length > 0 && (
    <div className="grid gap-2 p-4 sm:grid-cols-[8rem_1fr]">
      <p><strong className={label === "Overdue" ? "text-accent" : ""}>{label}</strong><span className="block text-sm text-muted">{hint}</span></p>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-2">{list.map(chip)}</div>
    </div>
  );

  return (
    <section className="horizon overflow-hidden rounded-2xl border border-line bg-surface text-ink" aria-label="Workload for the next ten days">
      <h2 className="bg-hero px-5 pt-5 text-2xl font-medium text-hero-ink sm:text-3xl" aria-live="polite">{top ? `${heavy === days[0] ? "Today" : nameOf(heavy, "long")} is your heaviest day` : "The next ten days are clear"}</h2>
      {/* The day columns scroll sideways inside this box on small screens. */}
      <div className="overflow-x-auto" tabIndex={0} role="group" aria-label="Days, scroll sideways for more">
        <div className="min-w-[65rem]">
          <div className="relative bg-hero text-hero-ink">
            <svg viewBox={`0 0 ${DAYS} 10`} preserveAspectRatio="none" className="block h-36 w-full" aria-hidden><path d={path} className="hill fill-pop" /></svg>
          </div>
          <div className="grid" style={{ gridTemplateColumns: `repeat(${DAYS}, minmax(0, 1fr))` }}>
            {days.map((d, i) => (
              <div
                key={d}
                data-day={d}
                data-over={over === d}
                className={`horizon-day min-h-52 p-2 ${i ? "border-l border-line" : ""}`}
                onDragOver={(e) => { e.preventDefault(); setOver(d); }}
                onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(""); }}
                onDrop={(e) => {
                  e.preventDefault();
                  setOver("");
                  const item = items.find((t) => t.id === e.dataTransfer.getData("text/plain"));
                  if (item && item.dueDate !== d) onMove(item.id, d);
                }}
              >
                <h3 className="px-1 pb-2 text-base font-bold">{i ? nameOf(d, "short") : "Today"} <span className="font-normal text-muted">{Number(d.slice(8))}</span></h3>
                <div className="grid gap-2">{items.filter((t) => t.dueDate === d).map(chip)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="divide-y divide-line border-t border-line empty:hidden">
        {shelf("Overdue", overdue, "Drag onto a new day")}
        {shelf("Later", later, "Due after these days")}
      </div>
    </section>
  );
}
