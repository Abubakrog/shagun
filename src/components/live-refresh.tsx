"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

/** Re-fetches server data on an interval while the tab is visible, so progress feels live. */
export function LiveRefresh({ intervalMs = 15000 }: { intervalMs?: number }) {
  const router = useRouter();
  const shownBefore = useRef(false);

  useEffect(() => {
    const tick = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    // Next keeps visited pages mounted but hidden; when this page is shown again
    // (e.g. the back button) its data is stale, so refresh right away.
    if (shownBefore.current) tick();
    shownBefore.current = true;

    const id = setInterval(tick, intervalMs);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [router, intervalMs]);
  return null;
}
