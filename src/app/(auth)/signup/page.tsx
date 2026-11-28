import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";

export const metadata: Metadata = { title: "Create your wishlist" };

export default function SignupPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Create your wishlist</h1>
      <p className="mt-1 mb-8 text-ink-2">Start with an account. Setting up your goals comes next.</p>
      <AuthForm mode="signup" />
    </>
  );
}
