"use client";

import { useEffect } from "react";

// Shown instead of a crash when the database or API cannot be reached for a moment.
export default function ErrorSite({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="wrap flex justify-center py-16">
      <div className="card max-w-lg">
        <p className="text-sm font-semibold text-error">Something went wrong</p>
        <h1 className="mt-1 text-2xl font-semibold text-navy">Please try again</h1>
        <p className="mt-3 text-ink/70">This page did not load properly. Please try again, or call us and we will help you book.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" onClick={() => reset()} className="btn">Try again</button>
          <a href="/" className="btn-outline">Home</a>
        </div>
      </div>
    </div>
  );
}
