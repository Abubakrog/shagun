import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { coupleName } from "@/lib/format";
import { MAX_GIFT_RUPEES as MAX_RUPEES, MIN_GIFT_RUPEES as MIN_RUPEES } from "@/lib/limits";
import { createRazorpayOrder, paymentMode, razorpayKeyId } from "@/lib/razorpay";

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
});

/** Step 1 of checkout: record a pending contribution and create a Razorpay order for it. */
export async function POST(request: Request) {
  const mode = paymentMode();
  if (mode === "off") {
    return Response.json({ error: "Payments are not set up yet." }, { status: 503 });
  }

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
    })
    .returning({ id: contributions.id });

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
