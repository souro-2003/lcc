export default function Loading() {
  return (
    <div className="wrap animate-pulse py-12" aria-busy="true" aria-label="Loading">
      <div className="h-10 w-2/3 max-w-xl bg-neutral/50" />
      <div className="mt-4 h-5 w-1/2 max-w-md bg-neutral/40" />
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-72 border border-line bg-neutral/20" />
        ))}
      </div>
    </div>
  );
}
