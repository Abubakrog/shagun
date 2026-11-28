import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center px-5 py-24 text-center">
      <p className="eyebrow">404</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">We couldn&rsquo;t find that wishlist</h1>
      <p className="mt-2 text-ink-2">Double-check the link with the couple. It may have changed.</p>
      <Link href="/" className="btn btn-ghost mt-8">
        Go home
      </Link>
    </main>
  );
}
