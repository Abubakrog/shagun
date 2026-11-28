"use client";

import { Plus, X } from "lucide-react";
import { useActionState, useState } from "react";
import { createWishlist, type FormState } from "@/app/actions/wishlist";
import { formatINR } from "@/lib/format";
import { GOAL_SUGGESTIONS, guessIcon } from "@/lib/goal-suggestions";
import { GOAL_ICONS, GoalIcon } from "@/lib/icons";
import { submitWithoutReset } from "@/lib/submit-without-reset";
import { FormMessage, SubmitButton } from "./submit-button";

type Row = {
  id: string;
  title: string;
  /** Digits only, in rupees. */
  amount: string;
  icon: string;
  description: string;
  included: boolean;
  custom: boolean;
  /** Original suggestion title, so its description is dropped if it's renamed. */
  suggestedTitle?: string;
  iconChosen: boolean;
};

let nextId = 0;
const newId = () => `row-${nextId++}`;

const initialRows = (): Row[] =>
  GOAL_SUGGESTIONS.map((s, i) => ({
    id: newId(),
    title: s.title,
    amount: String(s.target),
    icon: s.icon,
    description: s.description,
    included: i < 2,
    custom: false,
    suggestedTitle: s.title,
    iconChosen: true,
  }));

const formatAmount = (digits: string) => (digits ? Number(digits).toLocaleString("en-IN") : "");

