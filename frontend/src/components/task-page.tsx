"use client";

import { CalendarRange, ChartNoAxesColumn, Columns2, Grid2x2, Command as CommandIcon, Download } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api, messageOf, useSession, type AiAction, type Task, type TaskChanges, type TaskInput } from "@/lib/api";
import { burst } from "@/lib/burst";
import { dueText } from "@/lib/dates";
import { getPrefs, usePrefs } from "@/lib/prefs";
import { useStudent } from "@/lib/use-student";
import { useTasks } from "@/lib/use-tasks";
import { CommandPalette, type Command } from "./command-palette";
import { DeleteDialog } from "./delete-dialog";
import { GuideDialog } from "./guide-dialog";
import { Horizon } from "./horizon";
import { LoadError, Loading } from "./load-state";
import { ReadinessCard, needsAnswer } from "./readiness";
import { ProgressView } from "./progress-view";
import { Matrix } from "./matrix";
import { AiBar } from "./quick-add";
import { StepsDialog } from "./steps-dialog";
import { TaskFilters } from "./task-filters";
import { TaskForm } from "./task-form";
import { TaskList } from "./task-list";
import { TaskSummary } from "./task-summary";
import { WeekStrip } from "./week-strip";

export const empty: TaskInput = { title: "", description: "", priority: "Medium", dueDate: "", kind: "Assignment", courseId: null, repeats: "Never" };
const views = [["Board", Columns2], ["Horizon", CalendarRange], ["Matrix", Grid2x2], ["Progress", ChartNoAxesColumn]] as const;
type View = (typeof views)[number][0];

/** Starts again with a clean list whenever someone signs in or out. */
export function TaskPage({ course }: { course: string }) {
  const session = useSession();
  if (session === undefined) return <Loading />;
  return <Tasks key={session?.user.email ?? "guest"} guest={!session} startCourse={course} />;
}

