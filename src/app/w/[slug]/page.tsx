import { CalendarHeart, MapPin } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GiftFlow } from "@/components/gift-flow";
import { LiveRefresh } from "@/components/live-refresh";
import { Logo } from "@/components/logo";
import { APP_NAME } from "@/lib/brand";
import { getPublicWishlist } from "@/lib/data";
import { coupleName, daysUntil, formatINR, formatWeddingDate, relativeTime } from "@/lib/format";
import { razorpayCheckoutEnabled } from "@/lib/razorpay";

export async function generateMetadata({ params }: PageProps<"/w/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const data = await getPublicWishlist(slug);
  if (!data) return { title: "Wishlist not found" };
  const name = coupleName(data.wishlist);
  const description = `${name} are getting married. See what they're saving for and chip in.`;
  return {
    title: `${name}'s wishlist`,
    description,
    openGraph: { title: `${name}'s wedding wishlist`, description, type: "website" },
    robots: { index: false },
  };
}

export default async function WishlistPage({ params }: PageProps<"/w/[slug]">) {
  const { slug } = await params;
  const data = await getPublicWishlist(slug);
  if (!data) notFound();

  const { wishlist, goals, totals, messages } = data;
  const name = coupleName(wishlist);
  const now = new Date();
  const days = daysUntil(wishlist.weddingDate, now);
  const date = formatWeddingDate(wishlist.weddingDate);
  const razorpayEnabled = razorpayCheckoutEnabled();
  const upiEnabled = Boolean(wishlist.upiId);
  const accepting = wishlist.isPublished && (razorpayEnabled || upiEnabled);
  const blessings = messages.filter((m) => m.message.trim().length > 0);
  const DOTS = Math.max(40, Math.min(200, Math.ceil(totals.guests / 20) * 20 + 20));

  return (
    <div className="flex flex-1 flex-col">
      <LiveRefresh />
      <main className="mx-auto w-full max-w-2xl flex-1 px-5 pt-10 pb-16 sm:pt-16">
        <header className="text-center">
          <p className="eyebrow">The wedding wishlist of</p>
          <h1 className="mt-2 text-4xl font-semibold tracking-tight text-balance sm:text-5xl">{name}</h1>
          {(date || wishlist.city) && (
            <p className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-ink-2">
              {date && (
                <span className="inline-flex items-center gap-1.5">
                  <CalendarHeart className="size-4" strokeWidth={1.75} /> {date}
                </span>
              )}
              {wishlist.city && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="size-4" strokeWidth={1.75} /> {wishlist.city}
                </span>
              )}
            </p>
          )}
          {days !== null && days > 0 && (
            <p className="mt-3 inline-block rounded-full bg-accent-soft px-3 py-1 text-sm font-medium">
              {days} {days === 1 ? "day" : "days"} to go
            </p>
          )}
          {wishlist.story && (
            <p className="mx-auto mt-6 max-w-lg text-lg leading-relaxed whitespace-pre-line text-ink-2 text-pretty">
              {wishlist.story}
            </p>
          )}
        </header>

        {totals.count > 0 && (
          <section aria-label="Gifts so far" className="card mt-10 p-5 sm:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-3xl font-semibold tracking-tight tabular-nums">{formatINR(totals.raised)}</p>
              <p className="text-muted">
                from {totals.guests} {totals.guests === 1 ? "guest" : "guests"}
              </p>
            </div>
            <div aria-hidden className="mt-4 grid grid-cols-20 gap-1">
              {Array.from({ length: DOTS }, (_, i) => (
                <span key={i} className={`aspect-square rounded-full ${i < totals.guests ? "bg-ink" : "bg-line"}`} />
              ))}
            </div>
          </section>
        )}

        <section aria-labelledby="goals-h" className="mt-10">
          <h2 id="goals-h" className="mb-4 text-lg font-semibold">
            What we&rsquo;re saving for
          </h2>
          <GiftFlow
            slug={wishlist.slug}
            couple={name}
            accepting={accepting}
            razorpayEnabled={razorpayEnabled}
            upiEnabled={upiEnabled}
            goals={goals.map((g) => ({
              id: g.id,
              title: g.title,
              description: g.description,
              icon: g.icon,
              targetPaise: g.targetPaise,
              raisedPaise: g.raisedPaise,
              contributors: g.contributors,
            }))}
          />
        </section>

        {blessings.length > 0 && (
          <section aria-labelledby="blessings-h" className="mt-14">
            <h2 id="blessings-h" className="mb-4 text-lg font-semibold">
              Blessings
            </h2>
            <ul className="space-y-3">
              {blessings.map((m) => (
                <li key={m.id} className="card p-5">
                  <p className="leading-relaxed text-ink-2">&ldquo;{m.message}&rdquo;</p>
                  <p className="mt-3 text-sm text-muted">
                    <span className="font-medium text-ink">{m.name}</span>
                    {m.amountPaise !== null && <> · {formatINR(m.amountPaise)}</>}
                    {m.goalTitle && <> · {m.goalTitle}</>} · {relativeTime(m.at, now)}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-3 px-5 py-6 text-sm text-muted">
          <Logo />
          <Link href="/signup" className="hover:text-ink">
            Getting married? Make your own {APP_NAME} wishlist
          </Link>
        </div>
      </footer>
    </div>
  );
}
