import "server-only";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getDb, schema } from "@/db";
import type { Contribution, Goal, Wishlist } from "@/db/schema";
import { getSessionUserId } from "./session";

const { users, wishlists, goals, contributions } = schema;

export type SessionUser = { id: string; name: string; email: string };

export async function getCurrentUser(): Promise<SessionUser | null> {
  const userId = await getSessionUserId();
  if (!userId) return null;
  const db = await getDb();
  const [user] = await db
    .select({ id: users.id, name: users.name, email: users.email })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  return user ?? null;
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function getWishlistForUser(userId: string): Promise<Wishlist | null> {
  const db = await getDb();
  const [w] = await db.select().from(wishlists).where(eq(wishlists.userId, userId)).limit(1);
  return w ?? null;
}

/** For dashboard pages: signed-in user with a wishlist, otherwise redirect. */
export async function requireWishlist() {
  const user = await requireUser();
  const wishlist = await getWishlistForUser(user.id);
  if (!wishlist) redirect("/dashboard/setup");
  return { user, wishlist };
}

export type GoalWithProgress = Goal & { raisedPaise: number; contributors: number };

export async function getGoalsWithProgress(wishlistId: string): Promise<GoalWithProgress[]> {
  const db = await getDb();
  const [goalRows, sums] = await Promise.all([
    db
      .select()
      .from(goals)
      .where(eq(goals.wishlistId, wishlistId))
      .orderBy(asc(goals.position), asc(goals.createdAt)),
    db
      .select({
        goalId: contributions.goalId,
        raised: sql<number>`coalesce(sum(${contributions.amountPaise}), 0)`.mapWith(Number),
        count: sql<number>`count(*)`.mapWith(Number),
      })
      .from(contributions)
      .where(and(eq(contributions.wishlistId, wishlistId), eq(contributions.status, "paid")))
      .groupBy(contributions.goalId),
  ]);
  const byGoal = new Map(sums.map((s) => [s.goalId, s]));
  return goalRows.map((g) => ({
    ...g,
    raisedPaise: byGoal.get(g.id)?.raised ?? 0,
    contributors: byGoal.get(g.id)?.count ?? 0,
  }));
}

export async function getWishlistTotals(wishlistId: string) {
  const db = await getDb();
  const [row] = await db
    .select({
      raised: sql<number>`coalesce(sum(${contributions.amountPaise}), 0)`.mapWith(Number),
      count: sql<number>`count(*)`.mapWith(Number),
      guests: sql<number>`count(distinct lower(${contributions.guestName}))`.mapWith(Number),
      unthanked: sql<number>`count(*) filter (where ${contributions.thankedAt} is null)`.mapWith(
        Number,
      ),
      generalFund: sql<number>`coalesce(sum(${contributions.amountPaise}) filter (where ${contributions.goalId} is null), 0)`.mapWith(
        Number,
      ),
    })
    .from(contributions)
    .where(and(eq(contributions.wishlistId, wishlistId), eq(contributions.status, "paid")));
  return row ?? { raised: 0, count: 0, guests: 0, unthanked: 0, generalFund: 0 };
}

export type ContributionRow = Contribution & { goalTitle: string | null };

export async function listContributions(
  wishlistId: string,
  opts: { status?: "paid" | "all"; limit?: number } = {},
): Promise<ContributionRow[]> {
  const db = await getDb();
  const where =
    opts.status === "all"
      ? eq(contributions.wishlistId, wishlistId)
      : and(eq(contributions.wishlistId, wishlistId), eq(contributions.status, "paid"));
  const rows = await db
    .select({ c: contributions, goalTitle: goals.title })
    .from(contributions)
    .leftJoin(goals, eq(goals.id, contributions.goalId))
    .where(where)
    .orderBy(desc(sql`coalesce(${contributions.paidAt}, ${contributions.createdAt})`))
    .limit(opts.limit ?? 500);
  return rows.map((r) => ({ ...r.c, goalTitle: r.goalTitle }));
}

/** Direct-UPI gifts guests say they've paid, waiting for the couple to confirm. */
export async function listPendingUpi(wishlistId: string): Promise<ContributionRow[]> {
  const db = await getDb();
  const rows = await db
    .select({ c: contributions, goalTitle: goals.title })
    .from(contributions)
    .leftJoin(goals, eq(goals.id, contributions.goalId))
    .where(and(eq(contributions.wishlistId, wishlistId), eq(contributions.status, "pledged")))
    .orderBy(desc(contributions.createdAt))
    .limit(500);
  return rows.map((r) => ({ ...r.c, goalTitle: r.goalTitle }));
}

export type PublicMessage = {
  id: string;
  name: string;
  message: string;
  amountPaise: number | null;
  goalTitle: string | null;
  at: Date;
};

// Deduped per request: generateMetadata, the page and the OG image share one load.
export const getPublicWishlist = cache(async (slug: string) => {
  const db = await getDb();
  const [wishlist] = await db.select().from(wishlists).where(eq(wishlists.slug, slug)).limit(1);
  if (!wishlist) return null;

  const [goalList, totals, recent] = await Promise.all([
    getGoalsWithProgress(wishlist.id),
    getWishlistTotals(wishlist.id),
    listContributions(wishlist.id, { limit: 30 }),
  ]);

  const messages: PublicMessage[] = recent.map((c) => ({
    id: c.id,
    name: c.isAnonymous ? "A well-wisher" : c.guestName,
    message: c.message,
    amountPaise: c.hideAmount ? null : c.amountPaise,
    goalTitle: c.goalTitle,
    at: c.paidAt ?? c.createdAt,
  }));

  return { wishlist, goals: goalList, totals, messages };
});

export async function getContributionForThanks(slug: string, id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const db = await getDb();
  const [row] = await db
    .select({ c: contributions, w: wishlists, goalTitle: goals.title })
    .from(contributions)
    .innerJoin(wishlists, eq(wishlists.id, contributions.wishlistId))
    .leftJoin(goals, eq(goals.id, contributions.goalId))
    .where(and(eq(contributions.id, id), eq(wishlists.slug, slug)))
    .limit(1);
  return row ?? null;
}