function Tasks({ guest, startCourse }: { guest: boolean; startCourse: string }) {
  const router = useRouter();
  const { tasks, loadError, retry, reload, put, drop, change } = useTasks();
  const { courses, profile, problem } = useStudent(guest, reload);
  const { hide } = usePrefs();
  const [course, setCourse] = useState(startCourse);
  const [view, setView] = useState<View>(() => views.find(([name]) => name === getPrefs().view)?.[0] ?? "Board");
  const [notice, setNotice] = useState<{ text: string; undo?: () => void } | null>(null);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [day, setDay] = useState("");
  const [form, setForm] = useState<{ task?: Task; start: TaskInput } | null>(null);
  const [deleting, setDeleting] = useState<Task | null>(null);
  const [splitting, setSplitting] = useState<Task | null>(null);
  const [guiding, setGuiding] = useState<Task | null>(null);
  const [palette, setPalette] = useState(false);
  const searchBox = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 7000);
    return () => clearTimeout(timer);
  }, [notice]);

  // Ctrl+K opens the commands. N adds a task and / searches, except while typing.
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (document.querySelector("dialog[open]")) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPalette(true); return; }
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as Element).closest("input, textarea, select")) return;
      if (e.key.toLowerCase() === "n") { e.preventDefault(); setForm({ start: empty }); }
      if (e.key === "/" && searchBox.current) { e.preventDefault(); searchBox.current.focus(); }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);

  if (loadError) return <LoadError message={loadError} onRetry={retry} />;
  if (!tasks) return <Loading />;

  const edit = (task: Task) => setForm({ task, start: task });

  async function save(input: TaskInput) {
    const old = form?.task;
    put(old ? await api.update(old.id, input) : await api.create(input));
    setForm(null);
    setNotice({ text: old ? "Task updated." : "Task added." });
  }
  /** One quick change with an Undo button: a new status or a new day. */
  async function quick(task: Task, changes: TaskChanges, text: string, back?: TaskChanges) {
    setBusyId(task.id);
    setError("");
    setNotice(null);
    if (changes.status === "Done") burst(document.querySelector(`[data-task="${task.id}"]`));
    try {
      const saved = await change(task, changes);
      if (changes.status === "Done" && task.repeats !== "Never") reload();
      setNotice({ text, undo: back && (() => quick(saved, back, "Undone.")) });
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusyId("");
    }
  }
  async function remove(task: Task) {
    await api.remove(task.id);
    drop(task.id);
    setDeleting(null);
    setNotice({ text: "Task deleted." });
  }

  /** Does what the assistant understood. Undo takes all of it back; a deletion always asks first. */
  async function operate(actions: AiAction[]) {
    const said: string[] = [], back: (() => Promise<unknown>)[] = [];
    let again = false;
    for (const action of actions) {
      if (action.do === "open") { router.push(`/${action.page}`); continue; }
      if (action.do === "add") {
        const input = { ...empty, ...action.task };
        if (!input.dueDate) { setForm({ start: input }); continue; } // the student picks the day
        const saved = await api.create(input);
        put(saved);
        said.push(`Added “${saved.title}”, ${dueText(saved.dueDate).toLowerCase()}.`);
        back.push(async () => { await api.remove(saved.id); drop(saved.id); });
        continue;
      }
      const task = tasks!.find((t) => t.id === action.id);
      if (!task) continue;
      if (action.do === "delete") { setDeleting(task); continue; }
      put(await api.patch(task.id, action.changes));
      const { status, ...others } = action.changes;
      said.push(status ? `“${task.title}” is ${status.toLowerCase()}.` : `“${task.title}” updated.`);
      if (status === "Done" && task.repeats !== "Never") again = true;
      back.push(async () => { put(await api.patch(task.id, Object.fromEntries([...(status ? ["status"] : []), ...Object.keys(others)].map((key) => [key, task[key as keyof Task]])))); });
    }
    if (again) reload();
    if (said.length) setNotice({ text: said.join(" "), undo: again ? undefined : () => { setNotice(null); Promise.all(back.map((f) => f())).then(() => setNotice({ text: "Undone." }), (e) => setError(messageOf(e))); } });
  }

  const term = search.trim().toLowerCase();
  const matching = tasks.filter((t) => `${t.title} ${t.description}`.toLowerCase().includes(term));
  const shown = matching.filter((t) => (!day || t.dueDate === day) && (!course || t.courseId === course));
  const paper = tasks.find(needsAnswer);

  function exportCsv() {
    // A leading quote stops spreadsheet apps running cell text as a formula.
    const cell = (v: string) => `"${v.replace(/^([=+\-@\t\r])/, "'$1").replaceAll('"', '""')}"`;
    const rows = shown.filter((t) => !status || t.status === status).map((t) => [t.title, t.description, t.kind, courses.find((c) => c.id === t.courseId)?.name ?? "", t.priority, t.dueDate, t.status].map(cell).join(","));
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob(["\ufeff" + ["Title,Description,Type,Course,Priority,Due date,Status", ...rows].join("\r\n")], { type: "text/csv" }));
    link.download = "tasks.csv";
    link.click();
    URL.revokeObjectURL(link.href);
  }

  const commands: Command[] = [
    { id: "add", label: "Add task", hint: "N", run: () => setForm({ start: empty }) },
    ...views.map(([name]) => ({ id: name, label: `Show ${name.toLowerCase()}`, run: () => setView(name) })),
    { id: "courses", label: "Open courses", run: () => router.push("/courses") },
    { id: "papers", label: "Open papers", run: () => router.push("/papers") },
    { id: "focus", label: "Start a focus session", run: () => router.push("/focus") },
    { id: "ask", label: "Ask the assistant", run: () => router.push("/assistant") },
    { id: "csv", label: "Export CSV", run: exportCsv },
    ...tasks.map((t) => ({ id: t.id, label: t.title, hint: t.status === "Done" ? "Done" : dueText(t.dueDate), run: () => edit(t) })),
  ];

  return (
    <div className="page-in grid gap-6">
      <TaskSummary tasks={tasks} onAdd={() => setForm({ start: empty })} />
      {!guest && profile && !courses.length && <p>Next, <Link href="/courses" className="font-semibold text-brand underline underline-offset-4">add your courses</Link> or <Link href="/connect" className="font-semibold text-brand underline underline-offset-4">connect your university</Link>.</p>}
      {problem && <p role="alert" className="text-danger">{problem} <Link href="/connect" className="font-semibold underline underline-offset-4">Check the connection</Link></p>}
      {paper && !hide.includes("question") && <ReadinessCard key={paper.id} paper={paper} onAnswer={async (readiness) => { put(await api.patch(paper.id, { readiness })); }} />}
      {!hide.includes("sentence") && <AiBar onActions={operate} />}
      <div className="flex flex-wrap items-center gap-2 border-b border-line">
        <div className="flex flex-wrap" role="group" aria-label="View">
          {views.map(([name, Icon]) => (
            <button key={name} aria-pressed={view === name} onClick={() => setView(name)} className={`view-tab flex min-h-12 items-center gap-2 px-2 font-bold sm:px-4 sm:text-lg ${view === name ? "text-brand" : "text-muted"}`}><Icon size={20} className="hidden sm:block" aria-hidden /> {name}</button>
          ))}
        </div>
        <div className="flex gap-2 pb-2 sm:ml-auto">
          <button className="btn btn-quiet" onClick={() => setPalette(true)}><CommandIcon size={18} aria-hidden /> Commands <kbd className="hidden text-sm font-normal text-muted sm:inline">Ctrl K</kbd></button>
          <button className="btn btn-quiet" onClick={exportCsv} disabled={!shown.length}><Download size={18} aria-hidden /> Export CSV</button>
        </div>
      </div>
      {error && <p role="alert" className="text-danger">{error}</p>}

      {view === "Board" && <>
        <TaskFilters ref={searchBox} search={search} onSearch={setSearch} status={status} onStatus={setStatus} courses={courses} course={course} onCourse={setCourse} />
        {tasks.length > 0 && !shown.length ? (
          <p className="panel p-8 text-center text-muted">No task matches. <button className="font-semibold text-brand underline underline-offset-4" onClick={() => { setSearch(""); setDay(""); setStatus(""); setCourse(""); }}>Clear search and filters</button></p>
        ) : (
          <TaskList tasks={shown} courses={courses} status={status} busyId={busyId} onMove={(t, to) => quick(t, { status: to }, `“${t.title}” is ${to.toLowerCase()}.`, { status: t.status })} onEdit={edit} onDelete={setDeleting} onSteps={setSplitting} onGuide={setGuiding} />
        )}
        {!hide.includes("week") && <WeekStrip tasks={tasks} day={day} onDay={setDay} />}
      </>}
      {view === "Horizon" && <Horizon items={tasks.filter((t) => t.status === "Pending")} onOpen={(id) => edit(tasks.find((t) => t.id === id)!)} onMove={(id, dueDate) => { const t = tasks.find((x) => x.id === id)!; quick(t, { dueDate }, `“${t.title}” moved. ${dueText(dueDate)}.`, { dueDate: t.dueDate }); }} />}
      {view === "Matrix" && <Matrix tasks={tasks} courses={courses} onOpen={edit} />}
      {view === "Progress" && <ProgressView tasks={tasks} />}
      {guest && <p>This is the shared guest list, so anyone can change it. <Link href="/login?mode=signup" className="font-semibold text-brand underline underline-offset-4">Create an account</Link> for a private one, or see <Link href="/about" className="font-semibold text-brand underline underline-offset-4">what the app can do</Link>.</p>}

      <div role="status" className="fixed inset-x-0 bottom-5 z-30 mx-auto w-fit max-w-[92vw]">
        {notice && <div className="toast flex items-center gap-4 rounded-xl bg-ink py-2 pl-5 pr-2 font-semibold text-canvas shadow-xl"><span className="min-w-0 break-words py-2">{notice.text}</span>{notice.undo && <button className="min-h-11 rounded-lg px-4 font-bold underline underline-offset-4" onClick={notice.undo}>Undo</button>}</div>}
      </div>
      {form && <TaskForm heading={form.task ? "Edit task" : "Add task"} start={form.start} courses={courses} onSave={save} onClose={() => setForm(null)} />}
      {deleting && <DeleteDialog task={deleting} onDelete={() => remove(deleting)} onClose={() => setDeleting(null)} />}
      {splitting && <StepsDialog task={splitting} onSave={async (steps) => { put(await api.patch(splitting.id, { steps })); setSplitting(null); setNotice({ text: "Steps saved." }); }} onClose={() => setSplitting(null)} />}
      {guiding && <GuideDialog task={guiding} onSave={async (steps) => { put(await api.patch(guiding.id, { steps })); setGuiding(null); setNotice({ text: "Steps saved." }); }} onClose={() => setGuiding(null)} />}
      {palette && <CommandPalette commands={commands} onClose={() => setPalette(false)} />}
    </div>
  );
}
