"use server";

import { and, eq, sql } from "drizzle-orm";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { getWishlistForUser, requireUser } from "@/lib/data";
import { RESERVED_SLUGS, SLUG_RE, slugify } from "@/lib/format";
import { ICON_KEYS } from "@/lib/icons";
import { UPI_ID_RE, normalizeUpiId } from "@/lib/upi";

const { wishlists, goals, contributions } = schema;

export type FormState = { error?: string; ok?: boolean };

const MIN_TARGET = 1000;
const MAX_TARGET = 10_00_00_000;

const goalFields = {
  title: z.string().trim().min(2, "Give the goal a name.").max(60, "Keep goal names under 60 characters."),
  description: z.string().trim().max(160, "Keep the description short.").default(""),
  icon: z.string().refine((v) => ICON_KEYS.includes(v), "Pick an icon."),
  target: z.coerce
    .number({ error: "Enter a target amount." })
    .int("Use a whole rupee amount.")
    .min(MIN_TARGET, "Targets start at ₹1,000.")
    .max(MAX_TARGET, "That target is too large."),
};

const setupGoalsSchema = z.array(z.object(goalFields)).max(20, "You can add up to 20 goals.");

const detailsSchema = z.object({
  partnerOne: z.string().trim().min(1, "Enter both names.").max(40),
  partnerTwo: z.string().trim().min(1, "Enter both names.").max(40),
  weddingDate: z
    .string()
    .trim()
    .regex(/^(\d{4}-\d{2}-\d{2})?$/, "Pick a valid date.")
    .transform((v) => v || null),
  city: z.string().trim().max(60).default(""),
  story: z.string().trim().max(600, "Keep the note under 600 characters.").default(""),
  upiId: z
    .string()
    .default("")
    .transform(normalizeUpiId)
    .refine((v) => v === "" || UPI_ID_RE.test(v), "That UPI ID doesn't look right. It's usually like name@okhdfcbank."),
});

const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(SLUG_RE, "Links can use 3–40 lowercase letters, numbers and dashes.")
  .refine((s) => !RESERVED_SLUGS.has(s), "That link is reserved. Try another.");

async function slugTaken(slug: string, exceptWishlistId?: string) {
  const db = await getDb();
  const [row] = await db
    .select({ id: wishlists.id })
    .from(wishlists)
    .where(eq(wishlists.slug, slug))
    .limit(1);
  return Boolean(row && row.id !== exceptWishlistId);
}

async function uniqueSlug(base: string) {
  const root = slugify(base) || "our-wedding";
  let candidate = root.length >= 3 ? root : `${root}-wedding`;
  for (let i = 2; (await slugTaken(candidate)) || RESERVED_SLUGS.has(candidate); i++) {
    candidate = `${root.slice(0, 36)}-${i}`;
  }
  return candidate;
}

async function requireOwnWishlist() {
  const user = await requireUser();
  const wishlist = await getWishlistForUser(user.id);
  if (!wishlist) redirect("/dashboard/setup");
  return { user, wishlist };
}

export async function createWishlist(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  if (await getWishlistForUser(user.id)) redirect("/dashboard");

  const parsed = detailsSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;

  let rawGoals: unknown = [];
  try {
    rawGoals = JSON.parse(String(formData.get("goals") ?? "[]"));
  } catch {
    return { error: "Something went wrong with your goals. Please try again." };
  }
  const goalsParsed = setupGoalsSchema.safeParse(rawGoals);
  if (!goalsParsed.success) {
    const issue = goalsParsed.error.issues[0];
    const index = typeof issue.path[0] === "number" ? issue.path[0] : null;
    const name =
      index !== null && Array.isArray(rawGoals)
        ? String((rawGoals[index] as { title?: unknown })?.title ?? "").trim()
        : "";
    const label = index === null ? "" : name ? `"${name}": ` : `Goal ${index + 1}: `;
    return { error: `${label}${issue.message}` };
  }

  const slug = await uniqueSlug(`${d.partnerOne}-${d.partnerTwo}`);
  const db = await getDb();
  const [w] = await db
    .insert(wishlists)
    .values({ userId: user.id, slug, ...d })
    .returning({ id: wishlists.id });

  if (goalsParsed.data.length) {
    await db.insert(goals).values(
      goalsParsed.data.map((g, i) => ({
        wishlistId: w.id,
        title: g.title,
        description: g.description,
        icon: g.icon,
        targetPaise: g.target * 100,
        position: i,
      })),
    );
  }

  redirect("/dashboard?welcome=1");
}

