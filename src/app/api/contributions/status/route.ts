import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { reconcileOrder } from "@/lib/payments";
import { paymentMode } from "@/lib/razorpay";

const bodySchema = z.object({
  orderId: z.string().min(1).max(64),
  contributionId: z.uuid(),
});

/**
 * Polled by the browser while Razorpay Checkout is open. Answers from Razorpay's own
 * records, so a stuck checkout screen (common on UPI QR) still resolves.
 */
export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) return Response.json({ error: "Invalid request." }, { status: 400 });
  const { orderId, contributionId } = parsed.data;

  const db = await getDb();
  // Both ids must match the same row, so this can't be used to probe other orders.
  const [row] = await db
    .select({ status: schema.contributions.status, amountPaise: schema.contributions.amountPaise })
    .from(schema.contributions)
    .where(
      and(
        eq(schema.contributions.id, contributionId),
        eq(schema.contributions.razorpayOrderId, orderId),
      ),
    )
    .limit(1);
  if (!row) return Response.json({ error: "Unknown order." }, { status: 404 });

  if (row.status === "paid") return Response.json({ status: "paid", contributionId });
  if (paymentMode() !== "razorpay") return Response.json({ status: "pending" });

  try {
    return Response.json(await reconcileOrder(orderId, row.amountPaise));
  } catch {
    return Response.json({ status: "pending" });
  }
}
