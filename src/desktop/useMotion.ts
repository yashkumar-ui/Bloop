import { useReducedMotion } from "motion/react";
import { useSystem } from "./System";

export function useMotion() {
  const { prefs } = useSystem();
  const reduced = useReducedMotion();
  const instant = prefs.reduce || reduced;
  return {
    instant,
    reveal: {
      initial: instant ? (false as const) : { opacity: 0, y: -5, scale: 0.98 },
      animate: { opacity: 1, y: 0, scale: 1 },
      transition: { duration: instant ? 0 : 0.19 },
    },
  };
}