export async function updateWishlist(_prev: FormState, formData: FormData): Promise<FormState> {
  const { wishlist } = await requireOwnWishlist();
  const parsed = detailsSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const slugParsed = slugSchema.safeParse(formData.get("slug") ?? "");
  if (!slugParsed.success) return { error: slugParsed.error.issues[0].message };
  if (await slugTaken(slugParsed.data, wishlist.id)) {
    return { error: "That link is already taken. Try another." };
  }

  const db = await getDb();
  await db
    .update(wishlists)
    .set({
      ...parsed.data,
      slug: slugParsed.data,
      isPublished: formData.get("isPublished") === "on",
      updatedAt: new Date(),
    })
    .where(eq(wishlists.id, wishlist.id));

  refresh();
  return { ok: true };
}

export async function setPublished(published: boolean) {
  const { wishlist } = await requireOwnWishlist();
  const db = await getDb();
  await db
    .update(wishlists)
    .set({ isPublished: published, updatedAt: new Date() })
    .where(eq(wishlists.id, wishlist.id));
  refresh();
}

const goalSchema = z.object(goalFields);

export async function saveGoal(_prev: FormState, formData: FormData): Promise<FormState> {
  const { wishlist } = await requireOwnWishlist();
  const parsed = goalSchema.safeParse({
    ...Object.fromEntries(formData),
    target: String(formData.get("target") ?? "").replace(/[,\s₹]/g, ""),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { title, description, icon, target } = parsed.data;
  const goalId = String(formData.get("goalId") ?? "");
  const db = await getDb();

  if (goalId) {
    const res = await db
      .update(goals)
      .set({ title, description, icon, targetPaise: target * 100 })
      .where(and(eq(goals.id, goalId), eq(goals.wishlistId, wishlist.id)))
      .returning({ id: goals.id });
    if (res.length === 0) return { error: "That goal no longer exists." };
  } else {
    const [{ max }] = await db
      .select({ max: sql<number>`coalesce(max(${goals.position}), -1)`.mapWith(Number) })
      .from(goals)
      .where(eq(goals.wishlistId, wishlist.id));
    await db.insert(goals).values({
      wishlistId: wishlist.id,
      title,
      description,
      icon,
      targetPaise: target * 100,
      position: max + 1,
    });
  }

  refresh();
  return { ok: true };
}

export async function deleteGoal(goalId: string) {
  const { wishlist } = await requireOwnWishlist();
  const db = await getDb();
  await db.delete(goals).where(and(eq(goals.id, goalId), eq(goals.wishlistId, wishlist.id)));
  refresh();
}

export async function moveGoal(goalId: string, direction: "up" | "down") {
  const { wishlist } = await requireOwnWishlist();
  const db = await getDb();
  const list = await db
    .select({ id: goals.id })
    .from(goals)
    .where(eq(goals.wishlistId, wishlist.id))
    .orderBy(goals.position, goals.createdAt);

  const i = list.findIndex((g) => g.id === goalId);
  const j = direction === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];

  await Promise.all(
    list.map((g, position) => db.update(goals).set({ position }).where(eq(goals.id, g.id))),
  );
  refresh();
}

export async function setThanked(contributionId: string, thanked: boolean) {
  const { wishlist } = await requireOwnWishlist();
  const db = await getDb();
  await db
    .update(contributions)
    .set({ thankedAt: thanked ? new Date() : null })
    .where(and(eq(contributions.id, contributionId), eq(contributions.wishlistId, wishlist.id)));
  refresh();
}

/**
 * The couple confirms (or rejects) a direct-UPI gift a guest marked as paid.
 * Only confirmed gifts count towards goals and appear on the public page.
 */
export async function reviewUpiGift(contributionId: string, received: boolean) {
  const { wishlist } = await requireOwnWishlist();
  const db = await getDb();
  await db
    .update(contributions)
    .set(received ? { status: "paid", paidAt: new Date() } : { status: "failed" })
    .where(
      and(
        eq(contributions.id, contributionId),
        eq(contributions.wishlistId, wishlist.id),
        eq(contributions.method, "upi"),
        eq(contributions.status, "pledged"),
      ),
    );
  refresh();
}
