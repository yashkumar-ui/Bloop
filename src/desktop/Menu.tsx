import type { Panel } from "../widgets/Center";
import type { LauncherMode } from "./Launcher";
import { motion } from "motion/react";
import { useMotion } from "./useMotion";
import Portrait from "../apps/Portrait";
import { useEffect, useRef, useState } from "react";
import {
  Search,
  LayoutGrid,
  PanelsTopLeft,
  SlidersHorizontal,
  Sun,
  Moon,
  Monitor,
  Image,
  Settings,
  Maximize,
  Minimize,
} from "lucide-react";
import { apps, ids, type AppId } from "../apps/registry";
import { useSystem, type Page } from "./System";
import { Brightness } from "../apps/Settings";

const barButton = `flex h-7 items-center gap-2 rounded-lg px-2 hover:bg-white/20
  aria-expanded:bg-white/20 max-[480px]:gap-1 max-[480px]:px-1`;
const menuItem = `flex min-h-8 w-full items-center gap-2 rounded-lg px-2
  text-left wrap-anywhere hover:bg-accent hover:text-white`;
const tile = `${menuItem} min-h-16! rounded-2xl! border border-line bg-card font-medium
  [&_svg]:size-8 [&_svg]:shrink-0 [&_svg]:rounded-full [&_svg]:bg-zinc-500/40 [&_svg]:p-1.5
  aria-pressed:[&_svg]:bg-accent aria-pressed:[&_svg]:text-white`;
