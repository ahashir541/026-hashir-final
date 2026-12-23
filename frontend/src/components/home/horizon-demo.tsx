"use client";

import { useState, useSyncExternalStore } from "react";
import { Horizon, type HorizonItem } from "@/components/horizon";
import { isoDay } from "@/lib/dates";

const sample = (): HorizonItem[] => [
  { id: "a", title: "Submit the lab report", priority: "High", dueDate: isoDay(1) },
  { id: "b", title: "Revise SQL joins", priority: "Medium", dueDate: isoDay(2) },
  { id: "c", title: "Calculus set 6", priority: "High", dueDate: isoDay(5) },
  { id: "d", title: "English presentation", priority: "High", dueDate: isoDay(5) },
  { id: "e", title: "Return library books", priority: "Low", dueDate: isoDay(5) },
  { id: "f", title: "Read chapter four", priority: "Medium", dueDate: isoDay(8) },
];

/** The real Horizon with example tasks. It waits for the browser because the days depend on the visitor's date. */
export function HorizonDemo() {
  const inBrowser = useSyncExternalStore(() => () => {}, () => true, () => false);
  return inBrowser ? <Demo /> : <div className="h-96" />;
}
function Demo() {
  const [items, setItems] = useState(sample);
  return <Horizon items={items} onMove={(id, dueDate) => setItems((old) => old.map((t) => (t.id === id ? { ...t, dueDate } : t)))} />;
}
