"use client";

import { Bot, CalendarClock, GraduationCap, ListChecks, LogOut, NotebookText, School, Timer } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Reminders } from "@/components/reminders";
import { ThemePicker } from "@/components/theme-picker";
import { saveSession, useSession } from "@/lib/api";
import { app } from "@/lib/config";

const links = [
  { href: "/tasks", label: "Tasks", icon: ListChecks },
  { href: "/courses", label: "Courses", icon: NotebookText },
  { href: "/papers", label: "Papers", icon: GraduationCap },
  { href: "/routine", label: "Routine", icon: CalendarClock },
  { href: "/focus", label: "Focus", icon: Timer },
  { href: "/assistant", label: "Ask", icon: Bot },
];

/** One floating bar: name, pages, account. On a phone the pages move to a second bar within thumb reach. */
export function Header() {
  const path = usePathname();
  const session = useSession();
  const open = (href: string) => path === href || (path === "/" && href === "/tasks");
  const look = (href: string) => (open(href) ? "bg-ink text-white" : "hover:bg-brand-soft");
  return (
    <header className="sticky top-2 z-20 mx-3 mt-2 flex max-w-6xl items-center justify-between gap-2 rounded-full border border-line bg-surface py-1 pl-5 pr-1.5 shadow-[0_10px_30px_-16px_rgb(30_40_60/0.4)] xl:mx-auto">
      <Link href="/" className="min-w-0 font-display text-lg font-medium leading-none sm:text-xl lg:whitespace-nowrap">{app.name}</Link>
      <nav aria-label="Main" className="fixed inset-x-3 bottom-3 z-20 flex rounded-3xl border border-line bg-surface p-1 shadow-[0_10px_30px_-10px_rgb(30_40_60/0.45)] lg:static lg:gap-1 lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none">
        {links.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} aria-current={open(href) ? "page" : undefined} className={`nav-link flex min-h-13 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-[1.25rem] text-xs font-semibold lg:min-h-10 lg:rounded-full lg:px-3 lg:text-base ${look(href)}`}>
            <Icon size={20} className="lg:hidden" aria-hidden /> {label}
          </Link>
        ))}
      </nav>
      <div className="flex shrink-0 items-center gap-0.5">
        {session !== undefined && <Reminders key={session?.user.email ?? "guest"} />}
        <Link href="/connect" aria-current={path === "/connect" ? "page" : undefined} aria-label="My university" title="My university" className={`nav-link grid size-11 place-items-center rounded-full ${look("/connect")}`}><School size={20} aria-hidden /></Link>
        <ThemePicker />
        {session && <button onClick={() => saveSession(null)} title={`Sign out ${session.user.name}`} className="icon-btn grid size-11 place-items-center rounded-full" aria-label="Sign out"><LogOut size={18} /></button>}
        {session === null && <Link href="/login" className="btn btn-hero !min-h-10">Sign in</Link>}
      </div>
    </header>
  );
}
