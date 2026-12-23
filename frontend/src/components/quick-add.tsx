"use client";

import { Mic, Square, WandSparkles } from "lucide-react";
import { useState } from "react";
import { api, messageOf, type AiAction } from "@/lib/api";
import { languages, useMic } from "@/lib/use-mic";

/** One sentence, typed or spoken, adds, changes, finishes or deletes tasks, opens a page, or gets an answer. */
export function AiBar({ onActions }: { onActions: (actions: AiAction[]) => Promise<void> }) {
  const [text, setText] = useState("");
  const [language, setLanguage] = useState("en-US");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [reply, setReply] = useState("");

  async function fill(sentence: string) {
    if (busy || !sentence.trim()) return;
    setText(sentence);
    setBusy(true);
    setError("");
    setReply("");
    try {
      const answer = await api.command(sentence);
      setReply(answer.reply);
      await onActions(answer.actions);
      setText("");
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  }
  const mic = useMic(fill, setError);

  return (
    <form className="quick-add grid gap-2" aria-label="Tell the assistant what to do" onSubmit={(e) => { e.preventDefault(); fill(text); }}>
      <div className="flex flex-wrap gap-2">
        <select className="field w-auto" aria-label="Voice language" value={language} onChange={(e) => setLanguage(e.target.value)}>
          {languages.map(([code, label]) => <option key={code} value={code}>{label}</option>)}
        </select>
        <button type="button" className={`btn ${mic.listening ? "" : "btn-quiet"}`} disabled={busy} onClick={() => mic.toggle(language)} aria-label={mic.listening ? "Stop listening" : "Say what to do"}>{mic.listening ? <Square size={18} /> : <Mic size={18} />}</button>
        <input id="sentence" aria-label="Tell the assistant what to do" className="field min-w-48 flex-1" value={text} maxLength={500} dir="auto" onChange={(e) => setText(e.target.value)} placeholder={mic.listening ? "Listening…" : "Say or type: add physics lab for Monday, mark SQL joins done…"} />
        <button className="btn" disabled={busy || !text.trim()}><WandSparkles size={18} aria-hidden /> {busy ? "Working…" : "Do it"}</button>
      </div>
      {reply && <p role="status" className="rounded-xl bg-brand-soft px-4 py-2">{reply}</p>}
      {error && <p role="alert" className="text-danger">{error}</p>}
    </form>
  );
}
