"use client";

import { Download, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { api, messageOf, useSession, type Status, type Task, type TaskInput } from "@/lib/api";
import { DeleteDialog } from "./delete-dialog";
import { QuickAdd } from "./quick-add";
import { TaskFilters } from "./task-filters";
import { TaskForm } from "./task-form";
import { TaskList } from "./task-list";
import { TaskSummary } from "./task-summary";
import { WeekStrip } from "./week-strip";

const empty: TaskInput = { title: "", description: "", priority: "Medium", dueDate: "" };
const byDate = (a: Task, b: Task) => a.dueDate.localeCompare(b.dueDate) || a.createdAt.localeCompare(b.createdAt);

/** Starts again with a clean list whenever someone signs in or out. */
export function TaskPage() {
  const session = useSession();
  if (session === undefined) return <Loading />;
  return <Tasks key={session?.user.email ?? "guest"} guest={!session} />;
}

const Loading = () => <p role="status" className="py-20 text-center text-xl font-semibold text-muted">Loading…</p>;

function Tasks({ guest }: { guest: boolean }) {
  const [tasks, setTasks] = useState<Task[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [day, setDay] = useState("");
  const [form, setForm] = useState<{ task?: Task; start: TaskInput } | null>(null);
  const [deleting, setDeleting] = useState<Task | null>(null);

  const load = useCallback(async () => {
    try {
      const list = await api.list();
      setTasks(list);
      setLoadError("");
    } catch (e) {
      setLoadError(messageOf(e));
    }
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state changes only after the API answers
    load();
  }, [load]);

  if (loadError) return (
    <div role="alert" className="panel mx-auto grid max-w-lg justify-items-start gap-4 p-8">
      <h1 className="text-3xl font-extrabold">Your tasks did not load</h1>
      <p className="text-muted">{loadError}</p>
      <button className="btn" onClick={() => { setLoadError(""); load(); }}><RefreshCw size={18} aria-hidden /> Try again</button>
    </div>
  );
  if (!tasks) return <Loading />;

  const put = (task: Task) => setTasks((list) => [...list!.filter((t) => t.id !== task.id), task].sort(byDate));

  async function save(input: TaskInput) {
    const old = form?.task;
    put(old ? await api.update(old.id, input) : await api.create(input));
    setForm(null);
    setNotice(old ? "Task updated." : "Task added.");
  }
  async function move(task: Task, to: Status) {
    setBusyId(task.id);
    setError("");
    try {
      put(await api.setStatus(task.id, to));
      setNotice(`“${task.title}” is ${to.toLowerCase()}.`);
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusyId("");
    }
  }
  async function remove(task: Task) {
    await api.remove(task.id);
    setTasks((list) => list!.filter((t) => t.id !== task.id));
    setDeleting(null);
    setNotice("Task deleted.");
  }

  const term = search.trim().toLowerCase();
  const shown = tasks.filter((t) => (!day || t.dueDate === day) && `${t.title} ${t.description}`.toLowerCase().includes(term));

  function exportCsv() {
    // A leading quote stops spreadsheet apps running cell text as a formula.
    const cell = (v: string) => `"${v.replace(/^([=+\-@\t\r])/, "'$1").replaceAll('"', '""')}"`;
    const rows = shown.filter((t) => !status || t.status === status).map((t) => [t.title, t.description, t.priority, t.dueDate, t.status].map(cell).join(","));
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob(["\ufeff" + ["Title,Description,Priority,Due date,Status", ...rows].join("\r\n")], { type: "text/csv" }));
    link.download = "tasks.csv";
    link.click();
    URL.revokeObjectURL(link.href);
  }

  return (
    <div className="page-in grid gap-6">
      <TaskSummary tasks={tasks} onAdd={() => setForm({ start: empty })} />
      {guest && <p>This is the shared guest list, so anyone can change it. <Link href="/login?mode=signup" className="font-semibold text-brand underline underline-offset-4">Create an account</Link> for a private one.</p>}
      <QuickAdd onDraft={(start) => setForm({ start })} />
      <WeekStrip tasks={tasks} day={day} onDay={setDay} />
      <TaskFilters search={search} onSearch={setSearch} status={status} onStatus={setStatus} />
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-3">
        <p role="status" className="font-semibold text-brand">{notice}</p>
        <button className="btn btn-quiet" onClick={exportCsv} disabled={!shown.length}><Download size={18} aria-hidden /> Export CSV</button>
      </div>
      {error && <p role="alert" className="text-danger">{error}</p>}
      {tasks.length > 0 && !shown.length ? (
        <p className="panel p-8 text-center text-muted">No task matches. <button className="font-semibold text-brand underline underline-offset-4" onClick={() => { setSearch(""); setDay(""); setStatus(""); }}>Clear search and filters</button></p>
      ) : (
        <TaskList tasks={shown} status={status} busyId={busyId} onMove={move} onEdit={(task) => setForm({ task, start: task })} onDelete={setDeleting} />
      )}
      {form && <TaskForm heading={form.task ? "Edit task" : "Add task"} start={form.start} onSave={save} onClose={() => setForm(null)} />}
      {deleting && <DeleteDialog task={deleting} onDelete={() => remove(deleting)} onClose={() => setDeleting(null)} />}
    </div>
  );
}
