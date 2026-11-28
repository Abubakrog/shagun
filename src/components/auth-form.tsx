"use client";

import { submitWithoutReset } from "@/lib/submit-without-reset";
import Link from "next/link";
import { useActionState } from "react";
import { login, signup, type AuthState } from "@/app/actions/auth";
import { FormMessage, SubmitButton } from "./submit-button";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(
    mode === "login" ? login : signup,
    {},
  );

  return (
    <form action={action} onSubmit={submitWithoutReset(action)} className="space-y-4">
      {mode === "signup" && (
        <div>
          <label htmlFor="name" className="label">
            Your name
          </label>
          <input
            id="name"
            name="name"
            className="field"
            autoComplete="name"
            defaultValue={state.fields?.name}
            required
          />
        </div>
      )}
      <div>
        <label htmlFor="email" className="label">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          className="field"
          autoComplete="email"
          defaultValue={state.fields?.email}
          required
        />
      </div>
      <div>
        <label htmlFor="password" className="label">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          className="field"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          minLength={mode === "signup" ? 8 : undefined}
          required
        />
        {mode === "signup" && <p className="mt-1.5 text-sm text-muted">At least 8 characters.</p>}
      </div>

      <FormMessage error={state.error} />

      <SubmitButton pending={pending} className="btn btn-primary w-full" pendingText={mode === "login" ? "Logging in…" : "Creating account…"}>
        {mode === "login" ? "Log in" : "Create account"}
      </SubmitButton>

      <p className="text-center text-sm text-muted">
        {mode === "login" ? (
          <>
            New here?{" "}
            <Link href="/signup" className="font-medium text-ink underline underline-offset-4">
              Create a wishlist
            </Link>
          </>
        ) : (
          <>
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-ink underline underline-offset-4">
              Log in
            </Link>
          </>
        )}
      </p>
    </form>
  );
}
