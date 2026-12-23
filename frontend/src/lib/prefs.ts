import { useSyncExternalStore } from "react";

/** How this student likes the app to look. Kept in the browser and applied before the page appears (see layout.tsx). */
export type Prefs = { color: string; size: "small" | "normal" | "large"; compact: boolean; view: string; hide: string[] };
const start: Prefs = { color: "", size: "normal", compact: false, view: "Board", hide: [] };

let text: string | null = null, value = start;
const listeners = new Set<() => void>();
export function getPrefs() {
  if (typeof window === "undefined") return start;
  const now = localStorage.getItem("prefs");
  if (now !== text) {
    text = now;
    try { value = { ...start, ...JSON.parse(now ?? "{}") }; } catch { value = start; }
  }
  return value;
}
const subscribe = (tell: () => void) => { listeners.add(tell); return () => { listeners.delete(tell); }; };
export const usePrefs = () => useSyncExternalStore(subscribe, getPrefs, () => start);

/** Makes a chosen colour dark enough to read as text on white (contrast 4.5 or more). */
export function readable(hex: string) {
  let rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const light = () => { const [r, g, b] = rgb.map((v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  while (1.05 / (light() + 0.05) < 5) rgb = rgb.map((v) => Math.floor(v * 0.94));
  return `#${rgb.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

export function savePrefs(changes: Partial<Prefs>) {
  localStorage.setItem("prefs", JSON.stringify({ ...getPrefs(), ...changes }));
  listeners.forEach((tell) => tell());
}
