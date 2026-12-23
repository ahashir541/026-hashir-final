"use client";

import { Mic } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { app } from "@/lib/config";

const { question, answer } = app.home.voice;
const bars = [30, 55, 80, 45, 95, 60, 35, 75, 100, 50, 70, 40, 85, 55, 30, 65, 90, 45, 60, 35];

export function VoiceDemo() {
  const [heard, setHeard] = useState(question.length);
  const [phase, setPhase] = useState<"idle" | "listening" | "answered">("answered");
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);

  useEffect(() => () => clearInterval(timer.current), []);

  function play() {
    clearInterval(timer.current);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let n = 0;
    setHeard(0);
    setPhase("listening");
    timer.current = setInterval(() => {
      n += 1;
      setHeard(n);
      if (n >= question.length) {
        clearInterval(timer.current);
        setPhase("answered");
      }
    }, 45);
  }

  return (
    <div className="grid gap-6">
      <button className="voice group flex items-center gap-5 text-left" onClick={play} data-playing={phase === "listening"} aria-label="Play the voice example">
        <span className="grid size-16 shrink-0 place-items-center rounded-full bg-brand text-brand-ink transition-transform duration-200 group-hover:scale-105 group-active:scale-95"><Mic size={26} aria-hidden /></span>
        <span className="flex h-16 flex-1 items-center gap-1" aria-hidden>
          {bars.map((h, i) => <span key={i} className="bar" style={{ height: `${h}%`, animationDelay: `${(i % 7) * -90}ms` }} />)}
        </span>
      </button>
      <div className="min-h-36 text-xl">
        <p className="font-semibold">{question.slice(0, heard)}{phase === "listening" && <span aria-hidden>|</span>}</p>
        {phase === "answered" && <p key={heard} className="rise mt-3 text-muted">{answer}</p>}
      </div>
      <p className="text-sm text-muted">Example conversation. Press the microphone to replay it.</p>
    </div>
  );
}
