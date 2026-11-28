export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-2xl animate-pulse px-5 pt-16" aria-busy="true" aria-label="Loading wishlist">
      <div className="mx-auto h-4 w-40 rounded bg-line" />
      <div className="mx-auto mt-4 h-10 w-72 rounded-lg bg-line" />
      <div className="mt-12 space-y-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-36 rounded-2xl bg-line/60" />
        ))}
      </div>
    </div>
  );
}
