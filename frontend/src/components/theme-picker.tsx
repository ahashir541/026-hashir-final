"use client";

import { Check, Palette } from "lucide-react";
import { useRef, useState } from "react";
import { themes } from "@/lib/config";
import { readable, savePrefs, usePrefs, type Prefs } from "@/lib/prefs";

const sizes = [["small", "Small"], ["normal", "Normal"], ["large", "Large"]] as const;
const parts = [["cover", "Desk picture"], ["question", "Daily paper question"], ["sentence", "One-sentence box"], ["week", "Seven-day strip"]] as const;

/** Applies the saved look to the page that is open. The same rules run in the page head on the next visit. */
function show(p: Prefs) {
  const root = document.documentElement;
  root.dataset.size = p.size;
  root.dataset.compact = p.compact ? "yes" : "no";
  const set = (name: string, value: string) => (p.color ? root.style.setProperty(name, value) : root.style.removeProperty(name));
  set("--brand", p.color);
  set("--pop", p.color);
  set("--brand-soft", `color-mix(in srgb, ${p.color} 12%, #fff)`);
  set("--hero", `color-mix(in srgb, ${p.color} 32%, #fff)`);
}

/** Colours, text size, spacing, and what the tasks page shows. */
export function ThemePicker() {
  const menu = useRef<HTMLDetailsElement>(null);
  const [theme, setTheme] = useState("");
  const prefs = usePrefs();
  const change = (changes: Partial<Prefs>) => { savePrefs(changes); show({ ...prefs, ...changes }); };

  function choose(id: string) {
    const apply = () => { document.documentElement.dataset.theme = id; change({ color: "" }); };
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
      <summary className="palette grid size-11 cursor-pointer list-none place-items-center rounded-full" aria-label="Change colours" title="Make it yours"><Palette size={20} aria-hidden /></summary>
      <div className="customise panel fixed inset-x-3 top-20 z-30 grid max-h-[72dvh] gap-4 overflow-y-auto p-5 text-left shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-3 sm:w-80">
        <p className="font-display text-2xl font-medium">Make it yours</p>
        <div className="grid grid-cols-2 gap-1" role="group" aria-label="Colour scheme">
          {themes.map(([id, label]) => (
            <button key={id} data-theme={id} aria-pressed={!prefs.color && theme === id} onClick={() => choose(id)} className="swatch flex min-h-11 items-center gap-2 rounded-lg px-2 text-left font-semibold">
              <span className="size-7 rounded-full border-4 border-pop bg-hero" aria-hidden /> <span className="flex-1">{label}</span>{!prefs.color && theme === id && <Check size={18} aria-hidden />}
            </button>
          ))}
        </div>
        <label className="flex min-h-11 items-center justify-between gap-3 font-semibold">Your own colour<input type="color" className="h-11 w-16 cursor-pointer rounded-lg border border-line bg-surface p-1" value={prefs.color || "#1c62b8"} onChange={(e) => change({ color: readable(e.target.value) })} /></label>
        <fieldset><legend className="font-semibold">Text size</legend><div className="mt-1 flex rounded-full border border-line p-1">{sizes.map(([id, label]) => <button key={id} aria-pressed={prefs.size === id} onClick={() => change({ size: id })} className={`min-h-11 flex-1 rounded-full font-semibold ${prefs.size === id ? "bg-ink text-white" : ""}`}>{label}</button>)}</div></fieldset>
        <label className="flex items-center justify-between gap-3 font-semibold">Tasks open with<select className="field w-auto" value={prefs.view} onChange={(e) => change({ view: e.target.value })}>{["Board", "Horizon", "Matrix", "Progress"].map((v) => <option key={v}>{v}</option>)}</select></label>
        <fieldset className="grid"><legend className="font-semibold">Show on the tasks page</legend>
          {parts.map(([id, label]) => <label key={id} className="flex min-h-11 cursor-pointer items-center gap-3"><input type="checkbox" className="size-5 accent-brand" checked={!prefs.hide.includes(id)} onChange={(e) => change({ hide: e.target.checked ? prefs.hide.filter((x) => x !== id) : [...prefs.hide, id] })} /> {label}</label>)}
          <label className="flex min-h-11 cursor-pointer items-center gap-3"><input type="checkbox" className="size-5 accent-brand" checked={prefs.compact} onChange={(e) => change({ compact: e.target.checked })} /> Compact cards</label>
        </fieldset>
      </div>
    </details>
  );
}
