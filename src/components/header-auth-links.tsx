import Link from "next/link";
import { getSessionUserId } from "@/lib/session";

export function SignedOutLinks() {
  return (
    <>
      <Link href="/login" className="btn btn-sm text-ink-2 hover:text-ink">
        Log in
      </Link>
      <Link href="/signup" className="btn btn-primary btn-sm">
        Create a wishlist
      </Link>
    </>
  );
}

/** Rendered inside <Suspense fallback={<SignedOutLinks />}> so the page itself stays static. */
export async function HeaderAuthLinks() {
  const userId = await getSessionUserId();
  if (!userId) return <SignedOutLinks />;
  return (
    <Link href="/dashboard" className="btn btn-primary btn-sm">
      Go to dashboard
    </Link>
  );
}
