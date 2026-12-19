import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Bell, Check, ChevronLeft, ListChecks, Plus, X } from "lucide-react";
import { useMotion } from "../desktop/useMotion";
import { useSystem } from "../desktop/System";
import { Card, Reminders, timestamp } from "./Cards";
import Board from "./Board";
import { kinds, useWidgets, type Kind, type Model } from "./model";

export type Panel = "Notifications" | "Edit Widgets" | "Reminders";
type Props = {
  panel: Panel | null;
  show: (p: Panel | null) => void;
  badge: (v: boolean) => void;
};
export default function Center({ panel, show, badge }: Props) {
  const { user, prefs, locked, login } = useSystem();
  const { instant } = useMotion();
  const model = useWidgets(user?.id || "guest", panel === "Notifications");
  const [toast, notify] = useState("");
  const newest = model.history[0];
  useEffect(() => {
    badge(model.unread);
  }, [model.unread, badge]);
  useEffect(() => {
    if (
      !newest ||
      !model.unread ||
      panel ||
      locked ||
      login ||
      Date.now() - newest.at > 60000
    ) {
      notify("");
      return;
    }
    notify(newest.id);
    const timer = setTimeout(() => notify(""), 5000);
    return () => clearTimeout(timer);
  }, [newest, model.unread, panel, locked, login]);
  const add = () => show("Reminders");
  return (
    <>
      <Board model={model} icons={prefs.icons} add={add} />
      <AnimatePresence>
        {toast && newest?.id === toast && !locked && !login && (
          <motion.button
            role="status"
            initial={{ x: instant ? 0 : 350 }}
            animate={{ x: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: instant ? 0 : 0.23 }}
            onClick={() => show("Notifications")}
            className="frosted absolute top-12 right-3 z-40 w-[min(320px,94vw)] rounded-2xl bg-glass p-4 text-left text-ink"
          >
            <b>{newest.source}</b>
            <p className="truncate">{newest.title}</p>
          </motion.button>
        )}
        {panel && !locked && !login && (
          <Drawer panel={panel} show={show} model={model} />
        )}
      </AnimatePresence>
    </>
  );
}

function Drawer({
  panel,
  show,
  model: m,
}: {
  panel: Panel;
  show: Props["show"];
  model: Model;
}) {
  const { instant, reveal } = useMotion();
  const dialog = useRef<HTMLDialogElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    scroller.current?.scrollTo(0, 0);
  }, [panel]);
  const editing = panel === "Edit Widgets";
  const home = panel === "Notifications";
  function toggle(id: Kind) {
    const pinned = m.layout.some((w) => w.id === id);
    m.patch({
      layout: pinned
        ? m.layout.filter((w) => w.id !== id)
        : [...m.layout, { id, x: 0, y: 0 }],
    });
  }
  return (
    <dialog
      aria-label="Notification Center"
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault();
        show(null);
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) show(null);
      }}
      className="fixed inset-0 m-0 size-full max-h-none max-w-none bg-transparent text-ink backdrop:bg-black/10"
    >
      <motion.aside
        initial={{ x: instant ? 0 : "110%" }}
        animate={{ x: 0 }}
        exit={{ x: instant ? 0 : "110%" }}
        transition={
          instant
            ? { duration: 0 }
            : { type: "spring", stiffness: 340, damping: 34 }
        }
        className="frosted absolute top-11 right-2 bottom-2 max-h-[720px] flex w-[min(386px,100vw-16px)] flex-col rounded-[28px] bg-glass p-3 shadow-2xl short:top-2"
      >
        <div className="flex shrink-0 items-center gap-2 px-1 pb-3 pt-1">
          {!home && (
            <button
              aria-label="Back to notifications"
              onClick={() => show("Notifications")}
            >
              <ChevronLeft size={20} />
            </button>
          )}
          <h2 className="mr-auto text-lg font-semibold tracking-tight">
            {panel}
          </h2>
          {home && !!m.history.length && (
            <button
              className="rounded-full bg-zinc-400/20 px-3 py-1 text-xs"
              onClick={() => m.patch({ history: [], unread: false })}
            >
              Clear All
            </button>
          )}
          <button
            className="grid size-7 place-items-center rounded-full bg-zinc-400/20"
            aria-label="Close Notification Center"
            onClick={() => show(null)}
          >
            <X size={16} />
          </button>
        </div>
        <div
          className="min-h-0 flex-1 overflow-y-auto [scrollbar-width:none]"
          ref={scroller}
        >
          <motion.div key={panel} {...reveal}>
            {home && (
              <>
                {!m.history.length && (
                  <div className="mb-3 flex items-center gap-3 rounded-2xl border border-line bg-card p-4 text-sm text-muted">
                    <Bell size={18} /> No notifications
                  </div>
                )}
                <div className="mb-3 max-h-52 space-y-2 overflow-y-auto">
                  <AnimatePresence initial={false}>
                    {m.history.map((note) => (
                      <motion.div
                        key={note.id}
                        layout={!instant}
                        exit={{ opacity: 0 }}
                        transition={{ duration: instant ? 0 : 0.15 }}
                        className="rounded-2xl border border-line bg-card p-3"
                      >
                        <div className="flex items-center gap-2">
                          <b className="mr-auto text-xs">{note.source}</b>
                          <time className="text-xs text-muted">
                            {timestamp(note.at)}
                          </time>
                          <button
                            aria-label={"Dismiss " + note.title}
                            onClick={() =>
                              m.patch({
                                history: m.history.filter(
                                  (n) => n.id !== note.id,
                                ),
                              })
                            }
                          >
                            <X size={15} />
                          </button>
                        </div>
                        <p className="wrap-anywhere">{note.title}</p>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              </>
            )}
            {editing && (
              <p className="mb-4 px-1 text-sm text-muted">
                Choose desktop widgets. Drag the dotted handle to move a widget
                or drop it on another to swap places.
              </p>
            )}
            {panel === "Reminders" ? (
              <Reminders model={m} />
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                {kinds.map((id) => {
                  const pinned = m.layout.some((w) => w.id === id);
                  return (
                    <div key={id} className="min-w-0">
                      <div className="@container aspect-square overflow-hidden rounded-[22px] border border-line bg-card">
                        <Card
                          kind={id}
                          model={m}
                          add={() => show("Reminders")}
                        />
                      </div>
                      {editing && (
                        <button
                          aria-label={(pinned ? "Remove " : "Add ") + id}
                          aria-pressed={pinned}
                          onClick={() => toggle(id)}
                          className="mt-1 flex w-full items-center justify-center gap-1 rounded-xl py-2 text-sm font-medium hover:bg-card aria-pressed:bg-accent aria-pressed:text-white"
                        >
                          {pinned ? <Check size={16} /> : <Plus size={16} />}
                          {id}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </motion.div>
        </div>
        {m.error && <p role="alert">{m.error}</p>}
        {home && (
          <div className="flex justify-between gap-2 pt-3">
            <button
              className="flex items-center gap-1 rounded-full bg-zinc-400/20 px-3 py-2 text-xs font-medium"
              onClick={() => show("Reminders")}
            >
              <ListChecks size={15} />
              Reminders
            </button>
            <button
              className="rounded-full bg-zinc-400/20 px-4 py-2 text-xs font-semibold"
              onClick={() => show("Edit Widgets")}
            >
              Edit Widgets
            </button>
          </div>
        )}
        {editing && (
          <button className="primary mt-3" onClick={() => show(null)}>
            Done
          </button>
        )}
      </motion.aside>
    </dialog>
  );
}
