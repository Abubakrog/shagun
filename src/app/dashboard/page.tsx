import { ArrowRight, PartyPopper } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ProgressBar } from "@/components/progress-bar";
import { PublishToggle } from "@/components/publish-toggle";
import { ShareCard } from "@/components/share-card";
import {
  getGoalsWithProgress,
  getWishlistTotals,
  listContributions,
  listPendingUpi,
  requireWishlist,
} from "@/lib/data";
import { coupleName, daysUntil, formatINR, formatWeddingDate, percent, relativeTime } from "@/lib/format";
import { GoalIcon } from "@/lib/icons";
import { getOrigin } from "@/lib/origin";
import { paymentMode } from "@/lib/razorpay";

export const metadata: Metadata = { title: "Overview" };

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const { wishlist } = await requireWishlist();
  const [goals, totals, recent, origin, sp, pendingUpi] = await Promise.all([
    getGoalsWithProgress(wishlist.id),
    getWishlistTotals(wishlist.id),
    listContributions(wishlist.id, { limit: 6 }),
    getOrigin(),
    searchParams,
    listPendingUpi(wishlist.id),
  ]);

  const now = new Date();
  const url = `${origin}/w/${wishlist.slug}`;
  const days = daysUntil(wishlist.weddingDate, now);
  const totalTarget = goals.reduce((s, g) => s + g.targetPaise, 0);
  const funded = goals.filter((g) => g.raisedPaise >= g.targetPaise).length;
  const mode = paymentMode();

  return (
    <div className="space-y-8">
      {sp.welcome && (
        <div className="flex items-start gap-3 rounded-2xl bg-accent-soft p-4 sm:p-5">
          <PartyPopper className="mt-0.5 size-5 shrink-0" strokeWidth={1.75} />
          <div>
            <p className="font-medium">Your wishlist is live.</p>
            <p className="text-sm text-ink-2">
              Check your goals and amounts, then share the link below with your guests.
            </p>
          </div>
        </div>
      )}

      {pendingUpi.length > 0 && (
        <Link
          href="/dashboard/gifts"
          className="flex items-center justify-between gap-3 rounded-2xl border border-accent bg-accent-soft/50 p-4 transition-colors hover:bg-accent-soft sm:p-5"
        >
          <span>
            <span className="block font-medium">
              {pendingUpi.length} UPI {pendingUpi.length === 1 ? "gift" : "gifts"} waiting for you to confirm
            </span>
            <span className="text-sm text-ink-2">
              {formatINR(pendingUpi.reduce((s, c) => s + c.amountPaise, 0))} · check your bank, then confirm in Gifts
            </span>
          </span>
          <ArrowRight className="size-4 shrink-0" />
        </Link>
      )}

      {!wishlist.upiId && (
        <Link
          href="/dashboard/settings"
          className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-line-strong px-4 py-3 text-sm text-ink-2 hover:border-ink"
        >
          <span>
            <strong className="font-medium text-ink">Add your UPI ID</strong> so guests can pay straight to your bank,
            with no fees.
          </span>
          <ArrowRight className="size-4 shrink-0" />
        </Link>
      )}

      {mode === "demo" && (
        <p className="rounded-xl border border-dashed border-line-strong px-4 py-3 text-sm text-ink-2">
          <strong className="font-medium text-ink">Demo payments are on.</strong> Razorpay keys aren&rsquo;t set, so
          checkout is simulated. Add <code className="font-mono">RAZORPAY_KEY_ID</code> and{" "}
          <code className="font-mono">RAZORPAY_KEY_SECRET</code> to <code className="font-mono">.env.local</code> to
          take real payments.
        </p>
      )}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">{coupleName(wishlist)}</h1>
          <p className="mt-1 text-ink-2">
            {[formatWeddingDate(wishlist.weddingDate), wishlist.city].filter(Boolean).join(" · ") || "Add your wedding date in Settings"}
            {days !== null && days >= 0 && (
              <span className="text-muted"> · {days === 0 ? "today!" : `${days} days to go`}</span>
            )}
          </p>
        </div>
        <PublishToggle published={wishlist.isPublished} />
      </div>

      <dl className="grid gap-4 sm:grid-cols-3">
        <Stat label="Total received" value={formatINR(totals.raised)} hint={totalTarget ? `of ${formatINR(totalTarget)} across all goals` : "Add goals to set targets"} />
        <Stat label="Gifts" value={String(totals.count)} hint={`from ${totals.guests} ${totals.guests === 1 ? "guest" : "guests"}`} />
        <Stat
          label="Thank-yous left"
          value={String(totals.unthanked)}
          hint={totals.unthanked ? "Tick them off in Gifts" : "You're all caught up"}
        />
      </dl>

      <ShareCard url={url} couple={coupleName(wishlist)} />

      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <section className="card p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Goals</h2>
            <Link href="/dashboard/goals" className="text-sm text-muted hover:text-ink">
              Manage
            </Link>
          </div>
          {goals.length === 0 ? (
            <EmptyHint href="/dashboard/goals" text="Add your first goal so guests know what to chip in for." cta="Add a goal" />
          ) : (
            <ul className="mt-4 space-y-5">
              {goals.map((g) => (
                <li key={g.id}>
                  <div className="flex items-center gap-3">
                    <GoalIcon name={g.icon} className="size-4 text-ink-2" />
                    <span className="flex-1 truncate font-medium">{g.title}</span>
                    <span className="text-sm text-muted tabular-nums">{percent(g.raisedPaise, g.targetPaise)}%</span>
                  </div>
                  <div className="mt-2">
                    <ProgressBar value={percent(g.raisedPaise, g.targetPaise)} size="sm" label={g.title} />
                  </div>
                  <p className="mt-1.5 text-sm text-muted tabular-nums">
                    {formatINR(g.raisedPaise)} of {formatINR(g.targetPaise)}
                  </p>
                </li>
              ))}
            </ul>
          )}
          {goals.length > 0 && (
            <p className="mt-5 border-t border-line pt-4 text-sm text-muted">
              {funded} of {goals.length} goals fully funded
              {totals.generalFund > 0 && <> · {formatINR(totals.generalFund)} in the general fund</>}
            </p>
          )}
        </section>

        <section className="card p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Latest gifts</h2>
            <Link href="/dashboard/gifts" className="text-sm text-muted hover:text-ink">
              See all
            </Link>
          </div>
          {recent.length === 0 ? (
            <EmptyHint text="No gifts yet. Share your link and they'll show up here." />
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {recent.map((c) => (
                <li key={c.id} className="flex items-start justify-between gap-3 py-3 first:pt-0">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{c.guestName}</p>
                    <p className="truncate text-sm text-muted">
                      {c.goalTitle ?? "General fund"} · {relativeTime(c.paidAt ?? c.createdAt, now)}
                    </p>
                  </div>
                  <span className="font-medium tabular-nums">{formatINR(c.amountPaise)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="card p-5">
      <dt className="eyebrow">{label}</dt>
      <dd className="mt-2 text-3xl font-semibold tracking-tight tabular-nums">{value}</dd>
      <dd className="mt-1 text-sm text-muted">{hint}</dd>
    </div>
  );
}

function EmptyHint({ text, href, cta }: { text: string; href?: string; cta?: string }) {
  return (
    <div className="mt-4 rounded-xl border border-dashed border-line-strong p-6 text-center">
      <p className="text-sm text-ink-2">{text}</p>
      {href && cta && (
        <Link href={href} className="btn btn-primary btn-sm mt-4">
          {cta} <ArrowRight className="size-4" />
        </Link>
      )}
    </div>
  );
}
