"use client";

import { Check, Palette } from "lucide-react";
import { useRef, useState } from "react";
import { themes } from "@/lib/config";

export function ThemePicker() {
  const menu = useRef<HTMLDetailsElement>(null);
  const [theme, setTheme] = useState("");

  function choose(id: string) {
    const apply = () => { document.documentElement.dataset.theme = id; };
    if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) document.startViewTransition(apply);
    else apply();
    try { localStorage.setItem("theme", id); } catch {}
    setTheme(id);
  }

  return (
    <details
      ref={menu}
      className="relative"
      onToggle={() => setTheme(document.documentElement.dataset.theme ?? "")}
      onBlur={(e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) menu.current!.open = false; }}
      onKeyDown={(e) => { if (e.key === "Escape") { menu.current!.open = false; menu.current!.querySelector("summary")!.focus(); } }}
    >
      <summary className="palette grid size-11 cursor-pointer list-none place-items-center rounded-lg" aria-label="Change colours"><Palette size={20} aria-hidden /></summary>
      <div className="panel absolute right-0 z-20 mt-2 grid w-48 gap-1 p-2 shadow-xl" role="group" aria-label="Colour scheme">
        {themes.map(([id, label]) => (
          <button key={id} data-theme={id} aria-pressed={theme === id} onClick={() => choose(id)} className="swatch flex min-h-11 items-center gap-3 rounded-lg px-2 text-left font-semibold">
            <span className="grid size-7 place-items-center rounded-full border-4 border-pop bg-hero" aria-hidden />
            <span className="flex-1">{label}</span>
            {theme === id && <Check size={18} aria-hidden />}
          </button>
        ))}
      </div>
    </details>
  );
}
