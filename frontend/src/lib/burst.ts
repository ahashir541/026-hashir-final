/** A small spray of colour from the middle of an element, for finishing a task. */
export function burst(from: Element | null) {
  if (!from || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const box = from.getBoundingClientRect(), css = getComputedStyle(document.documentElement);
  const colours = ["--pop", "--brand", "--accent"].map((name) => css.getPropertyValue(name));
  for (let i = 0; i < 22; i++) {
    const bit = document.createElement("i"), angle = (i / 22) * Math.PI * 2, reach = 70 + Math.random() * 110;
    bit.style.cssText = `position:fixed;z-index:50;pointer-events:none;left:${box.left + box.width / 2}px;top:${box.top + box.height / 2}px;width:${6 + Math.random() * 8}px;height:6px;border-radius:2px;background:${colours[i % 3]}`;
    document.body.append(bit);
    bit.animate(
      [{ transform: "translate(-50%,-50%)", opacity: 1 }, { transform: `translate(${Math.cos(angle) * reach}px, ${Math.sin(angle) * reach + 60}px) rotate(${Math.random() * 540}deg)`, opacity: 0 }],
      { duration: 700 + Math.random() * 400, easing: "cubic-bezier(0.15, 0.8, 0.4, 1)", fill: "forwards" },
    ).onfinish = () => bit.remove();
  }
}
