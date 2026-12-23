"use client";

import { Mic, Square, WandSparkles } from "lucide-react";
import { useState } from "react";
import { api, messageOf, type TaskInput } from "@/lib/api";
import { languages, useMic } from "@/lib/use-mic";

/** One sentence, typed or spoken, becomes a filled-in form. The student still checks and saves it. */
export function QuickAdd({ onDraft }: { onDraft: (task: TaskInput) => void }) {
  const [text, setText] = useState("");
  const [language, setLanguage] = useState("en-US");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function fill(sentence: string) {
    if (busy || !sentence.trim()) return;
    setText(sentence);
    setBusy(true);
    setError("");
    try {
      onDraft(await api.draft(sentence));
      setText("");
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  }
  const mic = useMic(fill, setError);

  return (
    <form className="quick-add grid gap-2" onSubmit={(e) => { e.preventDefault(); fill(text); }}>
      <label htmlFor="sentence" className="font-semibold">Describe a task in one sentence</label>
      <div className="flex flex-wrap gap-2">
        <select className="field w-auto" aria-label="Voice language" value={language} onChange={(e) => setLanguage(e.target.value)}>
          {languages.map(([code, label]) => <option key={code} value={code}>{label}</option>)}
        </select>
        <button type="button" className={`btn ${mic.listening ? "" : "btn-quiet"}`} disabled={busy} onClick={() => mic.toggle(language)} aria-label={mic.listening ? "Stop listening" : "Say the task"}>{mic.listening ? <Square size={18} /> : <Mic size={18} />}</button>
        <input id="sentence" className="field min-w-48 flex-1" value={text} maxLength={500} dir="auto" onChange={(e) => setText(e.target.value)} placeholder={mic.listening ? "Listening…" : "Submit physics lab tomorrow, high priority"} />
        <button className="btn" disabled={busy || !text.trim()}><WandSparkles size={18} aria-hidden /> {busy ? "Reading…" : "Fill the form"}</button>
      </div>
      {error && <p role="alert" className="text-danger">{error}</p>}
    </form>
  );
}
