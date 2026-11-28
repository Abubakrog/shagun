import type { Metadata } from "next";
import { SettingsForm } from "@/components/settings-form";
import { requireWishlist } from "@/lib/data";
import { getOrigin } from "@/lib/origin";
import { RAZORPAY_CHECKOUT_ENABLED, isTestKey, paymentMode } from "@/lib/razorpay";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { user, wishlist } = await requireWishlist();
  const origin = await getOrigin();
  const mode = paymentMode();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-1 text-ink-2">Signed in as {user.email}</p>
      </div>

      <SettingsForm
        origin={origin}
        values={{
          partnerOne: wishlist.partnerOne,
          partnerTwo: wishlist.partnerTwo,
          weddingDate: wishlist.weddingDate ?? "",
          city: wishlist.city,
          story: wishlist.story,
          slug: wishlist.slug,
          isPublished: wishlist.isPublished,
          upiId: wishlist.upiId,
        }}
      />

      <section className="card p-5 sm:p-6">
        <h2 className="font-semibold">Payments</h2>
        <p className="mt-1 text-sm text-ink-2">
          {!RAZORPAY_CHECKOUT_ENABLED
            ? "Card and netbanking payments are switched off for now. Guests pay you by direct UPI. Add your UPI ID above."
            : mode === "razorpay"
            ? isTestKey()
              ? "Connected to Razorpay in test mode. No real money moves."
              : "Connected to Razorpay. Guests pay by UPI, card, netbanking or wallet."
            : mode === "demo"
              ? "Demo mode. Razorpay keys aren't configured, so checkout is simulated."
              : "Payments are not configured."}
        </p>
      </section>
    </div>
  );
}
