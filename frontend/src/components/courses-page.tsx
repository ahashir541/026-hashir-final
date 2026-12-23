"use client";

import { Pencil, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { api, useSession, type Course, type CourseInput } from "@/lib/api";
import { colors } from "@/lib/config";
import { dueText } from "@/lib/dates";
import { useStudent } from "@/lib/use-student";
import { useTasks } from "@/lib/use-tasks";
import { CourseBoard } from "./course-board";
import { CourseForm } from "./course-form";
import { Grades } from "./grades";
import { LoadError, Loading } from "./load-state";
import { SignInFirst } from "./sign-in-first";
import { Timetable } from "./timetable";

export function CoursesPage() {
  const session = useSession();
  if (session === undefined) return <Loading />;
  if (!session) return <SignInFirst title="A notebook for every course" text="Courses belong to you alone, so they need an account. Any university and any subject will do." />;
  return <Courses key={session.user.email} />;
}

function Courses() {
  const { tasks, loadError, retry, reload, change } = useTasks();
  const { courses, setCourses, profile, problem } = useStudent(false, reload);
  const [form, setForm] = useState<{ course?: Course; start: CourseInput } | null>(null);
  if (loadError) return <LoadError message={loadError} onRetry={retry} />;
  if (!tasks || (!profile && !problem)) return <Loading />;

  async function save(input: CourseInput) {
    const old = form?.course;
    const saved = old ? await api.saveCourse(old.id, input) : await api.addCourse(input);
    setCourses((list) => (old ? list.map((c) => (c.id === saved.id ? saved : c)) : [...list, saved]));
    setForm(null);
  }
  async function remove(course: Course) {
    await api.removeCourse(course.id);
    setCourses((list) => list.filter((c) => c.id !== course.id));
    setForm(null);
    reload();
  }
  return (
    <div className="page-in grid gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-5xl font-medium">Courses</h1>
          {profile?.university && <p className="mt-1 text-lg text-muted">{[profile.university, profile.program, profile.semester && `Semester ${profile.semester}`].filter(Boolean).join(", ")}</p>}
        </div>
        <button className="btn" onClick={() => setForm({ start: { name: "", code: "", teacher: "", color: colors[courses.length % colors.length], meetings: [] } })}><Plus size={18} aria-hidden /> Add course</button>
      </div>
      {problem && <p role="alert" className="text-danger">{problem}</p>}
      {courses.length ? (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,15rem),1fr))] gap-6">
          {courses.map((c) => {
            const open = tasks.filter((t) => t.courseId === c.id && t.status === "Pending");
            return (
              <li key={c.id} className="course relative" data-color={c.color}>
                <Link href={`/tasks?course=${c.id}`} className="notebook-link block rounded-2xl">
                  <span className="notebook flex min-h-64 flex-col gap-1 py-5 pl-9 pr-5">
                    <span className="text-sm font-semibold">{c.code || " "}</span>
                    <span className="line-clamp-3 break-words font-display text-3xl font-medium leading-tight">{c.name}</span>
                    <span>{c.teacher}</span>
                    <span className="mt-auto rounded-lg bg-white/70 px-3 py-2"><strong>{open.length} pending</strong><span className="block truncate text-sm">{open[0] ? `${open[0].title}, ${dueText(open[0].dueDate).toLowerCase()}` : "Nothing waiting"}</span></span>
                  </span>
                </Link>
                <button className="absolute right-2 top-2 grid size-11 place-items-center rounded-full bg-white/70 hover:bg-white" aria-label={`Edit ${c.name}`} onClick={() => setForm({ course: c, start: c })}><Pencil size={18} /></button>
              </li>
            );
          })}
        </ul>
      ) : <p className="panel p-8 text-lg text-muted">No courses yet. Add the first one, or <Link href="/connect" className="font-semibold text-brand underline underline-offset-4">connect your university</Link> and they appear by themselves.</p>}
      {courses.length > 0 && <Timetable courses={courses} />}
      {courses.length > 0 && <Grades courses={courses} tasks={tasks} onTask={async (t, changes) => { await change(t, changes); }} onCourse={async (c, changes) => { const saved = await api.patchCourse(c.id, changes); setCourses((list) => list.map((x) => (x.id === saved.id ? saved : x))); }} />}
      <CourseBoard courses={courses} tasks={tasks} />
      {form && <CourseForm course={form.course} start={form.start} onSave={save} onDelete={remove} onClose={() => setForm(null)} />}
    </div>
  );
}
