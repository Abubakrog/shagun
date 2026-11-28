import {
  bigint,
  boolean,
  date,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  name: text("name").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const wishlists = pgTable("wishlists", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade" }),
  slug: text("slug").notNull().unique(),
  partnerOne: text("partner_one").notNull(),
  partnerTwo: text("partner_two").notNull(),
  weddingDate: date("wedding_date"),
  city: text("city").notNull().default(""),
  story: text("story").notNull().default(""),
  upiId: text("upi_id").notNull().default(""),
  isPublished: boolean("is_published").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const goals = pgTable(
  "goals",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    wishlistId: uuid("wishlist_id")
      .notNull()
      .references(() => wishlists.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    icon: text("icon").notNull().default("gift"),
    targetPaise: bigint("target_paise", { mode: "number" }).notNull(),
    position: integer("position").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("goals_wishlist_idx").on(t.wishlistId, t.position)],
);

/** pledged = guest says they paid by UPI; the couple hasn't confirmed it yet. */
export type ContributionStatus = "created" | "paid" | "failed" | "pledged";
export type PaymentMethod = "razorpay" | "upi";

export const contributions = pgTable(
  "contributions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    wishlistId: uuid("wishlist_id")
      .notNull()
      .references(() => wishlists.id, { onDelete: "cascade" }),
    goalId: uuid("goal_id").references(() => goals.id, { onDelete: "set null" }),
    guestName: text("guest_name").notNull(),
    guestEmail: text("guest_email").notNull().default(""),
    message: text("message").notNull().default(""),
    amountPaise: bigint("amount_paise", { mode: "number" }).notNull(),
    isAnonymous: boolean("is_anonymous").notNull().default(false),
    hideAmount: boolean("hide_amount").notNull().default(false),
    status: text("status").$type<ContributionStatus>().notNull().default("created"),
    method: text("method").$type<PaymentMethod>().notNull().default("razorpay"),
    upiRef: text("upi_ref").notNull().default(""),
    razorpayOrderId: text("razorpay_order_id").unique(),
    razorpayPaymentId: text("razorpay_payment_id").unique(),
    thankedAt: timestamp("thanked_at", { withTimezone: true }),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("contributions_wishlist_status_idx").on(t.wishlistId, t.status)],
);

export type User = typeof users.$inferSelect;
export type Wishlist = typeof wishlists.$inferSelect;
export type Goal = typeof goals.$inferSelect;
export type Contribution = typeof contributions.$inferSelect;
