import Link from "next/link";
import { APP_NAME } from "@/lib/brand";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2 text-[17px] font-semibold tracking-tight">
      <span className="grid size-6 place-items-center rounded-full bg-accent">
        <span className="size-2 rounded-full bg-ink" />
      </span>
      {APP_NAME}
    </Link>
  );
}
