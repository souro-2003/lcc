"use client";

import { useEffect } from "react";

// Shown instead of a crash when the database or API cannot be reached for a moment.
export default function ErrorAdmin({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="py-10">
      <div className="card max-w-lg">
        <p className="text-sm font-semibold text-error">Something went wrong</p>
        <h1 className="mt-1 text-2xl font-semibold text-navy">We could not load this page</h1>
        <p className="mt-3 text-ink/70">The database did not answer in time. This usually clears in a few seconds. Nothing you saved has been lost.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" onClick={() => reset()} className="btn">Try again</button>
          <a href="/admin" className="btn-outline">Back to dashboard</a>
        </div>
      </div>
    </div>
  );
}
