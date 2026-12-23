"use client";

import { Mic, Send, Square, Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { messageOf, send } from "@/lib/api";
import { app } from "@/lib/config";
import { languages, useMic } from "@/lib/use-mic";

type Message = { role: "user" | "assistant"; content: string };

export function Chat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [language, setLanguage] = useState("en-US");
  const [speak, setSpeak] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [messages]);
  useEffect(() => () => {
    window.speechSynthesis?.cancel();
  }, []);

  async function ask(question: string, aloud = false) {
    const content = question.trim();
    if (!content || busy) return;
    const history: Message[] = [...messages, { role: "user", content }];
    setMessages(history);
    setText("");
    setError("");
    setBusy(true);
    let reply = "";
    try {
      const res = await send("POST", "/api/assistant", { messages: history.slice(-12).map((m) => ({ ...m, content: m.content.slice(0, 4000) })) });
      const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader();
      for (let part = await reader.read(); !part.done; part = await reader.read()) {
        reply += part.value;
        setMessages([...history, { role: "assistant", content: reply }]);
      }
      if (!reply) throw new Error("The assistant sent an empty reply. Try again.");
      if (aloud && speak) {
        const speech = new SpeechSynthesisUtterance(reply);
        speech.lang = language;
        speechSynthesis.speak(speech);
      }
    } catch (e) {
      setMessages(messages);
      setText(content);
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  }

  const { listening, toggle } = useMic((spoken) => ask(spoken, true), setError);

  return (
    <div className="mx-auto flex h-[calc(100dvh-10rem)] min-h-96 max-w-3xl flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-4xl font-extrabold">Assistant</h1>
        <div className="flex gap-2">
          <select className="field w-32" aria-label="Voice language" value={language} onChange={(e) => setLanguage(e.target.value)}>
            {languages.map(([code, label]) => <option key={code} value={code}>{label}</option>)}
          </select>
          <button className="btn btn-quiet" aria-pressed={speak} onClick={() => { speechSynthesis.cancel(); setSpeak(!speak); }}>
            {speak ? <Volume2 size={18} aria-hidden /> : <VolumeX size={18} aria-hidden />} {speak ? "Voice on" : "Voice off"}
          </button>
        </div>
      </div>
      <div className="panel flex-1 overflow-y-auto p-5" aria-live="polite" aria-busy={busy}>
        {messages.length ? (
          <ul className="grid gap-4">
            {messages.map((m, i) => (
              <li key={i} className={`rise max-w-[85%] whitespace-pre-wrap break-words ${m.role === "user" ? "justify-self-end rounded-xl bg-brand-soft px-4 py-2" : ""}`} dir="auto">{m.content}</li>
            ))}
            {busy && messages.at(-1)?.role === "user" && <li className="text-muted">Thinking…</li>}
          </ul>
        ) : (
          <div className="grid justify-items-start gap-2">
            <p className="mb-2 text-muted">Ask about your tasks, or press the microphone and speak.</p>
            {app.assistantPrompts.map((p) => <button key={p} className="btn btn-quiet text-left" onClick={() => ask(p)}>{p}</button>)}
          </div>
        )}
        <div ref={end} />
      </div>
      {error && <p role="alert" className="text-danger">{error}</p>}
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); ask(text); }}>
        <button type="button" className={`btn ${listening ? "" : "btn-quiet"}`} onClick={() => toggle(language)} disabled={busy} aria-label={listening ? "Stop listening" : "Speak"}>{listening ? <Square size={18} /> : <Mic size={18} />}</button>
        <input className="field" aria-label="Message" placeholder={listening ? "Listening…" : "Type a question"} value={text} maxLength={4000} onChange={(e) => setText(e.target.value)} />
        <button className="btn" disabled={busy || !text.trim()} aria-label="Send"><Send size={18} /></button>
      </form>
    </div>
  );
}
