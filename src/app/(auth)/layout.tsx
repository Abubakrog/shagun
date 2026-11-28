import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Logo } from "@/components/logo";
import { getSessionUserId } from "@/lib/session";

/** Already signed in? Skip the login/signup form. Streams in so the form stays static. */
async function RedirectIfSignedIn() {
  if (await getSessionUserId()) redirect("/dashboard");
  return null;
}

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex flex-1 flex-col">
      <Suspense fallback={null}>
        <RedirectIfSignedIn />
      </Suspense>
      <header className="mx-auto w-full max-w-6xl px-5 py-5">
        <Logo />
      </header>
      <main className="flex flex-1 items-start justify-center px-5 pt-8 pb-20 sm:pt-16">
        <div className="w-full max-w-sm">{children}</div>
      </main>
    </div>
  );
}
