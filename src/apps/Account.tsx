import { motion } from "motion/react";
import { useMotion } from "../desktop/useMotion";
import Portrait, { thumbnail } from "./Portrait";
import { useState, useEffect, useRef } from "react";
import { client, useSystem } from "../desktop/System";

export function Login() {
  const { reveal } = useMotion();
  const { setLogin, message, status } = useSystem();
  const [email, address] = useState("");
  const [sent, challenge] = useState(false);
  const [code, enter] = useState("");
  const [busy, wait] = useState(false);
  const modal = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    modal.current?.showModal();
  }, []);
  async function auth(action: "google" | "send" | "verify") {
    if (!client) return;
    wait(true);
    status("");
    try {
      const result =
        action === "google"
          ? await client.auth.signInWithOAuth({
              provider: "google",
              options: { redirectTo: location.origin + "/" },
            })
          : action === "send"
            ? await client.auth.signInWithOtp({
                email: email.trim(),
                options: { shouldCreateUser: true },
              })
            : await client.auth.verifyOtp({
                email: email.trim(),
                token: code.trim(),
                type: "email",
              });
      if (result.error) throw result.error;
      if (action === "send") {
        challenge(true);
        status("Check your inbox for a one-time code.");
      }
    } catch (e) {
      status(
        e instanceof Error ? e.message : "Unable to sign in. Please retry.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <motion.dialog
      {...reveal}
      ref={modal}
      className={`
        frosted m-auto w-[min(370px,92vw)] rounded-3xl bg-glass p-6 text-center text-ink
        backdrop:bg-slate-950/35 backdrop:backdrop-blur-xl [&_h2]:mt-3 [&_h2]:text-xl
        [&_h2]:font-bold [&_p]:my-3 [&_p]:text-[13px] [&_form]:my-3 [&_form]:grid
        [&_form]:gap-2 [&_form]:border-t [&_form]:border-line [&_form]:pt-3
        [&_.primary]:w-full
      `}
      aria-label="Bloop sign in"
      onCancel={() => setLogin(false)}
    >
      <Portrait avatar="🌊" photo="" size="account" />
      <h2>Sign in to Bloop</h2>
      <p>New here? Your first sign-in creates your account.</p>
      <button
        className="primary"
        disabled={!client || busy}
        onClick={() => auth("google")}
      >
        Continue with Google
      </button>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          auth(sent ? "verify" : "send");
        }}
      >
        <input
          className="field"
          aria-label="Email address"
          type="email"
          required
          autoComplete="email"
          placeholder="Email address"
          value={email}
          disabled={sent || busy || !client}
          onChange={(e) => address(e.target.value)}
        />
        {sent && (
          <input
            className="field"
            aria-label="One-time code"
            required
            inputMode="numeric"
            pattern="[0-9]+"
            autoComplete="one-time-code"
            placeholder="One-time code"
            value={code}
            onChange={(e) => enter(e.target.value)}
          />
        )}
        <button className="primary" disabled={!client || busy}>
          {busy ? "Please wait…" : sent ? "Verify code" : "Email me a code"}
        </button>
      </form>
      {sent && (
        <button
          disabled={busy}
          onClick={() => {
            challenge(false);
            enter("");
            status("");
          }}
        >
          Change email or request another code
        </button>
      )}
      <p role="status">
        {client
          ? message
          : "Online sign-in needs Supabase setup. Guest profiles work on this device."}
      </p>
      <button onClick={() => setLogin(false)}>Continue as guest</button>
    </motion.dialog>
  );
}

export default function Account() {
  const { profile, googlePhoto, user, save, setLogin, status, prefs, sync, ready } =
    useSystem();
  const [name, rename] = useState<string>(profile.name);
  const [avatar, pick] = useState<string>(profile.avatar);
  const [photo, select] = useState<string>();
  const [busy, wait] = useState(false);
  const [note, notify] = useState("");
  async function run(fn: () => Promise<void>) {
    notify("");
    try {
      await fn();
      notify("Saved");
    } catch (e) {
      notify(e instanceof Error ? e.message : "Could not save changes.");
    }
  }
  return (
    <div className="p-5 text-center [&_p]:my-3 [&_p]:text-[13px] [&_p]:wrap-anywhere [&_input]:my-2">
      <Portrait size="account" photo={photo} avatar={avatar} />
      <label
        className={`
        relative mx-auto my-2 block w-fit p-1 text-blue-400 focus-within:ring-2
        [&_input]:absolute [&_input]:inset-0 [&_input]:m-0! [&_input]:cursor-pointer
        [&_input]:opacity-0
      `}
      >
        Choose photo
        <input
          className="field"
          type="file"
          aria-label="Upload profile photo"
          disabled={busy || !ready}
          accept="image/jpeg,image/png,image/webp"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            wait(true);
            try {
              select(await thumbnail(file));
              notify("Preview · Save profile to apply");
            } catch (e) {
              notify(e instanceof Error ? e.message : "Could not read image");
            } finally {
              wait(false);
            }
          }}
        />
      </label>
      {(photo ?? prefs.photo) && (
        <button
          type="button"
          onClick={() => {
            select("");
            notify("Save profile to remove photo");
          }}
        >
          Remove photo
        </button>
      )}
      {googlePhoto && (
        <button
          type="button"
          className="mx-auto my-2 block rounded-full px-3 py-1 text-sm text-blue-500 hover:bg-blue-500/10"
          aria-pressed={avatar === "google" && !(photo ?? prefs.photo)}
          disabled={busy || !ready}
          onClick={() => {
            pick("google");
            select("");
            notify("Save profile to use your Google photo");
          }}
        >
          {avatar === "google" && !(photo ?? prefs.photo)
            ? "✓ Google photo"
            : "Use Google photo"}
        </button>
      )}
      {user && <small role="status">{sync}</small>}
      <p>{user?.email || "Guest profile · Stored on this device"}</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          wait(true);
          run(async () => {
            await save(name.trim(), avatar, photo);
            select(undefined);
          }).finally(() => wait(false));
        }}
      >
        <label>
          Display name
          <input
            className="field"
            required
            maxLength={40}
            value={name}
            onChange={(e) => {
              rename(e.target.value);
              notify("");
            }}
          />
        </label>
        <div
          className={`
        my-4 flex flex-wrap justify-center gap-1 [&_button]:rounded-full [&_button]:p-1.5
        [&_button]:text-xl [&_button[aria-pressed=true]]:ring-2
        [&_button[aria-pressed=true]]:ring-accent
      `}
        >
          {["🌊", "🪐", "🦊", "🐼", "🌻", "🏔️", "🧑‍🚀", "🎧"].map((a) => (
            <button
              type="button"
              key={a}
              aria-pressed={a === avatar && !(photo ?? prefs.photo)}
              onClick={() => {
                pick(a);
                select("");
                notify("");
              }}
            >
              {a}
            </button>
          ))}
        </div>
        <button className="primary" disabled={busy || !ready || !name.trim()}>
          Save profile
        </button>
      </form>
      <p role="status">{note}</p>
      {user ? (
        <button
          onClick={() =>
            run(async () => {
              const result = await client!.auth.signOut({ scope: "local" });
              if (result.error) throw result.error;
              status("");
              setLogin(true);
            })
          }
        >
          Sign out
        </button>
      ) : (
        <button
          onClick={() => {
            status("");
            setLogin(true);
          }}
        >
          Sign in or create account
        </button>
      )}
    </div>
  );
}
