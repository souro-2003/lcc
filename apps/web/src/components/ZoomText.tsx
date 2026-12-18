// Zoom app mark: white video camera on the Zoom blue square
export function ZoomIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} role="img" aria-label="Zoom">
      <rect width="32" height="32" rx="7" fill="#0b5cff" />
      <rect x="6.5" y="10.5" width="13.5" height="11" rx="2.6" fill="#fff" />
      <path d="M21.5 14.6l4-2.9v8.6l-4-2.9z" fill="#fff" />
    </svg>
  );
}

// Shows text as it is, with the Zoom icon in front when it mentions Zoom (for example "Live on Zoom")
export default function ZoomText({ text, className = "" }: { text: string; className?: string }) {
  if (!/\bzoom\b/i.test(text)) return <>{text}</>;
  return (
    <span className={`inline-flex items-center gap-1.5 align-middle ${className}`}>
      <ZoomIcon className="h-[1.15em] w-[1.15em] shrink-0" />
      {text}
    </span>
  );
}
