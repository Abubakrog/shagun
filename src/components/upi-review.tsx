"use client";

import { Check, X } from "lucide-react";
import { useTransition } from "react";
import { reviewUpiGift } from "@/app/actions/wishlist";

export function UpiReview({ id, guest, amount }: { id: string; guest: string; amount: string }) {
  const [pending, start] = useTransition();
  return (
    <div className={`flex gap-2 ${pending ? "opacity-50" : ""}`}>
      <button
        type="button"
        disabled={pending}
        onClick={() => start(() => reviewUpiGift(id, true))}
        className="btn btn-primary btn-sm"
      >
        <Check className="size-4" /> Received
      </button>
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          if (confirm(`Mark ${amount} from ${guest} as not received? It won't count towards your goals.`)) {
            start(() => reviewUpiGift(id, false));
          }
        }}
        className="btn btn-ghost btn-sm"
      >
        <X className="size-4" /> Not received
      </button>
    </div>
  );
}
