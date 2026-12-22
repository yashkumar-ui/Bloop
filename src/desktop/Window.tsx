import { motion, useAnimationControls } from "motion/react";
import { useMotion } from "./useMotion";
import {
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from "react";
import { X, Minus, Maximize2, Minimize2 } from "lucide-react";
type Props = {
  level: number;
  selected: boolean;
  title: string;
  offset: number;
  hidden: boolean;
  focus: () => void;
  close: () => void;
  minimize: () => void;
  children: ReactNode;
};
type Box = { left: number; top: number; width: number; height: number };
const trafficLight = `grid h-8 w-[26px] place-items-center
 before:col-start-1 before:row-start-1 before:size-3.5 before:rounded-full
 compact:h-10 compact:w-[34px] compact:before:size-5
 [&_svg]:col-start-1 [&_svg]:row-start-1 [&_svg]:size-3 [&_svg]:opacity-0 group-hover:[&_svg]:opacity-100
 focus-visible:[&_svg]:opacity-100 compact:[&_svg]:opacity-100`;
const handles = {
  n: "top-0 inset-x-2.5 h-1.5 cursor-ns-resize",
  s: "bottom-0 inset-x-2.5 h-1.5 cursor-ns-resize",
  e: "right-0 inset-y-2.5 w-1.5 cursor-ew-resize",
  w: "left-0 inset-y-2.5 w-1.5 cursor-ew-resize",
  ne: "top-0 right-0 size-4 cursor-nesw-resize",
  sw: "bottom-0 left-0 size-4 cursor-nesw-resize",
  nw: "top-0 left-0 size-4 cursor-nwse-resize",
  se: "bottom-0 right-0 size-4 cursor-nwse-resize",
};
const clamp = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(n, max));
export default function Window({
  level,
  selected,
  title,
  offset,
  hidden,
  focus,
  close,
  minimize,
  children,
}: Props) {
  const { instant } = useMotion();
  const controls = useAnimationControls();
  useEffect(() => {
    if (!hidden)
      void controls.start({
        opacity: 1,
        y: 0,
        x: 0,
        scale: 1,
        transition: { duration: instant ? 0 : 0.24 },
      });
  }, [hidden, controls, instant]);
  const [full, setFull] = useState(false);
  const dimensions = full
    ? "[--w:100%] [--h:calc(100%_-_98px)] top-0!"
    : title === "System Settings"
      ? "[--w:min(790px,100%_-_24px)] [--h:min(600px,100%_-_94px)]"
      : "[--w:min(640px,100%)] [--h:min(462px,100%_-_100px)]";

  const [box, setBox] = useState<Box>();
  const frame = useRef<HTMLElement>(null);
  const gesture = useRef<{
    x: number;
    y: number;
    start: Box;
    edge: string;
  } | null>(null);
  const [moving, setMoving] = useState(false);
  function begin(e: PointerEvent<HTMLElement>, edge = "") {
    const el = frame.current;
    if (
      !el ||
      full ||
      e.button !== 0 ||
      (e.target as Element).closest("button") ||
      matchMedia("(max-width:680px), (max-height:510px)").matches
    )
      return;
    gesture.current = {
      x: e.clientX,
      y: e.clientY,
      edge,
      start: {
        left: el.offsetLeft,
        top: el.offsetTop,
        width: el.offsetWidth,
        height: el.offsetHeight,
      },
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    setMoving(true);
  }
  function update(e: PointerEvent<HTMLElement>) {
    const g = gesture.current;
    const area = frame.current?.parentElement;
    if (!g || !area) return;
    const { start: b, edge } = g;
    const dx = e.clientX - g.x,
      dy = e.clientY - g.y;
    const W = area.clientWidth,
      H = area.clientHeight;
    if (!edge) {
      setBox({
        ...b,
        left: clamp(b.left + dx, 128 - b.width, W - 128),
        top: clamp(b.top + dy, 0, H - 52),
      });
      return;
    }
    const next = { ...b };
    if (edge.includes("e"))
      next.width = clamp(b.width + dx, 320, Math.min(W, W - b.left));
    if (edge.includes("s"))
      next.height = clamp(b.height + dy, 240, Math.min(H, H - b.top));
    if (edge.includes("w")) {
      next.width = clamp(b.width - dx, 320, Math.min(W, b.left + b.width));
      next.left = b.left + b.width - next.width;
    }
    if (edge.includes("n")) {
      next.height = clamp(b.height - dy, 240, Math.min(H, b.top + b.height));
      next.top = b.top + b.height - next.height;
    }
    setBox(next);
  }
  async function dismiss(min: boolean) {
    const el = frame.current;
    const done = min ? minimize : close;
    if (!el || instant) return done();
    const dock = document.querySelector("nav")!.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    await controls.start({
      opacity: 0,
      scale: min ? 0.12 : 0.94,
      x: min ? dock.left + dock.width / 2 - r.left - r.width / 2 : 0,
      y: min ? dock.top + dock.height / 2 - r.top - r.height / 2 : 0,
      transition: { duration: min ? 0.23 : 0.14, ease: "easeIn" },
    });
    done();
  }
  const toggle = () => setFull((v) => !v);
  return (
    <motion.section
      initial={instant ? false : { opacity: 0, y: 14, scale: 0.94 }}
      animate={controls}
      ref={frame}
      hidden={hidden}
      aria-label={title}
      data-selected={selected}
      data-moving={moving}
      className={`frosted pointer-events-auto absolute
        h-(--h) w-(--w) overflow-hidden rounded-2xl bg-side text-ink shadow-lg data-[selected=true]:shadow-2xl
        transition-[width,height,top,left,box-shadow] duration-250 data-[moving=true]:transition-none data-[moving=true]:select-none
        data-[moving=true]:[&_iframe]:pointer-events-none compact:inset-0! compact:size-full! ${dimensions}`}
      onPointerDownCapture={focus}
      onFocusCapture={focus}
      onPointerMove={update}
      onLostPointerCapture={() => {
        gesture.current = null;
        setMoving(false);
      }}
      style={{
        zIndex: level,
        ...(!full && box
          ? {
              width: "min(100%, " + box.width + "px)",
              height: "min(100%, " + box.height + "px)",
              left:
                "clamp(128px - min(100%, " +
                box.width +
                "px), " +
                box.left +
                "px, 100% - 128px)",
              top: "clamp(0px, " + box.top + "px, 100% - 52px)",
            }
          : {
              left:
                "clamp(0px, 50% - var(--w)/2 + " +
                offset +
                "px, 100% - var(--w))",
              top:
                "clamp(0px, 50% - var(--h)/2 + " +
                offset +
                "px, 100% - var(--h))",
            }),
      }}
    >
      <header
        className={`
        relative grid h-11 cursor-grab touch-none place-items-center border-b border-black/10
        bg-white/5 text-[13px] font-semibold select-none active:cursor-grabbing
        compact:cursor-default
      `}
        onPointerDown={(e) => begin(e)}
        onDoubleClick={(e) => {
          if (!(e.target as Element).closest("button")) toggle();
        }}
      >
        <div
          className={`group absolute left-2 flex text-black/75 ${selected ? "" : "[&:not(:hover)_button]:before:bg-zinc-400!"}`}
        >
          <button
            className={`${trafficLight} before:bg-[#ff605c]`}
            aria-label="Close"
            onClick={() => dismiss(false)}
          >
            <X />
          </button>
          <button
            className={`${trafficLight} before:bg-[#ffbd44]`}
            aria-label="Minimize"
            onClick={() => dismiss(true)}
          >
            <Minus />
          </button>
          <button
            className={`${trafficLight} before:bg-[#28c940] compact:hidden!`}
            aria-label={full ? "Restore" : "Maximize"}
            onClick={toggle}
          >
            {full ? <Minimize2 /> : <Maximize2 />}
          </button>
        </div>
        {title}
      </header>
      <div className="h-[calc(100%_-_44px)] overflow-auto [container-type:size]">
        {children}
      </div>
      {!full &&
        Object.entries(handles).map(([edge, classes]) => (
          <i
            key={edge}
            className={`absolute touch-none compact:hidden ${classes}`}
            onPointerDown={(e) => begin(e, edge)}
          />
        ))}
    </motion.section>
  );
}
