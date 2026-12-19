"use client";
import Center, { type Panel } from "../widgets/Center";
import Dock from "./Dock";
import { AnimatePresence } from "motion/react";
import Launcher, { LaunchpadIcon, type LauncherMode } from "./Launcher";
import { useEffect, useState } from "react";
import Menu from "./Menu";
import { System, useSystem } from "./System";
import { Login } from "../apps/Account";
import { apps, ids, type AppId } from "../apps/registry";
import LockScreen from "./LockScreen";
import Window from "./Window";

type Entry = { id: AppId; hidden: boolean };
export default function Desktop() {
  return (
    <System>
      <Shell />
    </System>
  );
}
function Shell() {
  const { prefs, login, user, locked, update, go } = useSystem();
  const [stack, setStack] = useState<Entry[]>([]);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [unread, badge] = useState(false);
  const [mode, show] = useState<LauncherMode | null>(null);
  useEffect(() => {
    if (locked || login) {
      show(null);
      setPanel(null);
      return;
    }
    function shortcut(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.altKey ||
        !(event.metaKey || event.ctrlKey) ||
        event.key.toLowerCase() !== "k"
      )
        return;
      event.preventDefault();
      if (event.repeat) return;
      setPanel(null);
      const next = event.shiftKey ? "Launchpad" : "Spotlight";
      show((previous) => (previous === next ? null : next));
    }
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, [locked, login]);
  const wallpaper = prefs.wallpaper;
  const change = (wallpaper: string) => update({ wallpaper });
  function open(id: AppId) {
    setStack((list) =>
      list.at(-1)?.id === id && !list.at(-1)?.hidden
        ? list
        : [...list.filter((w) => w.id !== id), { id, hidden: false }],
    );
  }
  const current = stack.filter((w) => !w.hidden).at(-1)?.id;
  const tile =
    "grid size-22 content-center justify-items-center gap-1.5 rounded-xl text-[13px] font-medium text-shadow-md hover:bg-white/20 compact:w-full compact:text-xs";
  function shortcut(id: AppId, dock = false) {
    const { title, icon } = apps[id];
    return (
      <button
        className={
          dock
            ? `relative transition-transform duration-150 ease-out data-[running=true]:after:absolute
                data-[running=true]:after:bottom-[-9px] data-[running=true]:after:left-1/2
                data-[running=true]:after:size-1.25
                data-[running=true]:after:-translate-x-1/2
                data-[running=true]:after:rounded-full data-[running=true]:after:bg-white`
            : tile
        }
        key={id}
        aria-label={title}
        title={title}
        onClick={() => open(id)}
        data-running={dock && stack.some((w) => w.id === id)}
      >
        <img
          className={
            id === "game"
              ? "rounded-xl bg-linear-to-br from-white to-indigo-100 p-1.5"
              : undefined
          }
          alt=""
          src={"/assets/" + icon + ".svg"}
        />
        {!dock && title}
      </button>
    );
  }
  return (
    <main
      className="relative isolate h-dvh overflow-hidden bg-[#234267] bg-cover bg-center [--bottom:max(12px,env(safe-area-inset-bottom))]"
      data-light={prefs.light}
      data-solid={prefs.solid}
      data-reduce={prefs.reduce}
      style={{ backgroundImage: "url(/assets/" + wallpaper + ")" }}
    >
      {login && !user ? <Login /> : locked ? <LockScreen /> : null}
      <div
        inert={locked || login}
        className="peer-data-[locked=true]:invisible"
      >
        <Menu
          showPanel={setPanel}
          unread={unread}
          showLauncher={show}
          open={open}
          current={current}
          hide={() =>
            setStack((list) => list.map((w) => ({ ...w, hidden: true })))
          }
        />
        <div
          className="pointer-events-none absolute inset-0 z-50 bg-black"
          style={{ opacity: 1 - prefs.brightness / 100 }}
        />

        <div
          className={`
        absolute top-14 right-4 grid gap-2 compact:inset-x-2 compact:grid-cols-4 compact:gap-0
        [&_img]:size-13 [&_img]:rounded-xl [&_img]:object-contain [&_img]:drop-shadow-md
        compact:[&_img]:size-[min(13vw,50px)]
      `}
          style={{ display: prefs.icons ? undefined : "none" }}
        >
          {shortcut("spotify")}
          {shortcut("youtube")}
          {shortcut("game")}
          <a
            className={tile}
            href="https://www.instagram.com/yash_iosdev/"
            target="_blank"
            rel="noopener noreferrer"
          >
            <img alt="" src="/assets/instagram.svg" />
            Instagram
          </a>
        </div>
        <Center panel={panel} show={setPanel} badge={badge} />
        <div
          className={`
        pointer-events-none absolute inset-x-0 top-9 bottom-0 compact:inset-x-2 compact:top-11
        compact:bottom-[calc(var(--bottom)+min(13vw,54px)+33px)]
        short:bottom-[calc(66px+var(--bottom))]!
      `}
        >
          {[...stack]
            .sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id))
            .map(({ id, hidden }) => {
              const { Content, title } = apps[id];
              return (
                <Window
                  selected={current === id}
                  level={stack.findIndex((w) => w.id === id) + 1}
                  key={id}
                  title={title}
                  offset={ids.indexOf(id) * 18 - 36}
                  hidden={hidden}
                  focus={() => open(id)}
                  minimize={() =>
                    setStack((list) =>
                      list.map((w) => (w.id === id ? { id, hidden: true } : w)),
                    )
                  }
                  close={() =>
                    setStack((list) => list.filter((w) => w.id !== id))
                  }
                >
                  <Content
                    wallpaper={wallpaper}
                    change={change}
                    active={!hidden && !locked && !login}
                  />
                </Window>
              );
            })}
        </div>
        <Dock>
          <button
            type="button"
            title="Launchpad (⌘⇧K / Ctrl+Shift+K)"
            aria-label="Launchpad"
            aria-haspopup="dialog"
            onClick={() => show("Launchpad")}
            className="size-(--icon) shrink-0 transition-transform duration-150 ease-out"
          >
            <LaunchpadIcon />
          </button>
          {ids.map((id) => shortcut(id, true))}
        </Dock>
        {!locked && !login && (
          <AnimatePresence mode="wait">
            {mode && (
              <Launcher
                key={mode}
                mode={mode}
                dismiss={() => show(null)}
                launch={(item) => {
                  if (item.page) go({ page: item.page });
                  open(item.id);
                  show(null);
                }}
              />
            )}
          </AnimatePresence>
        )}
      </div>
    </main>
  );
}
