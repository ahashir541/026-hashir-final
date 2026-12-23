"use client";

import { useState } from "react";
import { messageOf, type Task } from "@/lib/api";
import { daysUntil, isoDay, isoOf } from "@/lib/dates";

const answers = [[0, "Not started"], [25, "A little"], [50, "Half way"], [75, "Almost"], [100, "Ready"]] as const;

/** A paper in the next three weeks that has no answer from today. */
export const needsAnswer = (t: Task) => t.kind === "Paper" && t.status === "Pending" && daysUntil(t.dueDate) >= 0 && daysUntil(t.dueDate) <= 21 && (!t.readinessAt || isoOf(new Date(t.readinessAt)) !== isoDay());
export const whenText = (date: string) => { const n = daysUntil(date); return n === 0 ? "today" : n === 1 ? "tomorrow" : n < 0 ? "over" : `in ${n} days`; };

export function ReadinessButtons({ paper, onAnswer }: { paper: Task; onAnswer: (readiness: number) => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function answer(value: number) {
    setBusy(true);
    setError("");
    try {
      await onAnswer(value);
    } catch (e) {
      setError(messageOf(e));
    }
    setBusy(false);
  }
  return (
    <>
      <div className="flex flex-wrap gap-2" role="group" aria-label={`How ready are you for ${paper.title}?`}>
        {answers.map(([value, label]) => <button key={value} className={`btn ${paper.readiness === value ? "" : "btn-quiet bg-surface"}`} aria-pressed={paper.readiness === value} disabled={busy} onClick={() => answer(value)}>{label}</button>)}
      </div>
      {error && <p role="alert" className="text-danger">{error}</p>}
    </>
  );
}

/** Asks once a day, on the tasks page, about the nearest paper. */
export function ReadinessCard({ paper, onAnswer }: { paper: Task; onAnswer: (readiness: number) => Promise<void> }) {
  return (
    <section className="readiness panel grid gap-3 p-5" aria-label="Paper check-in">
      <h2 className="text-2xl font-medium">{paper.title} is {whenText(paper.dueDate)}. How ready are you?</h2>
      <ReadinessButtons paper={paper} onAnswer={onAnswer} />
    </section>
  );
}
