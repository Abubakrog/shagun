"use client";

import { LoaderCircle } from "lucide-react";
import { useFormStatus } from "react-dom";

export function SubmitButton({
  children,
  pendingText,
  className = "btn btn-primary",
  pending: pendingProp,
}: {
  children: React.ReactNode;
  pendingText?: string;
  className?: string;
  /** Pass useActionState's pending flag when the form submits via onSubmit. */
  pending?: boolean;
}) {
  const status = useFormStatus();
  const pending = pendingProp ?? status.pending;
  return (
    <button type="submit" className={className} disabled={pending}>
      {pending && <LoaderCircle className="size-4 animate-spin" />}
      {pending && pendingText ? pendingText : children}
    </button>
  );
}

export function FormMessage({ error, ok, okText }: { error?: string; ok?: boolean; okText?: string }) {
  if (error) {
    return (
      <p role="alert" className="rounded-xl bg-danger-soft px-3.5 py-2.5 text-sm text-danger">
        {error}
      </p>
    );
  }
  if (ok && okText) {
    return (
      <p role="status" className="rounded-xl bg-success-soft px-3.5 py-2.5 text-sm text-success">
        {okText}
      </p>
    );
  }
  return null;
}
