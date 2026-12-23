"use client";

import { useRef } from "react";

// Can be picked up and thrown; it springs back when released. Buttons inside still work.
export function DragCard({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const start = useRef<{ x: number; y: number } | null>(null);

  function move(e: React.PointerEvent<HTMLDivElement>) {
    if (!start.current) return;
    const card = e.currentTarget, dx = e.clientX - start.current.x, dy = e.clientY - start.current.y;
    if (card.dataset.dragging !== "true") {
      if (Math.hypot(dx, dy) < 6) return;
      card.dataset.dragging = "true";
      card.setPointerCapture(e.pointerId);
    }
    card.style.translate = `${dx}px ${dy}px`;
    card.style.rotate = `${Math.max(-10, Math.min(10, dx / 25))}deg`;
  }
  function release(e: React.PointerEvent<HTMLDivElement>) {
    start.current = null;
    delete e.currentTarget.dataset.dragging;
    e.currentTarget.style.translate = "";
    e.currentTarget.style.rotate = "";
  }

  return (
    <div className={`drag-card ${className}`} onPointerDown={(e) => { if (!e.button) start.current = { x: e.clientX, y: e.clientY }; }} onPointerMove={move} onPointerUp={release} onPointerCancel={release} onPointerLeave={(e) => { if (e.currentTarget.dataset.dragging !== "true") start.current = null; }}>
      {children}
    </div>
  );
}
