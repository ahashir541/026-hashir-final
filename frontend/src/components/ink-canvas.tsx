"use client";

import { useEffect, useRef } from "react";

type Point = { x: number; y: number; at: number; drag: boolean; start: boolean };
const LIFE = { move: 450, drag: 2200 };

// Fills its parent. Moving the pointer leaves a thin trail; dragging draws a thick line that fades.
export function InkCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!, area = canvas.parentElement!, ctx = canvas.getContext("2d")!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let points: Point[] = [], frame = 0, dragging = false, fresh = true, colour = "";

    const fit = () => {
      const ratio = Math.min(devicePixelRatio, 2);
      canvas.width = area.clientWidth * ratio;
      canvas.height = area.clientHeight * ratio;
      ctx.scale(ratio, ratio);
      ctx.lineCap = "round";
    };
    const draw = (now: number) => {
      points = points.filter((p) => now - p.at < (p.drag ? LIFE.drag : LIFE.move));
      ctx.clearRect(0, 0, area.clientWidth, area.clientHeight);
      ctx.strokeStyle = colour;
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1], b = points[i];
        if (b.start) continue;
        const left = Math.max(0, 1 - (now - b.at) / (b.drag ? LIFE.drag : LIFE.move));
        ctx.globalAlpha = b.drag ? Math.min(1, left * 2) : left * 0.6;
        ctx.lineWidth = b.drag ? 4 + 10 * left : 1 + 4 * left;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      frame = points.length ? requestAnimationFrame(draw) : 0;
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && !dragging) return;
      if (area.querySelector("[data-dragging=true]")) { fresh = true; return; }
      const box = area.getBoundingClientRect();
      colour ||= getComputedStyle(area).getPropertyValue("--pop");
      points.push({ x: e.clientX - box.left, y: e.clientY - box.top, at: performance.now(), drag: dragging, start: fresh });
      fresh = false;
      if (!frame) { colour = getComputedStyle(area).getPropertyValue("--pop"); frame = requestAnimationFrame(draw); }
    };
    const down = (e: PointerEvent) => {
      if (e.button || (e.target as Element).closest("a, button, .drag-card")) return;
      dragging = true;
      fresh = true;
      area.dataset.drawing = "true";
      move(e);
    };
    const up = () => { dragging = false; delete area.dataset.drawing; };
    const leave = () => { fresh = true; };

    const size = new ResizeObserver(fit);
    size.observe(area);
    area.addEventListener("pointermove", move);
    area.addEventListener("pointerdown", down);
    area.addEventListener("pointerleave", leave);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      area.removeEventListener("pointermove", move);
      area.removeEventListener("pointerdown", down);
      area.removeEventListener("pointerleave", leave);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, []);

  return <canvas ref={ref} className="pointer-events-none absolute inset-0 size-full" aria-hidden />;
}
