import { motion } from "motion/react";
import { useMotion } from "../desktop/useMotion";
import Portrait from "./Portrait";
import { useEffect, useState } from "react";
import {
  Settings as Gear,
  Monitor,
  Sun,
  Clock,
  Contrast,
  PersonStanding,
  Info,
  Image as Picture,
  ChevronLeft,
  ChevronRight,
  Search,
  UserCircle,
} from "lucide-react";
import { useSystem, type Page, type Prefs } from "../desktop/System";
import Account from "./Account";
import Wallpapers from "./Wallpapers";
import type { AppProps } from "./registry";

export const sections = {
  General: [Gear, "#85858e"],
  Appearance: [Contrast, "#34343b"],
  "Desktop & Dock": [Monitor, "#555765"],
  Display: [Sun, "#008aff"],
  Wallpaper: [Picture, "#00a5b9"],
  "Date & Time": [Clock, "#087dfa"],
  Accessibility: [PersonStanding, "#366cfa"],
  About: [Info, "#81818d"],
  Account: [UserCircle, "#007aff"],
} as const;
function Badge({ page }: { page: Page }) {
  const [Icon, color] = sections[page];
  return (
    <i
      className="grid size-[22px] shrink-0 place-items-center rounded-md bg-linear-to-b from-white/20 to-black/5 text-white shadow-sm"
      style={{ backgroundColor: color }}
    >
      <Icon size="75%" />
    </i>
  );
}
export function Brightness() {
  const { prefs, update } = useSystem();
  return (
    <label className="flex flex-wrap items-center gap-2 p-4 [&_input]:w-full [&_input]:cursor-pointer [&_input]:accent-accent">
      <Sun size={18} /> Bloop brightness
      <input
        aria-label="Bloop brightness"
        type="range"
        min="35"
        max="100"
        value={prefs.brightness}
        onChange={(e) => update({ brightness: Number(e.target.value) })}
      />
    </label>
  );
}
export default function Settings(props: AppProps) {
  const { prefs, update, profile, user, target } = useSystem();
  const [history, record] = useState<Page[]>([target.page]);
  const [index, step] = useState(0);
  const [list, show] = useState(false);
  const [query, search] = useState("");
  const page = history[index];
  const { reveal } = useMotion();
  const row =
    "flex w-full items-center justify-between gap-3 p-3.5 text-left font-medium [&>svg]:ml-auto [&>svg]:opacity-55";
  const option =
    "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-zinc-500/15 aria-[current=true]:bg-accent aria-[current=true]:text-white";
  function visit(p: Page) {
    show(false);
    search("");
    if (p === page) return;
    record([...history.slice(0, index + 1), p]);
    step(index + 1);
  }
  useEffect(() => {
    visit(target.page);
  }, [target]);
  function toggle(key: Exclude<keyof Prefs, "brightness">, label: string) {
    return (
      <label className={row}>
        {label}
        <input
          type="checkbox"
          role="switch"
          className={`
        h-[22px] w-9 shrink-0 cursor-pointer appearance-none rounded-full bg-zinc-500/50 p-0.5
        before:block before:size-[18px] before:rounded-full before:bg-white
        before:transition-transform checked:bg-accent checked:before:translate-x-3.5
      `}
          checked={prefs[key]}
          onChange={() => update({ [key]: !prefs[key] })}
        />
      </label>
    );
  }
  const pages = Object.keys(sections) as Page[];
  const links: Page[] = [
    "About",
    "Date & Time",
    "Desktop & Dock",
    "Accessibility",
  ];
  return (
    <div
      className={`
        grid h-full grid-cols-[clamp(191px,31%,238px)_1fr] text-ink @max-[561px]:block
        [&_small]:mt-1 [&_small]:block [&_small]:text-[13px] [&_small]:text-muted
        [&_button:disabled]:opacity-40
      `}
    >
      <aside
        className={`h-full min-w-0 overflow-auto border-r border-line bg-side px-2 py-2.5 ${list ? "" : "@max-[561px]:hidden"}`}
      >
        <label className="field flex items-center gap-1.5 focus-within:ring-2 focus-within:ring-accent [&_input]:min-w-0 [&_input]:outline-none!">
          <Search size={17} />
          <input
            placeholder="Search"
            aria-label="Search settings"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <button
          className={`${option} mt-2 mb-3.5 wrap-anywhere aria-[current=true]:[&_small]:text-white`}
          onClick={() => visit("Account")}
          aria-current={page === "Account"}
        >
          <Portrait />
          <div>
            <b>{profile.name}</b>
            <small>{user ? "Bloop Account" : "Guest · Sign in"}</small>
          </div>
        </button>
        {pages
          .filter(
            (p) =>
              p !== "Account" &&
              p.toLowerCase().includes(query.trim().toLowerCase()),
          )
          .map((p) => (
            <button
              className={option}
              key={p}
              aria-current={page === p}
              onClick={() => visit(p)}
            >
              <Badge page={p} />
              {p}
            </button>
          ))}
        {!pages.some(
          (p) =>
            p !== "Account" &&
            p.toLowerCase().includes(query.trim().toLowerCase()),
        ) && <p>No settings found</p>}
      </aside>
      <article
        className={`h-full min-w-0 overflow-auto bg-panel px-4 pb-5 @max-[561px]:px-2.5 ${list ? "@max-[561px]:hidden" : ""}`}
      >
        <div className="mt-2.5 mb-4 flex w-fit items-center rounded-full border border-line bg-zinc-500/15 [&_button]:rounded-full [&_button]:p-2 [&_button:hover]:bg-zinc-500/15">
          <button
            className="hidden items-center gap-1 @max-[561px]:flex"
            onClick={() => show(true)}
          >
            <ChevronLeft size={18} />
            Settings
          </button>
          <button
            aria-label="Back"
            disabled={!index}
            onClick={() => step(index - 1)}
          >
            <ChevronLeft size={18} />
          </button>
          <button
            aria-label="Forward"
            disabled={index === history.length - 1}
            onClick={() => step(index + 1)}
          >
            <ChevronRight size={18} />
          </button>
        </div>
        <motion.div key={page} {...reveal}>
          {page !== "Account" && (
            <div
              className={`
        mb-3 rounded-2xl border border-line bg-card px-3 py-5 text-center [&_i]:mx-auto
        [&_i]:size-13 [&_i]:rounded-xl [&_h2]:mt-2 [&_h2]:text-2xl [&_h2]:font-bold
        [&_h2]:tracking-tight
      `}
            >
              <Badge page={page} />
              <h2>{page}</h2>
              {page === "General" && (
                <small>
                  Manage your desktop, clock and accessibility preferences.
                </small>
              )}
            </div>
          )}
          <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card [&>button:hover]:bg-zinc-500/15">
            {page === "General" &&
              links.map((p) => (
                <button key={p} className={row} onClick={() => visit(p)}>
                  <Badge page={p} />
                  {p}
                  <ChevronRight size={15} />
                </button>
              ))}
            {page === "Account" && <Account key={user?.id || "guest"} />}
            {page === "Appearance" && toggle("light", "Light appearance")}
            {page === "Desktop & Dock" && (
              <>
                {toggle("icons", "Show desktop icons")}
                {toggle("zoom", "Dock magnification")}
                <button
                  className={row}
                  onClick={() =>
                    window.dispatchEvent(new Event("bloop-reset-dock"))
                  }
                >
                  Center dock at bottom
                </button>
              </>
            )}
            {page === "Display" && <Brightness />}
            {page === "Wallpaper" && <Wallpapers {...props} />}
            {page === "Date & Time" && (
              <>
                {toggle("hour24", "24-hour clock")}
                {toggle("seconds", "Show seconds")}
                <div className={row}>
                  {Intl.DateTimeFormat().resolvedOptions().timeZone}
                </div>
              </>
            )}
            {page === "Accessibility" && (
              <>
                {toggle("reduce", "Reduce motion")}
                {toggle("solid", "Reduce transparency")}
              </>
            )}
            {page === "About" && (
              <div className={row}>Bloop 2.0 · Web desktop</div>
            )}
          </div>
        </motion.div>
      </article>
    </div>
  );
}
