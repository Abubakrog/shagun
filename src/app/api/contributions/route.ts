import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { coupleName } from "@/lib/format";
import { MAX_GIFT_RUPEES as MAX_RUPEES, MIN_GIFT_RUPEES as MIN_RUPEES } from "@/lib/limits";
import QRCode from "qrcode";
import {
  createRazorpayOrder,
  paymentMode,
  razorpayCheckoutEnabled,
  razorpayKeyId,
} from "@/lib/razorpay";
import { buildUpiUri, upiReference } from "@/lib/upi";

const { wishlists, goals, contributions } = schema;

const bodySchema = z.object({
  slug: z.string().min(1).max(60),
  goalId: z.uuid().nullable(),
  amount: z.coerce
    .number()
    .int("Use a whole rupee amount.")
    .min(MIN_RUPEES, `The smallest gift is ₹${MIN_RUPEES}.`)
    .max(MAX_RUPEES, "For gifts above ₹5,00,000, please split into two payments."),
  name: z.string().trim().min(1, "Please tell the couple who you are.").max(60),
  email: z.union([z.email("That email doesn't look right."), z.literal("")]).default(""),
  message: z.string().trim().max(500, "Keep your message under 500 characters.").default(""),
  isAnonymous: z.boolean().default(false),
  hideAmount: z.boolean().default(false),
  method: z.enum(["razorpay", "upi"]).default("razorpay"),
});

/**
 * Step 1 of checkout: record a pending contribution, then either create a Razorpay
 * order for it or return a direct-UPI payment link + QR to the couple's own UPI ID.
 */
export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }
  const input = parsed.data;

  const db = await getDb();
  const [wishlist] = await db
    .select()
    .from(wishlists)
    .where(eq(wishlists.slug, input.slug))
    .limit(1);
  if (!wishlist || !wishlist.isPublished) {
    return Response.json({ error: "This wishlist isn't accepting gifts right now." }, { status: 404 });
  }

  const mode = paymentMode();
  if (input.method === "upi" && !wishlist.upiId) {
    return Response.json({ error: "The couple hasn't set up UPI payments." }, { status: 400 });
  }
  if (input.method === "razorpay" && !razorpayCheckoutEnabled()) {
    return Response.json({ error: "Card payments are not set up yet." }, { status: 503 });
  }

  let goalTitle = "Where it's needed most";
  if (input.goalId) {
    const [goal] = await db
      .select({ title: goals.title })
      .from(goals)
      .where(and(eq(goals.id, input.goalId), eq(goals.wishlistId, wishlist.id)))
      .limit(1);
    if (!goal) return Response.json({ error: "That goal no longer exists." }, { status: 400 });
    goalTitle = goal.title;
  }

  const amountPaise = input.amount * 100;
  const [contribution] = await db
    .insert(contributions)
    .values({
      wishlistId: wishlist.id,
      goalId: input.goalId,
      guestName: input.name,
      guestEmail: input.email,
      message: input.message,
      amountPaise,
      isAnonymous: input.isAnonymous,
      hideAmount: input.hideAmount,
      method: input.method,
    })
    .returning({ id: contributions.id });

  if (input.method === "upi") {
    const couple = coupleName(wishlist);
    const reference = upiReference(contribution.id);
    const upiUri = buildUpiUri({
      upiId: wishlist.upiId,
      payeeName: couple,
      amountRupees: input.amount,
      note: `Shagun for ${couple}`,
      reference,
    });
    const qrSvg = await QRCode.toString(upiUri, {
      type: "svg",
      margin: 0,
      color: { dark: "#141414", light: "#ffffff" },
    });
    return Response.json({
      mode: "upi",
      contributionId: contribution.id,
      amountPaise,
      upiId: wishlist.upiId,
      upiUri,
      qrSvg,
      reference,
      couple,
      goalTitle,
    });
  }

  let orderId: string;
  try {
    if (mode === "demo") {
      orderId = `demo_order_${contribution.id.replace(/-/g, "").slice(0, 14)}`;
    } else {
      const order = await createRazorpayOrder({
        amountPaise,
        receipt: contribution.id,
        notes: {
          contribution_id: contribution.id,
          wishlist: wishlist.slug,
          goal: goalTitle.slice(0, 100),
        },
      });
      orderId = order.id;
    }
  } catch (err) {
    await db.delete(contributions).where(eq(contributions.id, contribution.id));
    return Response.json(
      { error: err instanceof Error ? err.message : "Could not start the payment." },
      { status: 502 },
    );
  }

  await db
    .update(contributions)
    .set({ razorpayOrderId: orderId })
    .where(eq(contributions.id, contribution.id));

  return Response.json({
    mode,
    keyId: mode === "razorpay" ? razorpayKeyId() : null,
    orderId,
    amountPaise,
    currency: "INR",
    contributionId: contribution.id,
    couple: coupleName(wishlist),
    goalTitle,
  });
}
