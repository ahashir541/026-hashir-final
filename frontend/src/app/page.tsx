import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Hero } from "@/components/home/hero";
import { VoiceDemo } from "@/components/home/voice-demo";
import { InkCanvas } from "@/components/ink-canvas";
import { ThemePicker } from "@/components/theme-picker";
import { app } from "@/lib/config";

export default function Home() {
  return (
    <>
      <header className="bg-hero text-hero-ink">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <span className="font-display text-xl font-extrabold sm:text-2xl">{app.name}</span>
          <div className="flex items-center gap-2">
            <ThemePicker />
            <Link href="/login" className="btn btn-hero-quiet">Sign in</Link>
          </div>
        </div>
      </header>
      <main>
        <Hero />

        <section id="how" className="mx-auto max-w-6xl scroll-mt-6 px-5 py-20 md:py-28">
          <h2 className="reveal max-w-3xl text-4xl font-extrabold sm:text-6xl">{app.home.stepsTitle}</h2>
          <ol className="mt-10 border-t border-line">
            {app.home.steps.map(([title, text], i) => (
              <li key={title} className="reveal step grid gap-x-8 gap-y-1 border-b border-line py-7 sm:grid-cols-[4rem_2fr_3fr] sm:items-baseline">
                <span className="step-number font-display text-4xl font-extrabold tabular-nums text-brand">{i + 1}</span>
                <h3 className="text-2xl font-extrabold sm:text-3xl">{title}</h3>
                <p className="text-lg text-muted">{text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="border-y border-line bg-surface">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 md:grid-cols-2 md:items-center md:gap-16 md:py-28">
            <div className="reveal">
              <h2 className="text-4xl font-extrabold sm:text-6xl">{app.home.voice.title}</h2>
              <p className="mt-5 max-w-prose text-lg text-muted">{app.home.voice.text}</p>
            </div>
            <VoiceDemo />
          </div>
        </section>

        <section className="hero">
          <InkCanvas />
          <div className="relative mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-8 px-5 py-20 md:py-28">
          <h2 className="reveal max-w-2xl text-4xl font-extrabold sm:text-6xl">{app.home.closing}</h2>
          <Link href="/tasks" className="btn btn-hero">Open my tasks <ArrowRight size={18} className="nudge" aria-hidden /></Link>
          </div>
        </section>
      </main>
    </>
  );
}
