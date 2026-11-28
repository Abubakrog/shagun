import { Download, EyeOff, Smartphone, UserRound } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ThankToggle } from "@/components/thank-toggle";
import { UpiReview } from "@/components/upi-review";
import { listContributions, listPendingUpi, requireWishlist } from "@/lib/data";
import { formatINR, relativeTime } from "@/lib/format";
import { upiReference } from "@/lib/upi";

export const metadata: Metadata = { title: "Gifts" };

export default async function GiftsPage({ searchParams }: PageProps<"/dashboard/gifts">) {
  const { wishlist } = await requireWishlist();
  const [{ filter }, all, pendingUpi] = await Promise.all([
    searchParams,
    listContributions(wishlist.id),
    listPendingUpi(wishlist.id),
  ]);
  const onlyUnthanked = filter === "unthanked";
  const rows = onlyUnthanked ? all.filter((c) => !c.thankedAt) : all;
  const unthanked = all.filter((c) => !c.thankedAt).length;
  const now = new Date();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Gifts</h1>
          <p className="mt-1 text-ink-2">Everyone who chipped in, with their notes.</p>
        </div>
        {all.length > 0 && (
          <a href="/dashboard/gifts/export" className="btn btn-ghost btn-sm self-start sm:self-auto">
            <Download className="size-4" /> Export CSV
          </a>
        )}
      </div>

      {pendingUpi.length > 0 && (
        <section aria-labelledby="pending-upi-h" className="card border-accent bg-accent-soft/40">
          <div className="border-b border-line p-5">
            <h2 id="pending-upi-h" className="font-semibold">
              {pendingUpi.length} UPI {pendingUpi.length === 1 ? "gift" : "gifts"} to confirm
            </h2>
            <p className="mt-1 text-sm text-ink-2">
              These guests say they paid your UPI ID{wishlist.upiId && <> ({wishlist.upiId})</>}. Check your bank or UPI
              app, then confirm. Only confirmed gifts count towards your goals.
            </p>
          </div>
          <ul className="divide-y divide-line">
            {pendingUpi.map((c) => (
              <li key={c.id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="font-semibold">
                    {c.guestName} · <span className="tabular-nums">{formatINR(c.amountPaise)}</span>
                  </p>
                  <p className="mt-0.5 text-sm text-muted">
                    {c.goalTitle ?? "General fund"} · {relativeTime(c.createdAt, now)}
                  </p>
                  <p className="mt-1 font-mono text-xs text-ink-2">
                    Note: {upiReference(c.id)}
                    {c.upiRef && <> · UPI ref {c.upiRef}</>}
                  </p>
                </div>
                <UpiReview id={c.id} guest={c.guestName} amount={formatINR(c.amountPaise)} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="flex gap-2">
        <FilterLink href="/dashboard/gifts" active={!onlyUnthanked} label={`All · ${all.length}`} />
        <FilterLink href="/dashboard/gifts?filter=unthanked" active={onlyUnthanked} label={`To thank · ${unthanked}`} />
      </div>

      {rows.length === 0 ? (
        <div className="card p-10 text-center text-ink-2">
          {onlyUnthanked ? "You've thanked everyone. Lovely." : "No gifts yet. Share your wishlist link to get started."}
        </div>
      ) : (
        <ul className="card divide-y divide-line">
          {rows.map((c) => (
            <li key={c.id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-semibold">{c.guestName}</span>
                  {c.method === "upi" && <Badge icon={<Smartphone className="size-3" />} text="Direct UPI" />}
                  {c.isAnonymous && (
                    <Badge icon={<UserRound className="size-3" />} text="Anonymous to guests" />
                  )}
                  {c.hideAmount && <Badge icon={<EyeOff className="size-3" />} text="Amount hidden" />}
                </div>
                <p className="mt-0.5 text-sm text-muted">
                  {c.goalTitle ?? "General fund"} · {relativeTime(c.paidAt ?? c.createdAt, now)}
                  {c.guestEmail && <> · {c.guestEmail}</>}
                </p>
                {c.message && (
                  <p className="mt-2 max-w-prose rounded-xl bg-bg px-3.5 py-2.5 text-[15px] leading-relaxed text-ink-2">
                    &ldquo;{c.message}&rdquo;
                  </p>
                )}
              </div>
              <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                <span className="text-lg font-semibold tabular-nums">{formatINR(c.amountPaise)}</span>
                <ThankToggle id={c.id} thanked={Boolean(c.thankedAt)} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function FilterLink({ href, active, label }: { href: string; active: boolean; label: string }) {
  return (
    <Link
      href={href}
      className={`rounded-full px-3.5 py-1.5 text-sm transition-colors ${
        active ? "bg-ink text-white" : "border border-line-strong text-ink-2 hover:text-ink"
      }`}
    >
      {label}
    </Link>
  );
}

function Badge({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-bg px-2 py-0.5 text-xs text-muted ring-1 ring-line">
      {icon}
      {text}
    </span>
  );
}
