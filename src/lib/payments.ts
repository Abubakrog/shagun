import "server-only";
import { and, eq, ne } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { capturePayment, fetchOrderPayments, friendlyFailure } from "./razorpay";

const { contributions } = schema;

/** Idempotent: safe to call from the checkout handler, the webhook and status polling. */
export async function markOrderPaid(orderId: string, paymentId: string) {
  const db = await getDb();
  const updated = await db
    .update(contributions)
    .set({ status: "paid", razorpayPaymentId: paymentId, paidAt: new Date() })
    .where(and(eq(contributions.razorpayOrderId, orderId), ne(contributions.status, "paid")))
    .returning({ id: contributions.id });

  if (updated.length > 0) return updated[0].id;

  const [existing] = await db
    .select({ id: contributions.id })
    .from(contributions)
    .where(eq(contributions.razorpayOrderId, orderId))
    .limit(1);
  return existing?.id ?? null;
}

export async function markOrderFailed(orderId: string) {
  const db = await getDb();
  await db
    .update(contributions)
    .set({ status: "failed" })
    .where(and(eq(contributions.razorpayOrderId, orderId), eq(contributions.status, "created")));
}

export type OrderStatus =
  | { status: "paid"; contributionId: string }
  | { status: "pending" }
  | { status: "failed"; reason: string };

/**
 * Asks Razorpay directly what happened to an order, so we never depend only on the
 * browser callback (which can stall, e.g. on the UPI QR screen) or on the webhook.
 * Captures authorized payments so they aren't auto-refunded.
 */
export async function reconcileOrder(orderId: string, amountPaise: number): Promise<OrderStatus> {
  const payments = (await fetchOrderPayments(orderId)).sort((a, b) => b.created_at - a.created_at);

  const captured = payments.find((p) => p.status === "captured");
  if (captured) {
    const id = await markOrderPaid(orderId, captured.id);
    return id ? { status: "paid", contributionId: id } : { status: "pending" };
  }

  const authorized = payments.find((p) => p.status === "authorized" && p.amount === amountPaise);
  if (authorized) {
    await capturePayment(authorized.id, amountPaise);
    const id = await markOrderPaid(orderId, authorized.id);
    return id ? { status: "paid", contributionId: id } : { status: "pending" };
  }

  const latest = payments[0];
  if (latest?.status === "failed") {
    await markOrderFailed(orderId);
    return { status: "failed", reason: friendlyFailure(latest.error_description) };
  }
  return { status: "pending" };
}
