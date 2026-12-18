// Shown the moment a menu item is clicked, while the page data loads.
export default function Loading() {
  return (
    <div className="animate-pulse space-y-6" aria-busy="true" aria-label="Loading">
      <div className="flex items-center justify-between">
        <div className="h-8 w-56 bg-neutral/60" />
        <div className="h-11 w-36 bg-neutral/50" />
      </div>
      <div className="border border-line bg-white">
        <div className="h-11 border-b border-line bg-[#f5f8fa]" />
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex items-center gap-6 border-b border-line px-4 py-5 last:border-0">
            <div className="h-4 w-1/3 bg-neutral/50" />
            <div className="h-4 w-24 bg-neutral/40" />
            <div className="h-4 w-20 bg-neutral/40" />
            <div className="ml-auto h-9 w-16 bg-neutral/40" />
          </div>
        ))}
      </div>
    </div>
  );
}
