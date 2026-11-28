"use client";

import { submitWithoutReset } from "@/lib/submit-without-reset";
import { useActionState, useEffect, useRef } from "react";
import { saveGoal, type FormState } from "@/app/actions/wishlist";
import { GOAL_ICONS, GoalIcon } from "@/lib/icons";
import { FormMessage, SubmitButton } from "./submit-button";

export type GoalFormValues = {
  id?: string;
  title: string;
  description: string;
  icon: string;
  targetRupees: number | "";
};

export function GoalForm({
  initial,
  onDone,
  submitLabel = "Add goal",
}: {
  initial?: GoalFormValues;
  onDone?: () => void;
  submitLabel?: string;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveGoal, {});
  const formRef = useRef<HTMLFormElement>(null);
  const v = initial ?? { title: "", description: "", icon: "plane", targetRupees: "" };

  useEffect(() => {
    if (state.ok) {
      if (!initial) formRef.current?.reset();
      onDone?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const uid = v.id ?? "new";

  return (
    <form ref={formRef} action={action} onSubmit={submitWithoutReset(action)} className="space-y-4">
      {v.id && <input type="hidden" name="goalId" value={v.id} />}
      <div className="grid gap-4 sm:grid-cols-[1fr_180px]">
        <div>
          <label htmlFor={`title-${uid}`} className="label">
            Goal
          </label>
          <input
            id={`title-${uid}`}
            name="title"
            className="field"
            placeholder="Honeymoon in Bali"
            defaultValue={v.title}
            required
            maxLength={60}
          />
        </div>
        <div>
          <label htmlFor={`target-${uid}`} className="label">
            Target (₹)
          </label>
          <input
            id={`target-${uid}`}
            name="target"
            inputMode="numeric"
            className="field tabular-nums"
            placeholder="2,00,000"
            defaultValue={v.targetRupees}
            required
          />
        </div>
      </div>
      <div>
        <label htmlFor={`desc-${uid}`} className="label">
          Short description <span className="font-normal text-muted">(optional)</span>
        </label>
        <input
          id={`desc-${uid}`}
          name="description"
          className="field"
          placeholder="Ten days, two islands, zero emails."
          defaultValue={v.description}
          maxLength={160}
        />
      </div>
      <fieldset>
        <legend className="label">Icon</legend>
        <div className="flex flex-wrap gap-2">
          {Object.entries(GOAL_ICONS).map(([key, { label }]) => (
            <label key={key} title={label} className="cursor-pointer">
              <input type="radio" name="icon" value={key} defaultChecked={v.icon === key} className="peer sr-only" />
              <span className="grid size-10 place-items-center rounded-full border border-line-strong bg-surface text-ink-2 transition-colors peer-checked:border-ink peer-checked:bg-accent peer-checked:text-ink peer-focus-visible:outline-2 peer-focus-visible:outline-ink hover:bg-bg">
                <GoalIcon name={key} className="size-4" />
                <span className="sr-only">{label}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <FormMessage error={state.error} />
      <div className="flex gap-2">
        <SubmitButton pending={pending} className="btn btn-primary btn-sm" pendingText="Saving…">
          {submitLabel}
        </SubmitButton>
        {onDone && initial && (
          <button type="button" onClick={onDone} className="btn btn-ghost btn-sm">
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