export function SetupForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(createWishlist, {});
  const [rows, setRows] = useState<Row[]>(initialRows);
  const [pickerFor, setPickerFor] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);

  const update = (id: string, patch: Partial<Row>) =>
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  const included = rows.filter((r) => r.included);
  const total = included.reduce((s, r) => s + (Number(r.amount) || 0), 0);

  const payload = JSON.stringify(
    included.map((r) => ({
      title: r.title.trim(),
      target: Number(r.amount) || 0,
      icon: r.icon,
      description: r.suggestedTitle && r.title.trim() === r.suggestedTitle ? r.description : "",
    })),
  );

  function addCustom() {
    const id = newId();
    setRows((rs) => [
      ...rs,
      { id, title: "", amount: "", icon: "gift", description: "", included: true, custom: true, iconChosen: false },
    ]);
    setFocusId(id);
  }

  return (
    <form action={action} onSubmit={submitWithoutReset(action)} className="space-y-8">
      <fieldset className="card space-y-4 p-5 sm:p-6">
        <legend className="sr-only">The couple</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="partnerOne" className="label">
              Partner one
            </label>
            <input id="partnerOne" name="partnerOne" className="field" placeholder="Aisha" required maxLength={40} />
          </div>
          <div>
            <label htmlFor="partnerTwo" className="label">
              Partner two
            </label>
            <input id="partnerTwo" name="partnerTwo" className="field" placeholder="Kabir" required maxLength={40} />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="weddingDate" className="label">
              Wedding date <span className="font-normal text-muted">(optional)</span>
            </label>
            <input id="weddingDate" name="weddingDate" type="date" className="field" />
          </div>
          <div>
            <label htmlFor="city" className="label">
              City <span className="font-normal text-muted">(optional)</span>
            </label>
            <input id="city" name="city" className="field" placeholder="Jaipur" maxLength={60} />
          </div>
        </div>
        <div>
          <label htmlFor="upiId" className="label">
            Your UPI ID <span className="font-normal text-muted">(optional)</span>
          </label>
          <input
            id="upiId"
            name="upiId"
            className="field font-mono"
            placeholder="yourname@okhdfcbank"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={320}
          />
          <p className="mt-1.5 text-sm text-muted">
            Lets guests pay straight to your bank from any UPI app. You can add it later in Settings.
          </p>
        </div>
        <div>
          <label htmlFor="story" className="label">
            A note for your guests <span className="font-normal text-muted">(optional)</span>
          </label>
          <textarea
            id="story"
            name="story"
            rows={3}
            maxLength={600}
            className="field resize-none"
            placeholder="Your blessings are everything. If you'd like to give a gift, here's what we're saving for."
          />
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-lg font-semibold">What are you saving for?</legend>
        <p className="mt-1 text-sm text-muted">
          Tick the ones you want, rename them, set your own amounts, or add your own wishes.
        </p>

        <input type="hidden" name="goals" value={payload} />

        <ul className="mt-4 space-y-2">
          {rows.map((r) => (
            <li
              key={r.id}
              className={`card p-3 transition-colors sm:p-4 ${r.included ? "border-ink/70" : "opacity-70"}`}
            >
              <div className="flex flex-wrap items-center gap-2.5 sm:flex-nowrap sm:gap-3">
                <input
                  type="checkbox"
                  aria-label={`Include ${r.title || "this goal"}`}
                  checked={r.included}
                  onChange={(e) => update(r.id, { included: e.target.checked })}
                  className="size-4 shrink-0 accent-ink"
                />

                <div className="relative shrink-0">
                  <button
                    type="button"
                    aria-label="Change icon"
                    aria-expanded={pickerFor === r.id}
                    onClick={() => setPickerFor(pickerFor === r.id ? null : r.id)}
                    className="grid size-10 place-items-center rounded-full bg-bg ring-1 ring-line transition-colors hover:ring-ink"
                  >
                    <GoalIcon name={r.icon} className="size-4" />
                  </button>
                  {pickerFor === r.id && (
                    <>
                      <button
                        type="button"
                        aria-label="Close icon picker"
                        className="fixed inset-0 z-10 cursor-default"
                        onClick={() => setPickerFor(null)}
                      />
                      <div className="absolute top-12 left-0 z-20 grid w-64 grid-cols-6 gap-1.5 rounded-2xl border border-line bg-surface p-2.5 shadow-lg">
                        {Object.entries(GOAL_ICONS).map(([key, { label }]) => (
                          <button
                            key={key}
                            type="button"
                            title={label}
                            aria-label={label}
                            onClick={() => {
                              update(r.id, { icon: key, iconChosen: true });
                              setPickerFor(null);
                            }}
                            className={`grid size-9 place-items-center rounded-full transition-colors ${
                              r.icon === key ? "bg-accent" : "hover:bg-bg"
                            }`}
                          >
                            <GoalIcon name={key} className="size-4" />
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>

                <input
                  aria-label="Goal name"
                  value={r.title}
                  ref={(el) => {
                    if (el && focusId === r.id) {
                      el.focus();
                      setFocusId(null);
                    }
                  }}
                  onChange={(e) => {
                    const title = e.target.value;
                    update(r.id, {
                      title,
                      included: true,
                      ...(r.iconChosen ? {} : { icon: guessIcon(title) }),
                    });
                  }}
                  placeholder="e.g. Trip to Bali, New car, Our first sofa"
                  maxLength={60}
                  required={r.included}
                  className="field min-w-0 flex-1"
                />

                {/* Phones: amount wraps onto its own full-width line. */}
                <div className="relative order-last basis-full sm:order-none sm:w-40 sm:shrink-0 sm:basis-auto">
                  <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted">₹</span>
                  <input
                    aria-label={`Target amount for ${r.title || "this goal"}`}
                    inputMode="numeric"
                    value={formatAmount(r.amount)}
                    onChange={(e) =>
                      update(r.id, { amount: e.target.value.replace(/\D/g, "").slice(0, 9), included: true })
                    }
                    placeholder="Amount"
                    required={r.included}
                    className="field pl-8 tabular-nums"
                  />
                </div>

                {r.custom && (
                  <button
                    type="button"
                    aria-label={`Remove ${r.title || "this goal"}`}
                    onClick={() => setRows((rs) => rs.filter((x) => x.id !== r.id))}
                    className="grid size-8 shrink-0 place-items-center rounded-full text-muted hover:bg-bg hover:text-ink sm:order-last"
                  >
                    <X className="size-4" />
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>

        <button type="button" onClick={addCustom} className="btn btn-ghost btn-sm mt-3">
          <Plus className="size-4" /> Add your own wish
        </button>

        <p className="mt-4 text-sm text-muted">
          {included.length === 0
            ? "No goals selected. Guests can still give to a general fund, and you can add goals later."
            : `${included.length} ${included.length === 1 ? "goal" : "goals"} · total ${formatINR(total * 100)}. Each target needs to be at least ₹1,000.`}
        </p>
      </fieldset>

      <FormMessage error={state.error} />
      <SubmitButton pending={pending} className="btn btn-primary w-full sm:w-auto" pendingText="Creating…">
        Create wishlist
      </SubmitButton>
    </form>
  );
}
