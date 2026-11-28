"use client";

import { Heart, LoaderCircle, Lock, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { formatINR, percent } from "@/lib/format";
import { GoalIcon } from "@/lib/icons";
import { MAX_GIFT_RUPEES, MIN_GIFT_RUPEES, QUICK_AMOUNTS } from "@/lib/limits";
import { ProgressBar } from "./progress-bar";

export type PublicGoal = {
  id: string;
  title: string;
  description: string;
  icon: string;
  targetPaise: number;
  raisedPaise: number;
  contributors: number;
};

type OrderResponse = {
  mode: "razorpay" | "demo";
  keyId: string | null;
  orderId: string;
  amountPaise: number;
  currency: "INR";
  contributionId: string;
  couple: string;
  goalTitle: string;
};

type RazorpaySuccess = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

type RazorpayInstance = {
  open: () => void;
  close: () => void;
  on: (event: "payment.failed", cb: (resp: { error: { description?: string } }) => void) => void;
};

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

const GENERAL = "general";

function loadCheckout(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>("script[data-razorpay]");
    const script = existing ?? document.createElement("script");
    script.addEventListener("load", () => resolve());
    script.addEventListener("error", () => reject(new Error("Couldn't load Razorpay. Check your connection.")));
    if (!existing) {
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
      script.dataset.razorpay = "1";
      document.body.appendChild(script);
    }
  });
}

