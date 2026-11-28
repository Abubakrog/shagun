import { CircleCheck, Clock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LiveRefresh } from "@/components/live-refresh";
import { getContributionForThanks } from "@/lib/data";
import { coupleName, formatINR } from "@/lib/format";
import { upiReference } from "@/lib/upi";

export const metadata: Metadata = { title: "Thank you", robots: { index: false } };

export default async function ThanksPage({ params }: PageProps<"/w/[slug]/thanks/[id]">) {
  const { slug, id } = await params;
  const row = await getContributionForThanks(slug, id);
  if (!row) notFound();

  const { c, w, goalTitle } = row;
  const name = coupleName(w);
  const paid = c.status === "paid";
  const pledged = c.status === "pledged";
  const isUpi = c.method === "upi";
  const firstName = c.guestName.split(" ")[0];
  // Only a Razorpay payment confirms itself within seconds; UPI waits for the couple.
  const waitingOnRazorpay = c.status === "created" && !isUpi;

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-5 py-20 text-center">
      {waitingOnRazorpay && <LiveRefresh intervalMs={3000} />}
      {pledged && <LiveRefresh intervalMs={30000} />}
      <span className={`grid size-14 place-items-center rounded-full ${paid || pledged ? "bg-accent" : "bg-line"}`}>
        {paid || pledged ? (
          <CircleCheck className="size-7" strokeWidth={1.75} />
        ) : (
          <Clock className="size-7" strokeWidth={1.75} />
        )}
      </span>
      {pledged ? (
        <>
          <h1 className="mt-6 text-3xl font-semibold tracking-tight">Thank you, {firstName}!</h1>
          <p className="mt-3 text-lg leading-relaxed text-ink-2 text-pretty">
            Your UPI gift of <span className="font-semibold text-ink tabular-nums">{formatINR(c.amountPaise)}</span>{" "}
            towards {goalTitle ?? "the general fund"} went straight to {name}. It&rsquo;ll appear on the wishlist
            once they confirm it&rsquo;s arrived.
          </p>
          {c.message && (
            <blockquote className="card mt-8 w-full p-5 text-left leading-relaxed text-ink-2">
              &ldquo;{c.message}&rdquo;
            </blockquote>
          )}
          <p className="mt-6 font-mono text-xs text-muted">
            Reference: {upiReference(c.id)}
            {c.upiRef && <> · UPI ref {c.upiRef}</>}
          </p>
        </>
      ) : paid ? (
        <>
          <h1 className="mt-6 text-3xl font-semibold tracking-tight">Thank you, {firstName}!</h1>
          <p className="mt-3 text-lg leading-relaxed text-ink-2 text-pretty">
            Your gift of <span className="font-semibold text-ink tabular-nums">{formatINR(c.amountPaise)}</span> towards{" "}
            {goalTitle ?? "the general fund"} has reached {name}.
          </p>
          {c.message && (
            <blockquote className="card mt-8 w-full p-5 text-left leading-relaxed text-ink-2">
              &ldquo;{c.message}&rdquo;
            </blockquote>
          )}
          {c.razorpayPaymentId && !c.razorpayPaymentId.startsWith("demo_") && (
            <p className="mt-6 font-mono text-xs text-muted">Payment ID: {c.razorpayPaymentId}</p>
          )}
        </>
      ) : c.status === "failed" && isUpi ? (
        <>
          <h1 className="mt-6 text-2xl font-semibold tracking-tight">{name} couldn&rsquo;t find this payment</h1>
          <p className="mt-3 text-ink-2">
            If money left your account, share reference <span className="font-mono">{upiReference(c.id)}</span>
            {c.upiRef && <> and UPI ref {c.upiRef}</>} with them so they can check.
          </p>
        </>
      ) : c.status === "failed" ? (
        <>
          <h1 className="mt-6 text-2xl font-semibold tracking-tight">The payment didn&rsquo;t go through</h1>
          <p className="mt-3 text-ink-2">No money was taken. You can try again from the wishlist.</p>
        </>
      ) : isUpi ? (
        <>
          <h1 className="mt-6 text-2xl font-semibold tracking-tight">This UPI gift wasn&rsquo;t completed</h1>
          <p className="mt-3 text-ink-2">Go back to the wishlist to finish paying, or try again.</p>
        </>
      ) : (
        <>
          <h1 className="mt-6 text-2xl font-semibold tracking-tight">Confirming your payment…</h1>
          <p className="mt-3 text-ink-2">This usually takes a few seconds. You can keep this page open.</p>
        </>
      )}
      <Link href={`/w/${slug}`} className="btn btn-ghost mt-10">
        Back to {name}&rsquo;s wishlist
      </Link>
    </main>
  );
}
