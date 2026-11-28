import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { markOrderPaid } from "@/lib/payments";
import { paymentMode, verifyPaymentSignature } from "@/lib/razorpay";

const razorpaySchema = z.object({
  razorpay_order_id: z.string().min(1).max(64),
  razorpay_payment_id: z.string().min(1).max(64),
  razorpay_signature: z.string().min(1).max(256),
});

const demoSchema = z.object({
  demo: z.literal(true),
  orderId: z.string().startsWith("demo_order_"),
  contributionId: z.uuid(),
});

/** Step 2 of checkout: confirm the payment Razorpay handed back to the browser. */
export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  const mode = paymentMode();

  if (mode === "demo") {
    const demo = demoSchema.safeParse(json);
    if (!demo.success) return Response.json({ error: "Invalid demo payment." }, { status: 400 });
    const db = await getDb();
    const [row] = await db
      .select({ id: schema.contributions.id })
      .from(schema.contributions)
      .where(
        and(
          eq(schema.contributions.id, demo.data.contributionId),
          eq(schema.contributions.razorpayOrderId, demo.data.orderId),
        ),
      )
      .limit(1);
    if (!row) return Response.json({ error: "Unknown order." }, { status: 404 });
    const id = await markOrderPaid(demo.data.orderId, `demo_pay_${Date.now()}`);
    return Response.json({ ok: true, contributionId: id });
  }

  if (mode !== "razorpay") {
    return Response.json({ error: "Payments are not set up yet." }, { status: 503 });
  }

  const parsed = razorpaySchema.safeParse(json);
  if (!parsed.success) return Response.json({ error: "Invalid payment details." }, { status: 400 });
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = parsed.data;

  if (!verifyPaymentSignature(razorpay_order_id, razorpay_payment_id, razorpay_signature)) {
    return Response.json({ error: "We couldn't verify this payment." }, { status: 400 });
  }

  const id = await markOrderPaid(razorpay_order_id, razorpay_payment_id);
  if (!id) return Response.json({ error: "Unknown order." }, { status: 404 });
  return Response.json({ ok: true, contributionId: id });
}
