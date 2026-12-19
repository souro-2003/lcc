// Google map of the training centre, shown straight away (it loads when it scrolls into view),
// with buttons for directions and the full Google Maps page.
export default function MapPanel({ address, mapAddress }: { address: string; mapAddress?: string }) {
  const q = encodeURIComponent(mapAddress || address);
  return (
    <div className="flex h-full min-h-[360px] flex-col">
      <iframe
        title={`Map: ${address}`}
        src={`https://maps.google.com/maps?q=${q}&z=16&hl=en&output=embed`}
        className="w-full flex-1 border-0"
        style={{ minHeight: 300 }}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        allowFullScreen
      />
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-white px-4 py-3">
        <p className="flex items-center gap-2 text-sm text-ink/80">
          <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-error" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" strokeLinejoin="round" /><circle cx="12" cy="9.5" r="2.5" /></svg>
          {address}
        </p>
        <div className="flex gap-2">
          <a href={`https://www.google.com/maps/dir/?api=1&destination=${q}`} target="_blank" rel="noreferrer" className="btn btn-sm">Get directions</a>
          <a href={`https://www.google.com/maps/search/?api=1&query=${q}`} target="_blank" rel="noreferrer" className="btn-outline btn-sm">Open in Google Maps</a>
        </div>
      </div>
    </div>
  );
}
