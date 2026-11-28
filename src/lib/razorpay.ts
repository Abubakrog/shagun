import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Payment modes:
 * - "razorpay": RAZORPAY_KEY_ID + RAZORPAY_KEY_SECRET are set (test or live keys).
 * - "demo":     no keys, and not production. Checkout is simulated so the flow can be
 *               tried end to end locally. Never available in production.
 * - "off":      no keys in production. Contributions are disabled.
 */
export type PaymentMode = "razorpay" | "demo" | "off";

/**
 * Master switch for the Razorpay checkout button. Off while Razorpay reviews the website
 * (payments from unregistered domains are blocked). Set back to `true` once approved.
 */
export const RAZORPAY_CHECKOUT_ENABLED = false;

/** Whether guests should be offered Razorpay checkout (cards, netbanking, wallets). */
export function razorpayCheckoutEnabled() {
  return RAZORPAY_CHECKOUT_ENABLED && paymentMode() !== "off";
}

export function paymentMode(): PaymentMode {
  if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) return "razorpay";
  if (process.env.NODE_ENV !== "production") return "demo";
  return "off";
}

export function razorpayKeyId() {
  return process.env.RAZORPAY_KEY_ID ?? "";
}

export function isTestKey() {
  return razorpayKeyId().startsWith("rzp_test_");
}

type RazorpayOrder = {
  id: string;
  amount: number;
  currency: string;
  receipt: string;
  status: string;
};

export async function createRazorpayOrder(input: {
  amountPaise: number;
  receipt: string;
  notes: Record<string, string>;
}): Promise<RazorpayOrder> {
  const auth = Buffer.from(
    `${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`,
  ).toString("base64");

  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      amount: input.amountPaise,
      currency: "INR",
      receipt: input.receipt.slice(0, 40),
      notes: input.notes,
    }),
    cache: "no-store",
  });

  if (!res.ok) {
    const body = await res.text();
    console.error("Razorpay order creation failed", res.status, body);
    throw new Error("Could not start the payment. Please try again.");
  }
  return (await res.json()) as RazorpayOrder;
}

function authHeader() {
  return `Basic ${Buffer.from(
    `${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`,
  ).toString("base64")}`;
}

export type RazorpayPayment = {
  id: string;
  order_id: string | null;
  amount: number;
  currency: string;
  status: "created" | "authorized" | "captured" | "refunded" | "failed";
  captured: boolean;
  error_description: string | null;
  created_at: number;
};

/** All payment attempts made against an order (a guest may retry inside one checkout). */
export async function fetchOrderPayments(orderId: string): Promise<RazorpayPayment[]> {
  const res = await fetch(`https://api.razorpay.com/v1/orders/${encodeURIComponent(orderId)}/payments`, {
    headers: { Authorization: authHeader() },
    cache: "no-store",
  });
  if (!res.ok) {
    console.error("Razorpay order payments fetch failed", res.status, await res.text());
    throw new Error("Could not check the payment status.");
  }
  const body = (await res.json()) as { items: RazorpayPayment[] };
  return body.items ?? [];
}

/** Captures an authorized payment. Uncaptured payments are refunded by Razorpay after a few days. */
export async function capturePayment(paymentId: string, amountPaise: number) {
  const res = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}/capture`, {
    method: "POST",
    headers: { Authorization: authHeader(), "Content-Type": "application/json" },
    body: JSON.stringify({ amount: amountPaise, currency: "INR" }),
    cache: "no-store",
  });
  if (!res.ok) {
    const text = await res.text();
    // Already captured (e.g. by auto-capture or a parallel request) is fine.
    if (/already been captured/i.test(text)) return;
    console.error("Razorpay capture failed", res.status, text);
    throw new Error("Could not capture the payment.");
  }
}

/** Turns Razorpay's failure text into something a wedding guest can act on. */
export function friendlyFailure(description: string | null | undefined) {
  const d = description ?? "";
  if (/website does not match/i.test(d)) {
    return "Payments aren't switched on for this website yet. No money was taken. Please let the couple know.";
  }
  return `${d || "The payment didn't go through."} No money was taken. You can try again.`;
}

function safeEqualHex(expected: string, received: string) {
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(received, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Checkout handler signature: HMAC_SHA256(order_id + "|" + payment_id, key_secret) */
export function verifyPaymentSignature(orderId: string, paymentId: string, signature: string) {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return false;
  const expected = createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex");
  return safeEqualHex(expected, signature);
}

/** Webhook signature: HMAC_SHA256(raw_body, webhook_secret) in X-Razorpay-Signature */
export function verifyWebhookSignature(rawBody: string, signature: string) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  return safeEqualHex(expected, signature);
}
