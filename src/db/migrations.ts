// Plain SQL migrations, applied in order on first DB access.
// They run identically on PGlite (local dev) and Postgres / Supabase (production).
// Append new entries; never edit one that has shipped.
export const migrations: { id: string; sql: string }[] = [
  {
    id: "0001_init",
    sql: `
      create table if not exists users (
        id uuid primary key default gen_random_uuid(),
        email text not null unique,
        password_hash text not null,
        name text not null,
        created_at timestamptz not null default now()
      );

      create table if not exists wishlists (
        id uuid primary key default gen_random_uuid(),
        user_id uuid not null unique references users(id) on delete cascade,
        slug text not null unique,
        partner_one text not null,
        partner_two text not null,
        wedding_date date,
        city text not null default '',
        story text not null default '',
        is_published boolean not null default true,
        created_at timestamptz not null default now(),
        updated_at timestamptz not null default now()
      );

      create table if not exists goals (
        id uuid primary key default gen_random_uuid(),
        wishlist_id uuid not null references wishlists(id) on delete cascade,
        title text not null,
        description text not null default '',
        icon text not null default 'gift',
        target_paise bigint not null check (target_paise > 0),
        position integer not null default 0,
        created_at timestamptz not null default now()
      );
      create index if not exists goals_wishlist_idx on goals (wishlist_id, position);

      create table if not exists contributions (
        id uuid primary key default gen_random_uuid(),
        wishlist_id uuid not null references wishlists(id) on delete cascade,
        goal_id uuid references goals(id) on delete set null,
        guest_name text not null,
        guest_email text not null default '',
        message text not null default '',
        amount_paise bigint not null check (amount_paise > 0),
        is_anonymous boolean not null default false,
        hide_amount boolean not null default false,
        status text not null default 'created' check (status in ('created', 'paid', 'failed')),
        razorpay_order_id text unique,
        razorpay_payment_id text unique,
        thanked_at timestamptz,
        paid_at timestamptz,
        created_at timestamptz not null default now()
      );
      create index if not exists contributions_wishlist_status_idx on contributions (wishlist_id, status);
    `,
  },
  {
    id: "0002_direct_upi",
    sql: `
      alter table wishlists add column if not exists upi_id text not null default '';

      alter table contributions add column if not exists method text not null default 'razorpay';
      alter table contributions add column if not exists upi_ref text not null default '';
      alter table contributions drop constraint if exists contributions_method_check;
      alter table contributions add constraint contributions_method_check
        check (method in ('razorpay', 'upi'));

      -- 'pledged': guest says they paid by UPI; waiting for the couple to confirm.
      alter table contributions drop constraint if exists contributions_status_check;
      alter table contributions add constraint contributions_status_check
        check (status in ('created', 'paid', 'failed', 'pledged'));
    `,
  },
];
