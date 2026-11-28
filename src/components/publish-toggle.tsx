"use client";

import { useTransition } from "react";
import { setPublished } from "@/app/actions/wishlist";

export function PublishToggle({ published }: { published: boolean }) {
  const [pending, start] = useTransition();
  return (
    <div className="flex items-center gap-3">
      <span className={`inline-flex items-center gap-1.5 text-sm ${published ? "text-success" : "text-muted"}`}>
        <span className={`size-2 rounded-full ${published ? "bg-success" : "bg-line-strong"}`} />
        {published ? "Accepting gifts" : "Paused"}
      </span>
      <button
        type="button"
        disabled={pending}
        onClick={() => start(() => setPublished(!published))}
        className="btn btn-ghost btn-sm"
      >
        {published ? "Pause" : "Resume"}
      </button>
    </div>
  );
}
