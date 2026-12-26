import { usePreferences, type Values } from "./preferences";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { createClient, type User } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const client =
  typeof window !== "undefined" && url && key
    ? createClient(url, key, { auth: { flowType: "pkce" } })
    : null;
export type Prefs = Omit<Values, "wallpaper" | "photo">;
export type Page =
  | "General"
  | "Account"
  | "Appearance"
  | "Desktop & Dock"
  | "Display"
  | "Wallpaper"
  | "Date & Time"
  | "Accessibility"
  | "About";
function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [login, setLogin] = useState(false);
  const [message, status] = useState("");
  useEffect(() => {
    if (!client) return;
    const callback = new URLSearchParams(location.search).has("code");
    const failed = new URLSearchParams(location.search).has("error");
    const { data } = client.auth.onAuthStateChange((event, session) => {
      // Let Supabase finish its PKCE exchange before clearing one-use parameters.
      if (event === "INITIAL_SESSION" && (callback || failed)) {
        const url = new URL(location.href);
        for (const key of ["code", "error", "error_code", "error_description"])
          url.searchParams.delete(key);
        history.replaceState(history.state, "", url);
      }
      setUser(session?.user ?? null);
      if (session) setLogin(false);
      else if (event === "INITIAL_SESSION") {
        if (callback || failed)
          status("Sign-in could not finish. Please try again.");
        setLogin(true);
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);
  return { user, login, setLogin, message, status };
}
function useModel(auth: ReturnType<typeof useAuth>) {
  const { user } = auth;
  const { prefs, update, ready, sync } = usePreferences(client, user?.id);
  const lockKey = "bloop.lock." + (user?.id || "guest");
  const [locked, setLocked] = useState(() => {
    try {
      return !user || localStorage.getItem(lockKey) === "yes";
    } catch {
      return true;
    }
  });
  function lock(value: boolean) {
    setLocked(value);
    try {
      if (value) localStorage.setItem(lockKey, "yes");
      else localStorage.removeItem(lockKey);
    } catch {}
  }
  const [target, go] = useState<{ page: Page }>({ page: "General" });
  useEffect(() => {
    if (!user) return;
    function onStorage(e: StorageEvent) {
      if (e.key === lockKey && e.newValue === "yes") setLocked(true);
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [lockKey, user]);
  const [guest, edit] = useState({ name: "Guest", avatar: "🌊" });
  useEffect(() => {
    try {
      const profile = localStorage.getItem("bloop.guest");
      if (profile) edit(JSON.parse(profile));
    } catch {}
  }, []);
  const google = user?.identities?.find(
    (identity) => identity.provider === "google",
  )?.identity_data;
  const googlePhoto = [
    google?.picture,
    google?.avatar_url,
    user?.user_metadata.picture,
    user?.user_metadata.avatar_url,
  ].find((url): url is string =>
    typeof url === "string" && /^https:\/\/lh[0-9]+\.googleusercontent\.com\//i.test(url),
  );
  const profile = user
    ? {
        name:
          user.user_metadata.full_name ||
          user.email?.split("@")[0] ||
          "Bloop user",
        avatar: user.user_metadata.bloop_avatar || (googlePhoto ? "google" : "🌊"),
      }
    : guest;
  async function save(name: string, avatar: string, photo?: string) {
    if (user && client) {
      const { error } = await client.auth.updateUser({
        data: { full_name: name, bloop_avatar: avatar },
      });
      if (error) throw error;
    } else {
      localStorage.setItem("bloop.guest", JSON.stringify({ name, avatar }));
      edit({ name, avatar });
    }
    if (photo !== undefined) update({ photo });
  }
  return {
    prefs,
    update,
    profile,
    googlePhoto,
    save,
    ...auth,
    ready,
    sync,
    locked,
    lock,
    target,
    go,
  };
}
const Context = createContext<ReturnType<typeof useModel> | null>(null);
export function System({ children }: { children: ReactNode }) {
  const auth = useAuth();
  return (
    <Session key={auth.user?.id || "guest"} auth={auth}>
      {children}
    </Session>
  );
}
function Session({
  auth,
  children,
}: {
  auth: ReturnType<typeof useAuth>;
  children: ReactNode;
}) {
  const model = useModel(auth);
  return <Context.Provider value={model}>{children}</Context.Provider>;
}
export const useSystem = () => useContext(Context)!;
