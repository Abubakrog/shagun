"use client";

import { Check } from "lucide-react";
import { useOptimistic, useTransition } from "react";
import { setThanked } from "@/app/actions/wishlist";

export function ThankToggle({ id, thanked }: { id: string; thanked: boolean }) {
  const [optimistic, setOptimistic] = useOptimistic(thanked);
  const [, start] = useTransition();
  return (
    <button
      type="button"
      aria-pressed={optimistic}
      onClick={() =>
        start(async () => {
          setOptimistic(!optimistic);
          await setThanked(id, !optimistic);
        })
      }
      className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-sm transition-colors ${
        optimistic
          ? "border-success/30 bg-success-soft text-success"
          : "border-line-strong text-ink-2 hover:border-ink hover:text-ink"
      }`}
    >
      <Check className={`size-3.5 ${optimistic ? "" : "opacity-40"}`} />
      {optimistic ? "Thanked" : "Mark thanked"}
    </button>
  );
}
