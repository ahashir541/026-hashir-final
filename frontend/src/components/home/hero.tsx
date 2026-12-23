"use client";

import { ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { DragCard } from "@/components/drag-card";
import { InstallApp } from "@/components/install-app";
import { InkCanvas } from "@/components/ink-canvas";
import { DeskCover } from "@/components/desk-cover";
import { app } from "@/lib/config";

const { notes } = app.home;

export function Hero({ children }: { children: React.ReactNode }) {
  const [done, setDone] = useState<string[]>([notes[0].items[0]]);
  const toggle = (item: string) => setDone((d) => (d.includes(item) ? d.filter((x) => x !== item) : [...d, item]));

  function follow(e: React.PointerEvent<HTMLElement>) {
    if (e.pointerType !== "mouse") return;
    const box = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.cssText = `--x:${((e.clientX - box.left) / box.width) * 100}%;--y:${((e.clientY - box.top) / box.height) * 100}%`;
  }

  return (
    <section className="hero m-2 rounded-3xl sm:m-4" onPointerMove={follow} onPointerLeave={(e) => e.currentTarget.removeAttribute("style")}>
      <DeskCover />
      <InkCanvas />
      <div className="relative px-3 pt-3 sm:px-6 sm:pt-5">
        {children}
        <div className="mx-auto max-w-4xl pb-12 pt-14 text-center sm:pt-20">
          <h1 className="rise text-[clamp(2.6rem,6.4vw,5rem)] font-medium leading-[1.04]">{app.tagline}</h1>
          <p className="rise mx-auto mt-5 max-w-2xl text-lg" style={{ animationDelay: "120ms" }}>{app.description}</p>
          <div className="rise mt-7 flex flex-wrap justify-center gap-3" style={{ animationDelay: "220ms" }}>
            <Link href="/login?mode=signup" className="btn btn-hero">Create a free account <ArrowRight size={18} className="nudge" aria-hidden /></Link>
            <Link href="/tasks" className="btn btn-hero-quiet">Try it as a guest</Link>
            <InstallApp />
          </div>
        </div>

        <div className="rise mx-auto max-w-5xl rounded-t-2xl bg-[#fdfcfa] text-ink shadow-[0_-12px_60px_-20px_rgb(20_40_80/0.45)]" style={{ animationDelay: "320ms" }}>
          <div className="p-4 sm:p-6">
            <p className="mb-3 text-sm text-muted">Example notes. Tick a line, or pick a note up and drag it.</p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {notes.map(({ title, color, items }) => (
                <DragCard key={title} className="relative">
                  <div className="note h-full p-4" data-color={color}>
                    <h2 className="!font-sans text-lg font-bold !tracking-normal">{title}</h2>
                    <ul className="mt-1">
                      {items.map((item) => {
                        const checked = done.includes(item);
                        return (
                          <li key={item}>
                            <button className="flex min-h-11 w-full items-center gap-3 text-left" role="checkbox" aria-checked={checked} onClick={() => toggle(item)}>
                              <span className={`grid size-5 shrink-0 place-items-center rounded-md border-2 transition-colors ${checked ? "border-ink bg-ink text-white" : "border-muted"}`}><Check size={14} strokeWidth={3} className={`transition-transform duration-200 ${checked ? "scale-100" : "scale-0"}`} aria-hidden /></span>
                              <span className={`strike ${checked ? "is-done text-muted" : ""}`}>{item}</span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </DragCard>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
