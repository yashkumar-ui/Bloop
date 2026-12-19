import { useSystem } from "./System";
import { useEffect } from "react";
import { Children, useRef, useState, type ReactNode } from "react";
import { GripVertical } from "lucide-react";

export default function Dock({ children }: { children: ReactNode }) {
  const count = Children.count(children);
  const [point, setPoint] = useState<{ x: number; y: number }>();
  const { prefs } = useSystem();
  useEffect(() => {
    const reset = () => setPoint(undefined);
    window.addEventListener("bloop-reset-dock", reset);
    return () => window.removeEventListener("bloop-reset-dock", reset);
  }, []);
  const grip = useRef<{ x: number; y: number } | null>(null);
  function clear(nav: HTMLElement) {
    for (const item of nav.querySelectorAll("button"))
      item.style.removeProperty("transform");
  }
  return (
    <nav
      aria-label="Dock"
      className={`
        frosted absolute bottom-(--bottom) left-1/2 z-25 flex h-(--height) w-(--dock)
        -translate-x-1/2 cursor-grab touch-none select-none gap-(--space) rounded-3xl
        bg-white/25 pt-[9px] pr-[7px] pb-[13px] pl-3 inset-shadow-[0_1px_1px_#fffb]
        active:cursor-grabbing [&_img]:pointer-events-none [&_img]:size-(--icon)
        [&_img]:object-contain [&_img]:drop-shadow-md [--icon:min(54px,calc((100vw-65px)/var(--count)-var(--space)))]
        short:[--icon:34px] [--space:min(1.6vw,14px)]
        [--dock:calc(var(--count)*(var(--icon)+var(--space))+49px)] [--height:calc(var(--icon)+24px)]
      `}
      style={
        {
          "--count": count,
          ...(point
            ? {
                left:
                  "clamp(50% - (100% - var(--dock))/2, " +
                  point.x +
                  "px, 100% - var(--dock)/2)",
                top:
                  "clamp(38px, " + point.y + "px, 100% - var(--height) - 4px)",
                bottom: "auto",
              }
            : {}),
        } as React.CSSProperties
      }
      onPointerLeave={(e) => clear(e.currentTarget)}
      onPointerMove={(e) => {
        const nav = e.currentTarget;
        if (grip.current && nav.hasPointerCapture(e.pointerId)) {
          setPoint({
            x: e.clientX - grip.current.x,
            y: e.clientY - grip.current.y,
          });
          return;
        }
        if (
          e.pointerType !== "mouse" ||
          !prefs.zoom ||
          prefs.reduce ||
          matchMedia(
            "(prefers-reduced-motion: reduce), (max-width:680px), (max-height:510px)",
          ).matches
        )
          return;
        const rect = nav.getBoundingClientRect();
        const down = rect.top < 110;
        const buttons = Array.from(nav.querySelectorAll("button"));
        const weights = buttons.map((item) => {
          const center =
            rect.left + nav.clientLeft + item.offsetLeft + item.offsetWidth / 2;
          return Math.max(0, 1 - Math.abs(center - e.clientX) / 120) ** 2;
        });
        const room = Math.min(rect.left, innerWidth - rect.right);
        const factor = Math.min(1, Math.max(0, room / 32));
        let shift = -weights.reduce((sum, w) => sum + w, 0) * 16 * factor;
        buttons.forEach((item, i) => {
          const w = weights[i] * factor;
          item.style.transform =
            "translate(" +
            (shift + 16 * w) +
            "px," +
            (down ? 1 : -1) * 18 * w +
            "px) scale(" +
            (1 + 0.56 * w) +
            ")";
          shift += 32 * w;
        });
      }}
      onPointerDown={(e) => {
        if (e.button !== 0 || (e.target as Element).closest("button")) return;
        const nav = e.currentTarget;
        clear(nav);
        const r = nav.getBoundingClientRect();
        grip.current = {
          x: e.clientX - r.left - r.width / 2,
          y: e.clientY - r.top,
        };
        nav.setPointerCapture(e.pointerId);
      }}
      onLostPointerCapture={() => (grip.current = null)}
      onDoubleClick={(e) => {
        if (!(e.target as Element).closest("button")) setPoint(undefined);
      }}
    >
      {children}
      <span
        className="grid flex-1 place-items-center border-l border-white/40 text-ink"
        title="Drag to move · Double-click to reset"
        role="button"
        tabIndex={0}
        aria-label="Move Dock with arrows, Enter to reset"
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setPoint(undefined);
            return;
          }
          if (!e.key.startsWith("Arrow")) return;
          e.preventDefault();
          const r = e.currentTarget.parentElement!.getBoundingClientRect();
          setPoint({
            x:
              r.left +
              r.width / 2 +
              (e.key === "ArrowRight" ? 20 : e.key === "ArrowLeft" ? -20 : 0),
            y:
              r.top +
              (e.key === "ArrowDown" ? 20 : e.key === "ArrowUp" ? -20 : 0),
          });
        }}
      >
        <GripVertical size={17} />
      </span>
    </nav>
  );
}
