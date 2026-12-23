"use client";

import { ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { DragCard } from "@/components/drag-card";
import { InkCanvas } from "@/components/ink-canvas";
import { app } from "@/lib/config";

const items = app.home.preview;
const words = app.tagline.split(" ");

export function Hero() {
  const [done, setDone] = useState<number[]>([0]);

  // Ticks off two examples once, then leaves the list for the visitor to try.
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timers = [1, 2].map((i) => setTimeout(() => setDone((d) => (d.includes(i) ? d : [...d, i])), 700 + i * 1000));
    return () => timers.forEach(clearTimeout);
  }, []);

  function follow(event: React.PointerEvent<HTMLElement>) {
    if (event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width, y = (event.clientY - box.top) / box.height;
    if (event.currentTarget.querySelector("[data-dragging=true]")) return;
    event.currentTarget.style.cssText = `--x:${x * 100}%;--y:${y * 100}%;--tilt-x:${(0.5 - y) * 5}deg;--tilt-y:${(x - 0.5) * 7}deg`;
  }

  const toggle = (i: number) => setDone((d) => (d.includes(i) ? d.filter((n) => n !== i) : [...d, i]));

  return (
    <section className="hero" onPointerMove={follow} onPointerLeave={(e) => e.currentTarget.removeAttribute("style")}>
      <InkCanvas />
      <div className="relative mx-auto grid max-w-6xl gap-12 px-5 pb-20 pt-14 md:grid-cols-[6fr_5fr] md:items-center md:pb-28 md:pt-20">
        <div>
          <h1 className="text-[clamp(2.75rem,5.7vw,4.5rem)] font-extrabold leading-[1]">
            {words.map((word, i) => (
              <span key={i}>
                <span className={`word ${i >= words.length - 2 ? "text-pop" : ""}`}><span style={{ animationDelay: `${i * 55}ms` }}>{word}</span></span>{" "}
              </span>
            ))}
          </h1>
          <p className="rise mt-6 max-w-prose text-lg" style={{ animationDelay: "450ms" }}>{app.description}</p>
          <div className="rise mt-8 flex flex-wrap gap-3" style={{ animationDelay: "550ms" }}>
            <Link href="/tasks" className="btn btn-hero">Open my tasks <ArrowRight size={18} className="nudge" aria-hidden /></Link>
            <a href="#how" className="btn btn-hero-quiet">See how it works</a>
          </div>
        </div>

        <div className="rise tilt" style={{ animationDelay: "350ms" }}>
          <DragCard className="rounded-2xl bg-surface p-5 text-ink shadow-[0_24px_60px_-20px_rgb(0_0_0/0.55)] sm:p-6">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="text-2xl font-extrabold">{app.home.previewTitle}</h2>
              <p className="tabular-nums text-muted" aria-live="polite">{done.length} of {items.length} done</p>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-brand-soft">
              <div className="h-full origin-left rounded-full bg-brand transition-transform duration-500" style={{ transform: `scaleX(${done.length / items.length})` }} />
            </div>
            <ul className="mt-4">
              {items.map(([title, note], i) => {
                const checked = done.includes(i);
                return (
                  <li key={title}>
                    <button className="row group flex w-full items-center gap-3 rounded-lg px-2 py-3 text-left" role="checkbox" aria-checked={checked} onClick={() => toggle(i)}>
                      <span className={`grid size-6 shrink-0 place-items-center rounded-md border-2 transition-colors duration-200 ${checked ? "border-brand bg-brand text-brand-ink" : "border-muted group-hover:border-brand"}`}>
                        <Check size={16} strokeWidth={3} className={`transition-transform duration-200 ${checked ? "scale-100" : "scale-0"}`} aria-hidden />
                      </span>
                      <span className="min-w-0">
                        <span className={`strike font-semibold ${checked ? "is-done text-muted" : ""}`}>{title}</span>
                        <span className="block text-sm text-muted">{note}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="mt-2 px-2 text-sm text-muted">Example list. Tick one, or drag the card.</p>
          </DragCard>
        </div>
      </div>
    </section>
  );
}
