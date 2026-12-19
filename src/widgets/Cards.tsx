import { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  ListChecks,
  Plus,
  X,
  Timer,
} from "lucide-react";
import { useSystem } from "../desktop/System";
import type { Kind, Model } from "./model";

export function timestamp(at: number) {
  return new Date(at).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
function Clock({ date }: { date: Date }) {
  const { prefs } = useSystem();
  return (
    <div className="grid h-full group-data-desktop:pt-2 place-items-center content-center gap-1.5 bg-linear-to-br from-sky-500/35 to-indigo-900/20">
      <svg viewBox="0 0 100 100" className="w-[66%] drop-shadow-md" aria-hidden>
        <circle cx="50" cy="50" r="49" fill="#fbfcff" />
        {Array.from({ length: 60 }, (_, i) => (
          <path
            key={i}
            transform={"rotate(" + i * 6 + " 50 50)"}
            d={i % 5 ? "M50 4v3" : "M50 4v7"}
            stroke={i % 5 ? "#bbc1cc" : "#151728"}
            strokeWidth={i % 5 ? 1 : 2}
          />
        ))}
        {[12, 3, 6, 9].map((n, i) => (
          <text
            key={n}
            x={[50, 82, 50, 18][i]}
            y={[22, 54, 86, 54][i]}
            fontSize="12"
            textAnchor="middle"
            fill="#252535"
            fontWeight="600"
          >
            {n}
          </text>
        ))}
        {[
          date.getHours() * 30 + date.getMinutes() / 2,
          date.getMinutes() * 6,
          date.getSeconds() * 6,
        ].map((angle, i) => (
          <path
            key={i}
            transform={"rotate(" + angle + " 50 50)"}
            d={["M50 50V28", "M50 50V16", "M50 58V9"][i]}
            strokeLinecap="round"
            strokeWidth={[4, 3, 1.4][i]}
            stroke={i === 2 ? "#ff7314" : "#151728"}
          />
        ))}
        <circle cx="50" cy="50" r="2.6" fill="#ff7314" />
      </svg>
      <time className="text-xs font-semibold tabular-nums">
        {date.toLocaleTimeString(undefined, {
          hour: "numeric",
          minute: "2-digit",
          hour12: !prefs.hour24,
        })}
      </time>
    </div>
  );
}
function Calendar({ date }: { date: Date }) {
  const [offset, move] = useState(0);
  const start = new Date(date.getFullYear(), date.getMonth() + offset, 1);
  const total = new Date(
    start.getFullYear(),
    start.getMonth() + 1,
    0,
  ).getDate();
  return (
    <div className="flex h-full flex-col bg-linear-to-br from-rose-500/10 to-transparent p-[7%] group-data-desktop:pt-5">
      <div className="flex items-center justify-between">
        <button aria-label="Previous month" onClick={() => move(offset - 1)}>
          <ChevronLeft size={16} />
        </button>
        <button
          title="Today"
          className="text-[clamp(10px,8cqw,15px)] font-bold text-rose-300 light:text-rose-600"
          onClick={() => move(0)}
        >
          {start.toLocaleDateString(undefined, {
            month: "short",
            year: "numeric",
          })}
        </button>
        <button aria-label="Next month" onClick={() => move(offset + 1)}>
          <ChevronRight size={16} />
        </button>
      </div>
      <div className="mt-1 grid flex-1 grid-cols-7 grid-rows-7 place-items-center text-[clamp(9px,6.5cqw,13px)] leading-none tabular-nums">
        {Array.from("SMTWTFS", (d, i) => (
          <b key={i} className="opacity-60">
            {d}
          </b>
        ))}
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            style={i ? undefined : { gridColumnStart: start.getDay() + 1 }}
            className={
              !offset && i + 1 === date.getDate()
                ? "grid size-[10cqw] place-items-center rounded-full bg-rose-500 text-white"
                : undefined
            }
          >
            {i + 1}
          </span>
        ))}
      </div>
    </div>
  );
}
function Focus({ model: m }: { model: Model }) {
  const { end, seconds } = m.timer;
  const remaining = end
    ? Math.max(0, Math.ceil((end - m.now) / 1000))
    : seconds;
  return (
    <div className="flex h-full flex-col items-center justify-evenly group-data-desktop:pt-4 bg-linear-to-br from-violet-500/40 to-blue-900/15">
      <div className="flex items-center gap-1 text-xs font-semibold">
        <Timer size={15} />
        Focus
      </div>
      <div className="text-[22cqw] leading-none font-semibold tracking-tight tabular-nums">
        {String(Math.floor(remaining / 60)).padStart(2, "0")}:
        {String(remaining % 60).padStart(2, "0")}
      </div>
      <div className="flex gap-2">
        <button
          className="rounded-full bg-violet-500 p-2 text-white"
          aria-label={end ? "Pause focus" : "Start focus"}
          onClick={() =>
            m.patch({
              timer: end
                ? { end: null, seconds: remaining }
                : { end: Date.now() + seconds * 1000, seconds },
            })
          }
        >
          {end ? <Pause size={16} /> : <Play size={16} />}
        </button>
        <button
          className="rounded-full bg-zinc-400/25 p-2"
          aria-label="Reset timer"
          onClick={() => m.patch({ timer: { seconds: 1500, end: null } })}
        >
          <RotateCcw size={16} />
        </button>
      </div>
      {!end && (
        <div className="flex gap-1">
          {[5, 15, 25].map((n) => (
            <button
              key={n}
              className="rounded-full bg-zinc-400/20 px-1.5 py-0.5 text-xs"
              onClick={() => m.patch({ timer: { seconds: n * 60, end: null } })}
            >
              {n}m
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
export function Card({
  kind,
  model,
  add,
}: {
  kind: Kind;
  model: Model;
  add: () => void;
}) {
  if (kind === "Clock") return <Clock date={new Date(model.now)} />;
  if (kind === "Calendar") return <Calendar date={new Date(model.now)} />;
  if (kind === "Focus Timer") return <Focus model={model} />;
  return (
    <button
      onClick={add}
      aria-label="Manage reminders"
      className="flex size-full flex-col gap-1 bg-linear-to-br from-amber-500/15 to-transparent p-[9%] text-left"
    >
      <span className="flex w-full items-center justify-between">
        <ListChecks className="text-amber-400 light:text-amber-700" />
        <Plus size={18} />
      </span>
      <strong className="text-[20cqw] leading-tight">
        {model.reminders.length}
      </strong>
      <b className="text-[9cqw]">Reminders</b>
      <span className="w-full truncate text-xs opacity-80">
        {model.reminders[0]?.title || "Add a reminder"}
      </span>
    </button>
  );
}
export function Reminders({ model: m }: { model: Model }) {
  const [message, status] = useState("");
  return (
    <div className="space-y-3">
      <form
        className="space-y-2"
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const data = new FormData(form);
          const at = Date.parse(String(data.get("time")));
          const title = String(data.get("title")).trim();
          if (!title || !(at > Date.now())) {
            status("Enter a reminder and a future date and time.");
            return;
          }
          m.schedule(title, at);
          form.reset();
          status("Reminder scheduled.");
        }}
      >
        <input
          className="field"
          name="title"
          required
          maxLength={100}
          placeholder="What should I remind you about?"
          aria-label="Reminder title"
        />
        <input
          className="field min-w-0"
          type="datetime-local"
          name="time"
          required
          aria-label="Reminder time"
        />
        <button className="primary w-full">Add reminder</button>
        <p role="status" className="text-xs">
          {message}
        </p>
      </form>
      <p className="text-xs text-muted">
        Alerts appear in Bloop while it’s open or when you return.
      </p>
      {m.reminders.map((n) => (
        <div
          key={n.id}
          className="flex items-center justify-between rounded-xl bg-card p-3"
        >
          <div className="wrap-anywhere">
            {n.title}
            <div className="text-xs text-muted">{timestamp(n.at)}</div>
          </div>
          <button
            aria-label={"Delete " + n.title}
            onClick={() =>
              m.patch({ reminders: m.reminders.filter((r) => r.id !== n.id) })
            }
          >
            <X size={17} />
          </button>
        </div>
      ))}
    </div>
  );
}
