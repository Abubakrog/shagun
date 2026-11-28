import { ArrowRight, Check, HeartHandshake, MessageCircleHeart, QrCode, ShieldCheck, Smartphone, TrendingUp } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { HeaderAuthLinks, SignedOutLinks } from "@/components/header-auth-links";
import { Logo } from "@/components/logo";
import { ProgressBar } from "@/components/progress-bar";
import { GoalIcon } from "@/lib/icons";

const SAMPLE = [
  { icon: "plane", title: "Honeymoon in Europe", raised: 192000, target: 300000 },
  { icon: "home", title: "First home down payment", raised: 410000, target: 1000000 },
  { icon: "mountain", title: "Trip to Japan", raised: 38000, target: 250000 },
];

const inr = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5">
        <Logo />
        <nav className="flex items-center gap-2">
          <Suspense fallback={<SignedOutLinks />}>
            <HeaderAuthLinks />
          </Suspense>
        </nav>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto grid w-full max-w-6xl items-center gap-12 px-5 pt-10 pb-20 md:grid-cols-[1.1fr_1fr] md:pt-20">
          <div>
            <p className="eyebrow mb-5 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1">
              <span className="size-1.5 rounded-full bg-accent" /> Made for Indian weddings
            </p>
            <h1 className="text-[42px] leading-[1.05] font-semibold tracking-tight text-balance sm:text-6xl">
              Skip the fourth mixer.
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-ink-2 text-pretty">
              Make a wishlist of what you&rsquo;re really saving for, like the honeymoon or your
              first home. Every guest chips in their shagun and watches the goal fill up.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/signup" className="btn btn-primary">
                Create your wishlist <ArrowRight className="size-4" />
              </Link>
              <a href="#how" className="btn btn-ghost">
                How it works
              </a>
            </div>
            <p className="mt-5 text-sm text-muted">Free to set up · Guests pay by UPI, card or netbanking</p>
          </div>

          <div className="card relative mx-auto w-full max-w-sm p-5 shadow-[0_30px_60px_-30px_rgba(20,20,20,0.25)]">
            <p className="eyebrow">Aisha &amp; Kabir&rsquo;s wishlist</p>
            <p className="mt-1 text-sm text-muted">14 February · Jaipur</p>
            <ul className="mt-5 space-y-3">
              {SAMPLE.map((g, i) => (
                <li key={g.title} className={`rounded-xl border p-4 ${i === 0 ? "border-accent bg-accent-soft/60" : "border-line"}`}>
                  <div className="flex items-center gap-3">
                    <span className="grid size-9 place-items-center rounded-full bg-surface ring-1 ring-line">
                      <GoalIcon name={g.icon} className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px] font-medium">{g.title}</p>
                      <p className="text-sm text-muted tabular-nums">
                        {inr(g.raised)} <span className="text-muted/70">of {inr(g.target)}</span>
                      </p>
                    </div>
                  </div>
                  <div className="mt-3">
                    <ProgressBar value={(g.raised / g.target) * 100} size="sm" />
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-4 rounded-xl bg-ink px-4 py-3 text-center text-sm font-medium text-white">
              Chip in
            </div>
          </div>
        </section>

        {/* Problem */}
        <section className="border-y border-line bg-surface">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 md:grid-cols-2 md:items-center">
            <div>
              <p className="eyebrow">The problem</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-balance">
                Your best friend is getting married, not opening an electronics showroom.
              </h2>
            </div>
            <ul className="space-y-2 text-lg">
              {["Mixer, from you", "Dinner set, from someone else", "Air fryer, from another person", "Mixer, again"].map(
                (item, i) => (
                  <li key={item} className="flex items-center justify-between rounded-xl border border-line px-4 py-3">
                    <span className={i === 3 ? "text-muted line-through decoration-danger/60" : "text-ink-2"}>{item}</span>
                    <span className="text-sm text-muted">{i === 3 ? "4th one" : "₹3,000–5,000"}</span>
                  </li>
                ),
              )}
            </ul>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="mx-auto max-w-6xl scroll-mt-10 px-5 py-20">
          <p className="eyebrow">How it works</p>
          <h2 className="mt-2 max-w-xl text-3xl font-semibold tracking-tight">Three steps, about five minutes.</h2>
          <ol className="mt-10 grid gap-4 md:grid-cols-3">
            {[
              { n: "1", t: "Add your goals", d: "Honeymoon, first home, furniture. Give each one a target amount." },
              { n: "2", t: "Share one link", d: "Drop it in the family WhatsApp group or print the QR code on your invite." },
              { n: "3", t: "Guests chip in", d: "Any amount, through Razorpay, with a note for you. Progress updates live." },
            ].map((s) => (
              <li key={s.n} className="card p-6">
                <span className="grid size-8 place-items-center rounded-full bg-accent text-sm font-semibold">{s.n}</span>
                <h3 className="mt-5 text-lg font-semibold">{s.t}</h3>
                <p className="mt-1.5 leading-relaxed text-ink-2">{s.d}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* The math */}
        <section className="bg-ink text-white">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 md:grid-cols-2 md:items-center">
            <div>
              <p className="text-[13px] font-medium text-white/60">The math</p>
              <p className="mt-3 text-4xl font-semibold tracking-tight tabular-nums sm:text-5xl">
                200 guests <span className="text-white/50">×</span> <span className="text-accent">₹2,000</span>
              </p>
              <p className="mt-2 text-4xl font-semibold tracking-tight tabular-nums sm:text-5xl">= ₹4,00,000</p>
              <p className="mt-6 max-w-md text-lg leading-relaxed text-white/70">
                That&rsquo;s a honeymoon, instead of twenty dinner sets.
              </p>
            </div>
            <div aria-hidden className="grid grid-cols-20 gap-1.5">
              {Array.from({ length: 200 }, (_, i) => (
                <span key={i} className={`aspect-square rounded-full ${i < 152 ? "bg-white" : "bg-white/15"}`} />
              ))}
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="mx-auto max-w-6xl px-5 py-20">
          <p className="eyebrow">Everything included</p>
          <h2 className="mt-2 max-w-xl text-3xl font-semibold tracking-tight">Simple for guests. Clear for you.</h2>
          <div className="mt-10 grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
            {[
              { i: TrendingUp, t: "Live progress", d: "Every goal shows how close it is. Guests see each gift land." },
              { i: ShieldCheck, t: "Secure payments", d: "Razorpay checkout with UPI, cards, netbanking and wallets." },
              { i: MessageCircleHeart, t: "Blessings wall", d: "Guests leave a note with their gift. Keep them forever." },
              { i: QrCode, t: "QR for invites", d: "Print it on the card or show it at the venue entrance." },
              { i: HeartHandshake, t: "Thank-you tracker", d: "See who gave what and tick off thank-yous as you go." },
              { i: Smartphone, t: "Built for phones", d: "Opens straight from WhatsApp. Nothing to install." },
            ].map(({ i: Icon, t, d }) => (
              <div key={t} className="bg-surface p-6">
                <Icon className="size-5" strokeWidth={1.75} />
                <h3 className="mt-4 font-semibold">{t}</h3>
                <p className="mt-1 text-[15px] leading-relaxed text-ink-2">{d}</p>
              </div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="mx-auto max-w-6xl px-5 pb-24">
          <div className="card flex flex-col items-start gap-6 p-8 sm:p-12 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-3xl font-semibold tracking-tight">Bro, they&rsquo;re getting married.</h2>
              <p className="mt-2 text-lg text-ink-2">Help them start the life they&rsquo;re planning.</p>
              <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
                {["Free to create", "No app to install", "Ready in minutes"].map((x) => (
                  <li key={x} className="flex items-center gap-1.5">
                    <Check className="size-4 text-success" /> {x}
                  </li>
                ))}
              </ul>
            </div>
            <Link href="/signup" className="btn btn-accent">
              Create your wishlist <ArrowRight className="size-4" />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-6 text-sm text-muted">
          <Logo />
          <p>Payments processed securely by Razorpay.</p>
        </div>
      </footer>
    </div>
  );
}
