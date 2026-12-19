import { useEffect, useRef, useState, type PointerEvent } from "react";
import { motion } from "motion/react";
import { GripHorizontal, Minus } from "lucide-react";
import { useMotion } from "../desktop/useMotion";
import { arrange, type Model, type Kind } from "./model";
import { Card } from "./Cards";

type Drag = { id: Kind; x: number; y: number; dx: number; dy: number };
export default function Board({
  model,
  add,
  icons,
}: {
  model: Model;
  add: () => void;
  icons: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { instant } = useMotion();
  const [area, resize] = useState({ width: 0, height: 0 });
  const [drag, move] = useState<Drag | null>(null);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) =>
      resize({
        width: entry.contentRect.width,
        height: entry.contentRect.height,
      }),
    );
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);
  const gap = 12;
  const cols = Math.max(1, Math.floor((area.width + gap) / 154));
  const side = Math.min(182, Math.floor((area.width + gap) / cols) - gap);
  const step = side + gap;
  const rows = Math.max(
    Math.ceil(model.layout.length / cols),
    Math.floor((area.height + gap) / step),
    1,
  );
  const slots = arrange(model.layout, cols, rows);
  function position(slot: number) {
    return {
      x: (slot % cols) / Math.max(cols - 1, 1),
      y: Math.floor(slot / cols) / Math.max(rows - 1, 1),
    };
  }
  function relocate(id: Kind, from: number, to: number) {
    if (from === to || to < 0 || to >= cols * rows) return;
    model.patch({
      layout: slots
        .map((item) => ({
          id: item.id,
          ...position(
            item.id === id ? to : item.slot === to ? from : item.slot,
          ),
        }))
        .sort((a, b) => a.y - b.y || a.x - b.x),
    });
  }
  function target(e: PointerEvent) {
    const el = ref.current!;
    const rect = el.getBoundingClientRect();
    const x = Math.max(
      0,
      Math.min(cols - 1, Math.floor((e.clientX - rect.left) / step)),
    );
    const y = Math.max(
      0,
      Math.min(
        rows - 1,
        Math.floor((e.clientY - rect.top + el.scrollTop) / step),
      ),
    );
    return y * cols + x;
  }
  return (
    <div
      ref={ref}
      aria-label="Desktop widgets"
      role="region"
      className={`absolute left-4 bottom-[calc(var(--bottom)+90px)] overflow-x-hidden overflow-y-auto [scrollbar-width:none] compact:inset-x-2 short:bottom-[calc(var(--bottom)+68px)] ${icons ? "top-14 right-28 compact:top-36" : "top-14 right-4"}`}
    >
      {area.width > 0 &&
        slots.map(({ id, slot }) => {
          const active = drag?.id === id;
          return (
            <motion.section
              data-desktop="true"
              key={id}
              aria-label={id + " widget"}
              initial={instant ? false : { opacity: 0, scale: 0.9 }}
              animate={{
                opacity: 1,
                scale: active ? 1.035 : 1,
                x: (slot % cols) * step + (active ? drag.dx : 0),
                y: Math.floor(slot / cols) * step + (active ? drag.dy : 0),
              }}
              transition={
                instant || active
                  ? { duration: 0 }
                  : { type: "spring", stiffness: 400, damping: 35 }
              }
              className={`frosted group absolute top-0 left-0 overflow-hidden rounded-[23px] bg-glass text-ink @container ${active ? "z-10" : ""}`}
              style={{ width: side, height: side }}
            >
              <Card kind={id} model={model} add={add} />
              <button
                aria-label={"Move " + id}
                title="Drag to move or use arrow keys"
                className="absolute top-0 left-1/2 flex h-6 w-14 -translate-x-1/2 cursor-grab touch-none items-start justify-center opacity-60 hover:opacity-100 active:cursor-grabbing"
                onPointerDown={(e) => {
                  if (e.button !== 0) return;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  move({ id, x: e.clientX, y: e.clientY, dx: 0, dy: 0 });
                }}
                onPointerMove={(e) => {
                  if (!active) return;
                  move({
                    ...drag,
                    dx: e.clientX - drag.x,
                    dy: e.clientY - drag.y,
                  });
                }}
                onLostPointerCapture={() => move(null)}
                onPointerUp={(e) => {
                  if (
                    active &&
                    Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 5
                  )
                    relocate(id, slot, target(e));
                  move(null);
                }}
                onKeyDown={(e) => {
                  const delta: Record<string, number> = {
                    ArrowDown: cols,
                    ArrowUp: -cols,
                    ArrowRight: 1,
                    ArrowLeft: -1,
                  };
                  if (delta[e.key]) {
                    e.preventDefault();
                    relocate(id, slot, slot + delta[e.key]);
                  }
                }}
              >
                <GripHorizontal size={16} />
              </button>
              <button
                aria-label={"Remove " + id + " from desktop"}
                className="absolute top-0 left-0 grid size-5 place-items-center rounded-full bg-black/50 text-white pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100 focus-visible:opacity-100"
                onClick={() =>
                  model.patch({
                    layout: model.layout.filter((w) => w.id !== id),
                  })
                }
              >
                <Minus size={13} />
              </button>
            </motion.section>
          );
        })}
    </div>
  );
}