const popovers = {
  system: "left-2 w-[235px] rounded-2xl p-1.5",
  apps: "left-[min(90px,100vw-243px)] w-[235px] rounded-2xl p-1.5",
  control:
    "right-2 grid w-[min(335px,100vw-16px)] gap-2.5 rounded-3xl p-3 [&_label]:rounded-2xl [&_label]:bg-card",
};
type MenuId = keyof typeof popovers;
export default function Menu({
  showPanel,
  unread,
  showLauncher,
  open,
  current,
  hide,
}: {
  showPanel: (panel: Panel) => void;
  unread: boolean;
  showLauncher: (mode: LauncherMode) => void;
  open: (id: AppId) => void;
  current?: AppId;
  hide: () => void;
}) {
  const { reveal } = useMotion();
  const { prefs, update, go, profile, lock } = useSystem();
  const [menu, set] = useState<MenuId | "">("");
  const [date, tick] = useState<Date>();
  const [full, screen] = useState(false);
  const [error, report] = useState("");
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const timer = setInterval(() => tick(new Date()), 1000);
    tick(new Date());
    function outside(e: Event) {
      if (!root.current?.contains(e.target as Node)) set("");
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") set("");
    }
    function sync() {
      screen(!!document.fullscreenElement);
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    document.addEventListener("fullscreenchange", sync);
    return () => {
      clearInterval(timer);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
      document.removeEventListener("fullscreenchange", sync);
    };
  }, []);
  const toggle = (id: MenuId) => set(menu === id ? "" : id);
  function settings(page: Page) {
    go({ page });
    open("settings");
    set("");
  }
  return (
    <div
      ref={root}
      className={`
        relative z-30 flex h-9 items-center gap-1 px-2 text-[13px] text-ink before:absolute
        before:inset-0 before:-z-10 before:border-b before:border-white/20
        before:bg-slate-950/30 before:backdrop-blur-xl before:backdrop-saturate-150
        light:before:bg-white/70 solid:before:bg-opaque! max-[480px]:px-1 max-[480px]:text-xs
      `}
    >
      <button
        className={barButton}
        aria-expanded={menu === "system"}
        onClick={() => toggle("system")}
      >
        <PanelsTopLeft className="max-[390px]:hidden" size={17} />
        <b>Bloop</b>
      </button>
      <button
        className={barButton}
        aria-expanded={menu === "apps"}
        onClick={() => toggle("apps")}
      >
        Apps
      </button>
      <span className="pl-2 compact:hidden">
        {current ? apps[current].title : "Desktop"}
      </span>
      <button
        className={`${barButton} ml-auto`}
        aria-label="Spotlight"
        aria-haspopup="dialog"
        title="Spotlight (⌘K / Ctrl+K)"
        onClick={() => {
          set("");
          showLauncher("Spotlight");
        }}
      >
        <Search size={17} />
      </button>
      <button
        className={barButton}
        aria-label="Control Center"
        aria-expanded={menu === "control"}
        onClick={() => toggle("control")}
      >
        <SlidersHorizontal size={18} />
      </button>
      <button
        className={barButton}
        aria-label="Notification Center"
        aria-haspopup="dialog"
        title="Notification Center"
        onClick={() => {
          set("");
          showPanel("Notifications");
        }}
      >
        {unread && (
          <span
            className="size-2 rounded-full bg-rose-400"
            aria-label="Unread notifications"
          />
        )}
        <time className="whitespace-nowrap max-[480px]:text-[11px] max-[355px]:text-[10px]">
          {date?.toLocaleString(undefined, {
            weekday: "short",
            month: "short",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit",
            second: prefs.seconds ? "2-digit" : undefined,
            hour12: !prefs.hour24,
          })}
        </time>
      </button>
      {menu && (
        <motion.div
          key={menu}
          {...reveal}
          className={`frosted absolute top-10 max-h-[calc(100dvh-48px)] origin-top overflow-auto bg-glass text-ink [&_hr]:my-1 [&_hr]:border-line ${popovers[menu]}`}
        >
          {menu === "system" && (
            <>
              <button className={menuItem} onClick={() => settings("About")}>
                About Bloop
              </button>
              <button className={menuItem} onClick={() => settings("General")}>
                System Settings…
              </button>
              <button
                className={menuItem}
                onClick={() => settings("Wallpaper")}
              >
                Change Wallpaper…
              </button>
              <button
                className={menuItem}
                onClick={() => {
                  set("");
                  showPanel("Edit Widgets");
                }}
              >
                Edit Widgets…
              </button>
              <button
                className={menuItem}
                onClick={() => settings("Date & Time")}
              >
                Date &amp; Time…
              </button>
              <hr />
              <button
                className={menuItem}
                onClick={() => {
                  hide();
                  set("");
                }}
              >
                Show Desktop
              </button>
              <button
                className={menuItem}
                onClick={() => {
                  set("");
                  lock(true);
                }}
              >
                Lock Screen
              </button>
              <hr />
              <button className={menuItem} onClick={() => settings("Account")}>
                <Portrait size="small" /> {profile.name} · Account
              </button>
            </>
          )}
          {menu === "apps" && (
            <>
              <button
                className={menuItem}
                onClick={() => {
                  set("");
                  showLauncher("Launchpad");
                }}
              >
                <LayoutGrid size={19} />
                Launchpad
              </button>
              <hr />
            </>
          )}
          {menu === "apps" &&
            ids.map((id) => (
              <button
                className={menuItem}
                key={id}
                onClick={() => {
                  open(id);
                  set("");
                }}
              >
                <img
                  src={"/assets/" + apps[id].icon + ".svg"}
                  alt=""
                  width={21}
                  height={21}
                />
                {apps[id].title}
              </button>
            ))}
          {menu === "control" && (
            <>
              <button
                className={`${menuItem} rounded-2xl! border border-line bg-card p-2.5 font-medium`}
                onClick={() => settings("Account")}
              >
                <Portrait />
                {profile.name}
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  className={tile}
                  aria-pressed={!prefs.light}
                  onClick={() => update({ light: !prefs.light })}
                >
                  {prefs.light ? <Sun /> : <Moon />}Dark Mode
                </button>
                <button
                  className={tile}
                  aria-pressed={prefs.icons}
                  onClick={() => update({ icons: !prefs.icons })}
                >
                  <Monitor />
                  Desktop Icons
                </button>
                <button className={tile} onClick={() => settings("Wallpaper")}>
                  <Image />
                  Wallpaper
                </button>
                {typeof document !== "undefined" &&
                document.fullscreenEnabled ? (
                  <button
                    className={tile}
                    onClick={async () => {
                      try {
                        if (full) await document.exitFullscreen();
                        else await document.documentElement.requestFullscreen();
                        report("");
                      } catch {
                        report("Fullscreen unavailable in this browser.");
                      }
                    }}
                  >
                    {full ? <Minimize /> : <Maximize />}
                    {full ? "Exit Full Screen" : "Full Screen"}
                  </button>
                ) : (
                  <button
                    className={tile}
                    onClick={() => settings("Desktop & Dock")}
                  >
                    <Settings />
                    Dock
                  </button>
                )}
              </div>
              <Brightness />
              {error}
              <button className={menuItem} onClick={() => settings("General")}>
                <Settings size={17} />
                System Settings…
              </button>
            </>
          )}
        </motion.div>
      )}
    </div>
  );
}
