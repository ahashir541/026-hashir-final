"use client";

import { Bot, ListChecks, LogOut, Timer } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemePicker } from "@/components/theme-picker";
import { saveSession, useSession } from "@/lib/api";
import { app } from "@/lib/config";

const links = [
  { href: "/tasks", label: "Tasks", icon: ListChecks },
  { href: "/focus", label: "Focus", icon: Timer },
  { href: "/assistant", label: "Assistant", icon: Bot },
];

export function Header() {
  const path = usePathname();
  const session = useSession();
  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-2 px-5 sm:gap-x-6 py-3">
        <Link href="/" className="font-display text-lg font-extrabold sm:text-xl">{app.name}</Link>
        <nav aria-label="Main" className="order-last flex w-full gap-1 sm:order-none sm:w-auto">
          {links.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} aria-current={path === href ? "page" : undefined} className={`flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg px-2 sm:px-3 font-semibold transition-colors duration-150 ${path === href ? "bg-brand text-brand-ink" : "text-muted hover:bg-canvas hover:text-ink"}`}>
              <Icon size={18} aria-hidden /> {label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          {session && <span className="hidden max-w-36 truncate pr-2 text-sm text-muted md:block">{session.user.name}</span>}
          <ThemePicker />
          {session && <button onClick={() => saveSession(null)} className="icon-btn grid size-11 place-items-center rounded-lg" aria-label="Sign out"><LogOut size={18} /></button>}
          {session === null && <Link href="/login" className="btn btn-quiet">Sign in</Link>}
        </div>
      </div>
    </header>
  );
}
