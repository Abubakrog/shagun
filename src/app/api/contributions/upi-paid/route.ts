import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { UPI_REF_RE } from "@/lib/upi";

const bodySchema = z.object({
  contributionId: z.uuid(),
  upiRef: z
    .string()
    .trim()
    .transform((v) => v.replace(/\s+/g, ""))
    .refine((v) => v === "" || UPI_REF_RE.test(v), "The UPI reference is the 12-digit number in your UPI app.")
    .default(""),
});

/**
 * The guest says they've paid by direct UPI. We can't verify a personal UPI transfer,
 * so it's recorded as "pledged" until the couple confirms it from their dashboard.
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
  const { contributionId, upiRef } = parsed.data;

  const db = await getDb();
  const updated = await db
    .update(schema.contributions)
    .set({ status: "pledged", upiRef })
    .where(
      and(
        eq(schema.contributions.id, contributionId),
        eq(schema.contributions.method, "upi"),
        eq(schema.contributions.status, "created"),
      ),
    )
    .returning({ id: schema.contributions.id });

  if (updated.length === 0) {
    // Already marked (double tap) is fine; anything else isn't a UPI gift we know.
    const [row] = await db
      .select({ status: schema.contributions.status, method: schema.contributions.method })
      .from(schema.contributions)
      .where(eq(schema.contributions.id, contributionId))
      .limit(1);
    if (!row || row.method !== "upi") return Response.json({ error: "Unknown gift." }, { status: 404 });
  }

  return Response.json({ ok: true, contributionId });
}
