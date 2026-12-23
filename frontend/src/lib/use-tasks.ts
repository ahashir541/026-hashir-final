import { useCallback, useEffect, useState } from "react";
import { api, messageOf, type Task, type TaskChanges } from "./api";

const byDate = (a: Task, b: Task) => a.dueDate.localeCompare(b.dueDate) || a.createdAt.localeCompare(b.createdAt);

/** Loads the tasks from the API and keeps the list fresh when the student comes back to the tab. */
export function useTasks() {
  const [tasks, setTasks] = useState<Task[] | null>(null);
  const [loadError, setLoadError] = useState("");

  const load = useCallback(async (quiet = false) => {
    try {
      const list = await api.list();
      setTasks(list);
      setLoadError("");
    } catch (e) {
      if (!quiet) setLoadError(messageOf(e));
    }
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state changes only after the API answers
    load();
    const back = () => { if (document.visibilityState === "visible") load(true); };
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, [load]);

  const put = useCallback((task: Task) => setTasks((list) => [...(list ?? []).filter((t) => t.id !== task.id), task].sort(byDate)), []);
  const drop = useCallback((id: string) => setTasks((list) => (list ?? []).filter((t) => t.id !== id)), []);
  /** Shows the change at once, then saves it. If saving fails the old task comes back. */
  const change = useCallback(async (task: Task, changes: TaskChanges) => {
    put({ ...task, ...changes });
    try {
      const saved = await api.patch(task.id, changes);
      put(saved);
      return saved;
    } catch (e) {
      put(task);
      throw e;
    }
  }, [put]);

  // Tells the reminders in the header that the list changed.
  useEffect(() => { if (tasks) window.dispatchEvent(new CustomEvent("tasks", { detail: tasks })); }, [tasks]);

  const retry = () => { setLoadError(""); load(); };
  const reload = useCallback(() => { load(true); }, [load]);
  return { tasks, loadError, retry, reload, put, drop, change };
}
