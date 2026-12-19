import { useEffect, useState } from "react";
export const kinds = ["Clock", "Calendar", "Reminders", "Focus Timer"] as const;
export type Kind = (typeof kinds)[number];
export type Note = {
  id: string;
  title: string;
  at: number;
  source: "Reminders" | "Focus Timer";
};
type Timer = { end: number | null; seconds: number };
export type Placement = { id: Kind; x: number; y: number };
type State = {
  layout: Placement[];
  reminders: Note[];
  history: Note[];
  unread: boolean;
  timer: Timer;
};
const initial: State = {
  layout: [],
  reminders: [],
  history: [],
  unread: false,
  timer: { end: null, seconds: 1500 },
};
export function useWidgets(owner: string, visible: boolean) {
  const key = "bloop.widgets.v1." + owner;
  const [state, set] = useState<State>(initial);
  const [ready, enable] = useState(false);
  const [now, tick] = useState(0);
  const [error, report] = useState("");
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const saved: State = JSON.parse(raw);
        if (
          Array.isArray(saved.layout) &&
          Array.isArray(saved.history) &&
          Array.isArray(saved.reminders) &&
          saved.timer
        ) {
          set({
            ...saved,
            layout: saved.layout.filter((w) => kinds.includes(w.id)),
          });
        }
      }
    } catch {
      report("Could not read saved widgets.");
    }
    enable(true);
    tick(Date.now());
    const refresh = () => tick(Date.now());
    const interval = setInterval(refresh, 1000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [key]);
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {
      report("Changes could not be saved on this device.");
    }
  }, [ready, state, key]);
  useEffect(() => {
    if (!now) return;
    set((s) => {
      const due = s.reminders.filter((n) => n.at <= now);
      const finished = s.timer.end !== null && s.timer.end <= now;
      if (finished)
        due.push({
          id: "focus-" + s.timer.end,
          at: s.timer.end!,
          source: "Focus Timer",
          title: "Session complete. Time for a break!",
        });
      if (!due.length) return visible && s.unread ? { ...s, unread: false } : s;
      return {
        ...s,
        unread: !visible,
        history: [...due, ...s.history]
          .sort((a, b) => b.at - a.at)
          .slice(0, 40),
        reminders: s.reminders.filter((n) => n.at > now),
        timer: finished ? initial.timer : s.timer,
      };
    });
  }, [now, visible]);
  function patch(p: Partial<State>) {
    set((s) => ({ ...s, ...p }));
  }
  function schedule(title: string, at: number) {
    const note: Note = {
      id: crypto.randomUUID(),
      title,
      at,
      source: "Reminders",
    };
    set((s) => ({
      ...s,
      reminders: [...s.reminders, note].sort((a, b) => a.at - b.at),
    }));
  }
  return { ...state, now, patch, schedule, error };
}
export type Model = ReturnType<typeof useWidgets>;

// Keep positions proportional when the number of desktop columns changes.
export function arrange(layout: Placement[], cols: number, rows: number) {
  const taken = new Set<number>();
  return layout.map(({ id, x, y }) => {
    let slot = Math.round(y * (rows - 1)) * cols + Math.round(x * (cols - 1));
    if (taken.has(slot)) {
      while (slot < cols * rows && taken.has(slot)) slot++;
      if (slot === cols * rows) {
        slot = 0;
        while (taken.has(slot)) slot++;
      }
    }
    taken.add(slot);
    return { id, slot };
  });
}
