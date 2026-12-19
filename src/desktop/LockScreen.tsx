import { motion } from "motion/react";
import { useMotion } from "./useMotion";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, LockKeyhole, LockKeyholeOpen } from "lucide-react";
import Portrait from "../apps/Portrait";
import { client, useSystem } from "./System";

export default function LockScreen() {
  const { prefs, profile, lock, user, setLogin } = useSystem();
  const [now, tick] = useState<Date>();
  const [leaving, leave] = useState(false);
  const [code, enter] = useState("");
  const [sent, request] = useState(false);
  const [busy, wait] = useState(false);
  const [message, status] = useState("");
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    button.current?.focus({ preventScroll: true });
    tick(new Date());
    const timer = setInterval(() => tick(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  const { instant } = useMotion();
  const fade = {
    initial: { opacity: instant ? 1 : 0 },
    animate: { opacity: leaving ? 0 : 1, y: leaving ? -32 : 0 },
    transition: { duration: instant ? 0 : 0.32 },
  };
  async function unlock(send = false) {
    if (!user) {
      leave(true);
      return;
    }
    if (!client || !user.email) {
      status("Sign out and sign back in to continue.");
      return;
    }
    wait(true);
    status("");
    try {
      if (send || !sent) {
        const { error } = await client.auth.signInWithOtp({
          email: user.email,
          options: { shouldCreateUser: false },
        });
        if (error) throw error;
        request(true);
        enter("");
        status("Check your email for a one-time code.");
      } else {
        const { data, error } = await client.auth.verifyOtp({
          email: user.email,
          token: code.trim(),
          type: "email",
        });
        if (error) throw error;
        if (data.user?.id === user.id) leave(true);
      }
    } catch (e) {
      status(e instanceof Error ? e.message : "Could not unlock. Try again.");
    } finally {
      wait(false);
    }
  }
  return (
    <motion.div
      initial={false}
      animate={{ opacity: leaving ? 0 : 1, scale: leaving ? 1.13 : 1 }}
      transition={{ duration: instant ? 0 : 0.58, ease: [0.4, 0, 0.2, 1] }}
      onAnimationComplete={() => {
        if (leaving) lock(false);
      }}
      data-locked={!leaving}
      role="dialog"
      aria-modal="true"
      aria-label="Lock screen"
      className={`
        peer absolute inset-0 z-100 isolate flex flex-col items-center justify-between gap-7
        overflow-auto bg-[#17213a] bg-cover bg-center px-4 pt-[clamp(28px,9dvh,120px)]
        pb-[max(36px,8dvh,env(safe-area-inset-bottom))] text-center text-white text-shadow-lg
        before:absolute before:inset-0 before:-z-10 before:bg-linear-to-b
        before:from-slate-950/30 before:via-transparent before:to-indigo-950/50
        short:min-[600px]:flex-row short:min-[600px]:justify-evenly short:min-[600px]:p-4
      `}
      style={{ backgroundImage: "url(/assets/" + prefs.wallpaper + ")" }}
    >
      <motion.div
        {...fade}
        className="text-[clamp(17px,2.4vw,27px)] font-semibold tracking-tight [&_svg]:mx-auto [&_svg]:mb-3.5"
      >
        {leaving ? <LockKeyholeOpen size={19} /> : <LockKeyhole size={19} />}
        <div>
          {now?.toLocaleDateString(undefined, {
            weekday: "long",
            month: "long",
            day: "numeric",
          })}
        </div>
        <time
          className={`
        block text-[clamp(25px,min(12vw,16dvh),150px)] leading-[1.1] font-semibold
        tracking-[-.065em] whitespace-nowrap text-white/95 tabular-nums
        short:min-[600px]:text-[6vw]
      `}
        >
          {now?.toLocaleTimeString(undefined, {
            hour: "numeric",
            minute: "2-digit",
            hour12: !prefs.hour24,
            second: prefs.seconds ? "2-digit" : undefined,
          })}
        </time>
      </motion.div>
      <motion.form
        {...fade}
        className="flex max-w-[min(95%,400px)] flex-col items-center gap-3 short:gap-1.5 [&_strong]:max-w-full [&_strong]:text-xl [&_strong]:wrap-anywhere"
        onSubmit={(e) => {
          e.preventDefault();
          void unlock();
        }}
      >
        <Portrait size="large" />
        <strong>{profile.name}</strong>
        {sent && (
          <input
            className="field text-center text-white placeholder:text-white!"
            required
            aria-label="One-time code"
            autoFocus
            autoComplete="one-time-code"
            inputMode="numeric"
            pattern="[0-9]+"
            placeholder="One-time code"
            value={code}
            onChange={(e) => enter(e.target.value)}
          />
        )}
        <button
          ref={button}
          className="flex items-center gap-3 rounded-full border border-white/35 bg-white/20 px-5 py-2.5 shadow-md backdrop-blur-xl transition-colors hover:bg-white/35"
          disabled={busy || leaving}
        >
          {busy
            ? "Please wait…"
            : user && !sent
              ? "Email unlock code"
              : "Unlock"}
          <ArrowRight size={16} />
        </button>
        {message && <small role="status">{message}</small>}
        {sent && (
          <button type="button" disabled={busy} onClick={() => unlock(true)}>
            Resend code
          </button>
        )}
        {user && (
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              const result = await client!.auth.signOut({ scope: "local" });
              if (result.error) status(result.error.message);
              else {
                lock(false);
                setLogin(true);
              }
            }}
          >
            Sign out
          </button>
        )}
      </motion.form>
    </motion.div>
  );
}
