import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SetupForm } from "@/components/setup-form";
import { getWishlistForUser, requireUser } from "@/lib/data";

export const metadata: Metadata = { title: "Set up your wishlist" };

export default async function SetupPage() {
  const user = await requireUser();
  if (await getWishlistForUser(user.id)) redirect("/dashboard");

  return (
    <div className="mx-auto max-w-xl">
      <p className="eyebrow">Welcome, {user.name.split(" ")[0]}</p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight">Let&rsquo;s set up your wishlist</h1>
      <p className="mt-2 text-ink-2">You can change all of this later.</p>
      <div className="mt-8">
        <SetupForm />
      </div>
    </div>
  );
}
