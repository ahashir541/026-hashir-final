"use client";

import { useEffect, useRef, useState } from "react";
import { messageOf, type Task } from "@/lib/api";

export function DeleteDialog({ task, onDelete, onClose }: { task: Task; onDelete: () => Promise<void>; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  useEffect(() => { dialog.current?.showModal(); }, []);

  async function remove() {
    setBusy(true);
    setProblem("");
    try {
      await onDelete();
    } catch (e) {
      setProblem(messageOf(e));
      setBusy(false);
    }
  }
  return (
    <dialog ref={dialog} onClose={onClose} className="panel m-auto w-[min(92vw,26rem)] p-6 backdrop:bg-black/50" aria-labelledby="delete-title">
      <h2 id="delete-title" className="text-2xl font-extrabold">Delete this task?</h2>
      <p className="mt-2 break-words">“{task.title}” will be removed. This cannot be undone.</p>
      {problem && <p role="alert" className="mt-3 text-danger">{problem}</p>}
      <div className="mt-6 flex justify-end gap-2">
        <button className="btn btn-quiet" autoFocus onClick={() => dialog.current?.close()}>Keep task</button>
        <button className="btn btn-danger" disabled={busy} onClick={remove}>{busy ? "Deleting…" : "Delete task"}</button>
      </div>
    </dialog>
  );
}
