"use client";

import { useEffect, useRef, useState } from "react";

export type Command = { id: string; label: string; hint?: string; run: () => void };

/** Everything one search away: type, use the arrow keys, press Enter. */
export function CommandPalette({ commands, onClose }: { commands: Command[]; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [text, setText] = useState("");
  const [at, setAt] = useState(0);
  useEffect(() => { dialog.current?.showModal(); }, []);
  const found = commands.filter((c) => c.label.toLowerCase().includes(text.trim().toLowerCase())).slice(0, 9);
  const choose = (command?: Command) => {
    if (!command) return;
    dialog.current?.close();
    command.run();
  };
  function keys(e: React.KeyboardEvent) {
    if (e.key === "Enter") { e.preventDefault(); choose(found[at]); }
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (step && found.length) { e.preventDefault(); setAt((at + step + found.length) % found.length); }
  }
  return (
    <dialog ref={dialog} onClose={onClose} className="panel mx-auto mt-[12vh] w-[min(92vw,36rem)] p-3 backdrop:bg-black/50" aria-label="Commands">
      <input className="field text-lg" autoFocus role="combobox" aria-expanded aria-controls="commands" aria-activedescendant={found[at] && `command-${found[at].id}`} aria-label="Search commands and tasks" placeholder="Type a command or a task" value={text} onKeyDown={keys} onChange={(e) => { setText(e.target.value); setAt(0); }} />
      <ul id="commands" role="listbox" aria-label="Results" className="mt-2">
        {found.map((c, i) => (
          <li key={c.id} id={`command-${c.id}`} role="option" aria-selected={i === at} onPointerMove={() => setAt(i)} onClick={() => choose(c)} className={`flex min-h-11 cursor-pointer items-center justify-between gap-4 rounded-lg px-3 ${i === at ? "bg-brand text-brand-ink" : ""}`}>
            <span className="min-w-0 truncate font-semibold">{c.label}</span>
            {c.hint && <span className={`shrink-0 text-sm ${i === at ? "" : "text-muted"}`}>{c.hint}</span>}
          </li>
        ))}
        {!found.length && <li className="px-3 py-4 text-muted">Nothing found.</li>}
      </ul>
    </dialog>
  );
}
