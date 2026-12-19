import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { motion } from "motion/react";
import { ArrowUp, ArrowDown, CornerDownLeft, Search, X } from "lucide-react";
import { apps } from "../apps/registry";
import { sections } from "../apps/Settings";
import { searchCatalog, type Destination } from "./catalog";
import { useMotion } from "./useMotion";

export type LauncherMode = "Spotlight" | "Launchpad";

export function LaunchpadIcon() {
  return (
    <span
      aria-hidden
      className="grid size-(--icon) grid-cols-3 gap-[8%] rounded-[24%] bg-linear-to-b from-white to-slate-300 p-[16%] shadow-md"
    >
      {[
        "bg-cyan-500",
        "bg-blue-500",
        "bg-rose-500",
        "bg-orange-400",
        "bg-violet-500",
        "bg-green-500",
        "bg-pink-500",
        "bg-sky-500",
        "bg-indigo-500",
      ].map((color) => (
        <span key={color} className={`rounded-[30%] ${color}`} />
      ))}
    </span>
  );
}

function Icon({ item, grid }: { item: Destination; grid: boolean }) {
  const size = grid ? "size-[clamp(54px,8vw,88px)]" : "size-9";
  if (item.page) {
    const [Glyph, color] = sections[item.page];
    return (
      <span
        className={`${size} grid shrink-0 place-items-center rounded-[23%] bg-linear-to-b from-white/20 to-black/10 text-white shadow-md inset-shadow-[0_1px_1px_#fff6]`}
        style={{ backgroundColor: color }}
      >
        <Glyph size="65%" strokeWidth={1.7} />
      </span>
    );
  }
  return (
    <img
      alt=""
      src={"/assets/" + apps[item.id].icon + ".svg"}
      className={`${size} shrink-0 object-contain drop-shadow-lg ${item.id === "game" ? "rounded-[22%] bg-white p-1.5" : ""}`}
    />
  );
}

