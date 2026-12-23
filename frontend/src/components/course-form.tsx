"use client";

import { useEffect, useRef, useState } from "react";
import { messageOf, type Course, type CourseInput, type Meeting } from "@/lib/api";
import { colors, weekdays } from "@/lib/config";

type Props = { course?: Course; start: CourseInput; onSave: (input: CourseInput) => Promise<void>; onDelete: (course: Course) => Promise<void>; onClose: () => void };

export function CourseForm({ course, start, onSave, onDelete, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [meetings, setMeetings] = useState<Meeting[]>(start.meetings);
  const set = (i: number, change: Partial<Meeting>) => setMeetings((old) => old.map((m, n) => (n === i ? { ...m, ...change } : m)));
  const [asking, setAsking] = useState(false);
  useEffect(() => { dialog.current?.showModal(); }, []);

  async function run(work: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await work();
    } catch (e) {
      setError(messageOf(e));
      setBusy(false);
    }
  }
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget), read = (name: string) => String(data.get(name) ?? "").trim();
    if (!read("name")) return setError("Write the course name");
    if (meetings.some((m) => !m.start || m.end <= m.start)) return setError("Each class must end after it starts");
    run(() => onSave({ name: read("name"), code: read("code"), teacher: read("teacher"), color: read("color") as CourseInput["color"], meetings }));
  }
  return (
    <dialog ref={dialog} onClose={onClose} className="panel m-auto max-h-[92dvh] w-[min(94vw,34rem)] overflow-y-auto p-6 backdrop:bg-black/50" aria-labelledby="course-title">
      <form onSubmit={submit} noValidate className="grid gap-4">
        <h2 id="course-title" className="text-3xl font-medium">{course ? "Edit course" : "Add course"}</h2>
        <label className="grid gap-1 font-semibold">Course name<input name="name" className="field" dir="auto" maxLength={120} defaultValue={start.name} autoFocus /></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1 font-semibold">Code (optional)<input name="code" className="field" maxLength={30} defaultValue={start.code} /></label>
          <label className="grid gap-1 font-semibold">Teacher (optional)<input name="teacher" className="field" dir="auto" maxLength={80} defaultValue={start.teacher} /></label>
        </div>
        <fieldset>
          <legend className="font-semibold">Notebook colour</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {colors.map((c) => <label key={c} data-color={c} className="relative cursor-pointer rounded-lg has-checked:outline-3 has-checked:outline-offset-2 has-checked:outline-ink has-focus-visible:outline-3 has-focus-visible:outline-brand"><input type="radio" name="color" value={c} defaultChecked={c === start.color} className="sr-only" aria-label={c} /><span className="notebook block h-14 w-12" /></label>)}
          </div>
        </fieldset>
        <fieldset className="grid gap-2">
          <legend className="font-semibold">Class times (optional)</legend>
          {meetings.map((m, i) => (
            <div key={i} className="flex flex-wrap items-center gap-2 border-b border-line pb-2">
              <select className="field w-auto" aria-label={`Class ${i + 1} day`} value={m.day} onChange={(e) => set(i, { day: Number(e.target.value) })}>{weekdays.map((d, n) => <option key={d} value={n + 1}>{d}</option>)}</select>
              <input type="time" className="field w-auto" aria-label={`Class ${i + 1} starts`} value={m.start} onChange={(e) => set(i, { start: e.target.value })} />
              <input type="time" className="field w-auto" aria-label={`Class ${i + 1} ends`} value={m.end} onChange={(e) => set(i, { end: e.target.value })} />
              <input className="field w-28 flex-1" aria-label={`Class ${i + 1} room`} placeholder="Room" maxLength={40} value={m.room} onChange={(e) => set(i, { room: e.target.value })} />
              <button type="button" className="link-btn min-h-11 px-2 font-semibold" onClick={() => setMeetings((old) => old.filter((_, n) => n !== i))}>Remove</button>
            </div>
          ))}
          <button type="button" className="btn btn-quiet justify-self-start" disabled={meetings.length >= 14} onClick={() => setMeetings((old) => [...old, { day: 1, start: "09:00", end: "10:30", room: "" }])}>Add class time</button>
        </fieldset>
        {error && <p role="alert" className="text-danger">{error}</p>}
        {asking && course ? (
          <div className="grid gap-3 rounded-xl bg-canvas p-4">
            <p>Delete “{course.name}”? Its tasks stay, without a course.</p>
            <div className="flex flex-wrap gap-2"><button type="button" className="btn btn-quiet" onClick={() => setAsking(false)}>Keep course</button><button type="button" className="btn btn-danger" disabled={busy} onClick={() => run(() => onDelete(course))}>Delete course</button></div>
          </div>
        ) : (
          <div className="flex flex-wrap justify-end gap-2">
            {course && <button type="button" className="btn btn-quiet mr-auto text-danger" onClick={() => setAsking(true)}>Delete</button>}
            <button type="button" className="btn btn-quiet" onClick={() => dialog.current?.close()}>Cancel</button>
            <button className="btn" disabled={busy}>{busy ? "Saving…" : "Save course"}</button>
          </div>
        )}
      </form>
    </dialog>
  );
}
