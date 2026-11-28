import "server-only";
import { and, eq, ne } from "drizzle-orm";
import { getDb, schema } from "@/db";

const { contributions } = schema;

/** Idempotent: safe to call from both the checkout handler and the webhook. */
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
