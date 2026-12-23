"use client";

import { ArrowRight, Bot, CalendarClock, GraduationCap, ListChecks, NotebookText, Timer } from "lucide-react";
import Link from "next/link";
import { InstallApp } from "@/components/install-app";
import { InkCanvas } from "@/components/ink-canvas";
import { DeskCover } from "@/components/desk-cover";
import { useSession } from "@/lib/api";
import { app } from "@/lib/config";

const parts = [
  { href: "/tasks", title: "Tasks", text: "Add, edit, finish and filter", color: "sky", icon: ListChecks },
  { href: "/courses", title: "Courses", text: "Timetable, marks, attendance", color: "lime", icon: NotebookText },
  { href: "/papers", title: "Papers", text: "Countdown and topics", color: "coral", icon: GraduationCap },
  { href: "/routine", title: "Routine", text: "Vacation timings and targets", color: "violet", icon: CalendarClock },
  { href: "/focus", title: "Focus", text: "Timer and study plan", color: "amber", icon: Timer },
  { href: "/assistant", title: "Ask", text: "Questions by text or voice", color: "pink", icon: Bot },
];

export function Hero() {
  const session = useSession();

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
        <div className="mx-auto max-w-4xl pb-9 pt-10 text-center sm:pt-12">
          <h1 className="rise text-[clamp(2.4rem,5.4vw,4.4rem)] font-medium leading-[1.04]">{app.tagline}</h1>
          <p className="rise mx-auto mt-5 max-w-2xl text-lg" style={{ animationDelay: "120ms" }}>{app.description}</p>
          <div className="rise mt-7 flex flex-wrap justify-center gap-3" style={{ animationDelay: "220ms" }}>
            <Link href="/tasks" className="btn btn-hero">Open tasks <ArrowRight size={18} className="nudge" aria-hidden /></Link>
            {!session && <Link href="/login?mode=signup" className="btn btn-hero-quiet">Create a free account</Link>}
            <InstallApp />
          </div>
        </div>

        <nav aria-label="Parts of the app" className="rise mx-auto grid max-w-5xl gap-3 pb-6 sm:grid-cols-2 sm:gap-4 sm:pb-10 lg:grid-cols-3" style={{ animationDelay: "320ms" }}>
          {parts.map(({ href, title, text, color, icon: Icon }) => (
            <Link key={href} href={href} className="note group flex items-center gap-4 p-4 text-ink" data-color={color}>
              <Icon size={28} className="shrink-0" aria-hidden />
              <span className="min-w-0 flex-1"><span className="block text-lg font-bold">{title}</span><span className="block text-muted">{text}</span></span>
              <ArrowRight size={18} className="shrink-0 transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
          ))}
        </nav>
      </div>
    </section>
  );
}