export function GiftFlow({
  slug,
  couple,
  goals,
  accepting,
}: {
  slug: string;
  couple: string;
  goals: PublicGoal[];
  accepting: boolean;
}) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [goalId, setGoalId] = useState<string>(goals[0]?.id ?? GENERAL);
  const [amount, setAmount] = useState<string>("2100");
  const [status, setStatus] = useState<"idle" | "creating" | "paying" | "verifying" | "demo">("idle");
  const [error, setError] = useState<string | null>(null);
  const [demoOrder, setDemoOrder] = useState<OrderResponse | null>(null);

  const busy = status !== "idle" && status !== "demo";
  const amountNum = Number(amount.replace(/[^\d]/g, ""));
  const selectedGoal = goals.find((g) => g.id === goalId);

  function open(id: string) {
    setGoalId(id);
    setError(null);
    setStatus("idle");
    setDemoOrder(null);
    dialogRef.current?.showModal();
  }

  function close() {
    if (busy) return;
    dialogRef.current?.close();
  }

  async function verify(body: Record<string, unknown>) {
    setStatus("verifying");
    const res = await fetch("/api/contributions/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = (await res.json()) as { ok?: boolean; contributionId?: string; error?: string };
    if (!res.ok || !data.contributionId) {
      setStatus("idle");
      setError(data.error ?? "We couldn't confirm the payment. If money was deducted, it will be updated shortly.");
      return;
    }
    // Close the modal before leaving: Next keeps this page mounted (hidden) after navigation,
    // and an open modal <dialog> would make the next page inert.
    dialogRef.current?.close();
    setStatus("idle");
    setDemoOrder(null);
    router.push(`/w/${slug}/thanks/${data.contributionId}`);
  }

  // Runs when the page is hidden by navigation or unmounted: never leave a modal open behind.
  useEffect(() => {
    const dialog = dialogRef.current;
    return () => {
      dialog?.close();
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = new FormData(e.currentTarget);

    if (!Number.isInteger(amountNum) || amountNum < MIN_GIFT_RUPEES) {
      setError(`The smallest gift is ₹${MIN_GIFT_RUPEES}.`);
      return;
    }
    if (amountNum > MAX_GIFT_RUPEES) {
      setError(`The largest single gift is ${formatINR(MAX_GIFT_RUPEES * 100)}.`);
      return;
    }

    setStatus("creating");
    let order: OrderResponse;
    try {
      const res = await fetch("/api/contributions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug,
          goalId: goalId === GENERAL ? null : goalId,
          amount: amountNum,
          name: String(form.get("name") ?? ""),
          email: String(form.get("email") ?? ""),
          message: String(form.get("message") ?? ""),
          isAnonymous: form.get("isAnonymous") === "on",
          hideAmount: form.get("hideAmount") === "on",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
      order = data as OrderResponse;
    } catch (err) {
      setStatus("idle");
      setError(err instanceof Error ? err.message : "Something went wrong.");
      return;
    }

    if (order.mode === "demo") {
      setDemoOrder(order);
      setStatus("demo");
      return;
    }

    try {
      await loadCheckout();
    } catch (err) {
      setStatus("idle");
      setError(err instanceof Error ? err.message : "Couldn't load checkout.");
      return;
    }

    setStatus("paying");
    let failure: string | null = null;
    // Once the outcome is known (handler, polling or dismiss) the others become no-ops.
    let settled = false;
    const settle = () => {
      if (settled) return false;
      settled = true;
      stopPolling();
      return true;
    };
    // Hide our dialog so Razorpay's modal isn't stacked under the top layer.
    dialogRef.current?.close();
    const rzp = new window.Razorpay!({
      key: order.keyId,
      amount: order.amountPaise,
      currency: order.currency,
      order_id: order.orderId,
      name: order.couple,
      description: order.goalTitle,
      prefill: {
        name: String(form.get("name") ?? ""),
        email: String(form.get("email") ?? ""),
      },
      notes: { goal: order.goalTitle },
      theme: { color: "#141414" },
      handler: (resp: RazorpaySuccess) => {
        if (!settle()) return;
        dialogRef.current?.showModal();
        void verify(resp);
      },
      modal: {
        ondismiss: () => {
          if (!settle()) return;
          setStatus("idle");
          setError(failure ?? "Payment was cancelled. You can try again.");
          dialogRef.current?.showModal();
        },
      },
    });
    rzp.on("payment.failed", (resp) => {
      failure = `${resp.error.description ?? "The payment failed."} No money was taken. You can try again.`;
    });
    rzp.open();

    // Razorpay's screen can stall (notably on the UPI QR) after the payment succeeds or is
    // blocked. Ask our server, which asks Razorpay, and resolve the checkout ourselves.
    pollRef.current = setInterval(async () => {
      try {
        const res = await fetch("/api/contributions/status", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderId: order.orderId, contributionId: order.contributionId }),
        });
        const data = (await res.json()) as
          | { status: "paid"; contributionId: string }
          | { status: "pending" }
          | { status: "failed"; reason: string };
        if (data.status === "pending" || !settle()) return;
        rzp.close();
        if (data.status === "paid") {
          dialogRef.current?.close();
          setStatus("idle");
          router.push(`/w/${slug}/thanks/${data.contributionId}`);
        } else {
          setStatus("idle");
          setError(data.reason);
          dialogRef.current?.showModal();
        }
      } catch {
        // Network blip: try again on the next tick.
      }
    }, 4000);
  }

  function stopPolling() {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = null;
  }

  return (
    <>
      <ul className="space-y-3">
        {goals.map((g) => {
          const pct = percent(g.raisedPaise, g.targetPaise);
          const done = g.raisedPaise >= g.targetPaise;
          return (
            <li key={g.id} className="card p-5">
              <div className="flex items-start gap-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-accent-soft">
                  <GoalIcon name={g.icon} className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold">{g.title}</h3>
                  {g.description && <p className="mt-0.5 text-[15px] text-ink-2">{g.description}</p>}
                </div>
              </div>
              <div className="mt-4">
                <ProgressBar value={pct} label={g.title} />
              </div>
              <div className="mt-2.5 flex items-center justify-between gap-3">
                <p className="text-sm text-muted tabular-nums">
                  <span className="font-medium text-ink">{formatINR(g.raisedPaise)}</span> of {formatINR(g.targetPaise)}
                  <span className="hidden sm:inline"> · {pct}%</span>
                </p>
                {accepting && (
                  <button type="button" onClick={() => open(g.id)} className={`btn btn-sm ${done ? "btn-ghost" : "btn-primary"}`}>
                    {done ? "Fully funded · add more" : "Chip in"}
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {accepting ? (
        <div className="mt-4 flex flex-col items-start justify-between gap-3 rounded-2xl border border-dashed border-line-strong p-5 sm:flex-row sm:items-center">
          <div>
            <p className="font-medium">Not sure which goal?</p>
            <p className="text-sm text-muted">Give to the general fund and let {couple} decide.</p>
          </div>
          <button type="button" onClick={() => open(GENERAL)} className="btn btn-ghost btn-sm">
            <Heart className="size-4" /> Give a gift
          </button>
        </div>
      ) : (
        <p className="mt-4 rounded-2xl bg-bg p-5 text-center text-ink-2 ring-1 ring-line">
          {couple} aren&rsquo;t accepting gifts right now.
        </p>
      )}

      <dialog
        ref={dialogRef}
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
        onClick={(e) => {
          if (e.target === dialogRef.current) close();
        }}
        className="m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-t-3xl bg-surface p-0 text-ink backdrop:bg-ink/40 sm:m-auto sm:max-w-md sm:rounded-3xl"
      >
        <div className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="eyebrow">A gift for {couple}</p>
              <h2 className="mt-0.5 text-xl font-semibold tracking-tight">
                {selectedGoal ? selectedGoal.title : "General fund"}
              </h2>
            </div>
            <button
              type="button"
              onClick={close}
              aria-label="Close"
              className="-mt-1 -mr-1 grid size-9 place-items-center rounded-full text-muted hover:bg-bg hover:text-ink"
            >
              <X className="size-5" />
            </button>
          </div>

          {status === "demo" && demoOrder ? (
            <div className="mt-6 space-y-4">
              <div className="rounded-2xl border border-dashed border-line-strong p-5 text-center">
                <p className="eyebrow">Demo checkout</p>
                <p className="mt-2 text-3xl font-semibold tabular-nums">{formatINR(demoOrder.amountPaise)}</p>
                <p className="mt-2 text-sm text-muted">
                  Razorpay keys aren&rsquo;t configured, so this simulates a successful payment. No money moves.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-primary w-full"
                onClick={() => verify({ demo: true, orderId: demoOrder.orderId, contributionId: demoOrder.contributionId })}
              >
                Simulate successful payment
              </button>
              <button type="button" className="btn btn-ghost w-full" onClick={() => setStatus("idle")}>
                Back
              </button>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="mt-5 space-y-5">
              {goals.length > 0 && (
                <div>
                  <label htmlFor="goal" className="label">
                    Towards
                  </label>
                  <select id="goal" className="field" value={goalId} onChange={(e) => setGoalId(e.target.value)}>
                    {goals.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.title}
                      </option>
                    ))}
                    <option value={GENERAL}>General fund, wherever it&rsquo;s needed</option>
                  </select>
                </div>
              )}

              <fieldset>
                <legend className="label">Amount</legend>
                <div className="grid grid-cols-4 gap-2">
                  {QUICK_AMOUNTS.map((a) => (
                    <button
                      key={a}
                      type="button"
                      onClick={() => setAmount(String(a))}
                      aria-pressed={amountNum === a}
                      className={`h-11 rounded-xl border text-[15px] font-medium tabular-nums transition-colors ${
                        amountNum === a ? "border-ink bg-ink text-white" : "border-line-strong hover:border-ink"
                      }`}
                    >
                      ₹{a.toLocaleString("en-IN")}
                    </button>
                  ))}
                </div>
                <div className="relative mt-2">
                  <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted">₹</span>
                  <input
                    aria-label="Custom amount in rupees"
                    inputMode="numeric"
                    className="field pl-8 text-lg font-medium tabular-nums"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value.replace(/[^\d]/g, "").slice(0, 7))}
                    placeholder="Other amount"
                  />
                </div>
              </fieldset>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="gname" className="label">
                    Your name
                  </label>
                  <input id="gname" name="name" className="field" autoComplete="name" required maxLength={60} />
                </div>
                <div>
                  <label htmlFor="gemail" className="label">
                    Email <span className="font-normal text-muted">(for receipt)</span>
                  </label>
                  <input id="gemail" name="email" type="email" className="field" autoComplete="email" />
                </div>
              </div>

              <div>
                <label htmlFor="gmsg" className="label">
                  Your blessing <span className="font-normal text-muted">(optional)</span>
                </label>
                <textarea
                  id="gmsg"
                  name="message"
                  rows={3}
                  maxLength={500}
                  className="field resize-none"
                  placeholder="Wishing you both a lifetime of adventures…"
                />
              </div>

              <div className="space-y-2.5 text-[15px]">
                <label className="flex items-center gap-2.5">
                  <input type="checkbox" name="isAnonymous" className="size-4 accent-ink" />
                  Hide my name from other guests
                </label>
                <label className="flex items-center gap-2.5">
                  <input type="checkbox" name="hideAmount" className="size-4 accent-ink" />
                  Hide the amount from other guests
                </label>
                <p className="text-sm text-muted">The couple always sees your name and amount.</p>
              </div>

              {error && (
                <p role="alert" className="rounded-xl bg-danger-soft px-3.5 py-2.5 text-sm text-danger">
                  {error}
                </p>
              )}

              <button type="submit" className="btn btn-primary w-full" disabled={busy}>
                {busy && <LoaderCircle className="size-4 animate-spin" />}
                {status === "creating"
                  ? "Starting checkout…"
                  : status === "verifying"
                    ? "Confirming payment…"
                    : status === "paying"
                      ? "Waiting for payment…"
                      : `Give ${amountNum >= 1 ? formatINR(amountNum * 100) : "gift"}`}
              </button>
              <p className="flex items-center justify-center gap-1.5 text-xs text-muted">
                <Lock className="size-3" /> Secure payment by Razorpay · UPI, cards, netbanking
              </p>
            </form>
          )}
        </div>
      </dialog>
    </>
  );
}
