import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { markOrderFailed, markOrderPaid, reconcileOrder } from "@/lib/payments";
import { verifyWebhookSignature } from "@/lib/razorpay";

type PaymentEntity = { id: string; order_id: string | null; status: string };
type WebhookEvent = {
  event: string;
  payload: { payment?: { entity: PaymentEntity }; order?: { entity: { id: string } } };
};

/**
 * Razorpay webhook (Dashboard → Settings → Webhooks).
 * Events: payment.authorized, payment.captured, order.paid, payment.failed.
 * This is the source of truth if the guest closes the tab before the browser confirms.
 */
export async function POST(request: Request) {
  const raw = await request.text();
  const signature = request.headers.get("x-razorpay-signature") ?? "";

  if (!verifyWebhookSignature(raw, signature)) {
    return Response.json({ error: "Invalid signature" }, { status: 401 });
  }

  let event: WebhookEvent;
  try {
    event = JSON.parse(raw) as WebhookEvent;
  } catch {
    return Response.json({ error: "Invalid body" }, { status: 400 });
  }

  const payment = event.payload.payment?.entity;
  const orderId = payment?.order_id ?? event.payload.order?.entity.id ?? null;

  if (orderId) {
    if ((event.event === "payment.captured" || event.event === "order.paid") && payment) {
      await markOrderPaid(orderId, payment.id);
    } else if (event.event === "payment.authorized") {
      // Accounts without auto-capture: capture now, or Razorpay refunds it after a few days.
      const db = await getDb();
      const [row] = await db
        .select({ amountPaise: schema.contributions.amountPaise })
        .from(schema.contributions)
        .where(eq(schema.contributions.razorpayOrderId, orderId))
        .limit(1);
      if (row) await reconcileOrder(orderId, row.amountPaise);
    } else if (event.event === "payment.failed") {
      await markOrderFailed(orderId);
    }
  }

  return Response.json({ received: true });
}
