export default function Loading() {
  return (
    <div className="mx-auto flex w-full max-w-md flex-1 animate-pulse flex-col items-center px-5 py-24" aria-busy="true">
      <div className="size-14 rounded-full bg-line" />
      <div className="mt-6 h-8 w-56 rounded-lg bg-line" />
      <div className="mt-4 h-5 w-72 rounded bg-line/70" />
    </div>
  );
}
