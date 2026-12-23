import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Hero } from "@/components/home/hero";
import { HorizonDemo } from "@/components/home/horizon-demo";
import { VoiceDemo } from "@/components/home/voice-demo";
import { InkCanvas } from "@/components/ink-canvas";
import { DeskCover } from "@/components/desk-cover";
import { ThemePicker } from "@/components/theme-picker";
import { app } from "@/lib/config";

export const metadata: Metadata = { title: "About | Student Task Tracker" };

export default function About() {
  return (
    <>
      <main>
        <Hero>
          <header className="mx-auto flex max-w-4xl items-center justify-between gap-2 rounded-full bg-white/80 py-1.5 pl-5 pr-1.5 shadow-lg backdrop-blur">
            <span className="font-display text-lg font-medium leading-none sm:text-2xl">{app.name}</span>
            <div className="flex items-center gap-1">
              <a href="#how" className="hidden min-h-11 items-center px-3 font-semibold hover:underline sm:flex">How it works</a>
              <ThemePicker />
              <Link href="/login" className="btn btn-hero shrink-0">Sign in</Link>
            </div>
          </header>
        </Hero>

        <section className="mx-auto max-w-6xl px-5 pt-20 md:pt-28">
          <div className="reveal max-w-3xl">
            <h2 className="text-4xl font-medium sm:text-6xl">{app.home.horizonTitle}</h2>
            <p className="mt-5 max-w-prose text-lg text-muted">{app.home.horizonText}</p>
          </div>
          <div className="mt-10"><HorizonDemo /></div>
        </section>

        <section id="how" className="mx-auto max-w-6xl scroll-mt-6 px-5 py-20 md:py-28">
          <h2 className="reveal max-w-3xl text-4xl font-medium sm:text-6xl">{app.home.stepsTitle}</h2>
          <ol className="mt-10 border-t border-line">
            {app.home.steps.map(([title, text], i) => (
              <li key={title} className="reveal step grid gap-x-8 gap-y-1 border-b border-line py-7 sm:grid-cols-[4rem_2fr_3fr] sm:items-baseline">
                <span className="step-number font-display text-4xl font-bold tabular-nums text-brand">{i + 1}</span>
                <h3 className="text-2xl font-bold sm:text-3xl">{title}</h3>
                <p className="text-lg text-muted">{text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="border-y border-line bg-surface">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 md:grid-cols-2 md:items-center md:gap-16 md:py-28">
            <div className="reveal">
              <h2 className="text-4xl font-medium sm:text-6xl">{app.home.voice.title}</h2>
              <p className="mt-5 max-w-prose text-lg text-muted">{app.home.voice.text}</p>
            </div>
            <VoiceDemo />
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-20 md:py-28">
          <h2 className="reveal max-w-3xl text-4xl font-medium sm:text-6xl">{app.home.featuresTitle}</h2>
          <div className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {app.home.features.map(([group, ...names]) => (
              <div key={group}>
                <h3 className="pb-2 text-2xl font-bold">{group}</h3>
                <ul>{names.map((name) => <li key={name} className="row border-b border-line py-3">{name}</li>)}</ul>
              </div>
            ))}
          </div>
        </section>

        <section className="hero m-2 rounded-3xl sm:m-4">
          <DeskCover small />
          <InkCanvas />
          <div className="relative mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-8 px-5 py-20 md:py-28">
          <h2 className="reveal max-w-2xl text-4xl font-medium sm:text-6xl">{app.home.closing}</h2>
          <Link href="/tasks" className="btn btn-hero">Open my tasks <ArrowRight size={18} className="nudge" aria-hidden /></Link>
          </div>
        </section>
      </main>
    </>
  );
}
