"use client";

import { submitWithoutReset } from "@/lib/submit-without-reset";
import { useActionState } from "react";
import { updateWishlist, type FormState } from "@/app/actions/wishlist";
import { FormMessage, SubmitButton } from "./submit-button";

type Values = {
  partnerOne: string;
  partnerTwo: string;
  weddingDate: string;
  city: string;
  story: string;
  slug: string;
  isPublished: boolean;
  upiId: string;
};

export function SettingsForm({ values, origin }: { values: Values; origin: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateWishlist, {});

  return (
    <form action={action} onSubmit={submitWithoutReset(action)} className="space-y-6">
      <section className="card space-y-4 p-5 sm:p-6">
        <h2 className="font-semibold">The couple</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="partnerOne" className="label">Partner one</label>
            <input id="partnerOne" name="partnerOne" className="field" defaultValue={values.partnerOne} required maxLength={40} />
          </div>
          <div>
            <label htmlFor="partnerTwo" className="label">Partner two</label>
            <input id="partnerTwo" name="partnerTwo" className="field" defaultValue={values.partnerTwo} required maxLength={40} />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="weddingDate" className="label">Wedding date</label>
            <input id="weddingDate" name="weddingDate" type="date" className="field" defaultValue={values.weddingDate} />
          </div>
          <div>
            <label htmlFor="city" className="label">City</label>
            <input id="city" name="city" className="field" defaultValue={values.city} maxLength={60} />
          </div>
        </div>
        <div>
          <label htmlFor="story" className="label">Note for your guests</label>
          <textarea id="story" name="story" rows={4} className="field resize-none" defaultValue={values.story} maxLength={600} />
        </div>
      </section>

      <section className="card space-y-4 p-5 sm:p-6">
        <div>
          <h2 className="font-semibold">Direct UPI</h2>
          <p className="mt-1 text-sm text-ink-2">
            Guests can pay straight to your bank account from any UPI app, with no fees. You confirm each gift in
            Gifts once it arrives.
          </p>
        </div>
        <div>
          <label htmlFor="upiId" className="label">
            Your UPI ID <span className="font-normal text-muted">(leave empty to turn off)</span>
          </label>
          <input
            id="upiId"
            name="upiId"
            className="field font-mono"
            defaultValue={values.upiId}
            placeholder="yourname@okhdfcbank"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={320}
          />
          <p className="mt-1.5 text-sm text-muted">
            Find it in GPay, PhonePe or Paytm under your profile. Guests will see this ID.
          </p>
        </div>
      </section>

      <section className="card space-y-4 p-5 sm:p-6">
        <h2 className="font-semibold">Your link</h2>
        <div>
          <label htmlFor="slug" className="label">Wishlist address</label>
          <div className="flex items-center overflow-hidden rounded-xl border border-line-strong bg-surface focus-within:border-ink">
            <span className="shrink-0 border-r border-line bg-bg px-3 py-2.5 text-[15px] text-muted">
              {origin.replace(/^https?:\/\//, "")}/w/
            </span>
            <input
              id="slug"
              name="slug"
              className="w-full min-w-0 bg-transparent px-3 py-2.5 text-[15px] focus:outline-none"
              defaultValue={values.slug}
              required
              pattern="[a-z0-9][a-z0-9\-]{1,38}[a-z0-9]"
              title="3–40 lowercase letters, numbers and dashes"
            />
          </div>
          <p className="mt-1.5 text-sm text-muted">Changing this breaks links and QR codes you&rsquo;ve already shared.</p>
        </div>
        <label className="flex items-start gap-3">
          <input type="checkbox" name="isPublished" defaultChecked={values.isPublished} className="mt-1 size-4 accent-ink" />
          <span>
            <span className="font-medium">Accept gifts</span>
            <span className="block text-sm text-muted">Turn off to pause contributions. Guests can still see the page.</span>
          </span>
        </label>
      </section>

      <FormMessage error={state.error} ok={state.ok} okText="Saved." />
      <SubmitButton pending={pending} pendingText="Saving…">Save changes</SubmitButton>
    </form>
  );
}
