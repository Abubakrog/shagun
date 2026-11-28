"use client";

import { motion, useReducedMotion } from "motion/react";

export function ProgressBar({
  value,
  size = "md",
  label,
}: {
  value: number;
  size?: "sm" | "md";
  label?: string;
}) {
  const reduce = useReducedMotion();
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      aria-label={label}
      className={`w-full overflow-hidden rounded-full bg-line ${size === "sm" ? "h-1.5" : "h-2.5"}`}
    >
      <motion.div
        className="h-full rounded-full bg-accent"
        initial={reduce ? false : { width: 0 }}
        animate={{ width: `${pct === 0 ? 0 : Math.max(pct, 2)}%` }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
      />
    </div>
  );
}
