import { useEffect, useRef, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { backgrounds } from "../apps/Wallpapers";
export const defaults = {
  brightness: 100,
  light: false,
  icons: true,
  zoom: true,
  seconds: false,
  hour24: false,
  reduce: false,
  solid: false,
  wallpaper: backgrounds[0],
  photo: "",
};
export type Values = typeof defaults;
type Patch = Partial<Values>;
function valid(data: Patch) {
  const patch: Patch = {};
  for (const key of Object.keys(defaults) as (keyof Values)[]) {
    const v = data?.[key];
    if (key === "photo") {
      if (
        typeof v === "string" &&
        v.length < 160000 &&
        (!v || /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(v))
      )
        patch.photo = v;
    } else if (key === "wallpaper") {
      if (typeof v === "string" && backgrounds.includes(v)) patch.wallpaper = v;
    } else if (key === "brightness") {
      if (typeof v === "number" && v >= 35 && v <= 100) patch.brightness = v;
    } else if (typeof v === "boolean") patch[key] = v;
  }
  return patch;
}
export function usePreferences(db: SupabaseClient | null, id?: string) {
  const [prefs, set] = useState(defaults);
  const [sync, report] = useState("On this device");
  const [ready, loaded] = useState(false);
  const dispatch = useRef<(patch: Patch) => void>(() => {});
  useEffect(() => {
    let disposed = false,
      busy = false,
      again = false;
    let timer: ReturnType<typeof setTimeout>;
    const local = id ? "bloop.pending." + id : "bloop.system";
    let pending: Patch = {};
    let values = { ...defaults };
    try {
      const stored = valid(JSON.parse(localStorage.getItem(local) || "{}"));
      if (id) pending = stored;
      else
        values = {
          ...values,
          ...valid({
            wallpaper: localStorage.getItem("bloop.wallpaper") || undefined,
          }),
          ...stored,
        };
    } catch {}
    function publish() {
      values = { ...values, ...pending };
      set(values);
    }
    function persist() {
      try {
        if (id && !Object.keys(pending).length) localStorage.removeItem(local);
        else localStorage.setItem(local, JSON.stringify(id ? pending : values));
      } catch {
        report("Browser storage unavailable");
      }
    }
    async function refresh() {
      if (!db || !id || disposed) return;
      if (busy) {
        again = true;
        return;
      }
      busy = true;
      try {
        const changes = Object.entries(pending);
        if (changes.length) {
          const { error } = await db.from("bloop_preferences").upsert(
            changes.map(([setting, value]) => ({
              setting,
              value,
              user_id: id,
            })),
            { onConflict: "user_id,setting" },
          );
          if (disposed) return;
          if (error) throw error;
          for (const [k, v] of changes) {
            const key = k as keyof Values;
            if (pending[key] === v) delete pending[key];
          }
          persist();
        }
        const { data, error } = await db
          .from("bloop_preferences")
          .select("setting,value")
          .eq("user_id", id);
        if (disposed) return;
        if (error) throw error;
        const remote = valid(
          Object.fromEntries(data.map((r) => [r.setting, r.value])),
        );
        values = { ...defaults, ...remote };
        publish();
        report(
          Object.keys(pending).length ? "Saving…" : "Synced with Supabase",
        );
      } catch {
        if (!disposed) report("Sync unavailable · Retrying automatically");
      } finally {
        busy = false;
        if (!disposed) {
          loaded(true);
          if (again) {
            again = false;
            void refresh();
          }
        }
      }
    }
    dispatch.current = (patch) => {
      if (id) {
        pending = { ...pending, ...patch };
        report("Saving…");
        clearTimeout(timer);
        timer = setTimeout(refresh, 350);
      } else values = { ...values, ...patch };
      publish();
      persist();
    };
    publish();
    if (!id) {
      loaded(true);
      return;
    }
    report("Syncing…");
    void refresh();
    const interval = setInterval(() => {
      if (!document.hidden) void refresh();
    }, 30000);
    window.addEventListener("online", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      disposed = true;
      clearTimeout(timer);
      clearInterval(interval);
      window.removeEventListener("online", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [db, id]);
  return {
    prefs,
    ready,
    sync,
    update: (patch: Patch) => dispatch.current(valid(patch)),
  };
}