type Props = {
  mode: LauncherMode;
  dismiss: () => void;
  launch: (item: Destination) => void;
};
export default function Launcher({ mode, dismiss, launch }: Props) {
  const grid = mode === "Launchpad";
  const { instant } = useMotion();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const [query, search] = useState("");
  const [navigating, highlight] = useState(false);
  const [index, select] = useState(0);
  const [category, choose] = useState<"Apps" | "Settings">("Apps");
  const searching = !!query.trim();
  const items = searchCatalog(query).filter(
    (item) => !grid || searching || (category === "Settings") === !!item.page,
  );

  useEffect(() => {
    const el = dialog.current!;
    // Browsing the grid on a touch screen should not raise the keyboard.
    const field = input.current!;
    const browse = grid && matchMedia("(pointer: coarse)").matches;
    if (browse) field.disabled = true;
    el.showModal();
    field.disabled = false;
    if (!browse) field.focus({ preventScroll: true });
    return () => el.close();
  }, [grid]);
  useEffect(() => {
    results.current?.children[index]?.scrollIntoView({ block: "nearest" });
  }, [index, query, category]);
  function reset(value: string) {
    highlight(false);
    search(value);
    select(0);
    input.current?.focus();
  }
  function navigate(e: KeyboardEvent<HTMLInputElement>) {
    if (e.nativeEvent.isComposing || !items.length) return;
    if (e.key === "Enter") {
      e.preventDefault();
      launch(items[index]);
      return;
    }
    const arrows: Record<string, number> = { ArrowDown: 1, ArrowUp: -1 };
    if (grid) {
      const columns = getComputedStyle(
        results.current!,
      ).gridTemplateColumns.split(" ").length;
      arrows.ArrowDown = columns;
      arrows.ArrowUp = -columns;
      if (!query || e.altKey) {
        arrows.ArrowLeft = -1;
        arrows.ArrowRight = 1;
      }
    }
    const step = arrows[e.key];
    if (!step) return;
    e.preventDefault();
    highlight(true);
    select((i) =>
      grid
        ? Math.max(0, Math.min(items.length - 1, i + step))
        : (i + step + items.length) % items.length,
    );
  }
  const duration = instant ? 0 : grid ? 0.27 : 0.16;
  return (
    <motion.dialog
      ref={dialog}
      aria-label={mode}
      onCancel={(e) => {
        e.preventDefault();
        dismiss();
      }}
      initial={{ opacity: instant ? 1 : 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration }}
      className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-transparent text-ink backdrop:bg-transparent"
    >
      <div
        className={
          grid
            ? "size-full bg-slate-950/35 text-white backdrop-blur-3xl backdrop-saturate-150 solid:bg-slate-900"
            : "size-full bg-black/15 px-3 pt-[min(17dvh,150px)] compact:pt-12 short:pt-3"
        }
        onClick={(e) => {
          if (e.target === e.currentTarget) dismiss();
        }}
      >
        <motion.div
          initial={
            instant ? false : { scale: grid ? 1.12 : 0.96, y: grid ? 0 : -8 }
          }
          animate={{ scale: 1, y: 0 }}
          exit={{ scale: instant ? 1 : grid ? 1.08 : 0.97 }}
          transition={{ duration, ease: "easeOut" }}
          className={
            grid
              ? "mx-auto flex h-full max-w-5xl flex-col px-4 pt-[clamp(20px,9dvh,100px)] pb-6 short:pt-3"
              : "frosted mx-auto flex max-h-[min(68dvh,550px)] max-w-[660px] flex-col overflow-hidden rounded-3xl bg-glass shadow-2xl short:max-h-[90dvh]"
          }
          onClick={(e) => {
            if (grid && e.target === e.currentTarget) dismiss();
          }}
        >
          <div
            className={
              grid
                ? "mx-auto flex w-full max-w-sm shrink-0 items-center gap-2 rounded-full border border-white/25 bg-black/20 px-4 py-2.5 shadow-inner"
                : "flex shrink-0 items-center gap-3 border-b border-line px-5 py-4"
            }
          >
            <Search size={grid ? 19 : 26} className="shrink-0 opacity-75" />
            <input
              ref={input}
              type="text"
              autoComplete="off"
              spellCheck={false}
              enterKeyHint="go"
              aria-label={mode + " Search"}
              role="combobox"
              aria-expanded={true}
              aria-controls="launcher-results"
              aria-autocomplete="list"
              aria-activedescendant={
                items.length ? "destination-" + index : undefined
              }
              placeholder={
                grid ? "Search apps and settings" : "Spotlight Search"
              }
              className={`min-w-0 flex-1 outline-none! placeholder:text-current/60 ${grid ? "text-base" : "text-2xl compact:text-lg"}`}
              value={query}
              onChange={(e) => reset(e.target.value)}
              onKeyDown={navigate}
            />
            {query && (
              <button
                aria-label="Clear search"
                className="rounded-full bg-zinc-400/30 p-1"
                onClick={() => reset("")}
              >
                <X size={14} />
              </button>
            )}
            <button
              aria-label={"Close " + mode}
              onClick={dismiss}
              className="rounded-lg p-1 opacity-75 hover:bg-zinc-400/20"
            >
              <span className="text-xs font-medium">Close</span>
            </button>
          </div>
          {grid && !searching && (
            <div className="mx-auto mt-5 flex shrink-0 rounded-full border border-white/15 bg-black/15 p-1 short:mt-2">
              {(["Apps", "Settings"] as const).map((label) => (
                <button
                  key={label}
                  aria-pressed={category === label}
                  onClick={() => {
                    highlight(false);
                    choose(label);
                    select(0);
                    if (!matchMedia("(pointer: coarse)").matches)
                      input.current?.focus();
                  }}
                  className="rounded-full px-5 py-1 text-sm font-medium aria-pressed:bg-white/25"
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          <div
            ref={results}
            id="launcher-results"
            role="listbox"
            aria-label="Search results"
            onClick={(e) => {
              if (grid && e.target === e.currentTarget) dismiss();
            }}
            className={
              grid
                ? "mt-6 grid min-h-0 grid-cols-3 content-start gap-x-1 gap-y-4 overflow-y-auto p-1 sm:grid-cols-5 sm:gap-5 short:mt-2"
                : "min-h-0 overflow-y-auto p-2"
            }
          >
            {items.map((item, i) => (
              <motion.button
                type="button"
                role="option"
                aria-selected={index === i}
                id={"destination-" + i}
                key={item.page ?? item.id}
                tabIndex={-1}
                initial={
                  instant ? false : { opacity: 0, scale: grid ? 0.87 : 1 }
                }
                animate={{ opacity: 1, scale: 1 }}
                transition={{
                  duration: instant ? 0 : 0.15,
                  delay: instant || searching ? 0 : i * 0.018,
                }}
                whileTap={instant ? undefined : { scale: 0.96 }}
                onPointerMove={(e) => {
                  if (e.pointerType === "mouse") {
                    highlight(true);
                    select(i);
                  }
                }}
                onClick={() => launch(item)}
                className={
                  grid
                    ? `flex min-w-0 flex-col items-center gap-2 rounded-2xl px-1 py-4 text-center text-[13px] font-medium text-shadow-md hover:bg-white/15 sm:text-base ${searching || navigating ? "aria-selected:bg-white/20" : "focus-visible:bg-white/20"}`
                    : "flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left aria-selected:bg-accent aria-selected:text-white"
                }
              >
                <Icon item={item} grid={grid} />
                <span>{item.title}</span>
                {(!grid || searching) && (
                  <small
                    className={
                      grid ? "text-white/70" : "ml-auto text-xs opacity-75"
                    }
                  >
                    {item.page ? "Setting" : "Application"}
                  </small>
                )}
              </motion.button>
            ))}
          </div>
          {!items.length && (
            <p role="status" className="p-8 text-center opacity-80">
              No apps or settings found
            </p>
          )}
          {!grid && (
            <div className="flex shrink-0 items-center justify-end gap-1.5 border-t border-line px-4 py-2 text-xs opacity-70 compact:hidden">
              <ArrowUp size={13} />
              <ArrowDown size={13} /> Navigate{" "}
              <CornerDownLeft size={14} className="ml-3" /> Open{" "}
              <span className="ml-3">Esc</span> Close
            </div>
          )}
        </motion.div>
      </div>
    </motion.dialog>
  );
}
