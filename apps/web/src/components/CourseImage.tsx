"use client";

import { useState } from "react";

// Course picture. If the picture cannot be loaded, a plain branded panel is shown instead of a broken image.
export default function CourseImage({ src, alt, label, className, priority }: { src: string; alt: string; label: string; className?: string; priority?: boolean }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return <span className="flex h-full w-full items-center bg-gradient-to-r from-brand/10 to-teal/20 px-6 text-lg font-semibold text-navy/70">{label}</span>;
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
      onError={() => setFailed(true)}
      ref={(el) => { if (el && el.complete && el.naturalWidth === 0) setFailed(true); }}
      className={className}
    />
  );
}
