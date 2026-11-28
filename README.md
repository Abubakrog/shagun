# Shagun: wedding wishlists guests can chip in to

Couples list what they're really saving for (a honeymoon, a first home), share one link
or QR code, and guests contribute any amount through Razorpay. No more fourth mixer.

## Run it locally

```bash
npm install
npm run dev
```

Open http://localhost:3000. No setup is needed for local development:

- **Database:** an embedded Postgres (PGlite) is created in `./.data/pglite` on first run.
- **Payments:** without Razorpay keys, checkout runs in **demo mode** (simulated, no money moves).
  Demo mode is never available in production.

To reset local data, stop the server and delete `.data/`.

## Turn on real Razorpay payments

1. Copy `.env.example` to `.env.local`.
2. In the Razorpay Dashboard → Account & Settings → **API Keys**, generate a key pair.
   Start with **Test mode** keys (`rzp_test_…`).
3. Set `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`, then restart `npm run dev`.
4. For the webhook (recommended; it confirms payments even if a guest closes the tab):
   Dashboard → **Webhooks** → add `https://<your-domain>/api/razorpay/webhook`, choose events
   `payment.captured`, `order.paid` and `payment.failed`, and copy the secret into `RAZORPAY_WEBHOOK_SECRET`.
   Razorpay can't reach `localhost`; use a tunnel (e.g. `ngrok http 3000`) to test webhooks locally.

Test cards and UPI IDs: https://razorpay.com/docs/payments/payments/test-card-upi-details/

## How payments work

1. Guest submits the gift form → `POST /api/contributions` validates it, stores a pending
   contribution and creates a Razorpay order (amount set on the server, never trusted from the browser).
2. Razorpay Checkout opens with that `order_id`.
3. On success the browser posts the result to `POST /api/contributions/verify`, which checks
   `HMAC_SHA256(order_id|payment_id, key_secret)` before marking it paid.
4. `POST /api/razorpay/webhook` verifies `X-Razorpay-Signature` and marks the same order paid.
   Both paths are idempotent.

> Money lands in **your** Razorpay account. To pay couples out automatically you'd add
> [Razorpay Route](https://razorpay.com/docs/payments/route/) (linked accounts plus KYC per couple).
> Until then, settle with couples manually from the Gifts export.

## Deploy (Vercel + Supabase)

1. Create a Supabase project and copy the **transaction pooler** connection string
   (Project settings → Database, port 6543) into `DATABASE_URL`. Tables are created automatically on first request.
2. Set `SESSION_SECRET` (32+ random chars) and the Razorpay variables. Set `APP_URL` to your
   public URL (e.g. `https://shagun.in`) if you use a custom domain; on Vercel it otherwise
   defaults to the project's production domain.
3. Deploy to Vercel. Switch to Razorpay **live** keys only after your account is activated.

## Features

- **Couples:** sign up, guided setup with starter goals, add/edit/reorder/delete goals, live stats,
  share link, WhatsApp share, QR code (on screen and print-ready PNG), pause or resume gifts, custom link,
  gift list with blessings, thank-you tracker, CSV export.
- **Guests:** a public wishlist with live progress, countdown, a dot for every guest, a blessings wall, quick shagun
  amounts (₹501, ₹1,100, ₹2,100, ₹5,100), a general fund option, staying anonymous or hiding the amount, and a thank-you page.
- **Sharing:** a WhatsApp/OG preview image generated for each wishlist.

## Stack

Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind CSS 4 · Drizzle ORM ·
Postgres (PGlite locally, Supabase in production) · Razorpay · Zod · jose (signed session cookies) · Motion.

## Project map

```
src/app/page.tsx                    landing page
src/app/(auth)/                     login, signup
src/app/dashboard/                  overview, goals, gifts (+ CSV export), settings, setup, QR PNG
src/app/w/[slug]/                   public wishlist, OG image, thank-you page
src/app/api/contributions/          create Razorpay order, verify payment
src/app/api/razorpay/webhook/       Razorpay webhook
src/app/actions/                    server actions (auth, wishlist, goals, thank-yous)
src/db/                             schema, SQL migrations, connection
src/lib/                            data access, Razorpay helpers, sessions, formatting
```
