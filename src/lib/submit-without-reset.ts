"use client";

import { startTransition, type FormEvent } from "react";

/**
 * React resets a <form action={...}> after every submission, which wipes what the user
 * typed when the server returns a validation error. Submitting through onSubmit instead
 * keeps the fields intact; pair it with the `pending` flag from useActionState.
 *
 * Keep `action={action}` on the form as well: before hydration (slow phones) the form then
 * still POSTs to the server action instead of falling back to a GET that puts every field
 * in the URL. Once hydrated, this handler prevents that default and runs the action itself.
 */
export function submitWithoutReset(action: (formData: FormData) => void) {
  return (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => action(formData));
  };
}
